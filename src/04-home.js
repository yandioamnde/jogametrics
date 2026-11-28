/* =====================================================================
   views: home, matches, competitions
   ===================================================================== */
function notFound(what,back='#home'){return `<div class="card empty" style="padding:48px 20px"><h2 style="margin-bottom:6px">404 · ${esc(what)} not found</h2><p class="muted">That ID is not in the data on this page. It may be from an older schedule.</p><p><a class="btn pri" href="${back}" style="text-decoration:none;display:inline-block">Back</a></p></div>`}
const probBar=(p,m)=>`<div class="pbar" role="img" aria-label="Win probability"><div class="h" style="flex-basis:${p.h*100}%">${p.h>.12?pct(p.h):''}</div>${p.d>.001?`<div class="d" style="flex-basis:${p.d*100}%">${p.d>.12?pct(p.d):''}</div>`:''}<div class="a" style="flex-basis:${p.a*100}%">${p.a>.12?pct(p.a):''}</div></div><div class="plab"><span>${esc(m.h)}</span>${p.d>.001?'<span>Draw</span>':''}<span>${esc(m.a)}</span></div>`;
/* ---- featured carousel ---- */
function featured(){const now=Date.now();const pool=MATCHES.filter(m=>m.ko&&inSport(m.sport));
  const up=pool.filter(m=>(m.st==='ns'||m.st==='live')&&m.ko>now-3e6&&m.ko<now+14*DAY).sort((a,b)=>hype(b)-hype(a));
  const past=pool.filter(m=>m.st==='ft'&&m.ko>now-7*DAY).sort((a,b)=>(hype(b)+drama(b)*3)-(hype(a)+drama(a)*3));
  const out=[...up.slice(0,3),...past.slice(0,2)];
  for(const m of [...up.slice(3),...past.slice(2)]){if(out.length>=5)break;out.push(m)}
  if(out.length<5)for(const m of pool.filter(m=>!out.includes(m)&&m.st==='ft').sort((a,b)=>b.ko-a.ko)){if(out.length>=5)break;out.push(m)}
  return out.slice(0,5)}
function slideHtml(m){const done=m.st==='ft',p=done?pre(m):winProb(m);
  return `<div class="slide"><a href="${lk('match',m.id)}" class="sl-poster" aria-label="Open match">${poster(m)}</a><div class="sl-info">
   <div class="faint" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;font-weight:600">${done?'Big result':isLive(m)?'Live now':'Main match · '+rel(m.ko)}</div>
   <h3 class="sl-t"><a href="${lk('match',m.id)}">${esc(m.h)} <span class="faint">${done?m.hs+'–'+m.as:'v'}</span> ${esc(m.a)}</a></h3>
   <div class="muted" style="font-size:13px">${sportDot(m.sport)}${esc(m.lg||SPORTS[m.sport])}${m.round?' · '+esc(m.round):''}<br>${esc(fmtDT(m.ko))}${m.venue?' · '+esc(m.venue):''}</div>
   <div style="margin:10px 0 2px;font-size:12px" class="faint">${done?'Pre-match model':'Win probability'} · Elo ${ti(m.h).elo||'–'} v ${ti(m.a).elo||'–'}</div>${probBar(p,m)}
   <div style="margin-top:12px">${done?oddsCompact(m):predBox(m)}</div></div></div>`}
function carouselHtml(){const f=featured();if(!f.length)return '<div class="card empty">No featured events for this sport right now.</div>';const i=clamp(UI.car,0,f.length-1);
  return `<div class="card car" id="car"><div class="car-h"><b>Matches of the day</b><span class="faint" style="font-size:12px">${i+1} of ${f.length}</span><span class="car-nav"><button class="icon-btn" data-sh="car" data-v="${(i-1+f.length)%f.length}" aria-label="Previous">‹</button><button class="icon-btn" data-sh="car" data-v="${(i+1)%f.length}" aria-label="Next">›</button></span></div>${slideHtml(f[i])}<div class="dots">${f.map((_,k)=>`<button class="${k===i?'on':''}" data-sh="car" data-v="${k}" aria-label="Slide ${k+1}"></button>`).join('')}</div></div>`}
