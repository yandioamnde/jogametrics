/* =====================================================================
   Scores that refresh by themselves, while the tab is visible
   1. Live Data Hub blocks (scoreboards, match pages) are re-fetched in place:
      every 30 s while a game is on or about to start, every 5 min otherwise,
      never for a past day on which everything has finished.
   2. The built-in football fixtures (front page, dashboard, match pages) pick
      up the live score and minute from ESPN, then the final result.
   3. Other sports (TheSportsDB) are polled every 2 min while one of them is live.
   Nothing is redrawn over something the visitor is typing or watching.
   ===================================================================== */
const AR={every:30e3,slow:300e3,busy:false,tsAt:Date.now(),syncAt:Date.now()};
const AR_ROUTES_SHOWN=['frontpage','editorial','home','matches','match','comp','team','live'];

/* [{state:'pre'|'in'|'post', at}] for every game in a scoreboard or match summary */
function arGames(d){
  if(!d)return[];
  const comps=d.header?(d.header.competitions||[]):(d.events||[]).flatMap(ev=>ev.groupings&&ev.groupings.length?ev.groupings.flatMap(g=>g.competitions||[]):(ev.competitions&&ev.competitions.length?ev.competitions:[ev]));
  return comps.map(c=>({state:(((c.status||{}).type)||{}).state||'',at:Date.parse(c.date)}));
}
/* how long a block may stay on screen before it is fetched again; 0 = it can no longer change */
function arEvery(loaders,vals,now){
  if(vals.some(v=>!v||v.__err))return AR.every;
  const games=vals.flatMap(arGames);
  if(games.some(g=>g.state==='in'||(g.state==='pre'&&g.at<now+10*60e3&&g.at>now-6*36e5)))return AR.every;
  if(games.some(g=>g.state==='pre'))return AR.slow;
  const today=dhYmd(now-864e5);
  const closed=loaders.every(([r,p])=>r==='summary'?games.length&&games.every(g=>g.state==='post'&&g.at<now-6*36e5):p.dates&&p.dates<today);
  return closed?0:AR.slow;
}
/* true while redrawing `el` would throw away something the visitor is doing */
function arInUse(el){
  if(!el)return false;
  const a=document.activeElement;
  if(a&&el.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return true;
  if([...el.querySelectorAll('textarea,input:not([type]),input[type="text"],input[type="search"]')].some(i=>i.value!==i.defaultValue))return true;
  return[...el.querySelectorAll('video')].some(v=>!v.paused)||!!el.querySelector('iframe');
}

async function arBlock(id,b,now){
  const el=document.getElementById(id);if(!el){DH.live.delete(id);return}
  const wait=arEvery(b.loaders,b.vals,now);
  if(b.busy||!wait||now-b.at<wait-2000||arInUse(el))return;
  b.busy=true;
  try{
    const res=await Promise.allSettled(b.loaders.map(([r,p])=>dhGet(r,p,true)));
    b.at=Date.now();
    /* a failed fetch keeps what is already shown */
    const vals=res.map((x,i)=>x.status==='fulfilled'?x.value:b.vals[i]);
    const now_=document.getElementById(id);if(!now_||arInUse(now_))return;
    b.vals=vals;
    DH.stale=true;let html;try{html=dhSafe(()=>b.renderFn(...vals))}finally{DH.stale=false}
    if(dhPlain(html)!==b.html){b.html=dhPlain(html);now_.innerHTML=html}
  }finally{b.busy=false}
}

/* built-in football fixtures that should be in play now (or are being followed) */
function arPlaying(now){
  return MATCHES.filter(m=>m.src==='fx'&&LL_COMP[m.comp]&&isFinite(m.ko)&&(m.st==='live'||(m.st==='ns'&&m.ko<=now+60e3&&m.ko>now-6*36e5)));
}
/* copy one ESPN event onto a fixture; true if anything visible changed */
function arApply(m,hit){
  const c=(hit.e.competitions||[])[0]||{};const type=((c.status||hit.e.status||{}).type)||{};
  const score=id=>{const x=(c.competitors||[]).find(x=>String((x.team||{}).id)===String(id));if(!x)return NaN;return +(x.score&&typeof x.score==='object'?x.score.displayValue:x.score)};
  const before=[m.st,m.hs,m.as,m.clockText,m.time].join('|');
  const hs=score(hit.hId),as=score(hit.aId),scored=isFinite(hs)&&isFinite(as);
  if(type.state==='in'&&scored){
    const first=m.st!=='live';
    m.st='live';m.hs=hs;m.as=as;m.clockText=String(type.shortDetail||'Live').slice(0,12);
    m.el=Math.min(120,parseInt((c.status||{}).displayClock,10)||m.el||0);m.time='';
    if(first)seedWP(m);
  }else if(type.state==='post'&&type.completed!==false&&scored){
    m.st='ft';m.hs=hs;m.as=as;m.clockText='';m.time='';m.synced=true;seedWP(m);
  }else if(type.state==='post'){ /* postponed or abandoned: no result */
    m.st='ns';m.hs=0;m.as=0;m.clockText='';m.time=String(type.shortDetail||'Postponed').slice(0,12);
  }
  return before!==[m.st,m.hs,m.as,m.clockText,m.time].join('|');
}
async function arFixtures(now){
  const list=arPlaying(now);if(!list.length)return false;
  const keys=new Set();list.forEach(m=>[llUtcDay(m.ko),llUtcDay(m.ko-864e5)].forEach(d=>keys.add(LL_COMP[m.comp]+'|'+d)));
  const ev={};
  await Promise.all([...keys].map(async k=>{const[league,dates]=k.split('|');try{const d=await dhGet('scoreboard',{sport:'soccer',league,dates},true);(ev[league]=ev[league]||[]).push(...(d.events||[]))}catch(e){}}));
  let changed=false;
  list.forEach(m=>{const hit=llFindEvent(m,ev[LL_COMP[m.comp]]||[]);if(hit&&arApply(m,hit))changed=true});
  return changed;
}
/* the whole page may be redrawn only where scores are shown and nothing is being typed */
function arCanRedraw(){
  const r=parseRoute().r;
  if(!AR_ROUTES_SHOWN.includes(r))return false;
  if(document.getElementById('shm'))return false; /* a dialog is open */
  return!arInUse(document.getElementById('view'));
}
function arRedraw(){DH.stale=true;try{render()}finally{DH.stale=false}}

async function arTick(){
  if(AR.busy||document.visibilityState==='hidden'||!/^https?:$/.test(location.protocol))return;
  AR.busy=true;
  try{
    const now=Date.now();
    if(now-AR.syncAt>AR.slow){AR.syncAt=now;llSyncResults().catch(()=>{})}
    if(await arFixtures(now))AR.dirty=true;
    if(AR.dirty&&arCanRedraw()){AR.dirty=false;arRedraw()}
    if(now-AR.tsAt>120e3&&MATCHES.some(m=>m.src==='ts'&&m.st==='live')&&arCanRedraw()){AR.tsAt=now;tsPoll()}
    await Promise.all([...DH.live].map(([id,b])=>arBlock(id,b,Date.now())));
  }catch(e){console.warn('[auto refresh]',e)}
  finally{AR.busy=false}
}
const _arClock=clock;
clock=function(m){return m.st==='live'&&m.clockText?m.clockText:_arClock(m)};
setInterval(arTick,AR.every);
setTimeout(arTick,2500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')arTick()});
