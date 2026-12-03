/* =====================================================================
   Console shell: left navigation rail, Ctrl+K search, and the match
   network on the front page (teams, players, coaches, competition and
   venue of the next big game, drawn from the data already on the site).
   ===================================================================== */
/* dark is the default look; the theme button still switches and is remembered */
if(!document.documentElement.dataset.theme)document.documentElement.dataset.theme='dark';

/* ---------- navigation rail ---------- */
const CX_ICONS={frontpage:'M4 5h16v14H4zM4 10h16M10 10v9',home:'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',predictions:'M4 19l5-6 4 3 7-9M15 7h5v5',players:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c1-4 4-5 7-5s6 1 7 5',
  comps:'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 13v4M8 20h8',live:'M12 12h.01M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',lab:'M9 4h6M10 4v6l-5 9h14l-5-9V4M8 14h8',members:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c1-4 3-5 6-5s5 1 6 5M16 4a3.5 3.5 0 0 1 0 7M17 15c2 .5 3.4 2 4 5'};
function cxMount(){const brand=document.querySelector('header .brand');if(!brand||document.querySelector('.cx-find'))return;
  brand.insertAdjacentHTML('afterend','<a class="cx-find" href="#search"><span>Search</span><kbd>Ctrl K</kbd></a>');
  document.querySelectorAll('header .main-nav a, header .sub-links a').forEach(a=>{const d=CX_ICONS[a.dataset.r];if(d&&!a.querySelector('svg'))a.insertAdjacentHTML('afterbegin',`<svg class="cx-i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`)})}
setTimeout(cxMount,0);
function cxFocusSearch(){const i=document.getElementById('gsearch');if(i){i.focus();i.select()}}
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||String(e.key).toLowerCase()!=='k')return;
  e.preventDefault();if(parseRoute().r==='search')cxFocusSearch();else{location.hash='#search';setTimeout(cxFocusSearch,120)}});

/* ---------- match network ---------- */
const CX={nodes:{}};
const cxTeamKey=t=>cn(t);
function cxFeatured(sport){const now=Date.now();
  const pool=MATCHES.filter(m=>m.ko&&m.sport===sport&&(isLive(m)||(m.st==='ns'&&m.ko>now))&&TI[cxTeamKey(m.h)]&&TI[cxTeamKey(m.a)]);
  const soon=pool.filter(m=>isLive(m)||m.ko<now+9*DAY);
  return (soon.length?soon:pool.sort((a,b)=>a.ko-b.ko).slice(0,10)).sort((a,b)=>hype(b)-hype(a))[0]||null}
function cxPlayers(team,sport){
  if(sport==='soccer')return plTeamPlayers(cxTeamKey(team)).slice(0,3).map(p=>({name:p.n,href:lk('player',p.id),props:[['Position',p.posFull],['Market value',fm(p.val)],['Club',p.tk]]}));
  const list=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.filter(p=>p.sport===sport&&cxTeamKey(p.team)===cxTeamKey(team)):[];
  return list.sort((a,b)=>b.ovr-a.ovr).slice(0,3).map(p=>({name:p.n,href:lk('player',p.id),props:[['Position',p.pos],['Rating',(p.ovr/10).toFixed(1)],['Country',p.nat],['Age',p.age]]}))}
function cxCoach(team,sport){const c=typeof COACH_LIST!=='undefined'&&COACH_LIST.find(x=>x.sport===sport&&cxTeamKey(x.team)===cxTeamKey(team));
  return c?{name:c.name,href:lk('coach',c.team),props:[['Team',c.team],['Country',c.nat],['Age',c.age],['Preferred shape',c.form]]}:null}
function cxModel(m){const nodes={},edges=[];const p=isLive(m)?winProb(m):pre(m),draws=p.d>=.001;
  const add=(key,kind,x,y,o)=>{nodes[key]=Object.assign({key,kind,x,y},o)};
  const link=(a,b,rel)=>edges.push({a,b,rel});
  const odds=[[m.h+' win',pct(p.h)],...(draws?[['Draw',pct(p.d)]]:[]),[m.a+' win',pct(p.a)]];
  add('match','match',380,188,{name:mTitle(m),type:isLive(m)?'Match in play':'Next big match',href:lk('match',m.id),odds:p,props:[['Competition',m.lg||''],['Kick-off',fmtDT(m.ko)],...odds]});
  const cid=matchComp(m);
  add('comp','comp',380,50,{name:m.lg||compName(cid),type:'Competition',href:lk('comp',cid),props:[['Sport',SPORTS[m.sport]],['Round',m.round||'Not listed']]});
  link('match','comp','competition');
  if(m.venue){add('venue','venue',380,322,{name:m.venue,type:'Venue',href:lk('match',m.id),props:[['Hosting',m.h]]});link('match','venue','venue')}
  [['h',m.h,222,68,'home'],['a',m.a,538,692,'away']].forEach(([side,team,x,px,rel])=>{
    const i=TI[cxTeamKey(team)];const players=cxPlayers(team,m.sport),coach=cxCoach(team,m.sport);
    const solo=m.sport==='tennis'; /* the two sides are single players, with no home or away */
    add(side,'team',x,188,{name:team,type:solo?'Competitor':side==='h'?'Home team':'Away team',href:lk('team',cxTeamKey(team)),logo:teamLogoUrl(team),props:[['Model rating (Elo)',i.elo],...(i.rank?[['Rank on this site',ord(i.rank)]]:[]),['Players shown',players.length],['Coach',coach?coach.name:'Not listed']]});
    link('match',side,solo?'':rel);
    players.forEach((pl,n)=>{const k=side+'p'+n;add(k,'player',n===1?px+(side==='h'?-12:12):px,[70,188,306][n],Object.assign({type:'Player'},pl));link(side,k,n===1?'squad':'')});
    if(coach){add(side+'c','coach',x,322,Object.assign({type:'Head coach'},coach));link(side,side+'c','coach')}});
  return{nodes,edges}}
