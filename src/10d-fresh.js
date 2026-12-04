/* =====================================================================
   Fresh 2026-27 dashboard blocks + flexible coach market
   - Best performers / Player of the season: ESPN league leaders (goals & assists)
     for the top five leagues, current season. Falls back to the embedded dataset.
   - Coach market: every tracked club scored from real recent form (football,
     embedded results) or live league records (NBA, NHL via ESPN), with varied
     statuses, filters, sorting and search.
   ===================================================================== */
const FR_LGS=['eng.1','esp.1','ita.1','ger.1','fra.1'];
/* one row per player per competition (league leaders lists: top 50 by goals and by assists) */
function frLeaders(ds,lgs){lgs=lgs||FR_LGS;
  const by=new Map();
  ds.forEach((d,i)=>{if(dhBad(d))return;const lg=lgs[i];
    (d.stats||[]).forEach(cat=>(cat.leaders||[]).forEach(L=>{const a=L.athlete||{};if(!a.id||!DH_ID.test(a.id))return;
      const sd=String(L.shortDisplayValue||'');const num=re=>{const m=sd.match(re);return m?+m[1]:null};
      const m=num(/M:\s*(\d+)/),g=num(/G:\s*(\d+)/),as=num(/A:\s*(\d+)/);
      const key=a.id+'|'+lg;const cur=by.get(key)||{id:a.id,name:a.displayName||'',club:(a.team&&a.team.displayName)||'',logo:a.team&&a.team.logos&&a.team.logos[0]&&a.team.logos[0].href,lg,m:0,g:0,a:0};
      if(m!=null)cur.m=Math.max(cur.m,m);if(g!=null)cur.g=Math.max(cur.g,g);if(as!=null)cur.a=Math.max(cur.a,as);
      if(/goal/i.test(cat.name)&&g==null)cur.g=Math.max(cur.g,+L.value||0);
      if(/assist/i.test(cat.name)&&as==null)cur.a=Math.max(cur.a,+L.value||0);
      by.set(key,cur)}))});
  return [...by.values()].map(p=>Object.assign(p,{ga:p.g+p.a,s:Math.round(clamp(5+((p.g+.75*p.a)/Math.max(p.m,1))*2.2+Math.min(p.g+p.a,25)*.05,5,9.9)*10)/10}));
}
function frAvatar(p,size){const rp=typeof llMatchRP==='function'?llMatchRP({displayName:p.name},p.club):null;
  return rp?playerAvatar(rp,size):dhPic(`https://a.espncdn.com/i/headshots/soccer/players/full/${p.id}.png`,p.name,size,'',{s:'soccer',c:p.club})}
function frHref(p){const rp=typeof llMatchRP==='function'?llMatchRP({displayName:p.name},p.club):null;return rp?lk('player',rp.id):lk('dplayer','soccer',p.lg,p.id)}
const frLgName=id=>(dhLeague('soccer',id)||{}).name||id;
const frNote=()=>`2026-27 season · live · top five leagues · as of ${esc(dhDay(Date.now()))}`;

