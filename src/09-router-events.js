/* =====================================================================
   router, header/nav upgrade, sport competitions dropdown, and events
   ===================================================================== */
const UI={car:0,hd:'today',tab:{},cs:{},pss:false,gq:'',hof:25,nn:30,sq:'',anSport:'soccer',anSys:'',anPhase:'attack',anTeam:'',anSev:'all',anHor:'both',anQ:'',anRisk:{inj:55,tac:60,fin:45,leg:30},edSlide:0,edSport:'all',
  solver:{cat:'tactics',item:'',club:''},
  mf:{range:'today',date:'',comp:'all',status:'all',q:'',n:100},
  nf:{sport:'all',kind:'all',when:'any',q:'',mine:false},
  fo:{cat:'all',sort:'hot',status:'all',q:''},
  ratings:{comp:'all',season:'all',per:'month',tag:''}};

/* default to dark sports palette unless user saved a theme */
try{if(!store.get('fieldglass.theme',null))document.documentElement.dataset.theme='dark'}catch(e){}

/* enhance Fieldglass's original match centre and player detail with deep links */
const _origCentre=centre;
centre=function(m){let h=_origCentre(m);if(!m)return h;
  return h.replace('<div class="blk btns">',`<div class="blk btns"><a class="btn" href="${lk('match',m.id)}" style="text-decoration:none">Full match page →</a>`)};
const _origPdetailReal=pdetailReal;
pdetailReal=function(p){let h=_origPdetailReal(p);if(!p)return h;
  const club=cn(p.team);const L=plLatest(p);const gk=isGK(p);
  const spec=typeof footballSpec==='function'?footballSpec(p,L):null;
  if(p.val==null)h=h.replace('€nullm',L?(gk?L.cs+' CS':(L.g+L.a)+' G+A'):'—');
  const kpiStrip=L?`<div class="facts" style="margin:10px 0 12px">${gk
    ?`<div class="fact"><div class="l">26/27 Apps</div><div class="v">${L.apps}</div></div><div class="fact"><div class="l">Clean sheets</div><div class="v">${L.cs}</div></div><div class="fact"><div class="l">Conceded</div><div class="v">${L.ga}</div></div><div class="fact"><div class="l">GA / app</div><div class="v">${L.apps?(L.ga/L.apps).toFixed(2):'–'}</div></div>`
    :`<div class="fact"><div class="l">26/27 Apps</div><div class="v">${L.apps}</div></div><div class="fact"><div class="l">Goals</div><div class="v">${L.g}</div></div><div class="fact"><div class="l">Assists</div><div class="v">${L.a}</div></div><div class="fact"><div class="l">G+A / app</div><div class="v">${L.apps?((L.g+L.a)/L.apps).toFixed(2):'–'}</div></div>`}</div>`:'';
  const roleNote=spec?`<div class="note" style="margin:8px 0 10px;font-size:12px"><b>${esc(spec.role)}</b> — ${esc(spec.summary)}</div>`:'';
  h=h.replace(`<h2 style="margin-top:4px">${esc(p.n)}</h2>`,`<div style="display:flex;align-items:center;gap:12px;margin-top:6px">${playerAvatar(p,54)}<div><h2 style="margin:0">${esc(p.n)}</h2>${spec?`<div class="faint" style="font-size:12px;margin-top:2px">${esc(spec.role)}${L?' · 26/27: '+L.apps+' apps · '+(gk?L.cs+' CS':L.g+'G '+L.a+'A ('+(L.g+L.a)+' G+A)'):''}</div>`:''}</div></div>${roleNote}${kpiStrip}`);
  return h.replace('<div class="btns" style="margin-top:12px">',`<div class="btns" style="margin-top:12px"><a class="btn pri sm" href="${lk('player',p.id)}" style="text-decoration:none">Full player profile →</a>${p.espnId?`<a class="btn sm" href="${lk('dplayer','soccer',p.lg||'eng.1',p.espnId)}" style="text-decoration:none">Live ESPN stats →</a>`:''}${TI[club]?`<a class="btn sm" href="${lk('team',club)}" style="text-decoration:none">${esc(club)} page</a>`:''}`)};
const _origPtable=ptable;
ptable=function(){const q=state.q.trim().toLowerCase();const sortBy=UI.plSort||'val';const lim=UI.plLim||80;
  const gaOf=p=>{const L=plLatest(p);return L?L.g+L.a:0};
  const gOf=p=>{const L=plLatest(p);return L?L.g:0};
  const valOf=p=>p.val!=null?p.val:-1;
  const ps=curPL().filter(p=>inSport(p.sport)&&(!q||fold(p.n+' '+p.team+' '+(p.nat||'')).includes(fold(q)))).sort((a,b)=>sortBy==='val'?(valOf(b)-valOf(a))||(gaOf(b)-gaOf(a)):sortBy==='g'?(gOf(b)-gOf(a))||(gaOf(b)-gaOf(a)):(gaOf(b)-gaOf(a))||(valOf(b)-valOf(a)));
  if(!ps.length)return'<div class="empty">No players match</div>';
  const show=ps.slice(0,lim);
  const sortBar=`<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid var(--line)"><span class="faint" style="font-size:12px">${ps.length.toLocaleString()} top-flight footballers · sorted by ${sortBy==='val'?'market value':sortBy==='g'?'26/27 goals':'26/27 G+A'}</span><div class="seg"><button class="${sortBy==='val'?'on':''}" data-sh="plsort" data-v="val">Market value</button><button class="${sortBy==='ga'?'on':''}" data-sh="plsort" data-v="ga">26/27 G+A</button><button class="${sortBy==='g'?'on':''}" data-sh="plsort" data-v="g">Goals</button></div></div>`;
  return sortBar+`<table class="ptbl"><thead><tr><th>Player</th><th class="hide-s">Pos</th><th class="hide-s">Age</th><th class="r">Value</th><th class="r">26/27 G+A</th><th class="hide-s">12m</th></tr></thead><tbody>
   ${show.map(p=>{const L=plLatest(p);const g=L?L.g:0,a=L?L.a:0,apps=L?L.apps:0;return`<tr class="${p.i===state.psel?'sel':''}" data-act="player" data-i="${p.i}"><td><div style="display:flex;align-items:center;gap:10px">${playerAvatar(p,34)}<div><div class="pn">${esc(p.n)}</div><div class="pt">${crest(p.tk,14)} ${esc(p.team)}</div></div></div></td><td class="hide-s">${p.pos}</td><td class="hide-s mono">${p.age}</td><td class="r mono" style="font-weight:600">${p.val!=null?'€'+p.val+'m':'–'}</td><td class="r mono" title="${apps} apps · ${g}G ${a}A">${L?(isGK(p)?L.cs+' CS':(g+a)+' <span class="faint">('+g+'G '+a+'A)</span>'):'–'}</td><td class="r mono hide-s ${p.ch==null?'faint':p.ch>=0?'pos':'neg'}">${p.ch==null?'–':sgn(p.ch*100,0)+'%'}</td></tr>`}).join('')}</tbody></table>${ps.length>lim?`<div style="padding:10px;text-align:center"><button class="btn sm" data-sh="plmore">Show more (${ps.length-lim} remaining)</button></div>`:''}`};

