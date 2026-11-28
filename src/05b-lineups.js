/* =====================================================================
   SofaScore-style Horizontal Pitch Line-ups + Line-up Predictions + Squads
   Includes real player portraits, color-coded match ratings, MOTM star,
   event badges (goals, assists, cards, subs), coaches bar, and multi-sport
   starting line-ups for Basketball, Hockey, Volleyball, and Tennis.
   ===================================================================== */
const HFORM={
  '4-3-3':[['GK',6,50],['LB',18,16],['CB',17,39],['CB',17,61],['RB',18,84],['CM',31,24],['DM',28,50],['CM',31,76],['LW',43,18],['ST',45,50],['RW',43,82]],
  '4-2-3-1':[['GK',6,50],['LB',17,16],['CB',16,39],['CB',16,61],['RB',17,84],['DM',27,36],['DM',27,64],['LW',38,18],['AM',38,50],['RW',38,82],['ST',46,50]],
  '4-4-2':[['GK',6,50],['LB',17,16],['CB',16,39],['CB',16,61],['RB',17,84],['LM',31,15],['CM',30,39],['CM',30,61],['RM',31,85],['ST',44,36],['ST',44,64]],
  '3-5-2':[['GK',6,50],['CB',17,24],['CB',15,50],['CB',17,76],['LM',30,13],['CM',31,34],['DM',26,50],['CM',31,66],['RM',30,87],['ST',44,37],['ST',44,63]],
  '3-4-2-1':[['GK',6,50],['CB',17,24],['CB',15,50],['CB',17,76],['LM',29,14],['CM',28,39],['CM',28,61],['RM',29,86],['AM',39,34],['AM',39,66],['ST',46,50]]
};

