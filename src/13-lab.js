/* =====================================================================
   Benchmark lab (#benchmark): percentile radar against professionals
   Injury hub  (#injury):    body map, weekly load, acute:chronic ratio, prehab
   ===================================================================== */
const BM={mode:'soccer',name:'',nba:'',group:'FWD'};
const bmPer=(a,b)=>b?a/b:0;
const BM_GROUP={GK:'Goalkeepers',DEF:'Defenders',MID:'Midfielders',FWD:'Forwards'};
/* metric: [code, label, value(row), lowerIsBetter, drill] */
const BM_OUT=[['GOL','Goals per game',r=>bmPer(r.goals,r.apps),false,'Finishing circuit: 40 first-time shots from both sides, twice a week.'],
  ['AST','Assists per game',r=>bmPer(r.assists,r.apps),false,'Final-pass drill: cut-backs and through balls against a passive back line.'],
  ['APP','Matches played',r=>r.apps,false,'Build match availability: consistent training weeks before adding intensity.'],
  ['DIS','Discipline',r=>bmPer(r.yc,r.apps),true,'1v1 defending: stay on your feet, delay, and tackle only when set.'],
  ['FIT','Availability (injury days)',r=>r.injDays,true,'Prehab twice a week: FIFA 11+ and the exercises in the Injury hub.']];
const BM_GK=[['CS','Clean sheets per game',r=>bmPer(r.cs,r.apps),false,'Box command and set-piece positioning with your back line.'],
  ['CON','Goals conceded per game',r=>bmPer(r.ga,r.apps),true,'Reaction saves and angle play: 3 short high-quality blocks a week.'],BM_OUT[2],BM_OUT[3],BM_OUT[4]];
const BM_NBA=[['PTS','Points',r=>r.avgPoints,false,'Form shooting: 200 makes from five spots, track the percentage.'],['REB','Rebounds',r=>r.avgRebounds,false,'Box-out and second-jump drill.'],
  ['AST','Assists',r=>r.avgAssists,false,'Pick-and-roll reads against a help defender.'],['STL','Steals',r=>r.avgSteals,false,'Defensive slides and passing-lane anticipation.'],['BLK','Blocks',r=>r.avgBlocks,false,'Verticality and timing off two feet.'],['FG%','Field goal %',r=>r.fieldGoalPct,false,'Shot selection: chart attempts and cut the worst zone.']];
let _bmPool=null;
function bmFootball(){if(_bmPool)return _bmPool;const limit=Date.parse('2024-07-01');
  /* one complete season for everyone, so percentiles compare like with like */
  return _bmPool=RP.map(p=>{const L=pseasons(p).find(g=>g.s==='24/25');if(!String(p.n||'').trim()||!L||L.apps<8)return null;const injDays=sum((p.d.inj||[]).filter(r=>Date.parse(r[2])>limit),r=>r[4]||0);
    return{name:p.n,team:p.tk,id:p.id,group:POSG[p.pos]||'MID',season:L.s,apps:L.apps,goals:L.g,assists:L.a,yc:L.yc+L.rc*3,cs:L.cs,ga:L.ga,injDays}}).filter(Boolean)}
const bmPct=(pool,m,v)=>{if(!pool.length)return 0;const better=pool.filter(r=>{const x=m[2](r);return isFinite(x)&&(m[3]?x>=v:x<=v)}).length;return Math.round(better/pool.length*100)};
const bmProfile=(pool,metrics,row)=>metrics.map(m=>bmPct(pool,m,m[2](row)||0));
function bmReport(title,sub,row,pool,metrics,self,note){
  const pc=bmProfile(pool,metrics,row);const order=metrics.map((m,i)=>({m,v:pc[i]})).sort((a,b)=>b.v-a.v);
  const dist=r=>{const o=bmProfile(pool,metrics,r);return Math.sqrt(sum(o,(v,i)=>(v-pc[i])**2))};
  const close=pool.filter(r=>r.id!==self).map(r=>({r,d:dist(r)})).sort((a,b)=>a.d-b.d).slice(0,3);
  return `<div class="dh-2col bm"><div class="card pad" style="text-align:center"><div class="blk-h">${esc(title)} <span>${esc(sub)}</span></div>${radar(metrics.map((m,i)=>[m[0],m[1],pc[i]]),'var(--accent)',300)}<div class="faint" style="font-size:12px">${esc(note)}</div></div>
    <div><div class="card pad"><div class="blk-h">Percentiles</div>${metrics.map((m,i)=>`<div class="bm-row"><span>${esc(m[1])}</span><span class="mono">${+(m[2](row)||0).toFixed(2)}</span><div class="sc-meter"><i style="width:${pc[i]}%"></i></div><b class="mono">${pc[i]}</b></div>`).join('')}</div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Strengths</div>${order.slice(0,3).map(x=>`<div class="bm-li"><b class="pos">${x.v}</b> ${esc(x.m[1])}</div>`).join('')}
      <div class="blk-h" style="margin-top:12px">Train next</div>${order.slice(-2).reverse().map(x=>`<div class="bm-li"><b class="neg">${x.v}</b> <span><b>${esc(x.m[1])}</b><br><span class="muted">${esc(x.m[4])}</span></span></div>`).join('')}</div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Closest statistical profiles</div>${close.map(c=>`<a class="rk-row" href="${c.r.href||lk('player',c.r.id)}" style="grid-template-columns:1fr auto"><span><b>${esc(c.r.name)}</b> <span class="faint">${esc(c.r.team)}</span></span><span class="mono faint">${Math.max(0,Math.round(100-c.d/Math.sqrt(metrics.length)))}% similar</span></a>`).join('')}<div class="faint" style="font-size:11px">Similarity of shape across these metrics only. It is not a judgement of ability or playing style on video.</div></div></div></div>`}