/* ---------- header, trending bar & floating sport competitions menu ---------- */
const ICONS={
  data:'<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
  matches:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v4m0 10v4M3 12h4m10 0h4M12 8l3.2 2.4-1.2 3.6h-4l-1.2-3.6z"/></svg>',
  news:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2V5z"/><path d="M17 9h3v8a2 2 0 0 1-2 2h-1"/><path d="M8 9h5M8 13h5M8 16h3"/></svg>',
  forum:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4V6z"/><path d="M8 9h8M8 12.5h5"/></svg>',
  ratings:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg>',
  analytics:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/><circle cx="19" cy="8" r="1.5"/></svg>',
  search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.2-4.2"/></svg>',
  profile:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.8 5-5.5 8-5.5s6.4 1.7 8 5.5"/></svg>'
};

(function upgradeShell(){
  document.title='Jogametrics · Sports Analytics';
  const hdr=document.querySelector('header');
  if(hdr){
    const tr=document.createElement('div');tr.id='trend';tr.className='trend';
    hdr.parentNode.insertBefore(tr,hdr);
    hdr.innerHTML=`<div class="top">
      <a class="brand" href="#frontpage" aria-label="Jogametrics front page">
        <svg viewBox="0 0 26 26" aria-hidden="true"><rect x="2" y="2" width="22" height="22" rx="6" style="fill:none;stroke:var(--accent);stroke-width:2.1"/><path d="M7 16.5l3.5-4 3 2.5 5-6" style="fill:none;stroke:var(--ink);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"/><circle cx="18.5" cy="9" r="2" style="fill:var(--accent)"/></svg>
        <span>Jogametrics</span>
      </a>
      <nav id="nav" class="main-nav" aria-label="Main sections">
        <a href="#frontpage" data-r="frontpage"><span>Front Page</span></a>
        <a href="#home" data-r="home"><span>Dashboard</span></a>
        <a href="#data" data-r="data">${ICONS.data}<span>Live Data</span></a>
        <a href="#matches" data-r="matches">${ICONS.matches}<span>Matches</span></a>
        <a href="#marketplace" data-r="scout">${ICONS.profile}<span>Scouting</span></a>
        <a href="#news" data-r="news">${ICONS.news}<span>News</span></a>
        <a href="#forum" data-r="forum">${ICONS.forum}<span>Forum</span></a>
        <a href="#ratings" data-r="ratings">${ICONS.ratings}<span>Ratings</span></a>
        <a href="#analytics" data-r="analytics">${ICONS.analytics}<span>Tactics</span></a>
      </nav>
      <div class="sub-links" aria-label="More tools">
        <a href="#predictions" data-r="predictions">Predictions</a>
        <a href="#players" data-r="players">Players</a>
        <a href="#comps" data-r="comps">Leagues</a>
        <a href="#live" data-r="live">Live</a>
        <a href="#lab" data-r="lab">Lab</a>
        <a href="#members" data-r="members">Members</a>
      </div>
      <div class="hdr-acts">
        <a class="icon-btn" href="#search" data-r="search" aria-label="Search site" title="Search">${ICONS.search}</a>
        <a class="icon-btn" href="#profile" data-r="profile" aria-label="Profile & diary" title="Profile">${ICONS.profile}</a>
        <button class="icon-btn" data-act="theme" aria-label="Toggle theme" title="Toggle theme"><svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round"/></svg></button>
      </div>
    </div>`;
  }
  if(!document.getElementById('spdrop')){
    const dd=document.createElement('div');dd.id='spdrop';dd.className='spdrop card';dd.hidden=true;
    document.body.appendChild(dd);
  }
  const ft=document.querySelector('footer');
  if(ft){
    ft.innerHTML=`<div class="ft-grid"><div><b>Jogametrics</b> · 2026–27 season — Multi-sport analytics across Football, Basketball, Tennis, Ice Hockey and Volleyball.<div class="ft-credits">Created by <b>Iskander Burkutov</b>, <b>Adilet Muratbekov</b>, <b>Asanali Ktanov</b>, <b>Sarsenbayev Tair</b></div></div><div><a href="#frontpage">Front Page</a> · <a href="#home">Dashboard</a> · <a href="#matches">Matches</a> · <a href="#comps">Leagues</a> · <a href="#data">Live Data</a> · <a href="#marketplace">Scouting</a> · <a href="#messages">Messages</a> · <a href="#news">News</a> · <a href="#forum">Forum</a> · <a href="#ratings">Ratings</a> · <a href="#analytics">Tactics</a> · <a href="#predictions">Predictions</a> · <a href="#profile">Diary</a> · <a href="#u">My profile</a> · <a href="#members">Members</a> · <a href="#privacy">Privacy</a> · <a href="#sources">Sources &amp; licences</a></div></div>`;
  }
})();

let _ddTimer=null,_ddSport=null;
function hideDrop(soon){clearTimeout(_ddTimer);if(soon){_ddTimer=setTimeout(()=>hideDrop(false),160);return}const dd=document.getElementById('spdrop');if(dd)dd.hidden=true;_ddSport=null}
function showDrop(sport,anchor){clearTimeout(_ddTimer);const dd=document.getElementById('spdrop');if(!dd||!anchor||sport==='all'){hideDrop(false);return}
  const list=compsOfSport(sport).slice(0,20);_ddSport=sport;
  dd.innerHTML=`<div class="spdrop-h">${sportDot(sport)}<b>${esc(SPORTS[sport])} · top leagues</b><span class="faint">${list.length} available</span></div>
   <div class="spdrop-list">${list.length?list.map((c,i)=>`<a href="${lk('comp',c.id)}">${typeof compBadge==='function'?compBadge(c.id,18):`<span class="mono faint" style="width:18px">${i+1}</span>`}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</span><span class="faint mono" style="margin-left:auto;font-size:11px">${esc(c.short||c.country||'')}</span></a>`).join(''):`<div class="faint" style="padding:10px 12px;font-size:12px">No competitions in the embedded snapshot for ${esc(SPORTS[sport])} yet.</div>`}</div>
   <div class="spdrop-f"><a href="#comps">All competitions →</a><button class="btn sm" data-act="sport" data-v="${esc(sport)}">Filter by ${esc(SPORTS[sport])}</button></div>`;
  dd.hidden=false;
  const r=anchor.getBoundingClientRect(),w=Math.min(340,window.innerWidth-24);
  const left=clamp(r.left,12,window.innerWidth-w-12);
  dd.style.width=w+'px';dd.style.left=left+'px';dd.style.top=(r.bottom+6)+'px'}