const _frPerfOld=perfBlock,_frPotyOld=potyBlock;
perfBlock=function(){
  return dhAsync(FR_LGS.map(l=>['leaders',{sport:'soccer',league:l}]),(...ds)=>{
    const ps=frLeaders(ds).sort((a,b)=>b.ga-a.ga||b.s-a.s).slice(0,6);
    if(!ps.length)return _frPerfOld();
    return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3>Best performers ${DERIVED}</h3><span class="faint" style="font-size:12px">${frNote()} · goals + assists</span></div><div class="perf">${ps.map(p=>`<a class="perf-c" href="${frHref(p)}">${frAvatar(p,38)}<span style="min-width:0;flex:1"><b>${esc(p.name)}</b><br><span class="faint" style="font-size:12px">${esc(p.club)} · ${p.g} G · ${p.a} A · ${p.m} apps</span></span><span class="perf-s">${p.s.toFixed(1)}</span></a>`).join('')}</div></section>`;
  },`<section class="card pad">${dhSkel(3)}</section>`);
};
potyBlock=function(){
  return dhAsync(FR_LGS.map(l=>['leaders',{sport:'soccer',league:l}]),(...ds)=>{
    const ps=frLeaders(ds).filter(p=>p.m>=6).sort((a,b)=>b.s-a.s||b.ga-a.ga).slice(0,3);
    if(!ps.length)return _frPotyOld();
    return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3>Player of the season: top 3 ${DERIVED}</h3><span class="faint" style="font-size:12px">${frNote()} · score from goals and assists per game</span></div><div class="poty">${ps.map((p,i)=>{const gw=p.ga?Math.round(p.g/p.ga*100):0;
      return `<a class="poty-c" href="${frHref(p)}"><div class="poty-n">#${i+1}</div><div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">${frAvatar(p,44)}<div style="min-width:0"><b>${esc(p.name)}</b><div class="faint" style="font-size:12px">${esc(p.club)} · ${esc(frLgName(p.lg))}</div></div></div><div class="mono" style="font-size:22px;font-weight:700;margin:2px 0;color:var(--accent)">${p.s.toFixed(1)}</div>
        <div class="fr-bar" title="${p.g} goals, ${p.a} assists"><i style="width:${gw}%"></i><b style="width:${100-gw}%"></b></div><div class="faint" style="font-size:11px;margin-top:4px">${p.g} G · ${p.a} A · ${p.m} apps · ${(p.ga/Math.max(p.m,1)).toFixed(2)} G+A per game</div></a>`}).join('')}</div></section>`;
  },`<section class="card pad">${dhSkel(3)}</section>`);
};

/* ---------------- Live page status card ----------------
   Replaces the older card, whose "Sportmonks" box needed a proxy on the visitor's own computer;
   the Content-Security-Policy blocks that connection, so its Connect button could never work. */
proxyCard=function(){
  const ts=TS.on?esc(TS.err||TS.status||'Checking for live updates…'):`Off. Other sports show the games saved ${esc(fmtBuilt())}.`;
  return`<div class="card" style="padding:12px 14px;margin-bottom:12px">
    <div style="font-size:12px;margin-bottom:10px" class="muted"><strong style="font-size:13px;color:var(--ink)">Football schedule</strong> · ${FX?`${FX.fx.length.toLocaleString()} games across ${FX.comps.length||Object.keys(FX.comps).length} competitions, saved ${esc(fmtBuilt())}. Live scores and results are filled in as games are played. <a href="#fixtures">See all fixtures</a>`:'missing from this page'}</div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:10px">
    <strong style="font-size:13px">Other sports · TheSportsDB</strong><span class="faint" style="font-size:12px">free, up to 3 games per sport per day</span>
    <button class="btn sm${TS.on?'':' pri'}" data-act="tsdb" style="margin-left:auto">${TS.on?'Stop live refresh':'Live refresh'}</button></div>
    <div class="muted" style="font-size:12px;margin-top:6px">${ts}</div></div>`};
if(PX.on){PX.on=false;proxyStop()}

/* ---------------- coach market ---------------- */
const CM_ST={hot:{l:'Hot seat',c:'var(--neg)'},watch:{l:'Under scrutiny',c:'var(--amber)'},stable:{l:'Stable',c:'var(--ink-3)'},extend:{l:'Extension talks',c:'var(--pos)'}};
const cmPick=(arr,seed)=>arr[hash(seed)%arr.length];
function cmStatus(ppg){return ppg<1.0?'hot':ppg<1.5?'watch':ppg<2.2?'stable':'extend'}
function cmCopy(r){const c=r.coach,t=r.team,rec=r.rec;
  if(!c){const U={hot:[`Pressure mounts in the ${t} dugout`,`${t} board weighs options after ${rec}`,`Hot seat at ${t} after a ${rec}`],
      watch:[`${t} bench under scrutiny`,`${t} wobble: ${rec}`,`Questions at ${t} as results stall`],
      stable:[`${t} staff keep things on course`,`Steady going for ${t}: ${rec}`,`No alarm at ${t} despite the noise`],
      extend:[`${t} set to reward their head coach`,`Contract talks expected at ${t} after a ${rec}`,`${t} want to tie down their bench boss`]};
    return cmPick(U[r.st],'cm'+t+r.st)}
  const T={hot:[`Pressure mounts on ${c} at ${t}`,`${t} board weighs options after ${rec}`,`Hot seat: time running short for ${c}`],
    watch:[`Mixed run puts ${c} under scrutiny`,`${t} wobble: ${rec}`,`Questions for ${c} as ${t} stall`],
    stable:[`${c} keeps ${t} on course`,`Steady going for ${t}: ${rec}`,`No alarm at ${t} despite the noise`],
    extend:[`${t} open talks to extend ${c}`,`${c} rewarded with contract talks after ${rec}`,`${t} want to tie down ${c}`]};
  return cmPick(T[r.st],'cm'+t+r.st)}
