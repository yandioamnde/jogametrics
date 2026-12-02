/* =====================================================================
   Benchmark lab (#benchmark): percentile radar against professionals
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
  const dist=r=>{const o=bmProfile(pool,metrics,r);return Math.sqrt(o.reduce((t,v,i)=>t+(v-pc[i])**2,0))};
  const close=pool.filter(r=>r.id!==self).map(r=>({r,d:dist(r)})).sort((a,b)=>a.d-b.d).slice(0,3);
  return `<div class="dh-2col bm"><div class="card pad" style="text-align:center"><div class="blk-h">${esc(title)} <span>${esc(sub)}</span></div>${radar(metrics.map((m,i)=>[m[0],m[1],pc[i]]),'var(--accent)',300)}<div class="faint" style="font-size:12px">${esc(note)}</div></div>
    <div><div class="card pad"><div class="blk-h">Percentiles</div>${metrics.map((m,i)=>`<div class="bm-row"><span>${esc(m[1])}</span><span class="mono">${+(m[2](row)||0).toFixed(2)}</span><div class="sc-meter"><i style="width:${pc[i]}%"></i></div><b class="mono">${pc[i]}</b></div>`).join('')}</div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Strengths</div>${order.slice(0,3).map(x=>`<div class="bm-li"><b class="pos">${x.v}</b> ${esc(x.m[1])}</div>`).join('')}
      <div class="blk-h" style="margin-top:12px">Train next</div>${order.slice(-2).reverse().map(x=>`<div class="bm-li"><b class="neg">${x.v}</b> <span><b>${esc(x.m[1])}</b><br><span class="muted">${esc(x.m[4])}</span></span></div>`).join('')}</div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Closest statistical profiles</div>${close.map(c=>`<a class="rk-row" href="${c.r.href||lk('player',c.r.id)}" style="grid-template-columns:1fr auto"><span><b>${esc(c.r.name)}</b> <span class="faint">${esc(c.r.team)}</span></span><span class="mono faint">${Math.max(0,Math.round(100-c.d/Math.sqrt(metrics.length)))}% similar</span></a>`).join('')}<div class="faint" style="font-size:11px">Similarity of shape across these metrics only. It is not a judgement of ability or playing style on video.</div></div></div></div>`}
function bmBody(){
  if(BM.mode==='soccer'){const all=bmFootball();const p=all.find(r=>fold(r.name)===fold(BM.name))||all.find(r=>r.name==='Lamine Yamal')||all[0];if(!p)return'<div class="card empty">No players available.</div>';
    const pool=all.filter(r=>r.group===p.group);return bmReport(p.name,`${p.team} · ${fmtSeason(p.season)}`,p,pool,p.group==='GK'?BM_GK:BM_OUT,p.id,`Against ${pool.length} ${BM_GROUP[p.group].toLowerCase()} in the embedded Transfermarkt set (8+ matches).`)}
  if(BM.mode==='me'){const rec=scById('me'),me=rec&&Object.assign({name:rec.name},rec.stats);if(!me||!me.apps)return'<div class="card empty">Add "matches last season" to <a href="#cv">your player CV</a> first. Football only.</div>';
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

