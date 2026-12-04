/* =====================================================================
   Jogametrics Separate Editorial Front Page (#frontpage)
   Fresh November 2026 marquee stories across all 5 sports with official
   league badges, crisp split-framed player portraits (zero face clipping),
   animated topographic dot-wave canvas, and keyboard-driven story rail.
   ===================================================================== */
const edDate=t=>new Date(t).toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'2-digit'}).split('/').join(' / ');
function editorialSlides(){
  const now=Date.now();
  const topM=MATCHES.filter(m=>m.src==='fx'&&m.ko&&m.st==='ns'&&m.ko>now-3e6&&m.ko<now+14*DAY).sort((a,b)=>hype(b)-hype(a))[0]||MATCHES[0];
  const thriller=MATCHES.filter(m=>m.src==='fx'&&m.st==='ft'&&m.ko>now-14*DAY).sort((a,b)=>(drama(b)+hype(b)/120)-(drama(a)+hype(a)/120))[0];
  const bball=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.find(p=>p.n==='Shai Gilgeous-Alexander')||MS_PLAYERS.find(p=>p.sport==='basketball'):null;
  const tennis=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.find(p=>p.n==='Jannik Sinner')||MS_PLAYERS.find(p=>p.sport==='tennis'):null;
  const hockey=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.find(p=>p.n==='Connor McDavid')||MS_PLAYERS.find(p=>p.sport==='hockey'):null;
  const volley=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.find(p=>p.n==='Simone Giannelli')||MS_PLAYERS.find(p=>p.sport==='volleyball'):null;
  const dStr='11 / 28 / 26';

  return [
    {num:'01',sport:'soccer',comp:topM?matchComp(topM):'champions-league',kicker:(topM?topM.lg:'EUROPE')+' · MARQUEE CLASH',date:edDate(Date.now()),
     title:topM?`${topM.h.toUpperCase()} VS ${topM.a.toUpperCase()} — ${new Date(topM.ko).toLocaleDateString('en-GB',{month:'long'}).toUpperCase()} SHOWDOWN`:'CHAMPIONS LEAGUE KNOCKOUT WATCH',
     deck:topM?`${fmtDT(topM.ko)}${topM.venue?' · '+topM.venue:''}. Jogametrics Elo model rates ${topM.h} (${eloOf(topM.h)}) against ${topM.a} (${eloOf(topM.a)}) with full active line-up predictions.`:'Full tactical analysis and active starting XIs.',
     cta:'MATCH & LINE-UPS',href:topM?lk('match',topM.id):'#matches',
     altCta:'TACTICS BOARD',altHref:'#analytics',
     media:{kind:'match',m:topM}},
    {num:'02',sport:'soccer',comp:thriller?matchComp(thriller):'serie-a',kicker:monthTag(thriller?thriller.ko:Date.now(),'long').toUpperCase()+' · RESULT BRIEF',date:edDate(thriller?thriller.ko:Date.now()),
     title:thriller?`${thriller.h.toUpperCase()} ${thriller.hs}–${thriller.as} ${thriller.a.toUpperCase()} — MATCH OF THE FORTNIGHT`:'EUROPEAN TITLE RACE ANALYSIS',
     deck:thriller?`${thriller.lg} · ${fmtDate(thriller.ko)}. Entertainment index ${drama(thriller)}. Inspect full SofaScore-style horizontal line-ups, MOTM ratings and head-to-head breakdown.`:'Review the biggest recent results.',
     cta:'INSPECT LINE-UPS',href:thriller?lk('match',thriller.id):'#matches',
     altCta:'RATINGS HALL',altHref:'#ratings',
     media:{kind:'match',m:thriller}},
    {num:'03',sport:'basketball',comp:'nba',kicker:'NBA 2026–27 · NOVEMBER REPORT',date:dStr,
     title:'OKC THUNDER & CELTICS LEAD EARLY 2026–27 TITLE PACE',
     deck:bball?`${bball.n} (${bball.team}) is averaging ${bball.s1} PPG, ${bball.s2} RPG and ${bball.s3} APG as late-November contenders balance Second Apron limits and switch-defense tactics.`:'NBA & EuroLeague standings, star ratings and tactical boards.',
     cta:'NBA STANDINGS',href:'#comp/nba',
     altCta:'STAR PROFILE',altHref:bball?lk('player',bball.id):'#players',
     media:{kind:'split',p:bball,comp:'nba',stat:bball?`${bball.s1} PPG · ${bball.s2} RPG · ${bball.s3} APG`:'NBA 2026–27'}},
    {num:'04',sport:'tennis',comp:'atp-tour',kicker:'ATP & WTA · NOV 2026 YEAR-END',date:dStr,
     title:'YEAR-END NO. 1 RACE & DAVIS CUP FINALS ANALYTICS',
     deck:tennis?`${tennis.n} (${tennis.pos}) closes November 2026 at an ${tennis.s3}% win rate alongside Carlos Alcaraz, Aryna Sabalenka and Iga Świątek. Dive into Serve +1 return zones and tour rankings.`:'Complete ATP & WTA rankings, player profiles and tactical playbooks.',
     cta:'ATP RANKINGS',href:'#comp/atp-tour',
     altCta:'TENNIS TACTICS',altHref:'#analytics',
     media:{kind:'split',p:tennis,comp:'atp-tour',stat:tennis?`${tennis.pos} · ${tennis.s3}% WIN RATE`:'NOV 2026'}},
    {num:'05',sport:'hockey',comp:'nhl',kicker:'NHL 2026–27 · QUARTER-SEASON',date:dStr,
     title:'OILERS VS PANTHERS — POWER PLAY SEAMS & FORECHECK SPEED',
     deck:hockey?`${hockey.n} (${hockey.team}) leads the scoring table (${hockey.s1} G, ${hockey.s2} A, ${hockey.s3} PTS) as contenders manage goalie tandem splits and daily cap accrual.`:'NHL standings, goalie workload analytics and club rosters.',
     cta:'NHL STANDINGS',href:'#comp/nhl',
     altCta:'STAR PROFILE',altHref:hockey?lk('player',hockey.id):'#players',
     media:{kind:'split',p:hockey,comp:'nhl',stat:hockey?`${hockey.s1} G · ${hockey.s2} A · ${hockey.s3} PTS`:'NHL 2026–27'}},
    {num:'06',sport:'volleyball',comp:'superlega',kicker:'SUPERLEGA & CEV · NOV 2026',date:dStr,
     title:'UNBEATEN PERUGIA SET THE TEMPO IN EUROPE’S 2026–27 CAMPAIGN',
     deck:volley?`${volley.n} (${volley.team}) directs a 10–0 SuperLega start with ${volley.s3}% attack efficiency. Explore CEV Champions League tables, national coaches and double-block solutions.`:'Volleyball leagues, star profiles, coaches and tactical solutions.',
     cta:'SUPERLEGA TABLE',href:'#comp/superlega',
     altCta:'VOLLEYBALL TACTICS',altHref:'#analytics',
     media:{kind:'split',p:volley,comp:'superlega',stat:volley?`${volley.pos} · ${volley.s3}% EFFICIENCY`:'SUPERLEGA 26/27'}}
  ];
}

