/* =====================================================================
   Dashboard blocks follow the sport buttons
   Best performers · Rankings · Player of the season
     Football / All sports → ESPN 2026-27 football leaders + Jogametrics Elo (unchanged)
     Basketball → NBA per-player stats + NBA standings (ESPN, live)
     Ice hockey → NHL per-player stats + NHL standings (ESPN, live)
     Tennis     → ATP & WTA rankings (ESPN, live)
     Volleyball → NCAA standings (ESPN, live); no public player-stats feed exists,
                  so performers come from the embedded volleyball stars and say so
   ===================================================================== */
const SD_CFG={
  basketball:{league:'nba',sort:'offensive.avgPoints:desc',label:'NBA',
    line:s=>`${f1(s.avgPoints)} PPG · ${f1(s.avgRebounds)} RPG · ${f1(s.avgAssists)} APG · ${s.gamesPlayed|0} GP`,
    score:s=>5+((s.avgPoints||0)+1.2*(s.avgRebounds||0)+1.5*(s.avgAssists||0)+2*((s.avgSteals||0)+(s.avgBlocks||0)))/16,
    note:'score from points, rebounds, assists, steals and blocks per game'},
  hockey:{league:'nhl',sort:'offensive.points:desc',label:'NHL',
    line:s=>`${s.goals|0} G · ${s.assists|0} A · ${s.points|0} PTS · ${s.games|0} GP`,
    score:s=>5+((s.points||0)/Math.max(s.games||1,1))*2+((s.goals||0)/Math.max(s.games||1,1))*.8,
    note:'score from points and goals per game'},
};
const f1=v=>isFinite(v)?(+v).toFixed(1):'–';
const sdSport=()=>{const s=typeof state!=='undefined'?state.sport:'all';return s==='all'||s==='soccer'?null:s};
const sdNote=src=>`2026-27 season · live from ESPN · ${src} · as of ${esc(dhDay(Date.now()))}`;
function sdRows(d){const cats=d.categories||[];
  return (d.athletes||[]).map(x=>{const a=x.athlete||{};const st={};
    (x.categories||[]).forEach(c=>{const def=cats.find(k=>k.name===c.name);if(!def)return;(c.totals||c.values||[]).forEach((v,i)=>{const n=def.names[i];const f=parseFloat(String(v).replace(/,/g,''));if(n&&st[n]==null&&isFinite(f))st[n]=f})});
    return{id:a.id,name:a.displayName||'',team:a.teamName||a.teamShortName||'',head:a.headshot&&a.headshot.href,st}}).filter(r=>r.id&&DH_ID.test(r.id))}
const sdScore=(cfg,r)=>Math.round(clamp(cfg.score(r.st),5,9.9)*10)/10;
const sdSection=(title,note,body)=>`<section class="card pad"><div class="sec-h" style="margin-top:0"><h3 style="display:flex;align-items:center;gap:8px">${title}</h3><span class="faint" style="font-size:12px">${note}</span></div>${body}</section>`;
const sdPerfCard=(href,pic,name,sub,score)=>`<a class="perf-c" href="${href}">${pic}<span style="min-width:0;flex:1"><b>${esc(name)}</b><br><span class="faint" style="font-size:12px">${sub}</span></span><span class="perf-s">${esc(score)}</span></a>`;
const sdPotyCard=(i,href,pic,name,sub,score,line)=>`<a class="poty-c" href="${href}"><div class="poty-n">#${i+1}</div><div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">${pic}<div style="min-width:0"><b>${esc(name)}</b><div class="faint" style="font-size:12px">${sub}</div></div></div><div class="mono" style="font-size:22px;font-weight:700;margin:2px 0;color:var(--accent)">${esc(score)}</div><div class="faint" style="font-size:11px;margin-top:4px">${line}</div></a>`;
const sdLoad=sp=>['athletestats',{sport:sp,league:SD_CFG[sp].league,limit:'50',sort:SD_CFG[sp].sort}];
const sdSkel=`<section class="card pad">${dhSkel(3)}</section>`;
const sdTennis=['atp','wta'];
function sdTennisRanks(ds){return ds.map((d,i)=>{const r=!dhBad(d)&&(d.rankings||[])[0];const ranks=r&&r.ranks||[];const max=Math.max(1,...ranks.map(x=>+x.points||0));
  return ranks.map(x=>{const a=x.athlete||{};return{tour:sdTennis[i],id:a.id,name:a.displayName||'',flag:a.flag,rank:+x.current,points:+x.points||0,prev:x.previous,trend:x.trend,
    head:(a.headshot&&a.headshot.href)||(a.id?`https://a.espncdn.com/i/headshots/tennis/players/full/${a.id}.png`:''),score:Math.round(clamp(6+4*(+x.points||0)/max,5,9.9)*10)/10}})})}
