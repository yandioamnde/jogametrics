/* =====================================================================
   Real line-ups for the match page (#match/:id → Line-ups tab)
   1. find the same fixture on ESPN (same day, both clubs matched by name)
      → official starting XI, formation, shirt numbers, positions, subs, cards, goals
   2. no official XI yet / fixture not on ESPN → each club's most recent real XI
      (clearly labelled "Projected")
   3. offline / source down → embedded estimate (goalkeeper-safe, no invented numbers)
   Every player's photo and link belong to that same player: a Transfermarkt portrait
   when the player is in the embedded 500-player set, otherwise the ESPN headshot,
   otherwise initials — never somebody else's picture.
   ===================================================================== */
const LL_COMP={epl:'eng.1','la-liga':'esp.1','serie-a':'ita.1',bundesliga:'ger.1','ligue-1':'fra.1','champions-league':'uefa.champions','europa-league':'uefa.europa'};
/* fixture names the live source spells too differently to match on words alone */
const LL_ALIAS={'Havre Athletic Club':'Le Havre AC','RC Strasbourg Alsace':'Strasbourg'};
const llKey=n=>strip(cn(String(LL_ALIAS[n]||n||'')));
function llSim(a,b){const x=llKey(a),y=llKey(b);if(!x||!y)return 0;if(x===y)return 1;
  const xs=x.split(' ').filter(w=>w.length>2),ys=new Set(y.split(' ').filter(w=>w.length>2));
  const ov=xs.filter(w=>ys.has(w)).length;return ov?ov/Math.max(xs.length,ys.size):0}
const llUtcDay=t=>new Date(t).toISOString().slice(0,10).replace(/-/g,'');

function llFindEvent(m,evs){
  let best=null;
  for(const e of evs){const v=dhEv(e);const eh=v.h.team||{},ea=v.a.team||{};
    const st=llSim(m.h,eh.displayName)+llSim(m.a,ea.displayName),sw=llSim(m.h,ea.displayName)+llSim(m.a,eh.displayName);
    const sc=Math.max(st,sw);if(sc<1.2)continue;
    if(Math.abs(new Date(v.date)-m.ko)>36*3600e3)continue;
    if(!best||sc>best.sc)best={e,sc,hId:st>=sw?eh.id:ea.id,aId:st>=sw?ea.id:eh.id,state:v.state};
  }
  if(best)return best;
  /* fallback for spelling differences on one side ("Stade Brestois 29" vs "Brest"): one club matches
     exactly, kick-off is within 3 hours, and that club plays in no other event that day */
  for(const side of ['h','a']){
    const hits=evs.map(e=>{const v=dhEv(e);const eh=v.h.team||{},ea=v.a.team||{};
      const sh=llSim(m[side],eh.displayName),sa=llSim(m[side],ea.displayName);
      return{e,v,eh,ea,home:sh>=0.99,away:sa>=0.99}}).filter(x=>(x.home||x.away)&&Math.abs(new Date(x.v.date)-m.ko)<=3*3600e3);
    if(hits.length!==1)continue;
    const x=hits[0];const mine=x.home?x.eh:x.ea,other=x.home?x.ea:x.eh;
    return{e:x.e,sc:1,hId:side==='h'?mine.id:other.id,aId:side==='h'?other.id:mine.id,state:x.v.state};
  }
  return null;
}
function llMatchRP(ath,club){
  const n=fold(ath.displayName||''),parts=n.split(' '),ln=fold(ath.lastName||parts[parts.length-1]||'');
  const pool=typeof plTeamPlayers==='function'?plTeamPlayers(club):[];
  let p=pool.find(q=>fold(q.n)===n)||pool.find(q=>{const f=fold(q.n);return ln.length>2&&f.endsWith(' '+ln)&&f[0]===n[0]});
  if(!p){const all=RP.filter(q=>fold(q.n)===n);if(all.length===1)p=all[0]}
  return p||null;
}
function llPerson(x,club,league){
  const a=x.athlete||{};const rp=llMatchRP(a,club);
  const photo=rp&&typeof playerPhotoUrl==='function'&&playerPhotoUrl(rp.id)||(a.id&&DH_ID.test(a.id)?`https://a.espncdn.com/i/headshots/soccer/players/full/${a.id}.png`:'');
  const href=rp?lk('player',rp.id):(a.id&&DH_ID.test(a.id)?lk('dplayer','soccer',league,a.id):'#data');
  const name=a.displayName||a.fullName||'';
  return{club,name,aid:String(a.id||''),short:cut(a.lastName||lastNames(name),13),num:x.jersey||'',pos:(x.position&&x.position.abbreviation)||'',photo,href,st:dhStatMap(x.stats),subIn:!!x.subbedIn,subOut:!!x.subbedOut,rp};
}
/* goals from the match summary, keyed by the scorer's and the assister's athlete id.
   The source's sentence gives the score at that moment ("Everton 0, Liverpool 1") and how it was scored. */