/* ---- home blocks ---- */
function transfersBlock(){const t=NEWS.filter(n=>n.kind==='transfer'&&n.fee>=15e6).slice(0,6);
  return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3>Highlighted transfers ${REAL}</h3><a href="#news" class="faint" style="font-size:12px">All news</a></div>${t.length?t.map(n=>{const p=PLI[n.pl[0]];return`<a class="tr-row hl" href="${lk('news',n.id)}"><span class="mono faint" style="font-size:12px;width:62px">${esc(fmtDate(n.ts))}</span><span style="min-width:0"><div class="who">${esc(p.n)}</div><div class="path">${crest(n.from,14)} ${esc(n.from)} → ${crest(n.to,14)} ${esc(n.to)}</div></span><span class="mono" style="font-weight:700">${fmtEur(n.fee)}</span></a>`}).join(''):'<div class="faint">No transfer records.</div>'}<div class="faint" style="font-size:11px;margin-top:8px">Transfermarkt records from the open salimt/football-datasets dump.</div></section>`}
function perfBlock(){const ps=RP.map(p=>({p,L:plLatest(p)})).filter(x=>x.L&&x.L.apps>=8).map(x=>({...x,pts:isGK(x.p)?x.L.cs*2:x.L.g+x.L.a})).sort((a,b)=>b.pts-a.pts).slice(0,6);
  return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3>Best performers ${DERIVED}</h3><span class="faint" style="font-size:12px">${ps[0]?'season '+esc(fmtSeason(ps[0].L.s)):''} · goals + assists (clean sheets for keepers)</span></div><div class="perf">${ps.map(({p,L})=>`<a class="perf-c" href="${lk('player',p.id)}">${playerAvatar(p,38)}<span style="min-width:0;flex:1"><b>${esc(p.n)}</b><br><span class="faint" style="font-size:12px">${esc(p.tk)} · ${isGK(p)?L.cs+' CS':L.g+' G · '+L.a+' A'}</span></span><span class="perf-s">${plScore(p).toFixed(1)}</span></a>`).join('')}</div></section>`}
