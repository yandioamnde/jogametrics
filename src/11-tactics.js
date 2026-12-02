/* =====================================================================
   Per-match tactical report (football) — rule-based, no AI service.
   Built only from the ESPN match summary: formations, team stats,
   shot/corner commentary and key events.
   #dmatch/soccer/:league/:id/tactics  and the "Tactical report" tab on #match/:id
   ===================================================================== */
const tcNum=v=>{const n=parseFloat(String(v==null?'':v).replace('%',''));return isFinite(n)?n:null};
function tcStats(d,teamId){const t=((d.boxscore||{}).teams||[]).find(x=>String((x.team||{}).id)===String(teamId));const m={};((t||{}).statistics||[]).forEach(s=>m[s.name]=tcNum(s.displayValue));return m}
const tcMin=x=>Math.floor(((x||{}).value||0)/60)+1;
function tcShape(f){const p=String(f||'').split('-').map(Number).filter(n=>n>0);if(!p.length)return'Formation not published.';
  const back=p[0],front=p[p.length-1],mid=p.slice(1,-1).reduce((a,b)=>a+b,0);
  const b=back===3?'a back three, so width comes from the wide midfielders':back===5?'a back five that protects the box first':'a back four with full-backs covering the flanks';
  const m=mid>=5?'a crowded midfield built to control the centre':mid===4?'a balanced four across midfield':'a light midfield that gets the ball forward early';
  const a=front>=3?'three forwards stretching the last line':front===2?'a strike pair':'a lone striker with support from behind';
  return `${f}: ${b}, ${m}, and ${a}.`}
function tcBuild(s){const poss=s.possessionPct,pass=s.totalPasses,acc=pass?s.accuratePasses/pass*100:null,long=pass?s.totalLongBalls/pass*100:null;
  if(poss==null)return{label:'Not enough data',text:'The source has not published passing data.'};
  const label=long!=null&&long>=16?'Direct':poss>=56?'Patient possession':poss<=44?'Counter-minded':'Mixed';
  return{label,text:`${Math.round(poss)}% of the ball${acc!=null?`, ${Math.round(acc)}% pass accuracy`:''}${long!=null?`, ${Math.round(long)}% of passes played long`:''}.`}}
function tcPress(s,opp){if(opp.possessionPct==null)return null;const acts=(s.totalTackles||0)+(s.interceptions||0)+(s.foulsCommitted||0);return acts/Math.max(opp.possessionPct/10,1)}
const tcPressLabel=v=>v==null?'–':v>=7?'High intensity':v>=5?'Medium intensity':'Low intensity';
function tcShots(d,teamName){const out=[];(d.commentary||[]).forEach(c=>{const p=c.play;if(!p||!p.team||p.team.displayName!==teamName)return;const t=(p.type||{}).text||'';
  const w=/^Goal|Penalty - Scored/i.test(t)?3:/Shot On Target|Penalty - Saved/i.test(t)?2:/Shot (Off|Blocked)|Woodwork|Penalty - Missed/i.test(t)?1:/Corner/i.test(t)?.5:0;
  if(w)out.push({m:tcMin(p.clock),w,t})});return out}