function llGoals(sm){const by={};const add=(id,k,g)=>{if(!id)return;(by[id]=by[id]||{goals:[],assists:[]})[k].push(g)};
  (sm.keyEvents||[]).filter(e=>e.scoringPlay&&!e.shootout).forEach(e=>{
    const p=e.participants||[],ath=i=>((p[i]||{}).athlete)||{},t=String(e.text||''),own=/own/i.test(((e.type||{}).type||'')+((e.type||{}).text||''));
    const num=v=>Number.isFinite(+v)&&v!==null&&v!==''?+v:null;
    const g={min:(e.clock||{}).displayValue||'',kind:(e.type||{}).text||'Goal',own,scorer:ath(0).displayName||'',assist:own?'':ath(1).displayName||'',
      score:((t.match(/([^.!?]+? \d+, [^.!?]+? \d+)\./)||[])[1]||'').trim(),how:own?'':((t.match(/\)\s([^.]+)\./)||[])[1]||'').trim(),
      x:num(e.fieldPositionX),y:num(e.fieldPositionY),gy:num(e.goalPositionY!=null?e.goalPositionY:e.fieldPosition2Y),
      spot:((t.match(/\bto the ((?:bottom|top|high|centre|middle)[^.]*)/i)||[])[1]||'').trim(),
      /* how the chance was made, in the report's own words: "with a through ball", "following a corner" … */
      akind:own?'':((t.match(/Assisted by [^.]+?\s+((?:with an?|following an?) [^.]+)\./)||[])[1]||''),
      pen:/penalty/i.test(t+((e.type||{}).text||'')),fk:/free.?kick/i.test(t+((e.type||{}).text||''))};
    add(String(ath(0).id||''),'goals',g);if(!own)add(String(ath(1).id||''),'assists',g)});
  return by}
/* how a goal was scored, seen from behind the scorer: the last 31 m of the pitch (longer shots sit on its edge) with the shot spot,
   its path and where it crossed the goal line, plus a front view of the goal. Positions come from the
   source (percent of pitch length and width; 100 is the goal being attacked, a higher width value is
   the scorer's left). The source gives no height, so the front view takes it from the report's words
   ("bottom left corner", "top right") and is left out when they say nothing. */
const LLP={k:4,top:12,from:70};
/* ILLUSTRATION ONLY. The source records the shot spot but no pass or dribble positions, so the build-up
   is sketched from the report's words around the real shot spot: where a cross, corner, through ball or
   fast break would typically come from. Every sketch is labelled as such on the page.
   Points are [length %, width %] like the source (100 = goal attacked, higher width = scorer's left). */