function rateColor(v){
  if(v>=9.0)return'#2b7fff';
  if(v>=8.0)return'#12a8b8';
  if(v>=7.0)return'#22c55e';
  if(v>=6.0)return'#d98a1e';
  return'#dc3545';
}
function kitSvg(team,s=28){
  const[c1,c2]=tcol(team),st=lum(c1)>.82?'#555':c2;
  return `<svg width="${s}" height="${s}" viewBox="0 0 36 36" aria-hidden="true"><path d="M12 5l6 3 6-3 7 5-3 6-4-2v17H12V14l-4 2-3-6z" fill="${c1}" stroke="${st}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}

function buildSideXI(team,formOverride,m,side){
  const roster=plTeamPlayers(team);
  const cObj=typeof coachOf==='function'?coachOf(team):null;
  const fKeys=Object.keys(HFORM);
  const defForm=(cObj&&HFORM[cObj.form])?cObj.form:fKeys[hash('hf'+team)%fKeys.length];
  const form=formOverride&&HFORM[formOverride]?formOverride:defForm;
  const coords=HFORM[form];
  const used=new Set();
  const r=rnd('xi'+m.id+team);
  const done=m.st==='ft'||isLive(m);
  const myGoals=side==='h'?m.hs:m.as,oppGoals=side==='h'?m.as:m.hs;
  const teamBoost=done?clamp((myGoals-oppGoals)*0.38,-1.1,1.35):0;

  const xi=coords.map(([role,x,y],idx)=>{
    let pick=null;
    for(const pos of (PREF[role]||[role])){
      pick=roster.find(p=>!used.has(p.id)&&!plInjury(p)&&p.pos===pos);
      if(pick)break;
    }
    /* never put an outfield player in goal or a keeper outfield; prefer the same line (DEF/MID/FWD) */
    if(!pick&&role!=='GK')pick=roster.find(p=>!used.has(p.id)&&!plInjury(p)&&p.pos!=='GK'&&POSG[p.pos]===POSG[role])||null;
    if(pick)used.add(pick.id);
    const px=side==='h'?x:(100-x);
    const py=side==='h'?y:(100-y);
    const base=pick?plScore(pick):6.6;
    const rating=done?Math.round(clamp(base-0.55+teamBoost+(r()-.45)*1.45,4.9,9.9)*10)/10:Math.round(base*10)/10;
    const num=pick&&typeof PLAYER_NUMS!=='undefined'&&PLAYER_NUMS[pick.id]?PLAYER_NUMS[pick.id]:'';
    const prob=Math.round(clamp(82+(pick?Math.min(16,pick.val/10):0)-idx*1.4+(r()-.5)*6,58,99));
    return{idx,role,x:px,y:py,p:pick,rating,num,goals:0,assists:0,yc:0,sub:false,cap:false,prob};
  });

  // Assign deterministic goals, assists, cards & subs on finished/live matches matching the real scoreline!
  if(done){
    const attackers=xi.filter(s=>s.p&&s.idx>0).sort((a,b)=>(POSG[b.role]==='FWD'?3:POSG[b.role]==='MID'?2:1)-(POSG[a.role]==='FWD'?3:POSG[a.role]==='MID'?2:1)+(r()-.5)*2);
    for(let g=0;g<myGoals&&attackers.length;g++){
      const sc=attackers[Math.floor(Math.pow(r(),1.6)*Math.min(6,attackers.length))];
      sc.goals++;sc.rating=Math.min(10,Math.round((sc.rating+0.7)*10)/10);
      if(r()>.25&&attackers.length>1){
        const as=attackers.find(x=>x!==sc)||attackers[0];
        as.assists++;as.rating=Math.min(9.9,Math.round((as.rating+0.35)*10)/10);
      }
    }
    const ycCount=Math.floor(r()*3);
    for(let k=0;k<ycCount;k++){const u=xi[1+Math.floor(r()*9)];if(u){u.yc=1;u.rating=Math.max(4.8,Math.round((u.rating-0.25)*10)/10)}}
    for(let k=0;k<3;k++){const u=xi[3+Math.floor(r()*7)];if(u)u.sub=true}
  }
  const avgR=xi.length?avg(xi,s=>s.rating):6.5;
  const bench=roster.filter(p=>!used.has(p.id)&&!plInjury(p)).slice(0,9);
  const injured=roster.filter(p=>plInjury(p));
  return{team,form,xi,bench,injured,avgR,coach:cObj,roster};
}

function pitchNode(s,isMotm,predMode){
  const p=s.p;
  const col=rateColor(s.rating);
  const url=p&&typeof playerPhotoUrl==='function'?playerPhotoUrl(p.id):'';
  const name=p?cut(lastNames(p.n),12):s.role;
  const badge=predMode?`<span class="pn-rate" style="background:#262c34;color:#e5e9f0">${s.prob}%</span>`:`<span class="pn-rate" style="background:${col}">${s.rating.toFixed(1)}</span>`;
  const evs=[];
  if(!predMode){
    if(isMotm)evs.push('<span class="pn-ev motm" title="Player of the Match">★</span>');
    if(s.goals)evs.push(`<span class="pn-ev goal" title="${s.goals} goal(s)">${s.goals>1?s.goals:'●'}</span>`);
    if(s.assists)evs.push(`<span class="pn-ev ast" title="${s.assists} assist(s)">A</span>`);
    if(s.yc)evs.push('<span class="pn-ev yc" title="Yellow card"></span>');
    if(s.sub)evs.push('<span class="pn-ev sub" title="Substituted">⇄</span>');
  }
  const inner=`<span class="pn-av">${url?`<img src="${esc(url)}" alt="${esc(name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<span>${esc(p?initials(p.n).slice(0,2):s.role)}</span>${evs.join('')}</span>${badge}<span class="pn-lbl"><span class="faint">${s.num}</span> ${s.cap?'<span class="pn-c">(c)</span> ':''}${esc(name)}</span>`;
  return p
    ?`<a class="pn-node" href="${lk('player',p.id)}" style="left:${s.x}%;top:${s.y}%">${inner}</a>`
    :`<div class="pn-node empty" style="left:${s.x}%;top:${s.y}%">${inner}</div>`;
}

function renderSoccerLineups(m){
  const mode=curTab('lm'+m.id,m.st==='ns'?'pred':'active');
  const predKey='xp'+m.id;
  const savedP=(SD.xiPreds&&SD.xiPreds[predKey])||{};
  const H=buildSideXI(m.h,savedP.hf,m,'h');
  const A=buildSideXI(m.a,savedP.af,m,'a');
  const allNodes=[...H.xi,...A.xi];
  const motm=m.st==='ft'||isLive(m)?allNodes.slice().sort((a,b)=>b.rating-a.rating)[0]:null;
  const predMode=mode==='pred';

  const coachCard=(S)=>`<a class="coach-pill" href="${lk('coach',S.team)}">${S.coach&&S.coach.img?`<img class="coach-av" src="${esc(S.coach.img)}" alt="${esc(S.coach.name)}" referrerpolicy="no-referrer" onerror="this.remove()">`:`<span class="coach-av fb">${esc(initials(S.coach?S.coach.name:S.team).slice(0,2))}</span>`}<div><div class="faint" style="font-size:10px;text-transform:uppercase;letter-spacing:.06em">Manager</div><b>${esc(S.coach?S.coach.name:(SD.coachNames[S.team]||'Head Coach'))}</b><div class="faint" style="font-size:11px">${esc(S.form)}</div></div></a>`;

  const predControls=predMode?`<div class="card pad" style="margin-bottom:12px"><div class="toolbar">
    <span style="font-weight:600;font-size:13px">Predict Formations</span>
    <label class="inl">${esc(cut(m.h,14))} <select data-sh-sel="xihf" data-id="${esc(m.id)}">${Object.keys(HFORM).map(f=>`<option ${f===H.form?'selected':''}>${f}</option>`).join('')}</select></label>
    <label class="inl">${esc(cut(m.a,14))} <select data-sh-sel="xiaf" data-id="${esc(m.id)}">${Object.keys(HFORM).map(f=>`<option ${f===A.form?'selected':''}>${f}</option>`).join('')}</select></label>
    <button class="btn sm pri" data-sh="saveXI" data-id="${esc(m.id)}">${savedP.voted?'✓ Prediction saved':'Lock XI Prediction'}</button>
    <span class="faint" style="font-size:11px;margin-left:auto">Percentages show projected start likelihood ${DERIVED}</span>
  </div></div>`:'';

  const benchCol=(S)=>`<div class="card" style="overflow:hidden"><div class="grp-h">${crest(S.team,16)} ${esc(S.team)} · Substitutes &amp; Squad (${S.roster.length})</div>
    ${S.bench.length?`<div class="sq-grid">${S.bench.map(p=>`<a class="sq-item" href="${lk('player',p.id)}">${playerAvatar(p,32)}<div style="min-width:0;flex:1"><div class="pn" style="font-size:13px">${esc(p.n)}</div><div class="faint" style="font-size:11px">${esc(p.pos)} · ${fm(p.val)}</div></div><span class="sq-rt" style="background:${rateColor(plScore(p))}">${plScore(p).toFixed(1)}</span></a>`).join('')}</div>`:'<div class="empty">No additional bench players in the 500-player dataset.</div>'}
    ${S.injured.length?`<div class="grp-h" style="border-top:1px solid var(--line)">Injured / Unavailable (${S.injured.length})</div><div class="sq-grid">${S.injured.map(p=>`<a class="sq-item inj" href="${lk('player',p.id)}">${playerAvatar(p,28)}<div style="min-width:0;flex:1"><div class="pn" style="font-size:12.5px">${esc(p.n)}</div><div class="neg" style="font-size:11px">${esc(plInjury(p)[1])} · back ${esc(fmtD(plInjury(p)[3]))}</div></div></a>`).join('')}</div>`:''}
  </div>`;

  return `<div class="sec-h" style="margin-top:0"><div class="seg" role="group">
      <button class="${!predMode?'on':''}" data-sh="tab" data-k="lm${esc(m.id)}" data-v="active">${m.st==='ns'?'Projected Match XI':'Active Line-ups & Ratings'}</button>
      <button class="${predMode?'on':''}" data-sh="tab" data-k="lm${esc(m.id)}" data-v="pred">Line-up Predictions</button>
    </div><span class="faint" style="font-size:12px">Hover or click any player for full profile ${m.st==='ft'?DEMO:DERIVED}</span></div>
    ${predControls}
    <div class="card hpitch-wrap">
      <div class="hpitch-bar">
        <div class="hp-team"><a href="${lk('team',m.h)}" style="text-decoration:none;display:flex;align-items:center;gap:8px">${crest(m.h,24)}<b>${esc(m.h)}</b></a><span class="hp-avg" style="background:${rateColor(H.avgR)}">${H.avgR.toFixed(2)}</span></div>
        <div class="hp-forms"><div class="hp-f"><span class="mono">${esc(H.form)}</span>${kitSvg(m.h,24)}</div><div class="hp-f"><span class="mono">${esc(A.form)}</span>${kitSvg(m.a,24)}</div></div>
        <div class="hp-team r"><span class="hp-avg" style="background:${rateColor(A.avgR)}">${A.avgR.toFixed(2)}</span><a href="${lk('team',m.a)}" style="text-decoration:none;display:flex;align-items:center;gap:8px"><b>${esc(m.a)}</b>${crest(m.a,24)}</a></div>
      </div>
      <div class="hpitch" role="region" aria-label="Horizontal match line-ups pitch">
        <svg class="hpitch-lines" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
          <line x1="500" y1="0" x2="500" y2="560" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <circle cx="500" cy="280" r="76" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <circle cx="500" cy="280" r="4" fill="rgba(255,255,255,.22)"/>
          <rect x="0" y="128" width="136" height="304" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <rect x="0" y="206" width="52" height="148" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <rect x="864" y="128" width="136" height="304" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <rect x="948" y="206" width="52" height="148" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
        </svg>
        ${H.xi.map(s=>pitchNode(s,motm===s,predMode)).join('')}
        ${A.xi.map(s=>pitchNode(s,motm===s,predMode)).join('')}
      </div>
      <div class="hpitch-coaches">${coachCard(H)}<div class="faint" style="font-size:11px;text-align:center">★ MOTM · ● Goal · A Assist · ⇄ Sub</div>${coachCard(A)}</div>
    </div>
    <div class="cgrid" style="margin-top:12px">${benchCol(H)}${benchCol(A)}</div>`;
}

function renderMultiSportLineups(m){
  const list=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.filter(p=>p.sport===m.sport):[];
  const side=(team)=>{
    const exact=list.filter(p=>fold(p.team)===fold(team));
    const pool=exact.length?exact:list.slice(0,5);
    const c=typeof coachOf==='function'?coachOf(team):null;
    const count=m.sport==='basketball'?5:m.sport==='tennis'?1:6;
    const r=rnd('msl'+m.id+team);
    return `<div class="card pad"><div class="blk-h">${crest(team,20)} ${esc(team)}<span>${m.sport==='tennis'?'Player card':'Projected starting '+count} ${DEMO}</span></div>
      ${c?`<div style="margin-bottom:10px"><a class="coach-pill" href="${lk('coach',c.team)}">${c.img?`<img class="coach-av" src="${esc(c.img)}" alt="${esc(c.name)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<div><div class="faint" style="font-size:10px">COACH</div><b>${esc(c.name)}</b> · <span class="faint">${esc(c.form)}</span></div></a></div>`:''}
      <div class="sq-grid">${Array.from({length:Math.min(count,Math.max(1,pool.length))},(_,i)=>{const p=pool[i%pool.length];const rt=Math.round(clamp((p.ovr/10)-1.8+(r()-.4)*1.4,6.1,9.7)*10)/10;
        return `<a class="sq-item" href="${lk('player',p.id)}">${p.img?`<span class="pav" style="width:36px;height:36px"><img class="ok" src="${esc(p.img)}" alt="${esc(p.n)}" referrerpolicy="no-referrer" onerror="this.remove()"></span>`:`<span class="pav" style="width:36px;height:36px">${esc(initials(p.n).slice(0,2))}</span>`}<div style="min-width:0;flex:1"><div class="pn">${esc(p.n)}</div><div class="faint" style="font-size:11px">${esc(p.pos)} · ${esc(p.nat)}</div></div><span class="sq-rt" style="background:${rateColor(rt)}">${rt.toFixed(1)}</span></a>`}).join('')}</div></div>`;
  };
  return `<div class="cgrid">${side(m.h)}${side(m.a)}</div>`;
}
