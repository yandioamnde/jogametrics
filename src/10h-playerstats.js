/* =====================================================================
   Footballer season statistics: the one block on a player page that shows
   goals, assists and everything around them.
   Source: /api/playerstats (lib/playerstats.mjs), ESPN match records added
   up per competition. Where the server or the record is not available, the
   saved dataset's totals are shown instead, and say so.
   ===================================================================== */
const PST={mem:new Map(),busy:new Set(),ui:{}};
const PST_TTL=10*60e3;

function pstFetch(p){
  const id=String(p.espnId);if(PST.busy.has(id))return;PST.busy.add(id);
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),45000);
  const run=/^https?:$/.test(location.protocol)
    ?fetch('/api/playerstats?id='+encodeURIComponent(id),{signal:ctl.signal,credentials:'same-origin',cache:'no-cache',headers:{Accept:'application/json'}}).then(r=>r.json().then(j=>{if(!r.ok||!j||!Array.isArray(j.comps))throw new Error('unavailable');return j}))
    :Promise.reject(new Error('no server'));
  run.then(data=>PST.mem.set(id,{at:Date.now(),data}),()=>PST.mem.set(id,{at:Date.now(),data:null}))
    .finally(()=>{clearTimeout(t);PST.busy.delete(id);pstPaint(p)});
}
function pstPaint(p){const el=document.getElementById('pst'+p.id);if(el)el.outerHTML=pstBlock(p)}

/* sum of the competitions that count towards the season (no friendlies, no summer World Cup) */
function pstTotal(comps){
  const t={games:0,stats:{}};
  comps.filter(c=>c.inTotal).forEach(c=>{t.games+=c.games;Object.entries(c.stats).forEach(([k,[v,n]])=>{const s=t.stats[k]||(t.stats[k]=[0,0]);s[0]+=v;s[1]+=n})});
  return t;
}

/* value formatting for one selection (a competition or the total) */
function pstFmt(sel,per90){
  const S=sel.stats,min=(S.minutes||[0])[0];
  const has=k=>!!(S[k]&&S[k][1]);
  const raw=k=>has(k)?S[k][0]:null;
  const part=k=>has(k)&&S[k][1]<sel.games;
  const mark=(...ks)=>ks.some(part)?`<sup class="pst-part" title="Reported for ${Math.min(...ks.filter(has).map(k=>S[k][1]))} of ${sel.games} matches">*</sup>`:'';
  /* a per-90 rate over a statistic missing from some matches would read too low, so it is left out */
  const scale=(v,dec,...ks)=>{if(v==null)return'–';if(!per90)return v.toFixed(dec);if(!min||ks.some(part))return'–';return(v*90/min).toFixed(2)};
  const n=(k,dec=0)=>scale(raw(k),dec,k)+(per90?'':mark(k));
  const sum=(a,b)=>has(a)&&has(b)?raw(a)+raw(b):null;
  const pct=(a,b)=>has(a)&&has(b)&&raw(b)>0?Math.round(raw(a)/raw(b)*100)+'%':'–';
  const of=(a,b)=>has(a)&&has(b)?`${scale(raw(a),0,a,b)} / ${scale(raw(b),0,a,b)} <span class="faint">(${pct(a,b)})</span>${per90?'':mark(a,b)}`:'–';
  return{has,raw,n,of,min,
    both:(a,b)=>scale(sum(a,b),0,a,b)+(per90?'':mark(a,b)),
    won:(a,b)=>{const total=sum(a,b);return total?`${scale(raw(a),0,a,b)} / ${scale(total,0,a,b)} <span class="faint">(${Math.round(raw(a)/total*100)}%)</span>${per90?'':mark(a,b)}`:total===0?'0 / 0':'–'},
    diff:(a,b)=>{if(!has(a)||!has(b)||part(a)||part(b))return'–';const d=raw(a)-raw(b);return sgn(per90&&min?d*90/min:d,2)},
    every:(...ks)=>{const v=ks.reduce((s,k)=>s+(raw(k)||0),0);return v&&min&&ks.every(has)?Math.round(min/v)+"'":'–'}};
}