function tcBins(shots){const b=Array(6).fill(0);shots.forEach(s=>b[Math.min(5,Math.floor((s.m-1)/15))]+=s.w);return b}
const TC_BIN=['1–15','16–30','31–45+','46–60','61–75','76–90+'];
function tcTurning(d,H,A,bh,ba){
  const ev=(d.keyEvents||[]).filter(e=>!e.shootout&&e.team);const side=e=>String(e.team.id||'')===String(H.id)||e.team.displayName===H.name?'h':'a';
  const name=s=>s==='h'?H.name:A.name;let h=0,a=0;const c=[];
  const subs=ev.filter(e=>/substitution/i.test((e.type||{}).text||'')).map(e=>({s:side(e),m:tcMin(e.clock)}));
  ev.forEach(e=>{const t=(e.type||{}).text||'',m=tcMin(e.clock),s=side(e),who=((e.participants||[])[0]||{}).athlete;const n=who?who.displayName:'';
    if(e.scoringPlay){const before=h-a;s==='h'?h++:a++;const after=h-a;
      const kind=after===0?'equalised':before===0?'went ahead':Math.abs(after)<Math.abs(before)?'pulled one back':'extended the lead';
      const fresh=subs.find(x=>x.s===s&&m-x.m>=0&&m-x.m<=12);
      c.push({m,w:(after===0||before===0?4:2)+m/60+(fresh?.5:0),title:`${name(s)} ${kind} (${h}–${a})`,text:`${n?n+' scored. ':''}${fresh?`It came ${m-fresh.m} minutes after a substitution.`:''}`})}
    else if(/red card/i.test(t))c.push({m,w:6,title:`${name(s)} down to ten`,text:`${n?n+' was sent off. ':''}The rest of the match was played with a numbers disadvantage.`})});
  for(let i=1;i<6;i++){const sw=(bh[i]-ba[i])-(bh[i-1]-ba[i-1]);if(Math.abs(sw)>=4){const s=sw>0?'h':'a';
    c.push({m:i*15+1,w:1+Math.abs(sw)/4,title:`Momentum swung to ${name(s)}`,text:`Their shot and corner pressure jumped in minutes ${TC_BIN[i]}.`})}}
  return c.sort((x,y)=>y.w-x.w).slice(0,3).sort((x,y)=>x.m-y.m)}