function cmScore(r){const until=+String(r.until||'').slice(0,4)||0;const exp=until&&until<=2027?6:0;
  if(r.st==='extend')return{lab:'Extension chance',v:Math.round(clamp(38+r.ppg*14+exp,40,92))};
  if(r.st==='stable')return{lab:'Dismissal risk',v:Math.round(clamp(24-r.ppg*6+exp/2,3,18))};
  return{lab:'Dismissal risk',v:Math.round(clamp(70-r.ppg*24+(r.ga-r.gf)*1.2+exp,8,82))}}
function cmSoccer(){
  return Object.values(TI).filter(t=>t.type==='club'&&t.rank&&t.rank<=70).map(t=>{const f=lastOf(t.name,6);if(f.length<4)return null;
    const o=f.map(m=>outcome({h:m.h,a:m.a,hs:m.hs,as:m.as},t.name));const w=o.filter(x=>x==='W').length,d=o.filter(x=>x==='D').length,l=o.filter(x=>x==='L').length;
    const gf=sum(f,m=>m.h===t.name?m.hs:m.as),ga=sum(f,m=>m.h===t.name?m.as:m.hs),ppg=(w*3+d)/f.length;const co=typeof coachOf==='function'?coachOf(t.name):null;
    const r={sport:'soccer',team:t.name,coach:co&&co.name,img:co&&co.img,until:co&&co.until,verified:co&&co.verified,since:co&&co.since,form:o.slice().reverse(),w,d,l,gf,ga,ppg,rec:`${w}W ${d}D ${l}L in six`,href:co?lk('coach',t.name):lk('team',t.name),crest:crest(t.name,22),unit:'pts/game'};
    r.st=cmStatus(ppg);r.sc=cmScore(r);r.title=cmCopy(r);return r}).filter(Boolean)}
function cmLeague(sport,league,std){
  const rows=[];const walk=n=>{if(!n)return;(n.standings&&n.standings.entries||[]).forEach(e=>rows.push(e));(n.children||[]).forEach(walk)};walk(std);
  const coaches=(typeof COACH_LIST!=='undefined'?COACH_LIST:[]).filter(c=>c.sport===sport);
  return rows.map(e=>{const m={};(e.stats||[]).forEach(s=>m[s.name]=s);const t=e.team||{};const w=+(m.wins||{}).value||0,l=+(m.losses||{}).value||0,ot=+(m.otLosses||{}).value||0;const gp=w+l+ot;if(gp<5)return null;
    const pct=w/gp;const ppg=pct*3;const co=coaches.find(c=>llSim(c.team,t.displayName)>=0.5);
    const r={sport,team:t.displayName,coach:co&&co.name,img:co&&co.img,until:co&&co.until,verified:co&&co.verified,since:co&&co.since,form:null,w,d:ot,l,gf:+(m.pointsFor||{}).value||0,ga:+(m.pointsAgainst||{}).value||0,ppg,
      rec:`${w}-${l}${ot?'-'+ot:''} record`,href:lk('dteam',sport,league,t.id||'0'),crest:dhLogo(t.logos&&t.logos[0]&&t.logos[0].href,t.displayName,22),unit:'win %',pctTxt:Math.round(pct*100)+'%'};
    r.gf=r.ga=0;r.st=cmStatus(ppg);r.sc=cmScore(r);r.title=cmCopy(r);return r}).filter(Boolean)}