function llSketch(g){
  if(g.own||g.pen||g.x==null||g.y==null)return null;
  const S=[g.x,g.y],side=g.y>=50?1:-1,a=g.akind.toLowerCase(),who=g.assist?lastNames(g.assist):'';
  const P=(x,y)=>[Math.min(99.5,Math.max(LLP.from+.5,x)),Math.min(99.5,Math.max(.5,y))];
  if(/corner/.test(a))return{kind:'corner',pass:{from:P(99.5,side>0?99.5:.5),to:S,curve:true},who};
  if(/cross/.test(a))return{kind:'cross',pass:{from:P(91,side>0?93:7),to:S,curve:true},who};
  if(/through/.test(a)){const R=P(g.x-6,g.y-side*3);return{kind:'through ball',pass:{from:P(g.x-22,g.y-side*12),to:R},drib:{from:R,to:S},who}}
  if(/fast break/.test(a)){const R=P(g.x-13,g.y-side*9);return{kind:'fast break',pass:{from:P(LLP.from+.5,g.y-side*22),to:R},drib:{from:R,to:S},who}}
  if(g.assist)return{kind:'pass',pass:{from:P(g.x-11,g.y-side*15),to:S},who};
  if(g.fk)return null;
  return{kind:'solo run',drib:{from:P(g.x-14,g.y-side*10),to:S}};
}
function llShotSvg(g){
  if(g.x==null||g.y==null||g.gy==null)return'';
  const {k,top}=LLP,W=68*k,H=top+(100-LLP.from)*1.05*k;
  const sx=y=>(100-y)/100*68*k,sy=x=>top+(100-x)/100*105*k,m=v=>v*k,c=34*k,f=v=>v.toFixed(1);
  const x0=sx(Math.min(99,Math.max(1,g.y))),y0=sy(Math.min(99.5,Math.max(LLP.from+1,g.x))),x1=sx(g.gy),y1=top;
  const dist=Math.round(Math.hypot((100-g.x)*1.05,(g.y-50)*.68));const ax=m(Math.sqrt(9.15**2-5.5**2));
  const lines=`<rect class="gd-l" x="${f(c-m(20.16))}" y="${top}" width="${f(m(40.32))}" height="${f(m(16.5))}"/><rect class="gd-l" x="${f(c-m(9.16))}" y="${top}" width="${f(m(18.32))}" height="${f(m(5.5))}"/>
    <path class="gd-l" d="M${f(c-ax)} ${f(top+m(16.5))} A${f(m(9.15))} ${f(m(9.15))} 0 0 0 ${f(c+ax)} ${f(top+m(16.5))}"/><circle class="gd-dot" cx="${c}" cy="${f(top+m(11))}" r="1.6"/>
    <line class="gd-l" x1="0" y1="${top}" x2="${W}" y2="${top}"/><rect class="gd-net" x="${f(c-m(3.66))}" y="${top-8}" width="${f(m(7.32))}" height="8"/>`;
  /* sketched build-up (see llSketch) */
  const sk=llSketch(g),pt=p=>[sx(p[1]),sy(p[0])];let skSvg='';
  if(sk){
    if(sk.pass){const[a,b]=[pt(sk.pass.from),pt(sk.pass.to)];
      const q=sk.pass.curve?[(a[0]+b[0])/2+(c-(a[0]+b[0])/2)*.35,Math.min(a[1],b[1])-m(3)]:null;
      const end=q||a,ang=Math.atan2(b[1]-end[1],b[0]-end[0]),h=7,hx=v=>f(b[0]-h*Math.cos(ang+v)),hy=v=>f(b[1]-h*Math.sin(ang+v));
      skSvg+=`<path class="gd-pass" d="M${f(a[0])} ${f(a[1])} ${q?`Q${f(q[0])} ${f(q[1])} `:'L'}${f(b[0])} ${f(b[1])}"/><path class="gd-pass-h" d="M${f(b[0])} ${f(b[1])}L${hx(.45)} ${hy(.45)}L${hx(-.45)} ${hy(-.45)}Z"/><circle class="gd-mate" cx="${f(a[0])}" cy="${f(a[1])}" r="4"/>${sk.who?(()=>{const anc=a[0]>W*.65?'end':a[0]<W*.35?'start':'middle',tx=anc==='end'?a[0]-7:anc==='start'?a[0]+7:a[0];
        return`<text class="gd-txt" x="${f(tx)}" y="${f(a[1]>H-14?a[1]-8:a[1]+14)}" text-anchor="${anc}">${esc(cut(sk.who,18))}</text>`})():''}`}
    if(sk.drib){const[a,b]=[pt(sk.drib.from),pt(sk.drib.to)],n=7,L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;
      skSvg+=`<polyline class="gd-drib" points="${Array.from({length:n+1},(_,i)=>{const t=i/n,w=i%n?(i%2?4:-4):0;return f(a[0]+(b[0]-a[0])*t+nx*w)+','+f(a[1]+(b[1]-a[1])*t+ny*w)}).join(' ')}"/>`}
  }
  const label=`${g.own?'Own goal':'Shot'} from ${dist} metres${g.spot?', into the '+g.spot:''}${sk?`. Build-up sketched as a ${sk.kind}${sk.who?' from '+sk.who:''}: an illustration, not the real path`:''}`;
  const pitch=`<svg class="gd-pitch" viewBox="0 0 ${W} ${f(H)}" role="img" aria-label="${esc(label)}">
    <rect class="gd-bg" width="${W}" height="${f(H)}"/>${lines}${skSvg}
    <line class="gd-path" x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"/><circle class="gd-from" cx="${f(x0)}" cy="${f(y0)}" r="5"/><circle class="gd-ball" cx="${f(x1)}" cy="${f(y1-3)}" r="3.6"/></svg>`;
  let face='';
  if(g.spot){const s=24,gw=7.32*s,gh=2.44*s,pad=8,hgt=/bottom|low/i.test(g.spot)?.2:/top|high/i.test(g.spot)?.8:.5;
    const bx=pad+Math.min(.95,Math.max(.05,(55.38-g.gy)/10.76))*gw,by=pad+gh*(1-hgt);
    face=`<svg class="gd-face" viewBox="0 0 ${f(gw+pad*2)} ${f(gh+pad+4)}" role="img" aria-label="${esc('Into the '+g.spot)}">
      <rect class="gd-netface" x="${pad}" y="${pad}" width="${f(gw)}" height="${f(gh)}"/><path class="gd-post" d="M${pad} ${f(gh+pad+4)}V${pad}H${f(gw+pad)}V${f(gh+pad+4)}"/>
      <line class="gd-l" x1="0" y1="${f(gh+pad+3)}" x2="${f(gw+pad*2)}" y2="${f(gh+pad+3)}"/><circle class="gd-ball" cx="${f(bx)}" cy="${f(by)}" r="6"/></svg>`}
  return `<div class="gd">${pitch}${sk?`<div class="gd-key"><span><i class="k-shot"></i>Shot (recorded)</span>${sk.pass?'<span><i class="k-pass"></i>Pass (sketch)</span>':''}${sk.drib?'<span><i class="k-drib"></i>Dribble (sketch)</span>':''}</div>`:''}${face?`<div class="gd-side">${face}<div class="faint">${esc(g.spot)}</div></div>`:''}</div>
    <div class="faint gd-cap">${g.own?'Own goal, position as recorded':`${dist} m out`} · seen from behind the ${g.own?'player':'scorer'}${sk?`<br><b>Illustration:</b> the ${esc(sk.kind)}${g.akind?` (“${esc(g.akind)}”)`:''} is drawn from the match report's words, not the real path. Only the shot is recorded.`:''}</div>`}
function llGoalCard(P,G){const og=G.goals.filter(g=>g.own).length,n=G.goals.length-og,a=G.assists.length;
  const head=[n?`${n} ${n>1?'goals':'goal'}`:'',og?`${og} ${og>1?'own goals':'own goal'}`:'',a?`${a} ${a>1?'assists':'assist'}`:''].filter(Boolean).join(' · ');
  const row=(g,asst)=>`<li><span class="ll-gmin mono">${esc(g.min)}</span><div>${asst?`<b>Assist</b> for ${esc(g.scorer)}`:`<b>${esc(g.own?'Own goal':g.kind)}</b>${g.how?` · ${esc(g.how)}`:''}${g.assist?`<div class="faint">Assist: ${esc(g.assist)}</div>`:''}`}${g.score?`<div class="faint mono">${esc(g.score)}</div>`:''}${llShotSvg(g)}</div></li>`;
  return `<div class="ll-gcard card" data-gfor="${esc(P.aid)}" role="dialog" aria-label="${esc(P.name)}: ${esc(head)}" hidden>
    <div class="ll-gcard-h">${llAv(P,34)}</span><div><b>${esc(P.name)}</b><div class="faint">${esc(head)}</div></div><button class="btn sm" data-llclose aria-label="Close">✕</button></div>
    <ul>${G.goals.map(g=>row(g,false)).join('')}${G.assists.map(g=>row(g,true)).join('')}</ul>
    <a class="btn sm pri" href="${P.href}">Player page →</a></div>`}
function llRate(P,res){const s=P.st,gk=P.pos==='G';
  const v=6.4+(+s.totalGoals||0)*1.0+(+s.goalAssists||0)*0.6+(+s.shotsOnTarget||0)*0.12+(+s.saves||0)*0.22-(+s.yellowCards||0)*0.35-(+s.redCards||0)*1.6-(+s.ownGoals||0)*0.8-(gk?(+s.goalsConceded||0)*0.2:0)+res;
  return Math.round(clamp(v,4.5,9.9)*10)/10}
function llAv(P,size){const u=dhSafeUrl(P.photo);
  return `<span class="pn-av"${size?` style="width:${size}px;height:${size}px"`:''}${typeof phAttrs==='function'?phAttrs(P.name,'soccer',P.club):''}>${u?`<img src="${esc(u)}" alt="${esc(P.name)}" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:''}<span>${esc(initials(P.name).slice(0,2))}</span>`}

function llSide(name,r,league,done,res){
  const rows=dhLineRows(r);
  const nodes=[];
  rows.forEach((arr,li)=>arr.forEach((x,i)=>{const P=llPerson(x,name,league);
    nodes.push({P,li,i,n:arr.length,rows:rows.length,rating:done?llRate(P,res):null})}));
  const bench=(r.roster||[]).filter(x=>!x.starter).map(x=>llPerson(x,name,league));
  return{name,form:r.formation||'',nodes,bench,avgR:done&&nodes.length?avg(nodes,n=>n.rating):null};
}
function llNode(N,side,isMotm,done,G){
  const xPct=N.rows>1?6+N.li*(40/(N.rows-1)):10;let y=10+(N.i+1)/(N.n+1)*80;
  const X=side==='h'?xPct:100-xPct;if(side==='a')y=100-y;
  const P=N.P,s=done?P.st:{},ev=[];
  if(isMotm)ev.push('<span class="pn-ev motm" title="Player of the Match (derived)">★</span>');
  if(+s.totalGoals)ev.push(`<span class="pn-ev goal" title="${+s.totalGoals} goal(s)">${+s.totalGoals>1?+s.totalGoals:'●'}</span>`);
  if(+s.goalAssists)ev.push(`<span class="pn-ev ast" title="${+s.goalAssists} assist(s)">A</span>`);
  if(+s.yellowCards)ev.push('<span class="pn-ev yc" title="Yellow card"></span>');
  if(+s.redCards)ev.push('<span class="pn-ev yc" style="background:#e03131" title="Red card"></span>');
  if(done&&P.subOut)ev.push('<span class="pn-ev sub" title="Substituted off">⇄</span>');
  const pill=N.rating!=null?`<span class="pn-rate" style="background:${rateColor(N.rating)}">${N.rating.toFixed(1)}</span>`:`<span class="pn-rate" style="background:#2c3546;color:#e5e9f0" title="Position">${esc(P.pos==='G'?'GK':P.pos)}</span>`;
  const gk=done&&G&&P.aid&&G[P.aid]?` data-llgoal="${esc(P.aid)}"`:'';
  return `<a class="pn-node${gk?' has-goal':''}" href="${P.href}"${gk} style="left:${X}%;top:${y}%" title="${esc(P.name+(P.pos?' · '+P.pos:''))}">${llAv(P)}${ev.join('')}</span>${pill}<span class="pn-lbl"><span class="faint">${esc(P.num)}</span> ${esc(P.short)}</span></a>`;
}
function llCoach(team){const c=typeof coachOf==='function'?coachOf(team):null;
  return `<a class="coach-pill" href="${lk('coach',team)}">${c&&c.img?`<img class="coach-av" src="${esc(c.img)}" alt="${esc(c.name)}" referrerpolicy="no-referrer" data-onerror="rm">`:`<span class="coach-av fb">${esc(initials(c?c.name:team).slice(0,2))}</span>`}<div><div class="faint" style="font-size:10px;text-transform:uppercase;letter-spacing:.06em">Manager</div><b>${esc(c?c.name:'Head coach')}</b></div></a>`}
function llBench(S,title,done,G){
  return `<div class="card" style="overflow:hidden"><div class="grp-h">${crest(S.name,16)} ${esc(S.name)} · ${esc(title)} (${S.bench.length})</div>
    ${S.bench.length?`<div class="sq-grid">${S.bench.map(P=>`<a class="sq-item" href="${P.href}"${done&&G&&P.aid&&G[P.aid]?` data-llgoal="${esc(P.aid)}"`:''}>${dhPic(P.photo,P.name,32,'',{s:'soccer',c:P.club})}<div style="min-width:0;flex:1"><div class="pn" style="font-size:13px">${esc(P.name)}</div><div class="faint" style="font-size:11px">${esc([P.num?'#'+P.num:'',P.pos==='G'?'GK':P.pos].filter(Boolean).join(' · '))}${done&&P.subIn?' · <b class="pos">came on ↑</b>':''}</div></div></a>`).join('')}</div>`:'<div class="empty">No substitutes listed.</div>'}</div>`}

function llRender(m,H,A,info){
  const done=info.kind==='match'&&info.state!=='pre';
  const G=info.goals||{};
  const nodes=[...H.nodes.map(n=>[n,'h']),...A.nodes.map(n=>[n,'a'])];
  const motm=done?nodes.slice().sort((a,b)=>b[0].rating-a[0].rating)[0]:null;
  const avgPill=S=>S.avgR!=null?`<span class="hp-avg" style="background:${rateColor(S.avgR)}">${S.avgR.toFixed(2)}</span>`:'';
  return `<div class="ll-note card">${info.kind==='match'
      ?`<b>${info.state==='pre'?'Confirmed line-ups':'Official line-ups'}</b> · ${esc(dhDay(info.date))} · ${dhTag('espn')} <a href="${lk('dmatch','soccer',info.league,info.id)}">Full match stats →</a>${done?'<span class="faint"> · ratings derived from player stats</span>':''}`
      :`<b>Projected XI</b> — each club's most recent real starting line-up${info.lastH?` (${esc(H.name)}: ${esc(info.lastH)}`:''}${info.lastA?`; ${esc(A.name)}: ${esc(info.lastA)})`:info.lastH?')':''}. Official line-ups replace this about an hour before kick-off. ${dhTag('espn')}`}</div>
    <div class="card hpitch-wrap">
      <div class="hpitch-bar">
        <div class="hp-team"><a href="${lk('team',m.h)}" style="text-decoration:none;display:flex;align-items:center;gap:8px">${crest(m.h,24)}<b>${esc(m.h)}</b></a>${avgPill(H)}</div>
        <div class="hp-forms"><div class="hp-f"><span class="mono">${esc(H.form)}</span>${kitSvg(m.h,24)}</div><div class="hp-f"><span class="mono">${esc(A.form)}</span>${kitSvg(m.a,24)}</div></div>
        <div class="hp-team r">${avgPill(A)}<a href="${lk('team',m.a)}" style="text-decoration:none;display:flex;align-items:center;gap:8px"><b>${esc(m.a)}</b>${crest(m.a,24)}</a></div>
      </div>
      <div class="hpitch" role="region" aria-label="Match line-ups pitch">
        <svg class="hpitch-lines" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
          <line x1="500" y1="0" x2="500" y2="560" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <circle cx="500" cy="280" r="76" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <circle cx="500" cy="280" r="4" fill="rgba(255,255,255,.22)"/>
          <rect x="0" y="128" width="136" height="304" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <rect x="0" y="206" width="52" height="148" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <rect x="864" y="128" width="136" height="304" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
          <rect x="948" y="206" width="52" height="148" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/>
        </svg>
        ${nodes.map(([n,s])=>llNode(n,s,motm&&motm[0]===n,done,G)).join('')}
        ${done?[...H.nodes,...A.nodes].map(n=>n.P).concat(H.bench,A.bench).filter(P=>P.aid&&G[P.aid]).map(P=>llGoalCard(P,G[P.aid])).join(''):''}
      </div>
      <div class="hpitch-coaches">${llCoach(m.h)}<div class="faint" style="font-size:11px;text-align:center">${done?`★ MOTM · ● Goal · A Assist · ⇄ Subbed off${Object.keys(G).length?' · click a scorer for goal details':''}`:'Pills show each player\'s listed position'}</div>${llCoach(m.a)}</div>
    </div>
    <div class="cgrid" style="margin-top:12px">${llBench(H,info.kind==='match'?'Substitutes':'Bench in last match',done,G)}${llBench(A,info.kind==='match'?'Substitutes':'Bench in last match',done,G)}</div>`;
}

function llFallback(m,why){
  return `<div class="ll-note card"><b>Estimated line-up</b> — ${esc(why)}. Built from the embedded 500-player dataset, so clubs with missing players show empty slots instead of guesses.</div>${_llOrigLineups(m)}`}

/* projected: latest completed match of each club in this competition */
function llProjected(m,league,ids){
  const withIds=(hId,aId)=>dhAsync([['schedule',{sport:'soccer',league,id:hId}],['schedule',{sport:'soccer',league,id:aId}]],(sH,sA)=>{
    const last=sd=>dhBad(sd)?null:(sd.events||[]).filter(e=>dhEv(e).state==='post').sort((a,b)=>new Date(b.date)-new Date(a.date))[0]||null;
    const eH=last(sH),eA=last(sA);
    if(!eH||!eA)return llFallback(m,'no recent line-ups published for one of the clubs');
    return dhAsync([['summary',{sport:'soccer',league,id:eH.id}],['summary',{sport:'soccer',league,id:eA.id}]],(smH,smA)=>{
      const pick=(sm,id)=>dhBad(sm)?null:(sm.rosters||[]).find(r=>r.team&&String(r.team.id)===String(id)&&(r.roster||[]).some(x=>x.starter));
      const rH=pick(smH,hId),rA=pick(smA,aId);
      if(!rH||!rA)return llFallback(m,'recent line-ups are not available');
      const desc=(e,id)=>{const v=dhEv(e);const opp=[v.h,v.a].map(dhSide).find(s=>String(s.id)!==String(id));return `vs ${opp?opp.name:'?'}, ${dhDay(v.date)}`};
      return llRender(m,llSide(m.h,rH,league,false,0),llSide(m.a,rA,league,false,0),{kind:'proj',lastH:desc(eH,hId),lastA:desc(eA,aId)});
    },dhSkel(5));
  },dhSkel(5));
  if(ids)return withIds(ids.h,ids.a);
  return dhAsync([['teams',{sport:'soccer',league}]],td=>{
    if(dhBad(td))return llFallback(m,'the live line-up source is unavailable');
    const teams=((((td.sports||[])[0]||{}).leagues||[])[0]||{}).teams||[];
    const find=n=>{let b=null;teams.forEach(({team:t})=>{const s=llSim(n,t.displayName);if(s>=0.5&&(!b||s>b.s))b={s,id:t.id}});return b&&b.id};
    const h=find(m.h),a=find(m.a);
    if(!h||!a)return llFallback(m,'one of the clubs is not listed by the live source for this competition');
    return withIds(h,a);
  },dhSkel(5));
}

const _llOrigLineups=renderSoccerLineups;
renderSoccerLineups=function(m){
  const league=m&&LL_COMP[m.comp];
  if(!league||!isFinite(m.ko))return _llOrigLineups(m);
  const days=uniq([llUtcDay(m.ko),llUtcDay(m.ko-864e5)]);
  return `<div class="ll">${dhAsync(days.map(d=>['scoreboard',{sport:'soccer',league,dates:d}]),(...sbs)=>{
    if(sbs.every(dhBad))return llFallback(m,'the live line-up source is unavailable');
    const hit=llFindEvent(m,sbs.filter(x=>!dhBad(x)).flatMap(x=>x.events||[]));
    if(!hit)return llProjected(m,league,null);
    return dhAsync([['summary',{sport:'soccer',league,id:hit.e.id}]],sm=>{
      if(dhBad(sm))return llProjected(m,league,{h:hit.hId,a:hit.aId});
      const rs=sm.rosters||[];const get=id=>rs.find(r=>r.team&&String(r.team.id)===String(id)&&(r.roster||[]).some(x=>x.starter));
      const rH=get(hit.hId),rA=get(hit.aId);
      if(!rH||!rA)return llProjected(m,league,{h:hit.hId,a:hit.aId});
      const st=((((sm.header||{}).competitions||[])[0]||{}).status||{}).type||{};
      const done=st.state&&st.state!=='pre';
      const sc=id=>{const c=((((sm.header||{}).competitions||[])[0]||{}).competitors||[]).find(c=>String(c.team&&c.team.id)===String(id));return c?+c.score:0};
      const res=(a,b)=>!done?0:sc(a)>sc(b)?0.35:sc(a)<sc(b)?-0.3:0;
      return llRender(m,llSide(m.h,rH,league,done,res(hit.hId,hit.aId)),llSide(m.a,rA,league,done,res(hit.aId,hit.hId)),{kind:'match',state:st.state,date:hit.e.date,league,id:hit.e.id,goals:llGoals(sm)});
    },dhSkel(6));
  },dhSkel(6))}</div>`;
};

/* clicking a player who scored or assisted opens their goal card instead of leaving the page;
   the card links on to the player page. Clicking elsewhere or Escape closes it. */
function llCloseCards(){document.querySelectorAll('.ll-gcard:not([hidden])').forEach(c=>{c.hidden=true})}
if(typeof document!=='undefined'){ // the smoke test loads this file without a page
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;
  if(t.closest('[data-llclose]')){llCloseCards();return}
  const trig=t.closest('[data-llgoal]');
  if(!trig){if(!t.closest('.ll-gcard'))llCloseCards();return}
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
  const root=trig.closest('.ll'),card=root&&root.querySelector(`.ll-gcard[data-gfor="${CSS.escape(trig.dataset.llgoal)}"]`);
  if(!card)return;e.preventDefault();
  const was=!card.hidden;llCloseCards();if(was)return;
  const pitch=card.parentElement,W=pitch.clientWidth,Hh=pitch.clientHeight;card.hidden=false;
  const cw=card.offsetWidth,ch=card.offsetHeight;let x=W/2-cw/2,y=Hh/2-ch/2;
  if(pitch.contains(trig)){const r=trig.getBoundingClientRect(),p=pitch.getBoundingClientRect();x=r.left-p.left+r.width/2-cw/2;y=r.bottom-p.top+6;if(y+ch>Hh)y=r.top-p.top-ch-6}
  card.style.left=Math.max(6,Math.min(W-cw-6,x))+'px';card.style.top=Math.max(6,Math.min(Hh-ch-6,y))+'px';
  if(!pitch.contains(trig))pitch.scrollIntoView({block:'nearest',behavior:'smooth'});
  const b=card.querySelector('[data-llclose]');if(b)b.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{if(e.key==='Escape')llCloseCards()});
}

/* ---------------- results sync ----------------
   The embedded fixtures are a snapshot. On load, every fixture from the last 200 days that
   should be over but is still "not started" is looked up on ESPN (one request per league and
   month, both clubs matched by name) and given its real final score, so tables, form and the
   coach market stay current without a rebuild. */
const LL_SYNC_DAYS=200;
const llMonth=t=>llUtcDay(t).slice(0,6);
async function llSyncResults(){
  if(typeof MATCHES==='undefined')return;
  const now=Date.now();
  const pend=MATCHES.filter(m=>m.src==='fx'&&m.st==='ns'&&LL_COMP[m.comp]&&isFinite(m.ko)&&m.ko<now-110*60e3&&m.ko>now-LL_SYNC_DAYS*864e5);
  if(!pend.length)return;
  /* the source files games under US dates, so a kick-off early on the 1st can sit in the month before */
  const keys=new Set();pend.forEach(m=>[llMonth(m.ko),llMonth(m.ko-864e5)].forEach(d=>keys.add(LL_COMP[m.comp]+'|'+d)));
  const ev={};
  await Promise.all([...keys].map(async k=>{const[league,dates]=k.split('|');try{const d=await dhGet('scoreboard',{sport:'soccer',league,dates,limit:'300'});(ev[league]=ev[league]||[]).push(...(d.events||[]))}catch(e){}}));
  let n=0;
  pend.forEach(m=>{const hit=llFindEvent(m,ev[LL_COMP[m.comp]]||[]);if(!hit||hit.state!=='post')return;
    const type=(((((hit.e.competitions||[])[0]||{}).status||hit.e.status||{}).type)||{});if(type.completed===false)return; /* postponed or abandoned */
    const cs=((hit.e.competitions||[])[0]||{}).competitors||[];const sc=id=>{const c=cs.find(x=>String((x.team||{}).id)===String(id));if(!c)return NaN;return +(c.score&&typeof c.score==='object'?c.score.displayValue:c.score)};
    const hs=sc(hit.hId),as=sc(hit.aId);if(!isFinite(hs)||!isFinite(as))return;
    m.st='ft';m.hs=hs;m.as=as;m.time='';m.synced=true;n++});
  LL_SYNC.n=n;LL_SYNC.at=Date.now();
  if(n){if(typeof arCanRedraw!=='function')render();else if(arCanRedraw())arRedraw();else AR.dirty=true}
}
const LL_SYNC={n:0,at:0};
setTimeout(()=>{llSyncResults().catch(e=>console.warn('[results sync]',e))},400);