function pstSections(f,gk){
  const keeping=['Goalkeeping',[['Saves',f.n('saves')],['Goals conceded',f.n('goalsConceded')],['Clean sheets',f.n('cleanSheet')],['Shots on target faced',f.n('shotsOnGoalAgainst')],['xG on target faced',f.n('expectedGoalsOnTargetConceded',2)],['Goals prevented',f.n('goalsPrevented',2)],['Penalties saved',f.n('penaltyKicksSaved')]]];
  const attack=['Attacking',[['Expected goals (xG)',f.n('expectedGoals',2)],['Goals minus xG',f.diff('totalGoals','expectedGoals')],['xG on target (xGOT)',f.n('expectedGoalsOnTarget',2)],['Shots',f.n('totalShots')],['Shots on target',f.of('shotsOnTarget','totalShots')],['Shots off the post',f.n('shotsOnPost')],['Big chances missed',f.n('bigChanceMissed')],['Penalty goals',f.of('penaltyKickGoals','penaltyKickShots')],['Touches in the box',f.n('touchesInOppBox')],['Minutes per goal',f.every('totalGoals')]]];
  const passing=['Passing & creation',[['Expected assists (xA)',f.n('expectedAssists',2)],['Key passes',f.n('shotAssists')],['Big chances created',f.n('bigChanceCreated')],['Accurate passes',f.of('accuratePasses','totalPasses')],['Final-third passes',f.of('successfulFinalThirdPasses','totalFinalThirdPasses')],['Passes into the box',f.n('penAreaEntries')],['Accurate long balls',f.of('accurateLongBalls','totalLongBalls')],['Accurate crosses',f.of('accurateCrosses','totalCrosses')],['Accurate through balls',f.of('accurateThroughBalls','totalThroughBalls')]]];
  const dribble=['Dribbling & duels',[['Successful dribbles',f.of('wonContest','totalContest')],['Progressive carries',f.n('progressiveCarries')],['Touches',f.n('touches')],['Duels won',f.of('duelsWon','duels')],['Ground duels won',f.of('groundDuelsWon','groundDuels')],['Aerial duels won',f.won('aerialsWon','aerialsLost')],['Fouls drawn',f.n('foulsSuffered')],['Possession lost to a tackle',f.n('timesTackled')],['Bad touches',f.n('turnover')]]];
  const defend=['Defending',[['Tackles won',f.of('effectiveTackles','totalTackles')],['Interceptions',f.n('interceptions')],['Ball recoveries',f.n('ballRecovery')],['Possession won in final third',f.n('possWonAtt3rd')],['Clearances',f.n('totalClearance')],['Shots blocked',f.n('blockedShots')]]];
  const discipline=['Discipline',[['Yellow cards',f.n('yellowCards')],['Red cards',f.n('redCards')],['Fouls committed',f.n('foulsCommitted')],['Offsides',f.n('offsides')]]];
  return gk?[keeping,passing,defend,discipline]:[attack,passing,dribble,defend,discipline];
}