function cmCard(r){const S=CM_ST[r.st];const sc=r.sc;
  return `<article class="card cm-card" data-name="${esc(fold(r.team+' '+(r.coach||'')))}">
    <div class="cm-top"><span class="cm-st" style="--c:${S.c}">${S.l}</span><span class="faint" style="font-size:11px">${sportIcon(r.sport,13)} ${esc(SPORTS[r.sport]||'')}</span></div>
    <a class="cm-who" href="${r.href}">${r.coach?dhPic(r.img,r.coach,46,'',{s:r.sport}):dhPic('','?',46)}<span style="min-width:0"><b>${esc(r.coach||'Head coach')}</b><span class="faint">${r.crest} ${esc(r.team)}</span></span></a>
    <h3>${esc(r.title)}</h3>
    <div class="cm-stats">${r.form?`<span class="cm-form">${r.form.map(pill).join('')}</span>`:`<span class="mono">${esc(r.rec)}</span>`}<span class="mono">${r.pctTxt||r.ppg.toFixed(2)+' ppg'}</span>${r.form?`<span class="mono faint">${r.gf}–${r.ga}</span>`:''}${r.until?`<span class="faint">contract ${esc(String(r.until))}</span>`:''}${r.since?`<span class="faint">since ${esc(dhDay(r.since))}</span>`:''}${r.verified?`<span class="cm-ok" title="Current head coach checked on ${esc(r.verified)}">✓ Checked</span>`:''}</div>
    <div class="cm-prob"><span>${sc.lab} <span class="faint">(demo)</span></span><b class="mono">${sc.v}%</b><div class="cm-bar"><i style="width:${sc.v}%;background:${S.c}"></i></div></div>
  </article>`}
function coachMarket(sp){
  const f=UI.cm||(UI.cm={status:'all',sort:'risk'});
  const render2=rows=>{
    const counts={};rows.forEach(r=>counts[r.st]=(counts[r.st]||0)+1);
    let list=rows.filter(r=>f.status==='all'||r.st===f.status);
    const ord={risk:(a,b)=>(b.st==='extend'?-1:b.sc.v)-(a.st==='extend'?-1:a.sc.v),best:(a,b)=>b.ppg-a.ppg,worst:(a,b)=>a.ppg-b.ppg,name:(a,b)=>String(a.coach||a.team).localeCompare(b.coach||b.team)};
    list.sort(ord[f.sort]||ord.risk);
    return `<div class="card pad cm-bar-top"><div class="chips">${[['all','All',rows.length],...Object.entries(CM_ST).map(([k,v])=>[k,v.l,counts[k]||0])].map(([k,l,n])=>`<button class="chip${f.status===k?' on':''}" data-cmst="${k}">${esc(l)} <span class="faint">${n}</span></button>`).join('')}</div>
      <div class="toolbar"><label class="inl">Sort <select id="cmsort">${[['risk','Highest risk'],['worst','Worst form'],['best','Best form'],['name','Name']].map(([v,l])=>`<option value="${v}" ${f.sort===v?'selected':''}>${l}</option>`).join('')}</select></label><input class="dh-filter" style="max-width:260px;margin:0" data-dh-filter=".cm-card" placeholder="Search coach or club…" aria-label="Search coach or club"></div></div>
      ${notice('Statuses come from real recent form'+(sp==='basketball'||sp==='hockey'?' (live league records)':' (last six results)')+'. Risk and extension percentages are <b>demo estimates</b>, not reporting or betting odds.')}
      <div class="cm-grid">${list.map(cmCard).join('')||'<div class="card empty">No coaches match this filter.</div>'}</div>`};
  if(sp==='basketball'||sp==='hockey'){const lg=sp==='basketball'?'nba':'nhl';
    return dhAsync([['standings',{sport:sp,league:lg}]],d=>dhBad(d)?dhErr(d):render2(cmLeague(sp,lg,d)),dhSkel(6))}
  if(sp==='tennis'||sp==='volleyball'){const cs=(typeof COACH_LIST!=='undefined'?COACH_LIST:[]).filter(c=>c.sport===sp);
    return `${notice(`${esc(SPORTS[sp])} has no league table to judge coaches by, so these are listed without a status.`)}<div class="cm-grid">${cs.map(c=>`<article class="card cm-card"><a class="cm-who" href="${lk('coach',c.team)}">${dhPic(c.img,c.name,46,'',{s:sp})}<span><b>${esc(c.name)}</b><span class="faint">${esc(c.team)} · ${esc(c.nat||'')}</span></span></a><div class="cm-stats"><span class="faint">since ${esc(String(c.since||'').slice(0,4))}</span>${c.until?`<span class="faint">contract ${esc(String(c.until))}</span>`:''}</div></article>`).join('')||'<div class="card empty">No coaches tracked.</div>'}</div>`}
  if(sp==='all')return dhAsync([['standings',{sport:'basketball',league:'nba'}],['standings',{sport:'hockey',league:'nhl'}]],(b,h)=>render2([...cmSoccer(),...(dhBad(b)?[]:cmLeague('basketball','nba',b)),...(dhBad(h)?[]:cmLeague('hockey','nhl',h))]),dhSkel(6));
  return render2(cmSoccer());
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cmst]');if(!b)return;(UI.cm||(UI.cm={sort:'risk'})).status=b.dataset.cmst;render()});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='cmsort'){(UI.cm||(UI.cm={status:'all'})).sort=e.target.value;render()}});