const sdTennisSub=p=>`${p.tour.toUpperCase()} #${p.rank} · ${Number(p.points).toLocaleString()} pts${p.flag&&p.flag.alt?' · '+esc(p.flag.alt):''}`;
const sdVolley=()=>(typeof MS_PLAYERS!=='undefined'?MS_PLAYERS:[]).filter(p=>p.sport==='volleyball').sort((a,b)=>(b.ovr||0)-(a.ovr||0));
const sdVolleyLine=p=>`${esc(p.team)} · ${f1(p.s1)} pts/match · ${f1(p.s2)} blocks · ${f1(p.s3)}% attack`;

/* ---------- best performers ---------- */
const _sdPerf=perfBlock;
perfBlock=function(){const sp=sdSport();if(!sp)return _sdPerf();
  const icon=sportIcon(sp,16);
  if(SD_CFG[sp]){const cfg=SD_CFG[sp];
    return dhAsync([sdLoad(sp)],d=>{if(dhBad(d))return sdSection(`${icon} Best performers ${DERIVED}`,'',dhErr(d));
      const rs=sdRows(d).map(r=>Object.assign(r,{s:sdScore(cfg,r)})).sort((a,b)=>b.s-a.s).slice(0,6);
      return sdSection(`${icon} Best performers ${DERIVED}`,`${sdNote(cfg.label)} · ${cfg.note}`,`<div class="perf">${rs.map(r=>sdPerfCard(lk('dplayer',sp,cfg.league,r.id),dhPic(r.head,r.name,38,'',{s:sp,c:r.team}),r.name,`${esc(r.team)} · ${cfg.line(r.st)}`,r.s.toFixed(1))).join('')}</div>`)},sdSkel)}
  if(sp==='tennis')return dhAsync(sdTennis.map(t=>['rankings',{sport:'tennis',league:t}]),(...ds)=>{const [atp,wta]=sdTennisRanks(ds);
    const ps=[...atp.slice(0,3),...wta.slice(0,3)];if(!ps.length)return sdSection(`${icon} Best performers`,'',dhErr(ds[0]));
    return sdSection(`${icon} Best performers ${DERIVED}`,`${sdNote('ATP & WTA rankings')} · score from ranking points`,`<div class="perf">${ps.map(p=>sdPerfCard(lk('dplayer','tennis',p.tour,p.id),dhPic(p.head,p.name,38,'',{s:'tennis'}),p.name,sdTennisSub(p),p.score.toFixed(1))).join('')}</div>`)},sdSkel);
  if(sp==='volleyball'){const ps=sdVolley().slice(0,6);
    return sdSection(`${icon} Best performers`,'Embedded volleyball watchlist — no public live player-stats feed covers volleyball',ps.length?`<div class="perf">${ps.map(p=>sdPerfCard(lk('player',p.id),dhPic(p.img,p.n,38,'',{s:'volleyball',c:p.team}),p.n,sdVolleyLine(p),((p.ovr||70)/10).toFixed(1))).join('')}</div>`:'<div class="faint">No volleyball players tracked.</div>')}
  return _sdPerf();
};

/* ---------- player of the season ---------- */
const _sdPoty=potyBlock;
potyBlock=function(){const sp=sdSport();if(!sp)return _sdPoty();
  const icon=sportIcon(sp,16),title=`${icon} Player of the season: top 3 ${DERIVED}`;
  if(SD_CFG[sp]){const cfg=SD_CFG[sp];
    return dhAsync([sdLoad(sp)],d=>{if(dhBad(d))return sdSection(title,'',dhErr(d));
      const minGp=sp==='basketball'?8:10;
      const rs=sdRows(d).filter(r=>(r.st.gamesPlayed||r.st.games||0)>=minGp).map(r=>Object.assign(r,{s:sdScore(cfg,r)})).sort((a,b)=>b.s-a.s).slice(0,3);
      return sdSection(title,`${sdNote(cfg.label)} · ${cfg.note}`,`<div class="poty">${rs.map((r,i)=>sdPotyCard(i,lk('dplayer',sp,cfg.league,r.id),dhPic(r.head,r.name,44,'',{s:sp,c:r.team}),r.name,esc(r.team)+' · '+cfg.label,r.s.toFixed(1),cfg.line(r.st))).join('')}</div>`)},sdSkel)}
  if(sp==='tennis')return dhAsync(sdTennis.map(t=>['rankings',{sport:'tennis',league:t}]),(...ds)=>{const [atp,wta]=sdTennisRanks(ds);
    const ps=[atp[0],wta[0],[atp[1],wta[1]].filter(Boolean).sort((a,b)=>b.score-a.score)[0]].filter(Boolean);
    return sdSection(title,`${sdNote('ATP & WTA rankings')} · the two world No. 1s and the strongest No. 2`,`<div class="poty">${ps.map((p,i)=>sdPotyCard(i,lk('dplayer','tennis',p.tour,p.id),dhPic(p.head,p.name,44,'',{s:'tennis'}),p.name,sdTennisSub(p),p.score.toFixed(1),`Previous rank ${esc(p.prev||'–')}${p.trend&&p.trend!=='-'?' · trend '+esc(p.trend):''}`)).join('')}</div>`)},sdSkel);
  if(sp==='volleyball'){const ps=sdVolley().slice(0,3);
    return sdSection(title,'Embedded volleyball watchlist — no public live player-stats feed covers volleyball',`<div class="poty">${ps.map((p,i)=>sdPotyCard(i,lk('player',p.id),dhPic(p.img,p.n,44,'',{s:'volleyball',c:p.team}),p.n,esc(p.team)+(p.nat?' · '+esc(p.nat):''),((p.ovr||70)/10).toFixed(1),sdVolleyLine(p))).join('')}</div>`)}
  return _sdPoty();
};