const pstFacts=list=>`<div class="facts pst-top">${list.map(([l,v])=>`<div class="fact"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('')}</div>`;
const pstCard=(p,title,sub,body)=>`<div class="card pad pst" id="pst${p.id}" style="margin-bottom:12px">${blkH(title,sub)}${body}</div>`;

/* totals from the saved dataset, when detailed records cannot be shown */
function pstSaved(p,why){
  const L=plLatest(p),gk=isGK(p);
  if(!L)return pstCard(p,'Season statistics','',`<div class="faint" style="font-size:13px">${esc(why)} The saved dataset has no current-season record for this player.</div>`);
  return pstCard(p,`${esc(fmtSeason(L.s))} season statistics ${REAL}`,'saved dataset',
    pstFacts([['Appearances',L.apps],[gk?'Clean sheets':'Goals',gk?L.cs:L.g],[gk?'Conceded':'Assists',gk?L.ga:L.a],['Cards (Y / R)',`${L.yc} / ${L.rc}`]])+
    L.rows.map(r=>`<div class="attr" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(r.comp)} <span class="faint">· ${esc(r.team)}</span></span><span class="mono">${r.apps} apps · ${gk?r.cs+' CS':r.g+' G · '+r.a+' A'}</span></div>`).join('')+
    `<div class="faint pst-note">${esc(why)}${p.espnId?` <button class="btn sm" data-pst-retry="${p.id}">Try again</button>`:''}</div>`);
}

function pstBlock(p){
  if(!p.espnId)return pstSaved(p,'No match-by-match records are linked to this player, so only totals are shown.');
  const hit=PST.mem.get(String(p.espnId));
  if(!hit||(hit.data&&Date.now()-hit.at>PST_TTL)){
    pstFetch(p);
    if(!hit)return pstCard(p,'Season statistics','adding up match records…',dhSkel(5));
  }
  const d=hit.data;
  if(!d)return pstSaved(p,'Detailed statistics could not be loaded right now.');
  if(!d.comps.length)return pstSaved(p,'ESPN has no match records for this player this season.');
  const ui=PST.ui[p.id]||(PST.ui[p.id]={comp:'all',per90:false}),gk=isGK(p);
  const total=pstTotal(d.comps);
  const opts=[...(total.games?[['all','All competitions',total.games]]:[]),...d.comps.map(c=>[c.slug,c.name,c.games])];
  if(!opts.some(o=>o[0]===ui.comp))ui.comp=opts[0][0];
  const sel=ui.comp==='all'?total:d.comps.find(c=>c.slug===ui.comp);
  const f=pstFmt(sel,ui.per90);
  const apps=f.raw('appearances')??sel.games;
  const top=[['Appearances',`${apps} <small>${f.raw('starts')??'–'} starts</small>`],['Minutes',f.raw('minutes')??'–'],
    ...(gk?[['Clean sheets',f.n('cleanSheet')],['Conceded',f.n('goalsConceded')],['Saves',f.n('saves')],['Goals prevented',f.n('goalsPrevented',2)]]
      :[['Goals',f.n('totalGoals')],['Assists',f.n('goalAssists')],['Goals + assists',f.both('totalGoals','goalAssists')],['Minutes per G+A',f.every('totalGoals','goalAssists')]])];
  const secs=pstSections(f,gk);
  const left=d.comps.filter(c=>!c.inTotal).map(c=>c.name);
  const starred=Object.values(sel.stats).some(([,n])=>n&&n<sel.games);
  return pstCard(p,`${esc(d.season)} season statistics ${REAL}`,`ESPN match records · as of ${esc(dhDay(d.asOf))}`,
    `<div class="pst-bar"><div class="chips" role="group" aria-label="Competition">${opts.map(([k,l,n])=>`<button class="chip${ui.comp===k?' on':''}" aria-pressed="${ui.comp===k}" data-pst="${p.id}" data-comp="${esc(k)}">${esc(l)} <span class="faint">${n}</span></button>`).join('')}</div>
     <div class="chips" role="group" aria-label="Values">${[[0,'Totals'],[1,'Per 90']].map(([v,l])=>`<button class="chip${ui.per90===!!v?' on':''}" aria-pressed="${ui.per90===!!v}" data-pst="${p.id}" data-per="${v}">${l}</button>`).join('')}</div></div>
    ${pstFacts(top)}
    <div class="pst-grid">${secs.map(([h,rows])=>`<section class="pst-sec"><h4>${h}</h4>${rows.map(([l,v])=>`<div class="pst-row"><span>${l}</span><b class="mono">${v}</b></div>`).join('')}</section>`).join('')}</div>
    <div class="faint pst-note">${ui.comp==='all'&&left.length?`All competitions leaves out ${esc(left.join(', '))}. `:''}${starred?'* not reported for every match. ':''}– means the source did not measure it${ui.per90?' for enough matches to give a rate':''}.${d.failed?` ${d.failed} match record${d.failed>1?'s':''} could not be read, so totals may be short.`:''}</div>`);
}

document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-pst],[data-pst-retry]');if(!t)return;
  const p=PLI[+(t.dataset.pst||t.dataset.pstRetry)];if(!p)return;
  if(t.dataset.pstRetry){PST.mem.delete(String(p.espnId));pstPaint(p);return}
  const ui=PST.ui[p.id]||(PST.ui[p.id]={comp:'all',per90:false});
  if(t.dataset.comp)ui.comp=t.dataset.comp;
  if(t.dataset.per!=null)ui.per90=t.dataset.per==='1';
  pstPaint(p);
});