/* ---------------- highlighted transfers: only the chosen sport ----------------
   Football: transfer records. Basketball / hockey: live transactions
   (NBA, WNBA, NHL). Tennis and volleyball have no transfer market, so the block says so. */
const TX_LGS={basketball:['nba','wnba'],hockey:['nhl']};
const txDay=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString([],{day:'numeric',month:'short',year:'2-digit'})};
function txKind(s){s=String(s);return /trad|acquir/i.test(s)?['Trade',4]:/re-?signed|signed|agreed/i.test(s)?['Signing',3]:/fired|hired|named|appointed|stepped down|promoted/i.test(s)?['Staff',3]
  :/waived|released|placed .*waivers/i.test(s)?['Release',2]:/injur/i.test(s)?['Injury list',1]:/recall|assign|loan|activated|reinstated/i.test(s)?['Roster move',0]:['Move',1]}
function txSoccer(n){return NEWS.filter(x=>x.kind==='transfer'&&x.fee>=15e6&&x.sport==='soccer').sort((a,b)=>b.ts-a.ts).slice(0,n).map(x=>{const p=PLI[x.pl[0]];
  return{sport:'soccer',ts:x.ts,href:lk('news',x.id),who:p?p.n:'',path:`${crest(x.from,14)} ${esc(x.from)} → ${crest(x.to,14)} ${esc(x.to)}`,right:`<span class="mono" style="font-weight:700">${fmtEur(x.fee)}</span>`}})}
function txLive(sport,ds,lgs){const out=[];
  ds.forEach((d,i)=>{if(dhBad(d))return;(d.transactions||[]).forEach(t=>{const k=txKind(t.description);const tm=t.team||{};const lg=dhLeague(sport,lgs[i]);
    out.push({sport,ts:Date.parse(t.date),pri:k[1],href:tm.id&&DH_ID.test(tm.id)?lk('dteam',sport,lgs[i],tm.id):'#data',who:tm.displayName||'',
      path:`${esc(t.description||'')}`,logo:tm.logos&&tm.logos[0]&&tm.logos[0].href,lg:lg?lg.name:'',right:`<span class="tx-k tx-${k[0].toLowerCase().replace(/\s+/g,'-')}">${k[0]}</span>`})})});
  /* highlights: newest notable moves first, routine call-ups only if needed */
  return out.sort((a,b)=>(b.pri>=2)-(a.pri>=2)||b.ts-a.ts)}
function txRow(r){return `<a class="tr-row hl tx-row" href="${r.href}"><span class="mono faint tx-d">${esc(txDay(r.ts))}</span><span style="min-width:0">
  <div class="who">${r.logo?dhLogo(r.logo,r.who,16)+' ':''}${esc(r.who)}${state.sport==='all'?` <span class="faint" style="font-size:11px">${sportIcon(r.sport,12)}</span>`:''}</div><div class="path">${r.path}</div></span>${r.right}</a>`}