/* ---------- rankings ---------- */
const SD_RANK={basketball:{league:'nba',label:'NBA standings',val:m=>m.winPercent,valTxt:m=>m.winPercent?m.winPercent.displayValue:'',rec:m=>`${m.wins?m.wins.displayValue:0}-${m.losses?m.losses.displayValue:0}`},
  hockey:{league:'nhl',label:'NHL standings',val:m=>m.points,valTxt:m=>(m.points?m.points.displayValue:'')+' pts',rec:m=>`${m.wins?m.wins.displayValue:0}-${m.losses?m.losses.displayValue:0}-${m.otLosses?m.otLosses.displayValue:0}`},
  volleyball:{league:'womens-college-volleyball',label:"NCAA women's volleyball",val:m=>m.winPercent,valTxt:m=>m.winPercent?m.winPercent.displayValue:'',rec:m=>`${m.wins?m.wins.displayValue:0}-${m.losses?m.losses.displayValue:0}`}};
function sdStreakPill(s){const t=String(s||'');const w=/^W/i.test(t),l=/^L/i.test(t);return t?`<span class="sd-streak ${w?'w':l?'l':''}">${esc(t)}</span>`:''}
const _sdRank=rankBlock;
rankBlock=function(){const sp=sdSport();if(!sp)return _sdRank();
  const icon=sportIcon(sp,16);
  if(SD_RANK[sp]){const R=SD_RANK[sp];
    return dhAsync([['standings',{sport:sp,league:R.league}]],d=>{if(dhBad(d))return sdSection(`${icon} Rankings`,'',dhErr(d));
      const rows=[];const walk=n=>{if(!n)return;(n.standings&&n.standings.entries||[]).forEach(e=>rows.push(e));(n.children||[]).forEach(walk)};walk(d);
      const list=rows.map(e=>{const m={};(e.stats||[]).forEach(s=>{m[s.name]=s;if(s.type)m[s.type]=m[s.type]||s});return{e,m,v:+((R.val(m)||{}).value)||0,gp:(+((m.wins||{}).value)||0)+(+((m.losses||{}).value)||0)}})
        .filter(x=>x.gp>=(sp==='volleyball'?8:3)).sort((a,b)=>b.v-a.v||b.gp-a.gp).slice(0,10);
      return sdSection(`${icon} Rankings ${REAL}`,`${R.label} · live from ESPN · sorted by ${sp==='hockey'?'points':'win %'}`,
        list.map((x,i)=>{const t=x.e.team||{};return `<a class="rk-row" href="${t.id&&DH_ID.test(t.id)?lk('dteam',sp,R.league,t.id):'#data'}"><span class="mono faint">${i+1}</span>${dhLogo(t.logos&&t.logos[0]&&t.logos[0].href,t.displayName,22)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(t.displayName||'')}</b> <span class="faint mono" style="font-size:11px">${esc(R.rec(x.m))}</span></span><span class="hide-s">${sdStreakPill(x.m.streak&&x.m.streak.displayValue)}</span><span class="mono" style="font-weight:600">${esc(R.valTxt(x.m))}</span></a>`}).join('')||'<div class="faint">Standings not published yet.</div>')},sdSkel)}
  if(sp==='tennis'){const tour=curTab('rankt','atp');
    return dhAsync([['rankings',{sport:'tennis',league:tour}]],d=>{const [ps]=sdTennisRanks([d]);if(!ps.length)return sdSection(`${icon} Rankings`,'',dhErr(d));
      return `<section class="card pad"><div class="sec-h" style="margin-top:0"><h3 style="display:flex;align-items:center;gap:8px">${icon} Rankings ${REAL}</h3>${tabs('rankt',[['atp','ATP'],['wta','WTA']],'atp')}</div>${ps.slice(0,10).map(p=>`<a class="rk-row" href="${lk('dplayer','tennis',tour,p.id)}"><span class="mono faint">${p.rank}</span>${dhPic(p.head,p.name,24,'',{s:'tennis'})}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(p.name)}</b> ${dhFlag(p.flag&&p.flag.href,p.flag&&p.flag.alt)}</span><span class="hide-s mono faint" style="font-size:11px">${p.trend&&p.trend!=='-'?esc(p.trend):''}</span><span class="mono" style="font-weight:600">${Number(p.points).toLocaleString()}</span></a>`).join('')}<div class="faint" style="font-size:11px;margin-top:8px">Official ${tour.toUpperCase()} ranking points · live from ESPN.</div></section>`},sdSkel)}
  return _sdRank();
};