function cxNodeSvg(n){const label=esc(cut(n.name,n.kind==='match'?26:18));let shape,inner='';
  if(n.kind==='match'){shape='<rect class="cx-shape" x="-21" y="-21" width="42" height="42" transform="rotate(45)"/>';inner='<text class="cx-in" y="4">VS</text>'}
  else if(n.kind==='team'){shape='<circle class="cx-shape" r="27"/>';inner=n.logo?`<image href="${esc(n.logo)}" x="-18" y="-18" width="36" height="36" preserveAspectRatio="xMidYMid meet"/>`:`<text class="cx-in" y="4">${esc(initials(n.name))}</text>`}
  else{shape=n.kind==='venue'?'<rect class="cx-shape" x="-14" y="-14" width="28" height="28"/>':'<circle class="cx-shape" r="16"/>';inner=`<text class="cx-in" y="4">${esc(n.kind==='venue'?'V':n.kind==='comp'?'C':dhInit(n.name))}</text>`}
  const drop=n.kind==='team'||n.kind==='match'?47:33;
  return `<a class="cx-node cx-k-${n.kind}${n.key==='match'?' sel':''}" href="${n.href}" data-cx="${n.key}" aria-label="${esc(n.type+': '+n.name)}"><g transform="translate(${n.x} ${n.y})">${shape}${inner}<text y="${drop}">${label}</text></g></a>`}
function cxSide(n){const o=n.odds;
  return `<div class="cx-type cx-k-${n.kind}"><i></i>${esc(n.type)}</div><h3>${esc(n.name)}</h3>
    ${o?`<div class="cx-odds" aria-hidden="true"><i style="flex:${+o.h||.001};background:var(--accent)"></i>${o.d>=.001?`<i style="flex:${+o.d};background:var(--line-2)"></i>`:''}<i style="flex:${+o.a||.001};background:var(--basketball)"></i></div>`:''}
    <dl class="cx-props">${n.props.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="faint cx-hint" style="font-size:12px">Point at any node to inspect it. Select it to open its page.</div>
    <a class="btn sm pri" href="${n.href}">Open ${esc(n.kind==='comp'?'competition':n.kind==='venue'?'match':n.type==='Competitor'?'page':n.kind)}</a>`}
function cxGraph(){const pick=UI.edSport&&UI.edSport!=='all'?UI.edSport:state.sport!=='all'?state.sport:'soccer';
  const m=cxFeatured(pick);if(!m){CX.nodes={};return''}
  const{nodes,edges}=cxModel(m);CX.nodes=nodes;
  const lines=edges.map(e=>{const a=nodes[e.a],b=nodes[e.b];return `<line class="cx-edge" data-a="${e.a}" data-b="${e.b}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`}).join('');
  const rels=edges.filter(e=>e.rel).map(e=>{const a=nodes[e.a],b=nodes[e.b],vertical=Math.abs(a.x-b.x)<40;return `<text class="cx-rel" x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2+(vertical?(b.y<a.y?12:20):-6)}">${e.rel}</text>`}).join('');
  const order=Object.values(nodes);
  return `<section class="cx" aria-label="Match network"><div class="cx-head"><h2>Match network: ${esc(mTitle(m))}</h2><span class="faint">${esc(SPORTS[m.sport])}. Ratings and probabilities come from the Jogametrics model.</span></div>
    <div class="cx-body"><div class="cx-canvas"><svg viewBox="0 0 760 380" role="group" aria-label="Connections around ${esc(mTitle(m))}">${lines}${rels}${order.map(cxNodeSvg).join('')}</svg></div>
    <aside class="cx-side" id="cxside" aria-live="polite">${cxSide(nodes.match)}</aside></div>
    <div class="cx-list">${order.filter(n=>n.key!=='match'&&n.key!=='venue').map(n=>`<a href="${n.href}"><span>${esc(n.name)}</span><span>${esc(n.type)}</span></a>`).join('')}</div></section>`}
function cxSelect(key){const n=CX.nodes[key],side=document.getElementById('cxside');if(!n||!side||side.dataset.key===key)return;side.dataset.key=key;side.innerHTML=cxSide(n);
  document.querySelectorAll('.cx-node').forEach(a=>a.classList.toggle('sel',a.dataset.cx===key));
  document.querySelectorAll('.cx-edge').forEach(l=>l.classList.toggle('hot',key!=='match'&&(l.dataset.a===key||l.dataset.b===key)))}
const cxPoint=e=>{const a=e.target&&e.target.closest&&e.target.closest('[data-cx]');if(a)cxSelect(a.dataset.cx)};
document.addEventListener('mouseover',cxPoint);
document.addEventListener('focusin',cxPoint);
const _cxFront=vFrontpage;
vFrontpage=function(){return cxGraph()+_cxFront()};