function bmBody(){
  if(BM.mode==='soccer'){const all=bmFootball();const p=all.find(r=>fold(r.name)===fold(BM.name))||all.find(r=>r.name==='Lamine Yamal')||all[0];if(!p)return'<div class="card empty">No players available.</div>';
    const pool=all.filter(r=>r.group===p.group);return bmReport(p.name,`${p.team} · ${fmtSeason(p.season)}`,p,pool,p.group==='GK'?BM_GK:BM_OUT,p.id,`Against ${pool.length} ${BM_GROUP[p.group].toLowerCase()} in the embedded Transfermarkt set (8+ matches).`)}
  if(BM.mode==='me'){const me=SC.me;if(!me||me.apps===''||!me.apps)return'<div class="card empty">Add "matches last season" to <a href="#cv">your player CV</a> first. Football only.</div>';
    const pool=bmFootball().filter(r=>r.group===BM.group);const row={apps:+me.apps,goals:+me.goals||0,assists:+me.assists||0,yc:+me.yc||0,injDays:+me.injDays||0,cs:0,ga:0};
    if(BM.group==='GK')return'<div class="card empty">Goalkeeper self-comparison needs clean sheets and goals conceded, which the CV does not collect yet.</div>';
    return bmReport(me.name,'your self-reported numbers',row,pool,BM_OUT,null,`Against professional ${BM_GROUP[BM.group].toLowerCase()}. Amateur and pro competition differ, so read the shape, not the level.`)}
  return dhAsync([['athletestats',{sport:'basketball',league:'nba',limit:'300',sort:'offensive.avgPoints:desc'}]],d=>{if(dhBad(d))return dhErr(d);
    const pool=sdRows(d).filter(r=>(r.st.gamesPlayed||0)>=5).map(r=>Object.assign({id:r.id,name:r.name,team:r.team,href:lk('dplayer','basketball','nba',r.id)},r.st));
    const p=pool.find(r=>fold(r.name)===fold(BM.nba))||pool[0];if(!p)return'<div class="card empty">No NBA data yet.</div>';
    return `<datalist id="bmnames">${pool.map(r=>`<option value="${esc(r.name)}">`).join('')}</datalist>`+bmReport(p.name,`${p.team} · 2026-27 per game`,p,pool,BM_NBA,p.id,`Against ${pool.length} NBA players with 5+ games, live from ESPN.`)},dhSkel(6))}