function tcReport(d){
  const hc=((d.header||{}).competitions||[])[0]||{};const cs=hc.competitors||[];
  const H=dhSide(cs.find(c=>c.homeAway==='home')||cs[0]),A=dhSide(cs.find(c=>c.homeAway==='away')||cs[1]);
  const st=(hc.status||{}).type||{};
  const sh=tcStats(d,H.id),sa=tcStats(d,A.id);
  if(st.state==='pre'||sh.possessionPct==null)return'<div class="card empty">The tactical report appears once the match has started and the source publishes statistics.</div>';
  const rf=id=>((d.rosters||[]).find(r=>String((r.team||{}).id)===String(id))||{}).formation;
  const shh=tcShots(d,H.name),sha=tcShots(d,A.name),bh=tcBins(shh),ba=tcBins(sha),mx=Math.max(1,...bh,...ba);
  const bHome=tcBuild(sh),bAway=tcBuild(sa),pH=tcPress(sh,sa),pA=tcPress(sa,sh);
  const threat=s=>`${s.totalShots||0} shots, ${s.shotsOnTarget||0} on target${s.totalShots?` (${Math.round((s.shotsOnTarget||0)/s.totalShots*100)}%)`:''}, ${s.wonCorners||0} corner${s.wonCorners===1?'':'s'}, ${s.totalCrosses||0} cross${s.totalCrosses===1?'':'es'}.`;
  const more=sum(bh)>sum(ba)?H:sum(ba)>sum(bh)?A:null;const ball=sh.possessionPct>sa.possessionPct?H:A;
  const lead=+H.score>+A.score?H:+A.score>+H.score?A:null;
  const summary=`${st.state==='in'?'So far, ':''}${ball.name} had more of the ball${more?`${more===ball?' and':', but'} ${more.name} created more shot and corner pressure`:', with chances evenly shared'}. ${lead?`${lead.name} ${st.state==='in'?'lead':'won'} ${Math.max(H.score,A.score)}–${Math.min(H.score,A.score)}.`:`It ${st.state==='in'?'is':'finished'} ${H.score}–${A.score}.`}`;
  const col=(T,s,b,p)=>`<div class="card pad"><div class="blk-h">${dhLogo(T.logo,T.name,22)} ${esc(T.name)}</div>
    <div class="tc-k">Shape</div><p>${esc(tcShape(rf(T.id)))}</p>
    <div class="tc-k">Build-up · <b>${esc(b.label)}</b></div><p>${esc(b.text)}</p>
    <div class="tc-k">Pressing · <b>${tcPressLabel(p)}</b></div><p>${p!=null?`${p.toFixed(1)} tackles, interceptions and fouls for every 10% of opponent possession.`:'–'}</p>
    <div class="tc-k">Threat</div><p>${esc(threat(s))}</p></div>`;
  const tp=tcTurning(d,H,A,bh,ba);
  return `<div class="card pad tc-sum"><div class="blk-h">Tactical report ${DERIVED}<span>rule-based · from ESPN match data</span></div><p>${esc(summary)}</p></div>
    <div class="dh-2col tc-cols">${col(H,sh,bHome,pH)}${col(A,sa,bAway,pA)}</div>
    <div class="card pad"><div class="blk-h">Momentum <span>shots and corners per 15 minutes</span></div><div class="tc-mom">${TC_BIN.map((l,i)=>`<div class="tc-bin" title="${l}: ${esc(H.name)} ${bh[i]}, ${esc(A.name)} ${ba[i]}"><div class="tc-up"><i style="height:${bh[i]/mx*100}%"></i></div><div class="tc-dn"><i style="height:${ba[i]/mx*100}%"></i></div><span class="mono">${l}</span></div>`).join('')}</div><div class="faint" style="font-size:12px">Above the line: ${esc(H.name)} · below: ${esc(A.name)}</div></div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Turning points</div>${tp.length?tp.map(x=>`<div class="tc-tp"><span class="mono">${x.m}'</span><div><b>${esc(x.title)}</b><div class="muted">${esc(x.text)}</div></div></div>`).join(''):'<div class="faint">No decisive swings: no goals, red cards or sharp momentum changes.</div>'}</div>
    <p class="faint" style="font-size:12px">Pressing intensity is a proxy from defensive actions; the source has no tracking data.</p>`;
}
const tcLoad=(league,id)=>dhAsync([['summary',{sport:'soccer',league,id}]],d=>dhBad(d)?dhErr(d):tcReport(d),dhSkel(6));

/* Live Data match page: Match centre | Tactical report */
const _tcDMatch=vDMatch;
vDMatch=function(p){const [sport,league,id,view]=dhParts(p);const lg=dhLeague(sport,league);
  if(sport!=='soccer'||!lg||lg.src!=='espn'||!DH_ID.test(id||''))return _tcDMatch(p);
  const bar=`<div class="tabs dh-tabs"><a class="tab${view!=='tactics'?' on':''}" href="${lk('dmatch',sport,league,id)}">Match centre</a><a class="tab${view==='tactics'?' on':''}" href="${lk('dmatch',sport,league,id,'tactics')}">Tactical report</a></div>`;
  if(view!=='tactics')return `<div class="dh" style="padding-bottom:0">${bar}</div>`+_tcDMatch(p);
  return `<div class="dh"><div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,league)}">${esc(lg.name)}</a> › Tactical report</div>${bar}${tcLoad(league,id)}</div>`};

/* original match page: find the same fixture on ESPN, then report on it */
function matchTactics(m){
  const league=LL_COMP[m.comp];
  if(!league||!isFinite(m.ko))return notice('Tactical reports are available for football matches in the five big leagues and European cups.');
  const days=uniq([llUtcDay(m.ko),llUtcDay(m.ko-864e5)]);
  return dhAsync(days.map(d=>['scoreboard',{sport:'soccer',league,dates:d}]),(...sbs)=>{
    const hit=llFindEvent(m,sbs.filter(x=>!dhBad(x)).flatMap(x=>x.events||[]));
    return hit?tcLoad(league,hit.e.id):'<div class="card empty">This fixture was not found on the live source, so there is no data to analyse.</div>'},dhSkel(5));
}