/* ---------- router ---------- */
function parseRoute(){
  const raw=(location.hash||'').replace(/^#\/?/,'');
  if(!raw)return{r:'frontpage',p:''};
  const i=raw.indexOf('/');
  const r=i<0?raw:raw.slice(0,i);
  const p=i<0?'':raw.slice(i+1);
  return{r,p};
}
const NAV_MAP={u:'u',editprofile:'u',account:'u',signin:'u',register:'u',recover:'u',frontpage:'frontpage',editorial:'frontpage',home:'home',matches:'matches',match:'matches',comps:'comps',comp:'comps',team:'matches',coach:'players',player:'players',players:'players',news:'news',forum:'forum',thread:'forum',ratings:'ratings',analytics:'analytics',tactics:'analytics',predictions:'predictions',profile:'profile',search:'search',live:'live',fixtures:'matches',history:'matches',diary:'profile',lab:'lab',data:'data',dteam:'data',dmatch:'data',dplayer:'data',dtsdbplayer:'data',dsearch:'data',scout:'scout',marketplace:'scout',cv:'scout',offers:'scout',benchmark:'scout',injury:'scout',health:'scout',videolab:'scout',skills:'scout',compare:'scout',messages:'messages',signin:'account',register:'account',recover:'account',account:'account'};

function shChips(r){
  const el=document.getElementById('sports');if(!el)return;
  const hide=['signin','register','recover','account','privacy','sources','u','editprofile','members','scout','marketplace','cv','offers','benchmark','injury','health','videolab','skills','compare','messages','data','dteam','dmatch','dplayer','dtsdbplayer','dsearch','frontpage','editorial','diary','lab','profile','search','predictions','forum','thread','analytics','tactics'].includes(r);
  if(hide){el.style.display='none';hideDrop(false);return}
  el.style.display='';
  const lc=s=>MATCHES.filter(m=>isLive(m)&&(s==='all'||m.sport===s)).length;
  const cc=s=>compsOfSport(s).length;
  el.innerHTML=[['all','All sports'],...Object.entries(SPORTS)].map(([s,n])=>
    `<span class="sp-wrap" data-spw="${s}"><button class="sp ${state.sport===s?'on':''}" data-act="sport" data-v="${s}">${s!=='all'?`<i class="dot" style="background:${COL(s)}"></i>`:''}${n}${lc(s)?`<span class="ct">${lc(s)} live</span>`:''}${s!=='all'?`<span class="sp-ct" title="${cc(s)} competitions">▾</span>`:''}</button></span>`
  ).join('');
}

function shRender(){
  settlePreds();
  const{r,p}=parseRoute();
  /* a tournament page always belongs to its own sport (e.g. NBA picked from the Basketball menu) */
  if(r==='comp'){const c=allComps()[decodeURIComponent(p)];if(c&&c.sport)state.sport=c.sport}
  const active=NAV_MAP[r]||r;
  document.querySelectorAll('#nav a, .sub-links a, .hdr-acts a').forEach(a=>a.classList.toggle('on',a.dataset.r===active));
  const tr=document.getElementById('trend');if(tr)trendPaint(tr);
  shChips(r);
  const view=document.getElementById('view');
  let html='';
  switch(r){
    case'frontpage':case'editorial':html=vFrontpage();break;
    case'home':html=vHome();break;
    case'matches':html=vMatches();break;
    case'match':html=vMatch(decodeURIComponent(p));break;
    case'comps':html=vComps();break;
    case'comp':html=vComp(decodeURIComponent(p));break;
    case'team':html=vTeam(p);break;
    case'coach':html=vCoach(p);break;
    case'player':html=vPlayer(decodeURIComponent(p));break;
    case'news':html=p?vNewsItem(decodeURIComponent(p)):vNews();break;
    case'forum':html=vForum();break;
    case'thread':html=vThread(decodeURIComponent(p));break;
    case'ratings':html=vRatings();break;
    case'analytics':case'tactics':html=vAnalytics();break;
    case'predictions':html=vPredictions();break;
    case'profile':html=vProfile();break;
    case'search':html=vSearch(decodeURIComponent(p));break;
    case'live':html=vLive();break;
    case'fixtures':html=vFixtures();break;
    case'history':html=vHistory();break;
    case'players':html=vPlayersHub();break;
    case'diary':html=vDiary();break;
    case'lab':html=vLab();break;
    case'scout':case'marketplace':html=vScout();break;
    case'messages':html=vMessages(p);break;
    case'signin':html=vSignin();break;
    case'register':html=vRegister();break;
    case'recover':html=vRecover();break;
    case'account':html=vAccount();break;
    case'privacy':html=vPrivacy();break;
    case'sources':html=vSources();break;
    case'u':html=vUser(p);break;
    case'editprofile':html=vEditProfile();break;
    case'members':html=vMembers();break;
    case'videolab':html=vVideoLab();break;
    case'skills':html=vSkills();break;
    case'compare':html=vCompare(p);break;
    case'health':case'injury':html=vHealth();break;
    case'cv':html=vCV(p);break;
    case'offers':html=vOffers();break;
    case'benchmark':html=vBenchmark();break;
    case'data':html=vDataHub(p);break;
    case'dteam':html=vDTeam(p);break;
    case'dmatch':html=vDMatch(p);break;
    case'dplayer':html=vDPlayer(p);break;
    case'dtsdbplayer':html=vDTsdbPlayer(p);break;
    case'dsearch':html=vDSearch(p);break;
    default:html=notFound('Page','#frontpage');
  }
  view.innerHTML=`<div class="view-anim">${html}</div>`;
  if(r==='messages')msgAfter();
  if(r==='lab')labCompute();
  if(r==='frontpage'||r==='editorial')startEdWave();
}
function vPlayersHub(){
  const tab=curTab('plhub','players');
  const sp=state.sport;
  const q=fold(UI.plq||'');
  const totalPlayers=(typeof RP!=='undefined'?RP.length:0)+(typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.length:0);
  const totalCoaches=typeof COACH_LIST!=='undefined'?COACH_LIST.length:0;
  let body='';
  if(tab==='coaches'){
    const lim=UI.cLim||60;
    const all=(typeof COACH_LIST!=='undefined'?COACH_LIST:[]).filter(c=>(sp==='all'||c.sport===sp)&&(!q||fold(c.name+' '+c.team+' '+(c.nat||'')).includes(q)));
    const list=all.slice(0,lim);
    body=`<div class="card pad" style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><input class="search" id="plq" type="search" value="${esc(UI.plq||'')}" placeholder="Filter ${all.length} coaches by name, team or nationality…" style="max-width:360px;flex:1" aria-label="Filter coaches"><span class="faint mono" style="font-size:12px">${all.length} coaches shown (of ${totalCoaches})</span></div>
    <div class="ed-grid">${list.map(c=>`<a class="card coach-card" href="${lk('coach',c.team)}">
      <div class="coach-card-top">${c.img?`<img class="coach-av lg" src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:`<span class="coach-av lg fb">${esc(initials(c.name).slice(0,2))}</span>`}
        <div style="min-width:0;flex:1"><div style="display:flex;align-items:center;gap:6px">${sportDot(c.sport)}<span class="faint" style="font-size:11px">${esc(SPORTS[c.sport])}</span></div><h3 style="margin:2px 0">${esc(c.name)}</h3><div class="faint" style="font-size:12px">${crest(c.team,16)} ${esc(c.team)}</div></div></div>
      <div class="coach-card-meta"><span>${c.nat?crest(c.nat,14)+' '+esc(c.nat):''}${c.age?' · '+c.age+'y':''}</span><span class="mono">${esc(c.form||'')}</span></div>
    </a>`).join('')||'<div class="card empty">No coaches match.</div>'}</div>${all.length>lim?`<div style="margin-top:12px;text-align:center"><button class="btn sm" data-sh="cmore">Show more coaches (${all.length-lim} remaining)</button></div>`:''}`;
  }else if(sp!=='all'&&sp!=='soccer'){
    const lim=UI.msLim||60;
    const all=(typeof MS_PLAYERS!=='undefined'?MS_PLAYERS:[]).filter(p=>p.sport===sp&&(!q||fold(p.n+' '+p.team+' '+(p.nat||'')+' '+(p.pos||'')).includes(q)));
    const pls=all.slice(0,lim);
    body=`<div class="card pad" style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><input class="search" id="plq" type="search" value="${esc(UI.plq||'')}" placeholder="Filter ${all.length} ${esc(SPORTS[sp])} players by name, team or country…" style="max-width:380px;flex:1" aria-label="Filter players"><span class="faint mono" style="font-size:12px">${all.length} ${esc(SPORTS[sp])} players · 2026–27</span></div>
    <div class="ed-grid">${pls.map(p=>`<a class="card coach-card" href="${lk('player',p.id)}">
      <div class="coach-card-top">${p.img?`<img class="coach-av lg" src="${esc(p.img)}" alt="${esc(p.n)}" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:`<span class="coach-av lg fb">${esc(initials(p.n).slice(0,2))}</span>`}
        <div style="min-width:0;flex:1"><div class="bdg ok" style="margin-bottom:3px">${esc(p.pos)}</div><h3 style="margin:2px 0">${esc(p.n)}</h3><div class="faint" style="font-size:12px">${crest(p.team,16)} ${esc(p.team)}</div></div><span class="sq-rt" style="background:${rateColor(p.ovr/10)}">${(p.ovr/10).toFixed(1)}</span></div>
      <div class="coach-card-meta"><span>${p.nat?crest(p.nat,14)+' '+esc(p.nat):''}${p.age?' · '+p.age+'y':''}${p.h?' · '+esc(p.h):''}</span><span class="mono">${esc(String(p.s1))} / ${esc(String(p.s2))} / ${esc(String(p.s3))}</span></div>
    </a>`).join('')||'<div class="card empty">No players match.</div>'}</div>${all.length>lim?`<div style="margin-top:12px;text-align:center"><button class="btn sm" data-sh="msmore">Show more (${all.length-lim} remaining)</button></div>`:''}`;
  }else{
    const msCount=s=>(typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.filter(p=>p.sport===s).length:0);
    body=vPlayers()+(sp==='all'&&typeof MS_PLAYERS!=='undefined'?`<div style="margin-top:20px">${secH('Top stars across Basketball ('+msCount('basketball')+'), Hockey ('+msCount('hockey')+'), Tennis ('+msCount('tennis')+') & Volleyball ('+msCount('volleyball')+')','Pick any sport pill above to browse all 200+ players per sport')}<div class="ed-grid">${['basketball','hockey','tennis','volleyball'].flatMap(s=>MS_PLAYERS.filter(p=>p.sport===s).slice(0,3)).map(p=>`<a class="card coach-card" href="${lk('player',p.id)}"><div class="coach-card-top">${p.img?`<img class="coach-av lg" src="${esc(p.img)}" alt="${esc(p.n)}" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:`<span class="coach-av lg fb">${esc(initials(p.n).slice(0,2))}</span>`}<div style="min-width:0;flex:1"><div class="faint" style="font-size:11px">${sportDot(p.sport)}${esc(SPORTS[p.sport])} · ${esc(p.pos)}</div><h3 style="margin:2px 0">${esc(p.n)}</h3><div class="faint" style="font-size:12px">${crest(p.team,15)} ${esc(p.team)}</div></div><span class="sq-rt" style="background:${rateColor(p.ovr/10)}">${(p.ovr/10).toFixed(1)}</span></div><div class="coach-card-meta"><span>${esc(p.nat||'')}</span><span class="mono">${esc(String(p.s1))} / ${esc(String(p.s2))} / ${esc(String(p.s3))}</span></div></a>`).join('')}</div></div>`:'');
  }
  return `${tabs('plhub',[['players','Players Database ('+totalPlayers.toLocaleString()+')'],['coaches','Coaches Database ('+totalCoaches.toLocaleString()+')']],'players')}<div class="tabbody">${body}</div>`;
}
render=shRender;

/* ---------- favourite match picker modal ---------- */
function openFavPicker(){
  const list=HOF.slice(0,40).map(({r})=>resM(r));
  modal(`<div class="blk-h">Pick a favourite match (up to 4)<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div>
   <input class="search" id="favq" type="search" placeholder="Search teams or competition" style="max-width:none;margin-bottom:10px" aria-label="Search matches">
   <div id="favlist" style="max-height:360px;overflow:auto">${favRows(list)}</div>`,'wide');
}
function favRows(ms){
  return ms.map(m=>`<div class="rk-row" style="grid-template-columns:1fr auto"><span><b>${esc(mTitle(m))}</b><br><span class="faint" style="font-size:12px">${esc(m.lg||'')} · ${m.ko?esc(fmtDate(m.ko)):''}</span></span><button class="btn sm ${(SD.favs||[]).includes(m.id)?'':'pri'}" data-sh="favpick" data-id="${esc(m.id)}" ${(SD.favs||[]).includes(m.id)?'disabled':''}>${(SD.favs||[]).includes(m.id)?'Added':'Pick'}</button></div>`).join('')||'<div class="empty">No matches found.</div>';
}

/* ---------- hover dropdown listeners ---------- */
document.addEventListener('mouseover',e=>{
  const w=e.target.closest('.sp-wrap');
  if(w&&w.dataset.spw&&w.dataset.spw!=='all'){showDrop(w.dataset.spw,w.querySelector('.sp'));return}
  if(e.target.closest('#spdrop')){clearTimeout(_ddTimer);return}
});
document.addEventListener('mouseout',e=>{
  const w=e.target.closest('.sp-wrap'),dd=e.target.closest('#spdrop');
  if(w||dd){
    const rel2=e.relatedTarget;
    if(rel2&&(rel2.closest('.sp-wrap')||rel2.closest('#spdrop')))return;
    hideDrop(true);
  }
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#spdrop')&&!e.target.closest('.sp-wrap'))hideDrop(false);
  if(e.target.closest('#spdrop a'))hideDrop(false);
});
window.addEventListener('scroll',()=>hideDrop(false),{passive:true});

/* ---------- trending bar: keeps its scroll position across re-renders and can be scrolled
   with arrows, the mouse wheel, touch, or click-and-drag ---------- */
function trendPaint(tr){
  const old=tr.querySelector('.trend-in');const x=old?old.scrollLeft:0;
  tr.innerHTML=trendHtml();
  const inn=tr.querySelector('.trend-in');if(!inn)return;
  inn.scrollLeft=x;
  tr.insertAdjacentHTML('beforeend','<button class="trend-nav l" data-trend="-1" aria-label="Scroll trending left">‹</button><button class="trend-nav r" data-trend="1" aria-label="Scroll trending right">›</button>');
  trendArrows(tr);
}
function trendArrows(tr){const inn=tr.querySelector('.trend-in');if(!inn)return;
  const max=inn.scrollWidth-inn.clientWidth;
  tr.classList.toggle('can-l',inn.scrollLeft>4);tr.classList.toggle('can-r',inn.scrollLeft<max-4)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-trend]');if(!b)return;
  const inn=b.parentNode.querySelector('.trend-in');if(inn)inn.scrollBy({left:+b.dataset.trend*Math.max(240,inn.clientWidth*.7),behavior:'smooth'})});
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('trend-in'))trendArrows(t.parentNode)},true);
document.addEventListener('wheel',e=>{const inn=e.target.closest&&e.target.closest('.trend-in');if(!inn||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  const max=inn.scrollWidth-inn.clientWidth;if(max<=0)return;e.preventDefault();inn.scrollLeft+=e.deltaY},{passive:false});
let _trDrag=null;
document.addEventListener('pointerdown',e=>{const inn=e.target.closest&&e.target.closest('.trend-in');if(!inn||e.pointerType!=='mouse'||e.button!==0)return;_trDrag={inn,x:e.clientX,s:inn.scrollLeft,moved:false}});
document.addEventListener('pointermove',e=>{if(!_trDrag)return;const dx=e.clientX-_trDrag.x;if(Math.abs(dx)>4){_trDrag.moved=true;_trDrag.inn.classList.add('dragging')}_trDrag.inn.scrollLeft=_trDrag.s-dx});
document.addEventListener('pointerup',()=>{if(!_trDrag)return;const d=_trDrag;_trDrag=null;d.inn.classList.remove('dragging');
  if(d.moved)document.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation()},{capture:true,once:true})});
window.addEventListener('resize',()=>{const tr=document.getElementById('trend');if(tr)trendArrows(tr)});

/* ---------- sport pills leave pages that belong to one sport ----------
   On a tournament page a sport pill opens that sport's top tournament; on match, team,
   coach or player pages it opens the Matches list filtered to that sport. */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act="sport"]');
  if(!b||e.target.closest('.sp-ct'))return;
  const{r}=parseRoute();const s=b.dataset.v;
  let dest=null;
  if(r==='comp'){const top=s!=='all'&&compsOfSport(s)[0];dest=top?lk('comp',top.id):'#comps'}
  else if(['match','team','coach','player'].includes(r))dest='#matches';
  if(!dest)return;
  e.preventDefault();e.stopImmediatePropagation();
  state.sport=s;hideDrop(false);
  if(location.hash===dest)render();else location.hash=dest;
},true);

/* ---------- delegated click actions ---------- */
document.addEventListener('click',e=>{
  const prow=e.target.closest&&e.target.closest('[data-act="player"]');
  if(prow){setTimeout(()=>{const pd=document.getElementById('pdetail');if(pd)pd.scrollTop=0},0)}
  /* mobile tap on chevron inside sport pill toggles competitions dropdown */
  const chev=e.target.closest('.sp-ct');
  if(chev){e.preventDefault();e.stopPropagation();const b=chev.closest('.sp');const s=b&&b.dataset.v;if(s){if(_ddSport===s)hideDrop(false);else showDrop(s,b)}return}

  const go=e.target.closest('[data-go]');
  if(go&&!e.target.closest('a,button,input,select')){location.hash=go.dataset.go;return}

  const el=e.target.closest('[data-sh]');if(!el)return;
  const act=el.dataset.sh;
  switch(act){
    case'tab':UI.tab[el.dataset.k]=el.dataset.v;render();break;
    case'car':UI.car=+el.dataset.v;{const c=document.getElementById('car');if(c)c.outerHTML=carouselHtml();else render()}break;
    case'hd':UI.hd=el.dataset.v;render();break;
    case'mfr':UI.mf.range=el.dataset.v;UI.mf.date='';UI.mf.n=100;render();break;
    case'mfmore':UI.mf.n=(UI.mf.n||100)+100;{const box=document.getElementById('mflist');if(box)box.innerHTML=mfList()}break;
    case'subc':{const id=el.dataset.id;const a=SD.subs.comps;const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);persist();toast(i>=0?'Unsubscribed':'Subscribed');render();break}
    case'subt':{const t=el.dataset.t;const a=SD.subs.teams;const i=a.indexOf(t);if(i>=0)a.splice(i,1);else a.push(t);persist();toast(i>=0?'Unfollowed '+t:'Following '+t);render();break}
    case'subp':{const id=+el.dataset.id;const a=SD.subs.players;const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);persist();toast(i>=0?'Unfollowed':'Following');render();break}
    case'watch':{const id=+el.dataset.id;const a=SD.watch;const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);persist();toast(i>=0?'Removed from watchlist':'Added to watchlist');render();break}
    case'mw':{const id=el.dataset.id;SD.mw=SD.mw||[];const i=SD.mw.indexOf(id);if(i>=0)SD.mw.splice(i,1);else SD.mw.push(id);persist();toast(i>=0?'Removed from match watchlist':'Added to match watchlist');render();break}
    case'log':openLog(el.dataset.id);break;
    case'close':closeModal();break;
    case'pss':UI.pss=!UI.pss;render();break;
    case'predict':{const id=el.dataset.id,pick=el.dataset.pick,m=findMatch(id);
      if(!m||predLocked(m)){toast('Predictions are closed for this match');render();break}
      if(SD.preds[id]){toast('Already predicted this match');break}
      SD.preds[id]={pick,ts:Date.now()};persist();toast('Prediction locked');render();break}
    case'tpoll':SD.teamPolls[el.dataset.k]=el.dataset.v;persist();toast('Vote saved');render();break;
    case'poll':SD.polls[el.dataset.k]=el.dataset.v;persist();toast('Vote saved');render();break;
    case'tagc':{const k='c'+el.dataset.t,v=el.dataset.v;SD.tags[k]=SD.tags[k]||{};SD.tags[k][v]=!SD.tags[k][v];persist();render();break}
    case'tagp':{const k='p'+el.dataset.id,v=el.dataset.v;SD.tags[k]=SD.tags[k]||{};SD.tags[k][v]=!SD.tags[k][v];persist();render();break}
    case'ratec':SD.mvVotes['coach'+el.dataset.t]=+el.dataset.v;persist();toast('Coach rating saved');render();break;
    case'ratep':SD.pfan[+el.dataset.id]=+el.dataset.v;persist();toast('Player rating saved');render();break;
    case'rumpick':SD.rumor[el.dataset.id]=el.dataset.v;persist();toast('Forecast saved');render();break;
    case'rumvote':SD.rumor[el.dataset.id]=el.dataset.v;persist();toast('Vote saved');render();break;
    case'react':{const id=el.dataset.id,v=el.dataset.v;SD.react[id]=SD.react[id]===v?null:v;persist();render();break}
    case'clike':{const id=el.dataset.id;for(const k in SD.comments){const c=(SD.comments[k]||[]).find(x=>x.id===id);if(c){const lk2='cl'+id;const on=!SD.likes[lk2];SD.likes[lk2]=on;c.likes=(c.likes||0)+(on?1:-1);persist();render();break}}break}
    case'cdel':{const k=el.dataset.key,id=el.dataset.id;SD.comments[k]=(SD.comments[k]||[]).filter(x=>x.id!==id);persist();toast('Comment deleted');render();break}
    case'rvdel':{const id=el.dataset.id;SD.reviews=SD.reviews.filter(x=>x.id!==id);persist();toast('Review deleted');render();break}
    case'nmore':UI.nn=(UI.nn||30)+30;render();break;
    case'plsort':UI.plSort=el.dataset.v;UI.plLim=80;render();break;
    case'plmore':UI.plLim=(UI.plLim||80)+80;render();break;
    case'msmore':UI.msLim=(UI.msLim||60)+60;render();break;
    case'cmore':UI.cLim=(UI.cLim||60)+60;render();break;
    case'mvvote':SD.mvVotes['v'+el.dataset.id]=el.dataset.v;persist();toast('Vote saved');render();break;
    case'dreampost':{const D=SD.dream;const xi=FORM[D.formation].map(([role],i)=>role+': '+(PLI[D.slots[i]]?PLI[D.slots[i]].n+' ('+fm(PLI[D.slots[i]].val)+')':'—'));
      const picked=Object.values(D.slots).map(id=>PLI[id]).filter(Boolean);
      const id='u'+Date.now();SD.topics.unshift({id,sport:'football',forum:'tactics',title:`My ${D.formation} Dream Team (${fm(sum(picked,p=>p.val))})`,body:xi.join('\n')+`\n\nBudget: ${fm(D.budget)} · Average score: ${avg(picked,p=>plScore(p)).toFixed(1)}`,tags:['dream-team','tactics'],status:'hot',author:SD.name||'You',karma:SD.kudos,ts:Date.now(),likes:1,replies:[]});
      SD.kudos+=5;persist();toast('Dream team shared in forum');location.hash=lk('thread',id);break}
    case'dreamclear':SD.dream.slots={};persist();toast('Line-up cleared');render();break;
    case'ldel':SD.lists=SD.lists.filter(x=>x.id!==el.dataset.id);persist();toast('List deleted');render();break;
    case'faq':{const i=el.dataset.i;SD.faqOpen[i]=!SD.faqOpen[i];persist();break}
    case'tlike':{const id=el.dataset.id,k='t'+id,on=!SD.likes[k];SD.likes[k]=on;SD.kudos=Math.max(0,(SD.kudos||0)+(on?1:-1));persist();render();break}
    case'tdel':SD.topics=SD.topics.filter(x=>x.id!==el.dataset.id);persist();toast('Thread deleted');location.hash='#forum';break;
    case'rtag':UI.ratings.tag=UI.ratings.tag===el.dataset.v?'':el.dataset.v;render();break;
    case'hofmore':UI.hof=Math.min(250,(UI.hof||25)+50);render();break;
    case'gotools':UI.tab.forum='tools';break;
    case'goodds':UI.tab.match='odds';break;
    case'edslide':UI.edSlide=+el.dataset.v;render();break;
    case'edsp':UI.edSport=el.dataset.v;render();break;
    case'saveXI':{const k='xp'+el.dataset.id;SD.xiPreds=SD.xiPreds||{};SD.xiPreds[k]=Object.assign({},SD.xiPreds[k],{voted:true,ts:Date.now()});SD.kudos+=2;persist();toast('Line-up prediction saved');render();break}
    case'ansp':UI.anSport=el.dataset.v;UI.anSys='';UI.anTeam='';UI.solver.item='';render();break;
    case'anphase':UI.anPhase=el.dataset.v;render();break;
    case'ansev':UI.anSev=el.dataset.v;render();break;
    case'anhor':UI.anHor=el.dataset.v;render();break;
    case'casedel':SD.cases=(SD.cases||[]).filter(x=>x.id!==el.dataset.id);persist();toast('Case plan removed');render();break;
    case'anpost':{const sp=UI.anSport||'soccer',D=AN_DB[sp],cat=UI.solver.cat||'tactics';
      const item=(D[cat]||[]).find(x=>x.id===el.dataset.id)||(D[cat]||[])[0];if(!item)break;
      const club=sp==='soccer'&&UI.solver.club?UI.solver.club:'';
      const id='u'+Date.now();SD.topics.unshift({id,sport:sp==='soccer'?'football':sp,forum:'tactics',
        title:`[${SPORTS[sp]} · ${cat.toUpperCase()}] ${item.title}${club?' ('+club+')':''}`,
        body:`DIAGNOSIS:\n${item.diag}\n\nDATA TRIGGER:\n${item.kpi}\n\nIMMEDIATE FIX (0–14 DAYS):\n${item.short}\n\nSTRUCTURAL SOLUTION:\n${item.long}\n\nEXPECTED IMPACT:\n${item.impact}`,
        tags:['analytics',cat,sp],status:'hot',author:SD.name||'You',karma:SD.kudos,ts:Date.now(),likes:1,replies:[]});
      SD.kudos+=5;persist();toast('Analysis posted to forum');location.hash=lk('thread',id);break}
    case'ddel':diary=diary.filter(x=>x.id!==el.dataset.id);saveDiary();toast('Entry removed');render();break;
    case'gdel':SD.grounds=SD.grounds.filter(x=>x!==el.dataset.v);persist();toast('Stadium removed');render();break;
    case'favdel':SD.favs=(SD.favs||[]).filter(x=>x!==el.dataset.id);persist();toast('Favourite removed');render();break;
    case'favadd':openFavPicker();break;
    case'favpick':{const id=el.dataset.id;SD.favs=SD.favs||[];if(SD.favs.length>=4){toast('Maximum 4 favourites');break}if(!SD.favs.includes(id))SD.favs.push(id);persist();closeModal();toast('Added to favourites');render();break}
  }
});

/* ---------- inputs & selects ---------- */
document.addEventListener('input',e=>{
  const t=e.target;if(!t)return;
  if(t.id==='mfq'){UI.mf.q=t.value;UI.mf.n=100;const b=document.getElementById('mflist');if(b)b.innerHTML=mfList();return}
  if(t.id==='nfq'){UI.nf.q=t.value;const b=document.getElementById('nflist');if(b)b.innerHTML=newsFiltered().slice(0,UI.nn||30).map(newsCard).join('')||'<div class="card empty">No news for these filters.</div>';return}
  if(t.id==='fq'){UI.fo.q=t.value;const b=document.getElementById('tlist');if(b)b.innerHTML=filteredTopics().map(topicRow).join('')||'<div class="empty">No threads match.</div>';return}
  if(t.id==='gq'){UI.gq=t.value;const q=fold(t.value);const b=document.getElementById('glist');if(b)b.innerHTML=groundList(VENUES.filter(v=>!q||fold(v.name+' '+v.team).includes(q)).slice(0,40));return}
  if(t.id==='gsearch'){UI.sq=t.value;const b=document.getElementById('sres');if(b)b.innerHTML=searchResults(t.value);return}
  if(t.id==='favq'){const q=fold(t.value).trim();const ms=q.length<2?HOF.slice(0,40).map(({r})=>resM(r)):RES.filter(r=>fold(r.h+' '+r.a+' '+r.comp).includes(q)).slice(0,40).map(resM);const b=document.getElementById('favlist');if(b)b.innerHTML=favRows(ms);return}
  if(t.id==='coachname'){SD.coachNames[t.dataset.t]=t.value.trim();persist();return}
  if(t.id==='uname'){SD.name=t.value.trim()||'You';persist();return}
  if(t.id==='dbud'){SD.dream.budget=clamp(+t.value||1500,100,5000);persist();render();return}
  if(t.id==='anq'){UI.anQ=t.value;render();return}
  if(t.id==='plq'){const pos=t.selectionStart;UI.plq=t.value;UI.msLim=60;UI.cLim=60;render();const el=document.getElementById('plq');if(el){el.focus();try{el.setSelectionRange(pos,pos)}catch{}}return}
  if(/^rk[1-4]$/.test(t.id)){const k={rk1:'inj',rk2:'tac',rk3:'fin',rk4:'leg'}[t.id];UI.anRisk[k]=+t.value;render();return}
  if(t.form&&t.form.id==='logform'&&t.name==='r'){const o=document.getElementById('lstars');if(o)o.innerHTML=stars(t.value/2)}
});

document.addEventListener('change',e=>{
  const t=e.target;if(!t)return;
  if(t.id==='ansys'){UI.anSys=t.value;render();return}
  if(t.id==='anteam'){UI.anTeam=t.value;render();return}
  if(t.id==='mfdate'){UI.mf.date=t.value;UI.mf.range=t.value?'date':'today';UI.mf.n=100;render();return}
  if(t.id==='mfcomp'){UI.mf.comp=t.value;UI.mf.n=100;render();return}
  if(t.id==='mfstat'){UI.mf.status=t.value;UI.mf.n=100;render();return}
  if(t.id==='compseason'){UI.cs[t.dataset.id]=t.value;render();return}
  if(t.id==='nfs'){UI.nf.sport=t.value;state.sport=t.value;render();return}
  if(t.id==='nfk'){UI.nf.kind=t.value;render();return}
  if(t.id==='nfw'){UI.nf.when=t.value;render();return}
  if(t.id==='fcat'){UI.fo.cat=t.value;render();return}
  if(t.id==='fsort'){UI.fo.sort=t.value;render();return}
  if(t.id==='fstat'){UI.fo.status=t.value;render();return}
  if(t.id==='dreamform'){SD.dream.formation=t.value;SD.dream.slots={};persist();render();return}
  if(t.dataset&&t.dataset.shSel==='dslot'){const i=+t.dataset.i;if(t.value)SD.dream.slots[i]=+t.value;else delete SD.dream.slots[i];persist();render();return}
  if(t.dataset&&(t.dataset.shSel==='xihf'||t.dataset.shSel==='xiaf')){const k='xp'+t.dataset.id;SD.xiPreds=SD.xiPreds||{};SD.xiPreds[k]=SD.xiPreds[k]||{};SD.xiPreds[k][t.dataset.shSel==='xihf'?'hf':'af']=t.value;persist();render();return}
  if(t.dataset&&t.dataset.shChk==='ground'){const v=t.dataset.v;const i=SD.grounds.indexOf(v);if(t.checked&&i<0)SD.grounds.push(v);if(!t.checked&&i>=0)SD.grounds.splice(i,1);persist();render();return}
  if(t.dataset&&t.dataset.shChk==='anstep'){SD.anChecks=SD.anChecks||{};SD.anChecks[t.dataset.v]=t.checked;persist();return}
  if(t.id==='solcat'){UI.solver.cat=t.value;UI.solver.item='';render();return}
  if(t.id==='solitem'){UI.solver.item=t.value;render();return}
  if(t.id==='solclub'){UI.solver.club=t.value;render();return}
  if(t.id==='rcomp'){UI.ratings.comp=t.value;render();return}
  if(t.id==='rseason'){UI.ratings.season=t.value;render();return}
  if(t.id==='rper'){UI.ratings.per=t.value;render();return}
  if(t.id==='lmid'){const m=findMatch(t.value);const b=document.getElementById('lplayers');if(b&&m)b.innerHTML=logPlayers(m)}
});

/* ---------- form submissions ---------- */
document.addEventListener('submit',e=>{
  const f=e.target;const kind=f&&f.dataset&&f.dataset.shForm;if(!kind)return;
  e.preventDefault();
  switch(kind){
    case'comment':{const key=f.dataset.key,t=f.t.value.trim();if(!t)return;SD.comments[key]=SD.comments[key]||[];SD.comments[key].unshift({id:'c'+Date.now(),a:SD.name||'You',t,ts:Date.now(),likes:0});SD.kudos+=2;persist();toast('Comment posted');render();break}
    case'preview':{const pid=+f.dataset.id,t=f.t.value.trim(),r=+f.r.value;if(!t)return;SD.reviews.unshift({id:'rv'+Date.now(),pid,a:SD.name||'You',rating:r,t,ts:Date.now()});SD.kudos+=3;persist();toast('Review saved');render();break}
    case'topic':{const title=f.title.value.trim(),body=f.body.value.trim(),forum=f.forum.value;if(!title||!body)return;
      const tags=f.tags.value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,5);
      const pn=f.pl&&f.pl.value.trim();const ep=pn?RP.find(p=>fold(p.n)===fold(pn)):null;
      const sport=['football','basketball','tennis','hockey','volleyball'].includes(forum)?forum:'football';
      const id='u'+Date.now();SD.topics.unshift({id,sport,forum,title,body,tags,status:'hot',author:SD.name||'You',karma:SD.kudos,ts:Date.now(),likes:1,replies:[],embed:ep?ep.id:null});
      SD.kudos+=5;persist();toast('Thread created');location.hash=lk('thread',id);break}
    case'league':{const n=f.n.value.trim();if(!n)return;SD.leagues=SD.leagues||[];SD.leagues.push(n);persist();toast('Private league created (local)');render();break}
    case'wl':{const q=fold(f.pl.value.trim());const p=RP.find(x=>fold(x.n)===q)||RP.find(x=>fold(x.n).includes(q));if(!p){toast('Player not found in dataset');return}if(!SD.watch.includes(p.id))SD.watch.push(p.id);persist();toast('Added '+p.n);render();break}
    case'list':{const t=f.t.value.trim(),d=f.d.value.trim(),ids=[...f.m.selectedOptions].map(o=>o.value);if(!t||!ids.length){toast('Add a title and pick at least one match');return}SD.lists.unshift({id:'ul'+Date.now(),title:t,desc:d,by:SD.name||'You',ids});persist();toast('List saved');render();break}
    case'apply':{SD.apps.unshift({id:'a'+Date.now(),n:f.n.value.trim(),role:f.role.value,sport:f.sport.value,lg:f.lg.value.trim(),tt:f.tt.value.trim(),ts:Date.now()});persist();toast('Application saved locally (demo)');render();break}
    case'ansolve':{const sp=UI.anSport||'soccer',D=AN_DB[sp],cat=f.cat.value;const item=(D[cat]||[]).find(x=>x.id===f.item.value)||(D[cat]||[])[0];if(!item)return;
      SD.cases=SD.cases||[];SD.cases.unshift({id:'cs'+Date.now(),sport:sp,cat,title:item.title,club:f.club?f.club.value:'',stage:f.stage.value,notes:f.notes.value.trim(),short:item.short,long:item.long,ts:Date.now()});
      SD.kudos+=3;persist();toast('Case action plan saved');render();break}
    case'log':{const m=findMatch(f.mid.value);if(!m)return;
      const tags=[...f.querySelectorAll('input[name="tag"]:checked')].map(x=>x.value);
      const mvpId=f.querySelector('input[name="mvp"]:checked');const mvpPl=mvpId&&PLI[+mvpId.value];
      const how=f.how.value;const liked=f.lk.checked;
      diary.unshift({id:'d'+Date.now(),mid:m.id,title:mTitle(m),sport:m.sport,date:f.dt.value||iso(Date.now()),rating:f.r.value/2,liked,how,tags,spoiler:f.sp.checked,mvp:mvpPl?mvpPl.n:'',review:f.rv.value.trim()});
      if(how==='stands'&&m.venue&&!SD.grounds.includes(m.venue))SD.grounds.push(m.venue);
      if(liked&&SD.favs.length<4&&!SD.favs.includes(m.id))SD.favs.push(m.id);
      SD.kudos+=4;saveDiary();persist();closeModal();toast('Match logged in your diary');render();break}
  }
});

/* keyboard arrows cycle editorial Front Page stories */
document.addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT'))return;
  const{r}=parseRoute();
  if(r==='frontpage'||r==='editorial'){
    const n=editorialSlides().length;
    if(e.key==='ArrowDown'){e.preventDefault();UI.edSlide=(UI.edSlide+1)%n;render()}
    else if(e.key==='ArrowUp'){e.preventDefault();UI.edSlide=(UI.edSlide-1+n)%n;render()}
  }
});

/* boot */
render();