function vBenchmark(){
  const list=BM.mode==='soccer'?bmFootball().map(r=>`<option value="${esc(r.name)}">`).join(''):'';
  const pick=BM.mode==='me'?`<label>Compare with <select data-bm="group">${Object.entries(BM_GROUP).filter(g=>g[0]!=='GK').map(([k,l])=>`<option value="${k}" ${BM.group===k?'selected':''}>${l}</option>`).join('')}</select></label>`
    :`<label>Player <input data-bm="${BM.mode==='soccer'?'name':'nba'}" list="bmnames" value="${esc(BM.mode==='soccer'?BM.name:BM.nba)}" placeholder="Type a name" maxlength="60"></label>${BM.mode==='soccer'?`<datalist id="bmnames">${list}</datalist>`:''}`;
  return scPage('benchmark','Benchmark lab','Percentiles against professionals, with strengths, training priorities and similar profiles.',
    `<div class="card pad sc-filters"><div class="seg">${[['soccer','Football pros'],['nba','NBA pros'],['me','My CV vs pros']].map(([k,l])=>`<button class="${BM.mode===k?'on':''}" data-bmode="${k}">${l}</button>`).join('')}</div>${pick}</div><div id="bmbody">${bmBody()}</div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bmode]');if(b){BM.mode=b.dataset.bmode;render()}});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.bm){BM[t.dataset.bm]=t.value;const b=document.getElementById('bmbody');if(b)b.innerHTML=bmBody()}});

/* ---------------- injury and workload ---------------- */
const IN_KEY='jm.load.v1';
const IN=(function(){const d={weeks:[],injuries:[],sore:{},area:'hamstring'};try{const s=JSON.parse(localStorage.getItem(IN_KEY)||'null');if(s){d.weeks=Array.isArray(s.weeks)?s.weeks:[];d.injuries=Array.isArray(s.injuries)?s.injuries:[];d.sore=s.sore||{}}}catch(e){}return d})();
const inSave=()=>{try{localStorage.setItem(IN_KEY,JSON.stringify({weeks:IN.weeks,injuries:IN.injuries,sore:IN.sore}))}catch(e){}};
const IN_AREA={head:['Head and neck',['Any head knock with symptoms: stop and see a doctor the same day','Deep neck flexor holds 3×20 s','Return to contact only after medical clearance']],
  shoulder:['Shoulder',['Band external rotations 3×15','Prone Y-T-W raises 2×10','Scapular push-ups 3×10']],
  core:['Back and core',['Front and side planks 3×30 s','Dead bug 3×8 each side','Bird dog 3×8 each side']],
  groin:['Hip and groin',['Copenhagen adductor plank 2×6–10','Side-lying hip abduction 2×12','Lateral lunges 2×8']],
  hamstring:['Hamstring and thigh',['Nordic hamstring curl 2–3×5, add slowly','Single-leg Romanian deadlift 3×8','Progressive sprint strides at 60–80%']],
  knee:['Knee',['Single-leg squat to box 3×8','Jump and stick landings, knees over toes 3×6','Split squats 3×8']],
  calf:['Calf and shin',['Straight and bent-knee calf raises 3×15','Tibialis raises 2×20','Low pogo hops 3×20']],
  ankle:['Ankle and foot',['Single-leg balance 3×30 s, eyes closed when easy','Band eversion 3×15','Hop and hold in four directions 2×5']]};
const inWeek=d=>{const x=new Date(d+'T12:00:00Z');if(isNaN(x))return'';x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));return x.toISOString().slice(0,10)};
function inRatio(){if(!IN.weeks.length)return null;const by={};IN.weeks.forEach(w=>by[w.w]=(by[w.w]||0)+w.min*w.rpe);
  const keys=Object.keys(by).sort();const last=keys[keys.length-1];const four=[0,1,2,3].map(i=>{const d=new Date(last+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-7*i);return d.toISOString().slice(0,10)});
  if(four.some(k=>by[k]==null))return{need:4-four.filter(k=>by[k]!=null).length,by,keys};
  const chronic=avg(four,k=>by[k]);return{ratio:chronic?by[last]/chronic:0,acute:by[last],chronic,by,keys}}
function inFlag(){const r=inRatio();if(!r||r.ratio==null)return'';return r.ratio>1.5?'high':r.ratio>1.3?'caution':r.ratio<.8?'low':'typical'}
const IN_MSG={high:'Sharp spike: this week is far above your recent average. Cut volume and avoid maximal sprints for a few days.',caution:'Rising quickly: hold the load steady next week.',typical:'In line with your recent training.',low:'Well below your recent average: rebuild gradually before a heavy match block.'};
function inBody(){const hit=(k,shape)=>`<g class="in-z${IN.area===k?' on':''}${(IN.sore[k]||0)>=3?' sore':''}" data-area="${k}" role="button" tabindex="0" aria-label="${IN_AREA[k][0]}">${shape}</g>`;
  const e=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
  return `<svg class="in-body" viewBox="0 0 200 420">${hit('head',e(100,40,26,30))}${hit('shoulder',e(60,95,24,17)+e(140,95,24,17))}${hit('core',e(100,140,34,48))}${hit('groin',e(100,205,40,20))}${hit('hamstring',e(78,262,18,36)+e(122,262,18,36))}${hit('knee',e(78,312,15,15)+e(122,312,15,15))}${hit('calf',e(78,355,13,26)+e(122,355,13,26))}${hit('ankle',e(76,397,14,11)+e(124,397,14,11))}</svg>`}
function vInjury(){const r=inRatio(),flag=inFlag(),A=IN_AREA[IN.area]||IN_AREA.hamstring;const inj=IN.injuries.filter(i=>i.area===IN.area);
  const mx=r?Math.max(1,...r.keys.slice(-8).map(k=>r.by[k])):1;
  return scPage('injury','Injury and workload hub','Log training load and soreness, spot sudden spikes, and pick prehab work. Stored only in this browser.',
  `<div class="note">Training guidance, not medical advice. The acute:chronic ratio is a rough monitoring signal whose power to predict injuries is disputed in sports science. Pain, swelling or a head knock need a qualified clinician.</div>
  <div class="dh-2col in-cols"><div><div class="card pad"><div class="blk-h">Weekly load <span>minutes × effort (1–10)</span></div>
      <form data-in-form="week" class="sc-filters" style="padding:0"><label>Any day in the week <input type="date" name="d" required></label><label>Minutes <input type="number" name="min" min="0" max="3000" required></label><label>Effort <input type="number" name="rpe" min="1" max="10" required></label><button class="btn pri sm" type="submit">Add</button></form>
      ${r&&r.ratio!=null?`<div class="in-ratio ${flag}"><b class="mono">${r.ratio.toFixed(2)}</b><div><b>Acute:chronic ratio · ${flag}</b><div class="muted">${IN_MSG[flag]}</div></div></div>`:`<div class="faint" style="margin:10px 0">${r?`Log ${r.need} more of the last four weeks to get a ratio.`:'Log four consecutive weeks to get a ratio.'}</div>`}
      ${r?`<div class="in-bars">${r.keys.slice(-8).map(k=>`<div title="Week of ${esc(k)}: ${r.by[k]}"><i style="height:${r.by[k]/mx*100}%"></i><span class="mono">${esc(k.slice(5))}</span></div>`).join('')}</div><button class="btn sm" data-in="clear">Clear load log</button>`:''}</div></div>
    <div class="card pad"><div class="blk-h">Body map <span>tap an area</span></div>${inBody()}
      <h3>${A[0]}</h3><label class="inl">Soreness today <select data-in-sore>${[0,1,2,3,4,5].map(n=>`<option ${(IN.sore[IN.area]||0)===n?'selected':''}>${n}</option>`).join('')}</select></label>
      <div class="blk-h" style="margin-top:12px">Prehab</div><ul class="dh-prot">${A[1].map(x=>`<li>${x}</li>`).join('')}</ul>
      <div class="faint" style="font-size:12px">Warm up first with a structured routine such as FIFA 11+. Stop if an exercise causes pain.</div>
      <div class="blk-h" style="margin-top:12px">Past injuries here</div>${inj.map(i=>`<div class="bm-li"><span class="mono">${esc(i.date)}</span> ${esc(i.note)}</div>`).join('')||'<div class="faint">None logged.</div>'}
      <form data-in-form="injury" class="sc-filters" style="padding:0;margin-top:8px"><label>Date <input type="date" name="date" required></label><label>Note <input name="note" maxlength="80" required></label><button class="btn sm" type="submit">Log injury</button></form></div></div>`)}
const inPick=t=>{const z=t&&t.closest&&t.closest('[data-area]');if(z&&IN_AREA[z.dataset.area]){IN.area=z.dataset.area;render();return true}return false};
document.addEventListener('click',e=>{if(inPick(e.target))return;const b=e.target.closest&&e.target.closest('[data-in="clear"]');if(b&&window.confirm('Clear the whole load log?')){IN.weeks=[];inSave();render()}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&inPick(e.target))e.preventDefault()});
document.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('[data-in-sore]')){IN.sore[IN.area]=+e.target.value;inSave();render()}});
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-in-form]');if(!f)return;e.preventDefault();const d=Object.fromEntries(new FormData(f));
  if(f.dataset.inForm==='week'){const w=inWeek(d.d),min=+d.min,rpe=+d.rpe;if(!w||!(min>=0&&min<=3000)||!(rpe>=1&&rpe<=10))return;IN.weeks=IN.weeks.filter(x=>x.w!==w);IN.weeks.push({w,min,rpe})}
  else IN.injuries.unshift({area:IN.area,date:String(d.date).slice(0,10),note:String(d.note).slice(0,80)});
  inSave();render()});