function txWrap(title,src,body){return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3 style="display:flex;align-items:center;gap:8px">${title}</h3><a href="#news" class="faint" style="font-size:12px">All news</a></div>${body}<div class="faint" style="font-size:11px;margin-top:8px">${src}</div></section>`}
const _txOld=transfersBlock;
transfersBlock=function(){const sp=state.sport;
  if(sp==='tennis'||sp==='volleyball')return txWrap(`${sportIcon(sp,16)} Highlighted transfers`,'',`<div class="faint" style="padding:10px 2px">${sp==='tennis'?'Tennis players are independent — there is no transfer market to track.':'No public transfer feed covers volleyball, so nothing is shown rather than guesses.'}</div>`);
  if(sp==='soccer'){const rs=txSoccer(6);return txWrap(`${sportIcon('soccer',16)} Highlighted transfers ${REAL}`,'',rs.length?rs.map(txRow).join(''):'<div class="faint">No transfer records.</div>')}
  const lgs=sp==='all'?null:TX_LGS[sp];
  if(sp==='all'){const loaders=[['transactions',{sport:'basketball',league:'nba'}],['transactions',{sport:'hockey',league:'nhl'}]];
    return dhAsync(loaders,(b,h)=>{const rs=[...txSoccer(4),...txLive('basketball',[b],['nba']).filter(r=>r.pri>=2).slice(0,2),...txLive('hockey',[h],['nhl']).filter(r=>r.pri>=2).slice(0,2)].sort((x,y)=>y.ts-x.ts);
      return txWrap('Highlighted transfers','Football transfers and live NBA and NHL transactions.',rs.map(txRow).join(''))},`<section class="card pad">${dhSkel(4)}</section>`)}
  if(!lgs)return _txOld();
  return dhAsync(lgs.map(l=>['transactions',{sport:sp,league:l}]),(...ds)=>{const rs=txLive(sp,ds,lgs).slice(0,7);
    return txWrap(`${sportIcon(sp,16)} Highlighted ${esc(SPORTS[sp])} moves`,`Live transactions · ${lgs.map(l=>esc((dhLeague(sp,l)||{}).name||l)).join(' & ')} · signings, trades, releases and staff changes.`,
      rs.length?rs.map(txRow).join(''):ds.every(dhBad)?dhErr(ds[0]):'<div class="faint">No recent transactions.</div>')},`<section class="card pad">${dhSkel(4)}</section>`);
};


/* ---------------- one source for every football stat line ----------------
   Competition "Leaders" tabs, player pages and the Ratings player table now read the same
   live 2026-27 ESPN leaders as the dashboard, so the numbers agree everywhere. */
const LIVE_COMPS=['eng.1','esp.1','ita.1','ger.1','fra.1','uefa.champions','uefa.europa'];
const frScoreTxt=v=>v.toFixed(1);
function frTop(lab,rows,f,fmt){return `<div class="card pad"><div class="blk-h">${lab}<span>2026-27</span></div>${rows.slice().sort((a,b)=>f(b)-f(a)||a.m-b.m).slice(0,8).map((r,i)=>`<a class="rk-row" href="${frHref(r)}"><span class="mono faint">${i+1}</span>${frAvatar(r,24)}<span style="min-width:0"><b>${esc(r.name)}</b><br><span class="faint" style="font-size:12px">${esc(r.club)} · ${r.m} apps</span></span><span class="hide-s"></span><span class="mono" style="font-weight:700">${(fmt||String)(f(r))}</span></a>`).join('')}</div>`}
function liveCompLeaders(compId){const lg=LL_COMP[compId];
  return dhAsync([['leaders',{sport:'soccer',league:lg}]],d=>{
    if(dhBad(d))return dhErr(d);
    const rows=frLeaders([d],[lg]);
    if(!rows.length)return notice('Player leaders for this competition are not published yet.');
    return `<div class="cgrid">${frTop('Top scorers',rows,r=>r.g)}${frTop('Top assists',rows,r=>r.a)}${frTop('Best rated (derived)',rows.filter(r=>r.m>=3),r=>r.s,frScoreTxt)}</div>`+
      notice(`Live 2026-27 figures (top 50 scorers and assist providers), as of ${esc(dhDay(Date.now()))}. The same source feeds the dashboard and player pages.`);
  },dhSkel(6));
}
function livePlayerSeason(p){
  return dhAsync(LIVE_COMPS.map(l=>['leaders',{sport:'soccer',league:l}]),(...ds)=>{
    const rows=[];ds.forEach((d,i)=>{if(dhBad(d))return;frLeaders([d],[LIVE_COMPS[i]]).forEach(r=>{const rp=llMatchRP({displayName:r.name},r.club);if((rp&&rp.id===p.id)||phSame(r.name,p.n))rows.push(r)})});
    if(!rows.length)return `<div class="card pad live-season"><div class="blk-h">2026-27 season <span>live</span></div><div class="faint" style="font-size:13px">Not yet among the top-50 scorers or assist providers in the top five leagues or European cups this season. The season table below is the 2025-26 snapshot.</div></div>`;
    const T=rows.reduce((t,r)=>({m:t.m+r.m,g:t.g+r.g,a:t.a+r.a}),{m:0,g:0,a:0});
    return `<div class="card pad live-season"><div class="blk-h">2026-27 season <span>live · as of ${esc(dhDay(Date.now()))}</span></div>
      <div class="facts">${[['Apps',T.m],['Goals',T.g],['Assists',T.a],['G+A / game',(T.m?((T.g+T.a)/T.m).toFixed(2):'–')]].map(([l,v])=>`<div class="fact"><div class="l">${l}</div><div class="v">${v}</div></div>`).join('')}</div>
      <table class="ptbl" style="margin-top:8px"><thead><tr><th>Competition</th><th class="r">Apps</th><th class="r">G</th><th class="r">A</th></tr></thead><tbody>${rows.map(r=>`<tr style="cursor:default"><td>${esc(frLgName(r.lg))}</td><td class="r mono">${r.m}</td><td class="r mono">${r.g}</td><td class="r mono">${r.a}</td></tr>`).join('')}</tbody></table></div>`;
  },`<div class="card pad">${dhSkel(2)}</div>`);
}
const _frVPlayer=vPlayer;
vPlayer=function(id){const h=_frVPlayer(id);const p=typeof PLI!=='undefined'&&PLI[+id];if(!p||(p.sport&&p.sport!=='soccer'))return h;
  const blk=livePlayerSeason(p);const i=h.indexOf('<div class="tabbody');return i>=0?h.slice(0,i)+blk+h.slice(i):h+blk};
const _frRatingsPlayers=ratingsPlayers;
ratingsPlayers=function(){const sp=state.sport;if(sp!=='all'&&sp!=='soccer')return _frRatingsPlayers();
  const mode=curTab('rpm','top');
  return dhAsync(FR_LGS.map(l=>['leaders',{sport:'soccer',league:l}]),(...ds)=>{
    let l=frLeaders(ds).filter(r=>r.m>=4).map(r=>{const rp=llMatchRP({displayName:r.name},r.club);const f=rp?plFan(rp).v:Math.round(clamp(r.s/2+(rnd('lf'+r.id)()-.5)*.9,1,5)*10)/10;return{r,s:r.s,f,gap:f-r.s/2}});
    if(!l.length)return _frRatingsPlayers();
    l=mode==='over'?l.sort((a,b)=>b.gap-a.gap):mode==='under'?l.sort((a,b)=>a.gap-b.gap):l.sort((a,b)=>b.s-a.s);
    return `${tabs('rpm',[['top','Top scores'],['over','Overrated by fans'],['under','Underrated by fans']],'top')}${notice('Scores come from live 2026-27 goals and assists per game (top five leagues), the same figures as the dashboard and player pages. Fan ratings are demo values.')}<div class="card" style="overflow:hidden"><div class="tblw"><table class="ptbl"><thead><tr><th>#</th><th>Player</th><th class="r hide-s">Apps</th><th class="r">G</th><th class="r">A</th><th class="r">Score ${DERIVED}</th><th class="r">Fans ${DEMO}</th><th class="r">Gap</th></tr></thead><tbody>${l.slice(0,50).map((x,i)=>`<tr data-go="${esc(frHref(x.r))}"><td class="mono faint">${i+1}</td><td><div class="pn">${esc(x.r.name)}</div><div class="pt">${esc(x.r.club)}</div></td><td class="r mono hide-s">${x.r.m}</td><td class="r mono">${x.r.g}</td><td class="r mono">${x.r.a}</td><td class="r mono">${x.s.toFixed(1)}</td><td class="r mono">${x.f.toFixed(1)} ★</td><td class="r mono ${x.gap>=0?'pos':'neg'}">${sgn(x.gap,1)}</td></tr>`).join('')}</tbody></table></div></div>`;
  },dhSkel(6));
};