function edMediaCard(md){
  if(!md)return'';
  if(md.kind==='match'&&md.m){
    const m=md.m,p=m.st==='ft'?pre(m):winProb(m),cid=matchComp(m);
    return `<div class="ed-media-card">
      <div class="ed-mc-top"><span style="display:inline-flex;align-items:center;gap:7px">${typeof compBadge==='function'?compBadge(cid,18):''}${esc(m.lg||'')}</span><span class="mono">${m.ko?esc(fmtDate(m.ko)):''}</span></div>
      <div class="ed-mc-teams">
        <div>${crest(m.h,58)}<b>${esc(m.h)}</b><span class="mono faint">${pct(p.h)}</span></div>
        <span class="ed-vs mono">${m.st==='ft'?`${m.hs} – ${m.as}`:'VS'}</span>
        <div>${crest(m.a,58)}<b>${esc(m.a)}</b><span class="mono faint">${pct(p.a)}</span></div>
      </div>
      <div class="ed-mc-foot"><span>${esc(m.venue||'Jogametrics Elo Match Center')}</span><a href="${lk('match',m.id)}">Line-ups &amp; Stats →</a></div>
    </div>`;
  }
  const pl=md.p;
  const img=pl?(pl.img||(typeof playerPhotoUrl==='function'?playerPhotoUrl(pl.id):'')):'';
  const club=pl?(pl.tk||pl.team):'';
  return `<div class="ed-media-card split">
    <div class="ed-split-left">
      <div style="display:flex;align-items:center;gap:8px">${typeof compBadge==='function'?compBadge(md.comp,24):''}${club?crest(club,24):''}</div>
      <div class="ed-split-club mono">${esc(club)}</div>
      <div class="ed-split-name">${esc(pl?pl.n:'')}</div>
      <div class="ed-split-stat mono">${esc(md.stat||'')}</div>
      <div class="faint" style="font-size:11px;margin-top:auto">Jogametrics · Nov 2026</div>
    </div>
    <div class="ed-split-portrait">${img?`<img src="${esc(img)}" alt="${esc(pl?pl.n:'')}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</div>
  </div>`;
}

function vFrontpage(){
  const slides=editorialSlides();
  const idx=clamp(UI.edSlide||0,0,slides.length-1);
  const s=slides[idx];
  const spFilter=UI.edSport||'all';
  const freshNews=NEWS.filter(n=>n.ts>=Date.parse('2026-10-15')).slice(0,12).map(n=>{
    const pl=n.pl[0]&&PLI[n.pl[0]];
    const m=n.mid&&byId(n.mid);
    const msP=!pl&&n.sport!=='soccer'&&typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.find(x=>x.sport===n.sport&&(n.tm.includes(x.team)||n.tm.includes(x.n))):null;
    return{title:n.title,deck:n.body,sport:n.sport,comp:n.comp||(m?matchComp(m):''),kicker:(NKIND[n.kind]||n.kind)+' · '+monthTag(n.ts),href:lk('news',n.id),
      img:pl&&typeof playerPhotoUrl==='function'?playerPhotoUrl(pl.id):(msP?msP.img:''),team:n.tm[0]||'',team2:n.tm[1]||''};
  });
  const allStories=[
    ...slides.map(x=>({title:x.title,deck:x.deck,sport:x.sport,comp:x.comp,kicker:x.kicker,href:x.href,
      img:x.media.p?(x.media.p.img||(typeof playerPhotoUrl==='function'?playerPhotoUrl(x.media.p.id):'')):'',
      team:x.media.m?x.media.m.h:(x.media.p&&(x.media.p.tk||x.media.p.team)),team2:x.media.m?x.media.m.a:''})),
    ...freshNews
  ];
  /* one picture per story: a photo already used by an earlier story is swapped for another
     person named in that story (or playing for one of its clubs); otherwise the card shows crests only */
  const usedImg=new Set();
  const altPhoto=st=>{const txt=fold(st.title+' '+st.deck);const c=[];
    if(typeof MS_PLAYERS!=='undefined')MS_PLAYERS.filter(x=>x.sport===st.sport).forEach(x=>{const named=txt.includes(fold(x.n));const club=!!x.team&&(x.team===st.team||x.team===st.team2);if(named||club)c.push([named?0:1,x.img])});
    if(st.sport==='soccer'&&typeof plTeamPlayers==='function')[st.team,st.team2].filter(Boolean).forEach(t=>plTeamPlayers(cn(t)).forEach(p=>c.push([txt.includes(fold(p.n))?0:2,playerPhotoUrl(p.id)])));
    c.sort((a,b)=>a[0]-b[0]);const hit=c.find(x=>x[1]&&!usedImg.has(x[1]));return hit?hit[1]:''};
  allStories.forEach(st=>{if(st.img&&usedImg.has(st.img))st.img=altPhoto(st);if(st.img)usedImg.add(st.img)});
  const shown=spFilter==='all'?allStories:allStories.filter(x=>x.sport===spFilter);

  return `<section class="ed-stage" id="edstage">
    <canvas id="edwave" class="ed-wave" aria-hidden="true"></canvas>
    <div class="ed-top-bar">
      <span class="mono ed-date">${esc(s.date)}</span>
      <span class="ed-kicker">${typeof compBadge==='function'?compBadge(s.comp,18):sportDot(s.sport)} ${esc(s.kicker)}</span>
      <a class="ed-dash-link" href="#home">LIVE MATCH DASHBOARD →</a>
    </div>
    <div class="ed-body">
      <div class="ed-copy">
        <h1 class="ed-title">${esc(s.title)}</h1>
        <p class="ed-deck">${esc(s.deck)}</p>
        <div class="ed-actions">
          <a class="ed-cta" href="${s.href}"><span class="ed-bracket">[ ▶ ]</span> ${esc(s.cta)}</a>
          <a class="ed-cta sec" href="${s.altHref}">${esc(s.altCta)}</a>
        </div>
      </div>
      <div class="ed-visual">${edMediaCard(s.media)}</div>
      <aside class="ed-rail" aria-label="Story index">
        <div class="ed-nums">${slides.map((x,i)=>`<button class="${i===idx?'on':''}" data-sh="edslide" data-v="${i}" aria-label="Story ${x.num}">${x.num}</button>`).join('')}</div>
        <div class="ed-arrows">
          <button data-sh="edslide" data-v="${(idx-1+slides.length)%slides.length}" aria-label="Previous story">↑</button>
          <button data-sh="edslide" data-v="${(idx+1)%slides.length}" aria-label="Next story">↓</button>
        </div>
      </aside>
    </div>
  </section>

  <section class="ed-desk">
    <div class="sec-h" style="margin-bottom:14px">
      <div><h2>Jogametrics Newsroom · ${monthTag(Date.now(),'long')}</h2><div class="sub" style="margin:2px 0 0">Results, league briefings and demo stories across five sports</div></div>
      <div class="seg" role="group">${[['all','All'],['soccer','Football'],['basketball','Basketball'],['tennis','Tennis'],['hockey','Hockey'],['volleyball','Volleyball']].map(([v,l])=>`<button class="${spFilter===v?'on':''}" data-sh="edsp" data-v="${v}">${l}</button>`).join('')}</div>
    </div>
    <div class="ed-grid">${shown.slice(0,9).map(st=>`<a class="card ed-card" href="${st.href}">
      <div class="ed-card-banner">
        <div class="ed-cb-left">
          <div style="display:flex;align-items:center;gap:7px">${st.comp&&typeof compBadge==='function'?compBadge(st.comp,20):sportDot(st.sport)}<span class="ed-cb-tag">${esc(cut(st.kicker,26))}</span></div>
          <div class="ed-cb-crests">${st.team?crest(st.team,34):''}${st.team2?`<span class="faint mono" style="font-size:11px">vs</span>${crest(st.team2,34)}`:''}</div>
        </div>
        ${st.img?`<div class="ed-cb-thumb"><img src="${esc(st.img)}" alt="${esc(st.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></div>`:''}
      </div>
      <div class="ed-card-bd"><h3>${esc(st.title)}</h3><p>${esc(cut(st.deck,115))}</p></div>
    </a>`).join('')}</div>
  </section>`;
}

let _waveRaf=null;
function startEdWave(){
  cancelAnimationFrame(_waveRaf);
  const cv=document.getElementById('edwave');
  if(!cv||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const ctx=cv.getContext('2d');if(!ctx)return;
  let t=0;
  function frame(){
    if(!document.getElementById('edwave'))return;
    const w=cv.width=cv.clientWidth||900,h=cv.height=cv.clientHeight||440;
    ctx.clearRect(0,0,w,h);
    const cols=44,rows=22;
    ctx.fillStyle='rgba(235,240,238,0.22)';
    for(let r=0;r<rows;r++){
      for(let c=0;c<cols;c++){
        const nx=c/cols,ny=r/rows;
        const dx=nx-0.56,dy=ny-0.62;
        const peak=Math.exp(-(dx*dx*14+dy*dy*9))*110;
        const ripple=Math.sin(c*0.28+t)*7+Math.cos(r*0.35-t*0.7)*5;
        const x=w*0.26+c*(w*0.72/cols)+(r-rows/2)*3.2;
        const y=h*0.28+r*(h*0.72/rows)-peak-ripple*(0.3+peak/140);
        if(y>10&&y<h-6){ctx.fillRect(x,y,1.6,1.6)}
      }
    }
    t+=0.018;
    _waveRaf=requestAnimationFrame(frame);
  }
  frame();
}