function rankBlock(){const tp=curTab('rank','club');const list=Object.values(TI).filter(t=>t.type===tp&&t.rank).sort((a,b)=>a.rank-b.rank).slice(0,10);
  return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3>Rankings ${DERIVED}</h3>${tabs('rank',[['club','Clubs'],['national','National teams']],'club')}</div>${list.map(t=>`<a class="rk-row" href="${lk('team',t.name)}"><span class="mono faint">${t.rank}</span>${crest(t.name,22)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(t.name)}</b></span><span class="hide-s">${lastOf(t.name,5).reverse().map(r=>pill(outcome({h:r.h,a:r.a,hs:r.hs,as:r.as},t.name))).join('')}</span><span class="mono" style="font-weight:600">${t.elo}</span></a>`).join('')}<div class="faint" style="font-size:11px;margin-top:8px">Fieldglass Elo from ${RES.length.toLocaleString()} results since 2022-23. It is not the UEFA coefficient or FIFA ranking.</div></section>`}
function potyBlock(){const c=RP.map(p=>({p,L:plLatest(p)})).filter(x=>x.L&&x.L.apps>=12&&!isGK(x.p)).map(x=>({...x,s:plScore(x.p)})).sort((a,b)=>b.s-a.s).slice(0,3);
  return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3>Player of the season: top 3 ${DERIVED}</h3><span class="faint" style="font-size:12px">score from goals, assists and value; line shows market value</span></div><div class="poty">${c.map((x,i)=>`<a class="poty-c" href="${lk('player',x.p.id)}"><div class="poty-n">#${i+1}</div><div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">${playerAvatar(x.p,44)}<div style="min-width:0"><b>${esc(x.p.n)}</b><div class="faint" style="font-size:12px">${esc(x.p.tk)}</div></div></div><div class="mono" style="font-size:22px;font-weight:700;margin:2px 0;color:var(--accent)">${x.s.toFixed(1)}</div>${spark(x.p.hist.slice(-24),160,34,'var(--accent)')}<div class="faint" style="font-size:11px;margin-top:2px">${x.L.g} G · ${x.L.a} A · ${fm(x.p.val)}</div></a>`).join('')}</div></section>`}
function dayList(){const off={yest:-1,today:0,tom:1}[UI.hd]||0,a=dayStart(off),b=a+DAY;
  let ms=MATCHES.filter(m=>m.ko&&m.ko>=a&&m.ko<b&&inSport(m.sport));let note='';
  if(!ms.length){ms=MATCHES.filter(m=>m.ko&&m.ko>=b&&m.st==='ns'&&inSport(m.sport)).sort((a,b)=>a.ko-b.ko).slice(0,12);note=ms.length?'Nothing on this day. Next games:':''}
  return (note?`<div class="note">${note}</div>`:'')+(ms.length?groupedMatches(ms.slice(0,120),{day:!!note}):'<div class="card empty">No games for this sport on this day.</div>')}
function vHome(){
  return `<div class="home"><aside class="hm-left"><div class="sec-h" style="margin-top:0"><h3>Games · Nov 2026</h3><div class="seg" role="group">${[['yest','Yesterday'],['today','Today'],['tom','Tomorrow']].map(([v,l])=>`<button class="${UI.hd===v?'on':''}" data-sh="hd" data-v="${v}">${l}</button>`).join('')}</div></div><div id="daylist">${dayList()}</div><a class="btn" href="#matches" style="display:block;text-align:center;text-decoration:none;margin-top:6px">All matches &amp; filters</a></aside>
   <div class="hm-main">${carouselHtml()}${transfersBlock()}${perfBlock()}${rankBlock()}${potyBlock()}</div></div>
   <section class="card pad about"><h3>About Jogametrics</h3><p class="muted" style="margin:6px 0 10px">Multi-sport analytics platform covering Football, Basketball, Tennis, Ice Hockey, and Volleyball for the 2026–27 season: live schedules, active horizontal line-ups, player &amp; coach databases, transfer intelligence, tactical problem-solvers, community forum, and match diary. Real embedded datasets are separated cleanly from <span class="demo-tag">Demo</span> and <span class="drv-tag">Derived</span> estimates.</p><div class="credits-bar"><span class="faint" style="text-transform:uppercase;letter-spacing:.08em;font-size:11px;font-weight:700">Created by</span><b>Iskander Burkutov</b><span>·</span><b>Adilet Muratbekov</b><span>·</span><b>Asanali Ktanov</b><span>·</span><b>Sarsenbayev Tair</b></div></section>`}
/* ---- rich top trending wire with league badges, crests, live count & Nov 2026 telemetry ---- */
function trendItems(){const now=Date.now(),out=[];
  const liveN=MATCHES.filter(isLive).length;
  const up=MATCHES.filter(m=>m.ko&&(m.st==='ns'||m.st==='live')&&m.ko>now-3e6&&m.ko<now+14*DAY).sort((a,b)=>hype(b)-hype(a)).slice(0,2);
  up.forEach(m=>{const p=winProb(m);out.push({tag:isLive(m)?'LIVE':'UPCOMING',comp:matchComp(m),h:m.h,a:m.a,text:`${m.h} v ${m.a}`,meta:`${isLive(m)?clock(m):rel(m.ko)} · ${pct(p.h)}/${pct(p.a)}`,href:lk('match',m.id),live:isLive(m)})});
  const rs=MATCHES.filter(m=>m.st==='ft'&&m.ko>now-10*DAY&&m.src==='fx').sort((a,b)=>drama(b)-drama(a))[0];
  if(rs)out.push({tag:'THRILLER',comp:matchComp(rs),h:rs.h,a:rs.a,text:`${rs.h} ${rs.hs}–${rs.as} ${rs.a}`,meta:`Index ${drama(rs)}`,href:lk('match',rs.id)});
  const nba=byId('ms_b1');if(nba)out.push({tag:'NBA',comp:'nba',h:nba.h,a:nba.a,text:`${cut(nba.h,12)} v ${cut(nba.a,12)}`,meta:rel(nba.ko),href:lk('match',nba.id)});
  const nhl=byId('ms_h1');if(nhl)out.push({tag:'NHL',comp:'nhl',h:nhl.h,a:nhl.a,text:`${cut(nhl.h,12)} v ${cut(nhl.a,12)}`,meta:rel(nhl.ko),href:lk('match',nhl.id)});
  const inj=NEWS.find(n=>n.kind==='injury'&&n.inj&&n.inj.cur);if(inj)out.push({tag:'INJURY',comp:'epl',h:inj.tm[0]||'',text:cut(inj.title,34),meta:'Nov 2026',href:lk('news',inj.id)});
  return{liveN,items:out}}
const trendHtml=()=>{const t=trendItems();
  return `<div class="trend-in">
    <span class="trend-l">TRENDING</span>
    <span class="trend-dt mono">NOV 2026 · 26/27</span>
    ${t.liveN?`<a class="trend-live" href="#live">● ${t.liveN} LIVE</a>`:''}
    ${t.items.map(x=>`<a class="trend-item" href="${x.href}">${typeof compBadge==='function'?compBadge(x.comp,15):''}${x.h?crest(x.h,14):''}<b>${esc(x.tag)}</b><span>${esc(x.text)}</span><em class="mono">${esc(x.meta)}</em></a>`).join('')}
  </div>`};
/* ---- matches page ---- */
function mfRange(){const r=UI.mf.range||'today';const now=dayStart(0);if(r==='all')return[0,1e15];if(r==='date'&&UI.mf.date){const d=Date.parse(UI.mf.date+'T00:00:00');return[d,d+DAY]}
  return{yest:[now-DAY,now],today:[now,now+DAY],tom:[now+DAY,now+2*DAY],week:[now,now+7*DAY]}[r]||[now,now+DAY]}
function mfList(){const f=UI.mf,[a,b]=mfRange(),q=fold(f.q||'').trim();
  let ms=MATCHES.filter(m=>m.ko&&m.ko>=a&&m.ko<b&&(state.sport==='all'||m.sport===state.sport)&&(f.comp==='all'||matchComp(m)===f.comp)&&(!q||fold(m.h+' '+m.a).includes(q)));
  ms=ms.filter(m=>f.status==='all'||(f.status==='live'&&isLive(m))||(f.status==='up'&&isUp(m))||(f.status==='ft'&&m.st==='ft'));
  if(!ms.length)return `<div class="card empty">No matches for these filters. Try “All dates” or another competition.</div>`;
  const n=UI.mf.n||100;const shown=ms.sort((x,y)=>x.ko-y.ko).slice(0,n);
  return `<div class="faint" style="font-size:12px;margin:0 2px 8px">${ms.length} match${ms.length===1?'':'es'}</div>`+groupedMatches(shown,{day:true})+(ms.length>n?`<div class="btns" style="justify-content:center"><button class="btn" data-sh="mfmore">Show more (${ms.length-n} left)</button></div>`:'')}
function vMatches(){const f=UI.mf;const cl=(state.sport==='all'?Object.values(allComps()):compsOfSport(state.sport)).sort((a,b)=>a.name.localeCompare(b.name));
  return `${secH('Matches','Filter by sport, date, competition and status. Football results come from the embedded season schedule.')}
  <div class="card pad" style="margin-bottom:12px"><div class="toolbar"><div class="seg" role="group" aria-label="Date">${[['yest','Yesterday'],['today','Today'],['tom','Tomorrow'],['week','Next 7 days'],['all','All dates']].map(([v,l])=>`<button class="${(f.range||'today')===v?'on':''}" data-sh="mfr" data-v="${v}">${l}</button>`).join('')}</div>
   <label class="inl">Date <input type="date" id="mfdate" value="${esc(f.date||'')}"></label>
   <label class="inl">Competition <select id="mfcomp"><option value="all">All</option>${cl.map(c=>`<option value="${esc(c.id)}" ${f.comp===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
   <label class="inl">Status <select id="mfstat">${[['all','All'],['live','Live'],['up','Upcoming'],['ft','Finished']].map(([v,l])=>`<option value="${v}" ${f.status===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <input class="search" id="mfq" type="search" placeholder="Search a team" value="${esc(f.q||'')}" aria-label="Search matches by team"></div></div><div id="mflist">${mfList()}</div>`}
/* ---- competitions ---- */
function vComps(){const sports=Object.keys(SPORTS);
  return secH('Competitions · 2026–27','All tracked leagues and tours with official badges, standings, fixtures, and statistical leaders.')+
  `<div class="cgrid">${sports.map(s=>{const l=compsOfSport(s);return `<div class="card pad"><div class="blk-h">${sportDot(s)}${SPORTS[s]}<span>${l.length}</span></div>${l.length?l.map(c=>`<a class="cmp-row" href="${lk('comp',c.id)}"><span style="display:inline-flex;align-items:center;gap:9px">${typeof compBadge==='function'?compBadge(c.id,22):''}<span>${esc(c.name)}</span></span><span class="faint mono" style="font-size:11px">${esc(c.short||c.country||'')}</span></a>`).join(''):'<div class="faint" style="font-size:13px">No competitions in the data for this sport yet.</div>'}</div>`}).join('')}</div>`}
function groupsOf(id){const o={};fxMatches().filter(m=>m.comp===id).forEach(m=>{const g=String(m.round||'').split(' · ')[0];if(/^Group/.test(g)){o[m.h]=g;o[m.a]=g}});return o}
function compLeaders(id,season){const pc=PSCOMP[id];if(!pc)return null;const ps=season||(PS.seasons.find(s=>/^\d\d\/\d\d$/.test(s)&&RP.some(p=>(p.d.st||[]).some(r=>PS.seasons[r[0]]===s&&PS.comps[r[1]]===pc))));
  const rows=[];RP.forEach(p=>{let g=0,a=0,apps=0,cs=0;(p.d.st||[]).forEach(r=>{if(PS.seasons[r[0]]===ps&&PS.comps[r[1]]===pc){apps+=r[3];g+=r[4];a+=r[5];cs+=r[9]}});if(apps)rows.push({p,g,a,apps,cs})});
  return{season:ps,rows}}
function vComp(id){const c=allComps()[id];if(!c)return notFound('Competition','#comps');
  const seasons=compSeasons(id);const cur=UI.cs&&UI.cs[id]||(seasons.includes(FX&&FX.season)?FX.season:seasons[0]);const ms=matchesOfComp(id);const ts=ms.some(m=>m.src==='fx');
  const tl=c.ts?[['fixtures','Games'],['about','About']]:[['table','Table'],['fixtures','Fixtures'],['leaders','Leaders'],['bracket','Knockout'],['about','About']];const tab=curTab('comp'+id,tl[0][0]);
  const sub=SD.subs.comps.includes(id);
  let body='';
  if(tab==='table'){
    if(c.sport!=='soccer'&&typeof MS_TABLES!=='undefined'&&MS_TABLES[id]){
      const rows=MS_TABLES[id];const isB=c.sport==='basketball',isV=c.sport==='volleyball';
      body=`<div class="card" style="overflow:hidden"><div class="tblw"><table class="ptbl"><thead><tr><th>#</th><th>Team</th><th class="r">GP</th><th class="r">W</th><th class="r">L</th><th class="r">${isB?'PPG':isV?'Sets W':'GF'}</th><th class="r">${isB?'OPPG':isV?'Sets L':'GA'}</th><th class="r">${isB?'Win%':'Pts'}</th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-go="${esc(lk('team',r[0]))}"><td class="mono faint">${i+1}</td><td>${crest(r[0],20)} <b>${esc(r[0])}</b></td><td class="r mono">${r[1]}</td><td class="r mono">${r[2]}</td><td class="r mono">${r[3]}</td><td class="r mono">${r[4]}</td><td class="r mono">${r[5]}</td><td class="r mono" style="font-weight:700">${isB?Math.round(r[2]/r[1]*100)+'%':r[2]*2}</td></tr>`).join('')}</tbody></table></div></div><div class="faint" style="font-size:11px;margin-top:8px">${DEMO} Curated season standings for ${esc(c.name)}.</div>`;
    }else if(c.sport==='tennis'&&typeof MS_PLAYERS!=='undefined'){
      const tour=id==='wta-tour'?'WTA':'ATP';
      const pls=MS_PLAYERS.filter(p=>p.sport==='tennis'&&p.pos.startsWith(tour));
      body=`<div class="card" style="overflow:hidden"><div class="tblw"><table class="ptbl"><thead><tr><th>Rank</th><th>Player</th><th class="r">Wins</th><th class="r">Titles</th><th class="r">Win %</th><th class="r">Rating</th></tr></thead><tbody>${pls.map(p=>`<tr data-go="${esc(lk('player',p.id))}"><td class="mono faint">${esc(p.pos)}</td><td><span style="display:inline-flex;align-items:center;gap:8px">${p.img?`<span class="pav" style="width:28px;height:28px"><img class="ok" src="${esc(p.img)}" alt="${esc(p.n)}" referrerpolicy="no-referrer" onerror="this.remove()"></span>`:''}${crest(p.nat,16)} <b>${esc(p.n)}</b></span></td><td class="r mono">${p.s1}</td><td class="r mono">${p.s2}</td><td class="r mono">${p.s3}%</td><td class="r mono" style="font-weight:700">${(p.ovr/10).toFixed(1)}</td></tr>`).join('')}</tbody></table></div></div>`;
    }else{
      const rows=RES.filter(r=>r.comp===c.name&&r.season===cur);const grp=groupsOf(id);const gs=cur===(FX&&FX.season)?uniq(Object.values(grp)).sort():[];
      if(gs.length)body=gs.map(g=>`<div class="card" style="margin-bottom:12px;overflow:hidden"><div class="grp-h">${esc(g)}</div>${standTable(standings(rows.filter(r=>grp[r.h]===g)))}</div>`).join('');
      else body=`<div class="card" style="overflow:hidden">${standTable(standings(rows))}</div>`;
      body+=`<div class="faint" style="font-size:11px;margin-top:8px">Tables are computed from the results in this page. They use 3 points for a win and goal difference as the first tiebreaker.</div>`;
    }
  }
  if(tab==='fixtures'){const fm2=curTab('cf'+id,'up');
    if(ts&&cur===(FX&&FX.season)){let l=ms.filter(m=>fm2==='up'?m.st!=='ft':m.st==='ft').sort((a,b)=>fm2==='up'?a.ko-b.ko:b.ko-a.ko).slice(0,100);
      body=`<div class="seg" style="margin-bottom:10px">${[['up','Upcoming'],['res','Results']].map(([v,l2])=>`<button class="${fm2===v?'on':''}" data-sh="tab" data-k="cf${id}" data-v="${v}">${l2}</button>`).join('')}</div>`+(l.length?groupedMatches(l,{day:true}):'<div class="card empty">Nothing here.</div>')}
    else if(c.ts||c.sport!=='soccer')body=ms.length?groupedMatches(ms,{day:true}):'<div class="card empty">No games found.</div>';
    else{const rs=RES.filter(r=>r.comp===c.name&&r.season===cur).slice(0,120);body=`<div class="card pad">${rs.map(r=>resLine(r)).join('')||'<div class="faint">No results.</div>'}</div>`}}
  if(tab==='leaders'){
    if(c.sport!=='soccer'&&typeof MS_PLAYERS!=='undefined'){
      const euB=['Panathinaikos BC','Real Madrid Baloncesto','Olympiacos BC'];
      const pls=MS_PLAYERS.filter(p=>p.sport===c.sport&&(id==='nba'?!euB.includes(p.team):id==='euroleague'?euB.includes(p.team):true)).sort((a,b)=>b.ovr-a.ovr);
      const labs={basketball:['PPG','RPG','APG'],tennis:['Wins','Titles','Win %'],hockey:['Goals','Assists','Points'],volleyball:['Pts/m','Blocks','Atk %']}[c.sport]||['S1','S2','S3'];
      body=`<div class="card" style="overflow:hidden"><div class="tblw"><table class="ptbl"><thead><tr><th>#</th><th>Player</th><th class="hide-s">Team</th><th class="r">${labs[0]}</th><th class="r">${labs[1]}</th><th class="r">${labs[2]}</th><th class="r">Rating</th></tr></thead><tbody>${pls.map((p,i)=>`<tr data-go="${esc(lk('player',p.id))}"><td class="mono faint">${i+1}</td><td><span style="display:inline-flex;align-items:center;gap:8px">${p.img?`<span class="pav" style="width:30px;height:30px"><img class="ok" src="${esc(p.img)}" alt="${esc(p.n)}" referrerpolicy="no-referrer" onerror="this.remove()"></span>`:''}<b>${esc(p.n)}</b></span></td><td class="hide-s">${crest(p.team,16)} ${esc(p.team)}</td><td class="r mono">${p.s1}</td><td class="r mono">${p.s2}</td><td class="r mono">${p.s3}</td><td class="r mono" style="font-weight:700">${(p.ovr/10).toFixed(1)}</td></tr>`).join('')}</tbody></table></div></div>`;
    }else if(typeof liveCompLeaders==='function'&&LL_COMP[id]){body=liveCompLeaders(id)
    }else{
      const ps=psSeasonFor(cur);const L=compLeaders(id,ps);
      if(!L||!L.rows.length)body=notice('Player leaders need season stats, which exist for the five big leagues and the European cups only (top 500 most valuable players).');
      else{const top=(k,lab,f)=>`<div class="card pad"><div class="blk-h">${lab}<span>${esc(fmtSeason(L.season))}</span></div>${L.rows.slice().sort((a,b)=>f(b)-f(a)).slice(0,8).map((r,i)=>`<a class="rk-row" href="${lk('player',r.p.id)}"><span class="mono faint">${i+1}</span>${playerAvatar(r.p,24)}<span style="min-width:0"><b>${esc(r.p.n)}</b><br><span class="faint" style="font-size:12px">${esc(r.p.tk)}</span></span><span class="hide-s"></span><span class="mono" style="font-weight:700">${f(r)}</span></a>`).join('')}</div>`;
        body=`<div class="cgrid">${top('g','Top scorers',r=>r.g)}${top('a','Top assists',r=>r.a)}${top('s','Best rated (derived)',r=>Math.round((6+Math.min(2.4,(r.g+.7*r.a)/Math.max(1,r.apps)/.9*2.4)+.9*Math.min(1,r.p.val/150))*10)/10)}</div>`+notice(`Leaders cover the ${RP.length} most valuable players in the Transfermarkt dump, season ${esc(fmtSeason(L.season))}.`)}}
  }
  if(tab==='bracket'){const kn=['champions-league','europa-league','world-cup','copa-america'].includes(id);
    body=kn?notice('No knockout fixtures are in this schedule yet. The feed holds league-phase and group games only, so there is nothing to draw as a bracket. It appears automatically when knockout games are published.')+(['world-cup','copa-america'].includes(id)?`<div class="card pad"><div class="blk-h">Latest games of ${esc(cur||'')}</div>${RES.filter(r=>r.comp===c.name&&r.season===cur).slice(0,16).map(r=>resLine(r)).join('')}</div>`:''):notice(`${esc(c.name)} is a league competition, so it has a table instead of a bracket.`)}
  if(tab==='about'){const n=ms.length,pl=ms.filter(m=>m.st==='ft'),gl=sum(pl,m=>m.hs+m.as);
    body=`<div class="card pad"><div class="facts">${[['Sport',SPORTS[c.sport]],['Country',c.country||'–'],['Games in data',n||RES.filter(r=>r.comp===c.name).length],['Played this season',pl.length],['Goals / game',pl.length?(gl/pl.length).toFixed(2):'–'],['Seasons',seasons.length||'–']].map(([l,v])=>`<div class="fact"><div class="l">${l}</div><div class="v">${esc(v)}</div></div>`).join('')}</div><p class="muted" style="font-size:13px">${c.ts?'This competition comes from the live feed (TheSportsDB). Only a few games per day are available, so there is no table.':'Data: fixturedownload.com season schedule and results since 2022-23.'}</p></div>`}
  return `<div class="crumb"><a href="#comps">Competitions</a> / ${esc(c.name)}</div><div class="page-h"><div style="display:flex;align-items:center;gap:14px">${typeof compBadge==='function'?compBadge(id,44):sportDot(c.sport)}<div><h1 style="font-size:26px">${esc(c.name)}</h1><div class="muted" style="font-size:13px">${esc(SPORTS[c.sport])}${c.country?' · '+esc(c.country):''} · 2026–27</div></div></div><div class="btns">${seasons.length&&!c.ts?`<label class="inl">Season <select id="compseason" data-id="${esc(id)}">${seasons.map(s=>`<option ${s===cur?'selected':''}>${esc(s)}</option>`).join('')}</select></label>`:''}<button class="btn ${sub?'':'pri'}" data-sh="subc" data-id="${esc(id)}">${sub?'Subscribed':'Subscribe'}</button></div></div>${tabs('comp'+id,tl,tl[0][0])}<div class="tabbody">${body}</div>`}
function psSeasonFor(season){const m=String(season||'').match(/^(\d{4})-(\d{2})$/);if(!m)return null;const s=m[1].slice(2)+'/'+m[2];return PS.seasons.includes(s)?s:null}
