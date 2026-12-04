/* =====================================================================
   Live Data Hub — real databases for every sport
   #data                         hub overview (today across sports, sources)
   #data/:sport/:league/:tab     competition: matches | table | rankings | teams | news
   #dteam/:sport/:league/:id     team: squad with photos, coach, results & fixtures
   #dmatch/:sport/:league/:id    match: score, line-ups & formation, events, team + player stats
   #dplayer/:sport/:league/:id   player: bio, photo, season stats
   #dtsdbplayer/:id              player from TheSportsDB (any sport, cut-out images)
   #dsearch/:q                   player search across all sports
   Every string from an upstream is escaped; every image/link URL is checked against an allowlist.
   ===================================================================== */
const DH_CAT=/*@DH_CATALOG@*/{SPORTS:{},LEAGUES:{},SOURCES:[],ROUTES:{},IMG_HOSTS:[]};
const DH={mode:null,mem:new Map(),inflight:new Map(),date:{},seq:0,live:new Map(),stale:false};
const DH_LIVE_ROUTES=['scoreboard','summary']; /* blocks built from these refresh themselves (10g-autorefresh.js) */
const DH_ID=/^\d{1,12}$/;
const DH_SPORT_ORDER=['soccer','basketball','hockey','tennis','volleyball'];
const DH_FLAGSHIP={soccer:'eng.1',basketball:'nba',hockey:'nhl',tennis:'atp',volleyball:'womens-college-volleyball'};

const dhLeague=(s,id)=>(DH_CAT.LEAGUES[s]||[]).find(l=>l.id===id)||null;
const dhLeagues=s=>DH_CAT.LEAGUES[s]||[];
const dhSportName=s=>(DH_CAT.SPORTS[s]||{}).name||s;
const dhTotalComps=()=>Object.values(DH_CAT.LEAGUES).reduce((n,l)=>n+l.length,0);

/* ---------------- fetch layer: same-origin proxy first, direct upstream fallback ---------------- */
function dhKey(route,p){return route+'?'+Object.keys(p).sort().filter(k=>p[k]!=null&&p[k]!=='').map(k=>k+'='+p[k]).join('&')}
function dhDirectUrl(route,p){
  const R=DH_CAT.ROUTES[route];if(!R)throw new Error('unknown route');
  let up=R.up;const lg=p.sport?dhLeague(p.sport,p.league):null;
  if(R.src==='espn'){const sp=DH_CAT.SPORTS[p.sport];if(!sp||!lg||lg.src!=='espn')throw new Error('unknown league');up=up.replace('{espn}',sp.espn).replace('{league}',lg.id)}
  if(up.includes('{title}')){if(!/^[\p{L}\p{N} .'()-]{2,80}$/u.test(p.title||''))throw new Error('bad title');up=up.replace('{title}',encodeURIComponent(p.title.trim().replace(/ /g,'_')))}
  if(up.includes('{id}')){if(!DH_ID.test(p.id||''))throw new Error('bad id');up=up.replace('{id}',p.id)}
  const qs=new URLSearchParams(R.fix||{});
  for(const[uk,ok]of Object.entries(R.q||{})){
    if(ok==='lname'){if(!lg||lg.src!=='tsdb')throw new Error('unknown league');qs.set(uk,lg.tsdb.name)}
    else if(p[ok]!=null&&p[ok]!=='')qs.set(uk,String(p[ok]));
  }
  if(route==='tsdbpast'||route==='tsdbnext'){if(!lg||lg.src!=='tsdb')throw new Error('unknown league');qs.set('id',lg.tsdb.id)}
  const s=qs.toString();return s?up+'?'+s:up;
}
function dhProxyUrl(route,p){const qs=new URLSearchParams();Object.keys(p).sort().forEach(k=>{if(p[k]!=null&&p[k]!=='')qs.set(k,String(p[k]))});const s=qs.toString();return'/api/'+route+(s?'?'+s:'')}
async function dhFetchJson(url,direct){
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),12000);
  try{
    const r=await fetch(url,{signal:ctl.signal,credentials:direct?'omit':'same-origin',referrerPolicy:'no-referrer',headers:{Accept:'application/json'}});
    const ct=r.headers.get('content-type')||'';
    if(!/json/i.test(ct)){const e=new Error(r.status===429?'rate limited':'not json');e.status=r.status;e.notJson=true;throw e}
    const j=await r.json();
    if(!r.ok){const e=new Error((j&&j.error)||('HTTP '+r.status));e.status=r.status;throw e}
    return j;
  }finally{clearTimeout(t)}
}
function dhPeek(route,p){const R=DH_CAT.ROUTES[route];const h=DH.mem.get(dhKey(route,p));return h&&(DH.stale||Date.now()-h.at<Math.max(30,(R&&R.ttl)||60)*1000)?h.data:undefined}
function dhGet(route,p={},fresh){
  const k=dhKey(route,p);const hit=fresh?undefined:dhPeek(route,p);if(hit!==undefined)return Promise.resolve(hit);
  if(DH.inflight.has(k))return DH.inflight.get(k);
  const run=(async()=>{
    if(DH.mode!=='direct'&&/^https?:$/.test(location.protocol)){
      try{const d=await dhFetchJson(dhProxyUrl(route,p),false);DH.mode='proxy';return d}
      catch(e){if(DH.mode==='proxy'||!(e.notJson||e.name==='TypeError'))throw e;DH.mode='direct'}
    }
    DH.mode='direct';
    return dhFetchJson(dhDirectUrl(route,p),true);
  })().then(d=>{DH.mem.set(k,{at:Date.now(),data:d});if(DH.mem.size>400)DH.mem.delete(DH.mem.keys().next().value);return d})
     .finally(()=>DH.inflight.delete(k));
  DH.inflight.set(k,run);return run;
}
function dhSafe(fn){try{return fn()}catch(e){console.error('[datahub]',e);return dhErr({__err:e.message})}}
/* render now from cache, or render a skeleton and fill it in when every loader settles */
const dhPlain=h=>String(h).replace(/dhx\d+/g,'dhx');
/* `at` is when the data shown was fetched, not when it was drawn: a redraw must not postpone the next fetch */
function dhWatch(id,loaders,renderFn,vals,html){
  const at=Math.min(...loaders.map(([r,p])=>{const h=DH.mem.get(dhKey(r,p));return h?h.at:Date.now()}));
  DH.live.set(id,{loaders,renderFn,vals,html:dhPlain(html),at})}
function dhAsync(loaders,renderFn,skel){
  const watch=loaders.some(([r])=>DH_LIVE_ROUTES.includes(r));
  const peek=loaders.map(([r,p])=>dhPeek(r,p));
  if(peek.every(x=>x!==undefined)){
    const html=dhSafe(()=>renderFn(...peek));if(!watch)return html;
    const id='dhx'+(++DH.seq);dhWatch(id,loaders,renderFn,peek,html);return `<div id="${id}">${html}</div>`;
  }
  const id='dhx'+(++DH.seq);
  Promise.allSettled(loaders.map(([r,p])=>dhGet(r,p))).then(res=>{
    const el=document.getElementById(id);if(!el)return;
    const vals=res.map(x=>x.status==='fulfilled'?x.value:{__err:(x.reason&&x.reason.message)||'error',__status:x.reason&&x.reason.status});
    const html=dhSafe(()=>renderFn(...vals));el.innerHTML=html;el.removeAttribute('aria-busy');
    if(watch)dhWatch(id,loaders,renderFn,vals,html);
  });
  return `<div id="${id}" aria-busy="true">${skel||dhSkel()}</div>`;
}
const dhBad=d=>!d||d.__err;
function dhErr(d){const s=d&&d.__status;
  const msg=s===429?'You are browsing faster than our fair-use limit. Wait a few seconds and try again.':s===404?'The data source has no record for this item.':s===503?'The data source is busy. Try again in a moment.':'Live data could not be loaded right now.';
  return `<div class="dh-err"><b>Live data unavailable</b><span>${esc(msg)}</span><button class="btn sm" data-dh="retry">Retry</button></div>`}
const dhSkel=(n=4)=>`<div class="dh-skel">${Array.from({length:n},()=>'<i></i>').join('')}</div>`;

/* ---------------- safe output helpers ---------------- */
function dhSafeUrl(u){try{const x=new URL(String(u||''));if(x.protocol!=='https:')return'';const h=x.hostname;return DH_CAT.IMG_HOSTS.some(a=>h===a||h.endsWith('.'+a))?x.href:''}catch(e){return''}}
function dhExt(u,text){try{const x=new URL(String(u||''));if(x.protocol!=='https:'||!/(^|\.)(espn\.com|thesportsdb\.com)$/.test(x.hostname))return'';return`<a class="dh-ext" href="${esc(x.href)}" target="_blank" rel="noopener noreferrer nofollow">${esc(text||'Source')} ↗</a>`}catch(e){return''}}
const dhInit=n=>String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
function dhPic(u,name,size=40,cls='',ctx){const s=dhSafeUrl(u);
  return `<span class="dh-pic ${cls}" style="width:${size}px;height:${size}px"${ctx&&typeof phAttrs==='function'?phAttrs(name,ctx.s,ctx.c):''}><i>${esc(dhInit(name))}</i>${s?`<img src="${esc(s)}" alt="${esc(name||'')}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-onerror="rm">`:''}</span>`}
function dhLogo(u,name,size=26){const s=dhSafeUrl(u);
  return `<span class="dh-logo" style="width:${size}px;height:${size}px"><i>${esc(dhInit(name))}</i>${s?`<img src="${esc(s)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-onerror="rm">`:''}</span>`}
function dhFlag(u,title){const s=dhSafeUrl(u);return s?`<img class="dh-flag" src="${esc(s)}" alt="${esc(title||'')}" title="${esc(title||'')}" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:''}
const dhNum=v=>{const n=parseFloat(String(v).replace('%',''));return isFinite(n)?n:null};
const dhYmd=d=>{const x=new Date(d);return x.getFullYear()+String(x.getMonth()+1).padStart(2,'0')+String(x.getDate()).padStart(2,'0')};
const dhYmdDate=s=>new Date(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8));
const dhTime=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const dhDay=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'})};
const dhTag=()=>'<span class="dh-src" title="Live data">Live</span>';

/* ---------------- ESPN normalisers ---------------- */
function dhEv(e){const c=(e.competitions||[])[0]||{};const cs=c.competitors||[];
  const h=cs.find(x=>x.homeAway==='home')||cs[0]||{};const a=cs.find(x=>x.homeAway==='away')||cs[1]||{};
  const st=((c.status||e.status||{}).type)||{};
  return{id:e.id,date:e.date||c.date,name:e.name||'',state:st.state||'pre',detail:st.shortDetail||st.detail||'',h,a,venue:(c.venue||{}).fullName||'',note:((c.notes||[])[0]||{}).headline||''}}
function dhSide(cmp){cmp=cmp||{};const t=cmp.team||cmp.athlete||{};
  const sc=cmp.score&&typeof cmp.score==='object'?cmp.score.displayValue:cmp.score;
  return{id:t.id,name:t.displayName||t.shortDisplayName||t.name||'TBD',abbr:t.abbreviation||'',short:t.shortDisplayName||t.abbreviation||'',
    logo:t.logo||(t.logos&&t.logos[0]&&t.logos[0].href)||(t.headshot&&t.headshot.href)||(t.flag&&t.flag.href)||'',
    score:sc==null?'':sc,winner:!!cmp.winner,rec:(cmp.records&&cmp.records[0]&&cmp.records[0].summary)||(cmp.record&&cmp.record[0]&&cmp.record[0].displayValue)||'',
    lines:(cmp.linescores||[]).map(l=>l.displayValue!=null?l.displayValue:l.value)}}
function dhMatchRow(sport,league,e,compact){const v=dhEv(e),H=dhSide(v.h),A=dhSide(v.a);if(compact){H.name=H.short||H.name;A.name=A.short||A.name}const live=v.state==='in',pre=v.state==='pre';
  return `<a class="dh-mrow${live?' live':''}" href="${lk('dmatch',sport,league,v.id)}">
    <span class="dh-mt">${live?'<b class="dh-live">LIVE</b>':''}<span>${esc(pre?dhTime(v.date):v.detail)}</span></span>
    <span class="dh-mteam">${dhLogo(H.logo,H.name,22)}<span class="${H.winner?'w':''}">${esc(H.name)}</span></span>
    <span class="dh-msc mono">${pre?'vs':`${esc(H.score)}<em>–</em>${esc(A.score)}`}</span>
    <span class="dh-mteam r"><span class="${A.winner?'w':''}">${esc(A.name)}</span>${dhLogo(A.logo,A.name,22)}</span>
  </a>`}

/* ---------------- tennis ---------------- */
function dhTennisMatches(d,limit){
  const out=[];
  (d.events||[]).forEach(ev=>{
    const groups=ev.groupings&&ev.groupings.length?ev.groupings:[{grouping:{displayName:''},competitions:ev.competitions||[]}];
    groups.forEach(g=>(g.competitions||[]).forEach(c=>out.push({ev,g:(g.grouping||{}).displayName||'',c})));
  });
  const rank=x=>{const s=((x.c.status||{}).type||{}).state;return s==='in'?0:s==='pre'?1:2};
  out.sort((a,b)=>rank(a)-rank(b)||new Date(b.c.date)-new Date(a.c.date));
  return limit?out.slice(0,limit):out;
}
function dhTennisRow(x){const c=x.c;const st=(c.status||{}).type||{};const live=st.state==='in';
  const pl=(c.competitors||[]).map(cp=>{const a=cp.athlete||{};return{name:a.displayName||a.shortName||'TBD',id:a.id,flag:a.flag&&a.flag.href,cty:(a.flag&&a.flag.alt)||'',head:a.headshot&&a.headshot.href,win:!!cp.winner,sets:(cp.linescores||[]).map(l=>l.value),seed:cp.seed||''}});
  return `<div class="dh-trow${live?' live':''}">
    <div class="dh-tmeta"><span>${live?'<b class="dh-live">LIVE</b> ':''}${esc(st.shortDetail||st.detail||dhTime(c.date))}</span><span class="faint">${esc([x.ev.shortName||x.ev.name,x.g,(c.round&&c.round.displayName)||''].filter(Boolean).join(' · '))}</span></div>
    ${pl.map(p=>`<div class="dh-tpl${p.win?' w':''}">${dhFlag(p.flag,p.cty)}${p.id&&DH_ID.test(p.id)?`<a href="${lk('dplayer','tennis',x.league||'atp',p.id)}">${esc(p.name)}</a>`:esc(p.name)}${p.seed?`<sup class="faint">(${esc(p.seed)})</sup>`:''}<span class="dh-sets mono">${p.sets.map(s=>`<b>${esc(s)}</b>`).join('')}</span></div>`).join('')}
  </div>`}

/* ---------------- views ---------------- */
function dhParts(p){return String(p||'').split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x)}catch(e){return''}})}
function dhSportTabs(cur){return `<div class="dh-sports">${DH_SPORT_ORDER.map(s=>`<a class="dh-sp${s===cur?' on':''}" href="${lk('data',s)}">${sportIcon(s,20)}${esc(dhSportName(s))}<span class="faint">${dhLeagues(s).length}</span></a>`).join('')}</div>`}

function vDataHub(p){
  const [sport,league,tab]=dhParts(p);
  if(!sport||!DH_CAT.SPORTS[sport])return vDataHome();
  const lg=dhLeague(sport,league)||dhLeagues(sport)[0];
  if(!lg)return notFound('Competition','#data');
  const tabs=lg.src==='tsdb'?[['results','Results'],['fixtures','Fixtures'],['teams','Teams & squads']]
    :sport==='tennis'?[['matches','Matches'],['rankings','Rankings'],['news','News']]
    :[['matches','Matches'],['table','Standings'],['teams','Teams & squads'],['news','News']];
  const t=tabs.find(x=>x[0]===tab)?tab:tabs[0][0];
  let body='';
  if(t==='matches')body=dhMatchesTab(sport,lg);
  else if(t==='table')body=dhTableTab(sport,lg);
  else if(t==='teams')body=lg.src==='tsdb'?dhTsdbTeamsTab(sport,lg):dhTeamsTab(sport,lg);
  else if(t==='news')body=dhNewsTab(sport,lg);
  else if(t==='rankings')body=dhRankingsTab(sport,lg);
  else if(t==='results'||t==='fixtures')body=dhTsdbEventsTab(sport,lg,t);
  return `<div class="dh">
    <div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport)}">${esc(dhSportName(sport))}</a> › ${esc(lg.name)}</div>
    ${dhSportTabs(sport)}
    <div class="dh-comps">${dhLeagues(sport).map(l=>`<a class="chip${l.id===lg.id?' on':''}" href="${lk('data',sport,l.id)}">${esc(l.name)}</a>`).join('')}</div>
    <div class="dh-head"><div><h1>${esc(lg.name)}</h1><div class="muted">${esc(lg.country)} · ${esc(dhSportName(sport))} ${dhTag(lg.src)}</div></div></div>
    <div class="tabs dh-tabs">${tabs.map(([k,n])=>`<a class="tab${k===t?' on':''}" href="${lk('data',sport,lg.id,k)}">${n}</a>`).join('')}</div>
    ${body}
  </div>`;
}

function vDataHome(){
  const total=dhTotalComps();
  return `<div class="dh">
    <section class="dh-hero card">
      <div class="dh-hero-txt">
        <div class="dh-kick">Live Data Hub</div>
        <h1>Every sport. Real databases.</h1>
        <p class="muted">${total} competitions across ${DH_SPORT_ORDER.length} sports — fixtures, live scores, standings, squads, coaches, line-ups, box scores, player photos and season stats, pulled live from open sports databases through a protected, cached gateway.</p>
        <form class="dh-search" data-dh-form="search" role="search">
          <input name="q" maxlength="40" placeholder="Find any player — e.g. Jokić, Sabalenka, Ovechkin…" aria-label="Search players across all sports" autocomplete="off">
          <button class="btn pri" type="submit">Search</button>
        </form>
      </div>
      <div class="dh-hero-stats">
        ${DH_SPORT_ORDER.map(s=>`<a href="${lk('data',s)}" class="dh-hs">${sportIcon(s,20)}<b>${esc(dhSportName(s))}</b><span>${dhLeagues(s).length} competitions</span></a>`).join('')}
      </div>
    </section>
    <h2 class="dh-h2">Today across sports</h2>
    <div class="dh-today">${DH_SPORT_ORDER.map(s=>{const lg=dhLeague(s,DH_FLAGSHIP[s]);
      return `<div class="card dh-tcard"><div class="dh-tcard-h">${sportIcon(s,20)}<b>${esc(dhSportName(s))}</b><a class="faint" href="${lk('data',s,lg.id)}">${esc(lg.name)} →</a></div>
        ${dhAsync([['scoreboard',{sport:s,league:lg.id}]],d=>{
          if(dhBad(d))return dhErr(d);
          if(s==='tennis'){const ms=dhTennisMatches(d,4);return ms.length?ms.map(x=>dhTennisRow(Object.assign(x,{league:lg.id}))).join(''):'<div class="empty">No matches scheduled</div>'}
          const ev=(d.events||[]).slice().sort((a,b)=>({in:0,pre:1,post:2}[dhEv(a).state]-({in:0,pre:1,post:2}[dhEv(b).state])));
          return ev.length?ev.slice(0,5).map(e=>dhMatchRow(s,lg.id,e)).join(''):'<div class="empty">No games on the current slate</div>'},dhSkel(3))}
      </div>`}).join('')}</div>
    <h2 class="dh-h2">All competitions</h2>
    <div class="dh-allcomps">${DH_SPORT_ORDER.map(s=>`<div class="card dh-ccard"><div class="dh-tcard-h">${sportIcon(s,20)}<b>${esc(dhSportName(s))}</b></div>
      <div class="chips">${dhLeagues(s).map(l=>`<a class="chip" href="${lk('data',s,l.id)}">${esc(l.name)}<span class="faint">${l.src==='tsdb'?'TSDB':''}</span></a>`).join('')}</div></div>`).join('')}</div>
    ${dhSourcesCard()}
  </div>`;
}

function dhSourcesCard(){
  return `<section class="card dh-sources">
    <div><h2 class="dh-h2" style="margin-top:0">Data</h2>
      <p class="faint" style="font-size:12px">Club names, crests and player images belong to their respective owners and are shown for identification. Data is provided on a best-effort basis. <a href="#sources">Sources and licences</a></p></div>
    <div><h2 class="dh-h2" style="margin-top:0">Protection</h2>
      <ul class="dh-prot">
        <li>Strict Content-Security-Policy — only hashed first-party scripts can run; no inline handlers, no third-party scripts</li>
        <li>Clickjacking, MIME-sniffing and referrer leaks blocked (frame-ancestors none, nosniff, strict referrer policy, HSTS)</li>
        <li>Data gateway is allowlist-only: fixed routes, validated IDs and dates, catalogued competitions — it cannot be used as an open proxy</li>
        <li>Per-visitor rate limiting, upstream concurrency caps and a request budget for each data source</li>
        <li>Responses cached at the edge with stale-if-error, so traffic spikes don't reach the sources</li>
        <li>Cross-site use of the API is refused; every value from a source is escaped and every image host is allowlisted</li>
      </ul>
      <div class="faint" style="font-size:12px">Connection mode: <b id="dh-mode">${DH.mode==='direct'?'direct (no gateway)':DH.mode==='proxy'?'protected gateway':'auto'}</b></div></div>
  </section>`}

/* ---- matches ---- */
function dhMatchesTab(sport,lg){
  const k=sport+'/'+lg.id;const day=DH.date[k]||'';
  const label=day?dhDay(dhYmdDate(day)):'Current slate';
  const nav=`<div class="dh-datenav"><button class="btn sm" data-dh="day" data-k="${esc(k)}" data-d="-1" aria-label="Previous day">‹</button><span class="dh-date">${esc(label)}</span><button class="btn sm" data-dh="day" data-k="${esc(k)}" data-d="1" aria-label="Next day">›</button>${day?`<button class="btn sm" data-dh="day" data-k="${esc(k)}" data-d="0">Current</button>`:''}<span class="faint dh-auto">Scores refresh by themselves</span></div>`;
  const params={sport,league:lg.id};if(day)params.dates=day;
  if(/college/.test(lg.id))params.limit='300';
  return nav+dhAsync([['scoreboard',params]],d=>{
    if(dhBad(d))return dhErr(d);
    if(sport==='tennis'){const ms=dhTennisMatches(d);return ms.length?`<div class="card dh-list">${ms.map(x=>dhTennisRow(Object.assign(x,{league:lg.id}))).join('')}</div>`:'<div class="card empty">No matches on this day</div>'}
    const ev=d.events||[];if(!ev.length)return'<div class="card empty">No matches on this day — try the arrows.</div>';
    const by={};ev.forEach(e=>{const dd=dhDay(e.date);(by[dd]=by[dd]||[]).push(e)});
    return Object.entries(by).map(([dd,es])=>`<div class="dh-dayh">${esc(dd)}</div><div class="card dh-list">${es.map(e=>dhMatchRow(sport,lg.id,e)).join('')}</div>`).join('');
  },dhSkel(6));
}

/* ---- standings ---- */
const DH_COLS={soccer:['gamesPlayed','wins','ties','losses','pointsFor','pointsAgainst','pointDifferential','points'],
  basketball:['wins','losses','winPercent','gamesBehind','streak'],hockey:['gamesPlayed','wins','losses','otLosses','points','pointDifferential','streak'],
  volleyball:['wins','losses','winPercent','streak']};
function dhStandGroups(d){const out=[];const walk=(n,name)=>{if(!n)return;if(n.standings&&n.standings.entries&&n.standings.entries.length)out.push({name:n.name||name||'',entries:n.standings.entries});(n.children||[]).forEach(c=>walk(c,c.name))};walk(d,d.name);return out}
function dhTableTab(sport,lg){
  return dhAsync([['standings',{sport,league:lg.id}]],d=>{
    if(dhBad(d))return dhErr(d);
    const groups=dhStandGroups(d);if(!groups.length)return'<div class="card empty">Standings are not published for this competition yet.</div>';
    const notes={};
    return groups.map(g=>{
      const st=e=>{const m={};(e.stats||[]).forEach(s=>{m[s.name]=s;if(s.type)m[s.type]=m[s.type]||s});return m};
      const rows=g.entries.map(e=>({e,m:st(e)}));
      const sv=(r,n)=>r.m[n]?+r.m[n].value:NaN;
      rows.sort((a,b)=>{for(const n of['rank','playoffSeed']){const x=sv(a,n),y=sv(b,n);if(isFinite(x)&&isFinite(y)&&x!==y&&x>0&&y>0)return x-y}
        for(const n of['points','winPercent','wins']){const x=sv(a,n),y=sv(b,n);if(isFinite(x)&&isFinite(y)&&x!==y)return y-x}return 0});
      let cols=(DH_COLS[sport]||[]).filter(n=>rows.some(r=>r.m[n]));
      if(cols.length<3)cols=uniq(rows.flatMap(r=>(r.e.stats||[]).filter(s=>s.displayValue!=null&&s.displayValue!=='').map(s=>s.name))).slice(0,7);
      const head=n=>{const s=(rows.find(r=>r.m[n])||{m:{}}).m[n]||{};return s.abbreviation||s.shortDisplayName||n};
      return `<div class="card dh-table-card">${g.name&&groups.length>1?`<div class="dh-tbl-h">${esc(g.name)}</div>`:''}
        <div class="dh-scroll"><table class="dh-tbl"><thead><tr><th>#</th><th class="l">Team</th>${cols.map(n=>`<th title="${esc(((rows.find(r=>r.m[n])||{m:{}}).m[n]||{}).displayName||n)}">${esc(head(n))}</th>`).join('')}</tr></thead><tbody>
        ${rows.map((r,i)=>{const t=r.e.team||{};const note=r.e.note;if(note&&note.description)notes[note.description]=note.color;
          return `<tr${note&&note.color?` style="box-shadow:inset 3px 0 0 ${/^#?[0-9a-f]{3,8}$/i.test(note.color)?(note.color[0]==='#'?'':'#')+note.color:'transparent'}"`:''}><td class="mono">${i+1}</td>
          <td class="l"><a class="dh-tm" href="${lk('dteam',sport,lg.id,t.id||'0')}">${dhLogo(t.logos&&t.logos[0]&&t.logos[0].href,t.displayName,20)}<span>${esc(t.displayName||t.name||'')}</span></a></td>
          ${cols.map(n=>`<td class="mono${n==='points'?' b':''}">${esc(r.m[n]?r.m[n].displayValue:'')}</td>`).join('')}</tr>`}).join('')}
        </tbody></table></div></div>`;
    }).join('')+(Object.keys(notes).length?`<div class="dh-legend">${Object.entries(notes).map(([k,c])=>`<span><i style="background:${/^#?[0-9a-f]{3,8}$/i.test(c||'')?(c[0]==='#'?'':'#')+c:'var(--line)'}"></i>${esc(k)}</span>`).join('')}</div>`:'');
  },dhSkel(8));
}

/* ---- teams ---- */
function dhTeamsTab(sport,lg){
  const params={sport,league:lg.id};if(/college/.test(lg.id))params.limit='400';
  return dhAsync([['teams',params]],d=>{
    if(dhBad(d))return dhErr(d);
    const teams=((((d.sports||[])[0]||{}).leagues||[])[0]||{}).teams||[];
    if(!teams.length)return'<div class="card empty">No teams listed.</div>';
    const list=teams.map(x=>x.team).filter(Boolean).sort((a,b)=>String(a.displayName).localeCompare(b.displayName));
    return `${list.length>24?`<input class="dh-filter" data-dh-filter=".dh-team" placeholder="Filter ${list.length} teams…" aria-label="Filter teams">`:''}
      <div class="dh-teams">${list.map(t=>`<a class="card dh-team" data-name="${esc(fold(t.displayName||''))}" href="${lk('dteam',sport,lg.id,t.id)}">${dhLogo(t.logos&&t.logos[0]&&t.logos[0].href,t.displayName,44)}<b>${esc(t.displayName||'')}</b><span class="faint">${esc(t.location||t.shortDisplayName||'')}</span></a>`).join('')}</div>`;
  },dhSkel(8));
}
function dhTsdbTeamsTab(sport,lg){
  return dhAsync([['tsdbteams',{sport,league:lg.id}]],d=>{
    if(dhBad(d))return dhErr(d);
    const teams=(d.teams||[]).slice().sort((a,b)=>String(a.strTeam).localeCompare(b.strTeam));
    if(!teams.length)return'<div class="card empty">No teams listed.</div>';
    return `<div class="dh-teams">${teams.map(t=>`<a class="card dh-team" href="${lk('dteam',sport,lg.id,t.idTeam)}">${dhLogo(t.strBadge,t.strTeam,44)}<b>${esc(t.strTeam||'')}</b><span class="faint">${esc([t.strLocation||t.strStadiumLocation,t.intFormedYear?'est. '+t.intFormedYear:''].filter(Boolean).join(' · '))}</span></a>`).join('')}</div>`;
  },dhSkel(8));
}

/* ---- news ---- */
function dhNewsTab(sport,lg){
  return dhAsync([['news',{sport,league:lg.id,limit:'24'}]],d=>{
    if(dhBad(d))return dhErr(d);
    const arts=(d.articles||[]).filter(a=>a.headline);
    if(!arts.length)return'<div class="card empty">No headlines right now.</div>';
    return `<div class="dh-news">${arts.map(a=>{const img=(a.images||[])[0];const href=a.links&&a.links.web&&a.links.web.href;
      return `<article class="card dh-art">${img&&dhSafeUrl(img.url)?`<img src="${esc(dhSafeUrl(img.url))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:''}
        <div><div class="faint" style="font-size:11px">${esc(dhDay(a.published))}${a.byline?' · '+esc(a.byline):''}</div><h3>${esc(a.headline)}</h3><p class="muted">${esc(a.description||'')}</p>${dhExt(href,'Read on ESPN')}</div></article>`}).join('')}</div>`;
  },dhSkel(6));
}

/* ---- tennis rankings ---- */
function dhRankingsTab(sport,lg){
  return dhAsync([['rankings',{sport,league:lg.id}]],d=>{
    if(dhBad(d))return dhErr(d);
    const r=(d.rankings||[])[0];if(!r||!r.ranks)return'<div class="card empty">Rankings unavailable.</div>';
    return `<div class="card dh-table-card"><div class="dh-tbl-h">${esc(r.name||'')} ${r.update?`<span class="faint">· ${esc(dhDay(r.update))}</span>`:''}</div><div class="dh-scroll"><table class="dh-tbl"><thead><tr><th>#</th><th class="l">Player</th><th>Points</th><th>Prev</th><th>Trend</th></tr></thead><tbody>
      ${r.ranks.slice(0,150).map(x=>{const a=x.athlete||{};const head=(a.headshot&&a.headshot.href)||(a.id?`https://a.espncdn.com/i/headshots/tennis/players/full/${a.id}.png`:'');
        return `<tr><td class="mono b">${esc(x.current)}</td><td class="l"><a class="dh-tm" href="${a.id&&DH_ID.test(a.id)?lk('dplayer',sport,lg.id,a.id):'#data'}">${dhPic(head,a.displayName,30)}${dhFlag(a.flag&&a.flag.href,a.flag&&a.flag.alt)}<span>${esc(a.displayName||'')}</span></a></td>
          <td class="mono b">${esc(x.points!=null?Number(x.points).toLocaleString():'')}</td><td class="mono faint">${esc(x.previous||'')}</td><td class="mono ${x.trend&&x.trend[0]==='+'?'pos':x.trend&&x.trend[0]==='-'&&x.trend.length>1?'neg':'faint'}">${esc(x.trend||'')}</td></tr>`}).join('')}
    </tbody></table></div></div>`;
  },dhSkel(10));
}

/* ---- TheSportsDB events ---- */
function dhTsdbEventRow(e){const done=e.intHomeScore!=null&&e.intHomeScore!=='';
  return `<div class="dh-mrow static"><span class="dh-mt"><span>${esc(e.dateEvent||'')} ${esc((e.strTime||'').slice(0,5))}</span></span>
    <span class="dh-mteam">${dhLogo(e.strHomeTeamBadge,e.strHomeTeam,22)}<span>${esc(e.strHomeTeam||'')}</span></span>
    <span class="dh-msc mono">${done?`${esc(e.intHomeScore)}<em>–</em>${esc(e.intAwayScore)}`:'vs'}</span>
    <span class="dh-mteam r"><span>${esc(e.strAwayTeam||'')}</span>${dhLogo(e.strAwayTeamBadge,e.strAwayTeam,22)}</span></div>`}
function dhTsdbEventsTab(sport,lg,t){
  return dhAsync([[t==='results'?'tsdbpast':'tsdbnext',{sport,league:lg.id}]],d=>{
    if(dhBad(d))return dhErr(d);
    const ev=d.events||[];
    return ev.length?`<div class="card dh-list">${ev.map(dhTsdbEventRow).join('')}</div><p class="faint" style="font-size:12px">The free feed publishes only the most recent ${t==='results'?'results':'fixtures'}; open a team for its squad, managers and images.</p>`:'<div class="card empty">Nothing published yet.</div>';
  },dhSkel(4));
}

/* ---------------- team page ---------------- */
function dhCoachCard(sport,teamName,espn){
  const emb=typeof coachOf==='function'?coachOf(teamName):null;
  if(emb&&(!emb.sport||emb.sport===sport))return `<div class="dh-coach">${dhPic(emb.img,emb.name,56)}<div><div class="faint dh-lbl">Head coach</div><b>${esc(emb.name)}</b><div class="muted">${esc([emb.nat,emb.age?emb.age+' yrs':'',emb.form?'prefers '+emb.form:'',emb.since?'since '+emb.since.slice(0,4):''].filter(Boolean).join(' · '))}</div></div></div>`;
  const c=(espn||[])[0];
  if(c&&sport!=='soccer'){const n=[c.firstName,c.lastName].filter(Boolean).join(' ');return `<div class="dh-coach">${dhPic('',n,56)}<div><div class="faint dh-lbl">Head coach</div><b>${esc(n)}</b>${c.experience!=null?`<div class="muted">${esc(c.experience)} season${c.experience==1?'':'s'} in charge</div>`:''}</div></div>`}
  return `<div class="dh-coach">${dhPic('','?',56)}<div><div class="faint dh-lbl">Head coach</div><span class="muted">Not published by the live feed</span></div></div>`;
}
function dhRosterList(d){const a=d.athletes||[];if(a.length&&a[0]&&a[0].items)return a.flatMap(g=>(g.items||[]).map(x=>Object.assign({_grp:g.position},x)));return a}
const DH_POS_ORDER=['Goalkeeper','Defender','Midfielder','Forward','Guard','Forward','Center','Centers','Left Wings','Right Wings','Defenses','Defense','Goalies','Goalie'];
function dhPlayerCard(sport,league,x){const pos=x.position||{};const inj=(x.injuries||[])[0];
  return `<a class="card dh-pcard" href="${lk('dplayer',sport,league,x.id)}">${dhPic(x.headshot&&x.headshot.href,x.displayName||x.fullName,58,'',{s:sport,c:x._club})}
    <div class="dh-pc-b"><div class="dh-pc-n">${x.jersey?`<span class="mono faint">#${esc(x.jersey)}</span> `:''}<b>${esc(x.displayName||x.fullName||'')}</b></div>
    <div class="muted">${esc(pos.abbreviation||pos.displayName||'')}${x.age?` · ${esc(x.age)} yrs`:''}${x.displayHeight?` · ${esc(x.displayHeight)}`:''}</div>
    <div class="faint dh-pc-c">${dhFlag(x.flag&&x.flag.href,x.citizenship)}${esc(x.citizenship||x.birthPlace&&x.birthPlace.country||'')}${inj?` <span class="dh-inj">${esc(inj.status||'Injured')}</span>`:''}</div></div></a>`}
function vDTeam(p){
  const [sport,league,id]=dhParts(p);const lg=dhLeague(sport,league);
  if(!lg||!DH_ID.test(id||''))return notFound('Team','#data');
  if(lg.src==='tsdb')return vDTeamTsdb(sport,lg,id);
  const base={sport,league:lg.id,id};
  return `<div class="dh">${dhAsync([['team',base],['roster',base],['schedule',base]],(td,rd,sd)=>{
    const t=(!dhBad(td)&&td.team)||(!dhBad(rd)&&rd.team)||{};
    if(!t.displayName)return dhErr(dhBad(td)?td:{__status:404});
    const color=/^[0-9a-f]{6}$/i.test(t.color||'')?'#'+t.color:'var(--accent)';
    const rec=((t.record||{}).items||[])[0];
    const roster=(dhBad(rd)?[]:dhRosterList(rd)).map(x=>Object.assign({_club:t.displayName},x));
    const groups={};roster.forEach(x=>{const g=x._grp||(x.position&&(x.position.parent&&x.position.parent.displayName||x.position.displayName))||'Squad';(groups[g]=groups[g]||[]).push(x)});
    const gk=Object.keys(groups).sort((a,b)=>{const i=DH_POS_ORDER.indexOf(a),j=DH_POS_ORDER.indexOf(b);return(i<0?99:i)-(j<0?99:j)});
    const evs=dhBad(sd)?[]:(sd.events||[]);
    const past=evs.filter(e=>dhEv(e).state==='post').slice(-6).reverse(),next=evs.filter(e=>dhEv(e).state!=='post').slice(0,6);
    return `<div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,lg.id)}">${esc(lg.name)}</a> › ${esc(t.displayName)}</div>
      <section class="card dh-thero" style="--tc:${color}">
        ${dhLogo(t.logos&&t.logos[0]&&t.logos[0].href,t.displayName,92)}
        <div class="dh-thero-b"><h1>${esc(t.displayName)}</h1>
          <div class="muted">${esc([t.standingSummary,rec&&rec.summary?'Record '+rec.summary:'',(t.franchise&&t.franchise.venue&&t.franchise.venue.fullName)||''].filter(Boolean).join(' · '))}</div>
          <div class="dh-thero-tags">${dhTag('espn')}<span class="bdg">${roster.length} players</span></div></div>
        ${dhCoachCard(sport,t.displayName,!dhBad(rd)&&rd.coach)}
      </section>
      <div class="dh-2col">
        <div><h2 class="dh-h2">Squad</h2>${roster.length?gk.map(g=>`<div class="dh-grp">${esc(g)}</div><div class="dh-pgrid">${groups[g].map(x=>dhPlayerCard(sport,lg.id,x)).join('')}</div>`).join(''):'<div class="card empty">Squad list not available.</div>'}</div>
        <div><h2 class="dh-h2">Results</h2><div class="card dh-list">${past.length?past.map(e=>dhMatchRow(sport,lg.id,e,true)).join(''):'<div class="empty">No results yet</div>'}</div>
          <h2 class="dh-h2">Fixtures</h2><div class="card dh-list">${next.length?next.map(e=>dhMatchRow(sport,lg.id,e,true)).join(''):'<div class="empty">No upcoming fixtures</div>'}</div></div>
      </div>`;
  },dhSkel(8))}</div>`;
}
function vDTeamTsdb(sport,lg,id){
  return `<div class="dh">${dhAsync([['tsdbteams',{sport,league:lg.id}],['tsdbplayers',{id}]],(td,pd)=>{
    if(dhBad(td))return dhErr(td);
    const t=(td.teams||[]).find(x=>x.idTeam===id);if(!t)return dhErr({__status:404});
    const ps=dhBad(pd)?[]:(pd.player||[]);
    const staff=ps.filter(x=>/manager|coach/i.test(x.strPosition||'')),players=ps.filter(x=>!/manager|coach/i.test(x.strPosition||''));
    const coach=staff[0];
    const desc=String(t.strDescriptionEN||'').split(/\n+/)[0].slice(0,600);
    return `<div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,lg.id)}">${esc(lg.name)}</a> › ${esc(t.strTeam)}</div>
      <section class="card dh-thero">
        ${dhLogo(t.strBadge,t.strTeam,92)}
        <div class="dh-thero-b"><h1>${esc(t.strTeam)}</h1><div class="muted">${esc([t.strStadium,t.strLocation||t.strStadiumLocation,t.intFormedYear?'founded '+t.intFormedYear:''].filter(Boolean).join(' · '))}</div>
          <div class="dh-thero-tags">${dhTag('tsdb')}<span class="bdg">${players.length} players</span></div></div>
        ${coach?`<div class="dh-coach">${dhPic(coach.strCutout||coach.strThumb,coach.strPlayer,56)}<div><div class="faint dh-lbl">${esc(coach.strPosition||'Head coach')}</div><a href="${lk('dtsdbplayer',coach.idPlayer)}"><b>${esc(coach.strPlayer)}</b></a><div class="muted">${esc(coach.strNationality||'')}</div></div></div>`:dhCoachCard(sport,t.strTeam,null)}
      </section>
      ${desc?`<p class="muted dh-desc">${esc(desc)}${desc.length>=600?'…':''}</p>`:''}
      <h2 class="dh-h2">Squad</h2>
      ${players.length?`<div class="dh-pgrid">${players.map(x=>`<a class="card dh-pcard" href="${lk('dtsdbplayer',x.idPlayer)}">${dhPic(x.strCutout||x.strThumb||x.strRender,x.strPlayer,58)}<div class="dh-pc-b"><div class="dh-pc-n">${x.strNumber?`<span class="mono faint">#${esc(x.strNumber)}</span> `:''}<b>${esc(x.strPlayer)}</b></div><div class="muted">${esc(x.strPosition||'')}</div><div class="faint dh-pc-c">${esc([x.strNationality,x.dateBorn?'b. '+x.dateBorn:''].filter(Boolean).join(' · '))}</div></div></a>`).join('')}</div>`:`<div class="card empty">${dhBad(pd)?'Squad temporarily unavailable — the source limits request volume; try again shortly.':'No squad published.'}</div>`}`;
  },dhSkel(8))}</div>`;
}

/* ---------------- match page ---------------- */
function dhPosLine(abbr){const a=String(abbr||'').toUpperCase();
  if(a==='G'||a==='GK')return 0;
  if(/^(CD|CB|LB|RB|LWB|RWB|SW|D)(-|$)/.test(a)||/^(CD|D)-/.test(a))return 1;
  if(/^(DM|CDM|LDM|RDM)/.test(a))return 2;
  if(/^(AM|CAM|LAM|RAM)/.test(a))return 4;
  if(/^(F|CF|ST|S|LF|RF|LW|RW|W)(-|$)/.test(a))return 5;
  return 3}
/* lateral order: wide left 0, left-centre 1, centre 2, right-centre 3, wide right 4 */
const dhSideOrd=a=>{a=String(a||'').toUpperCase();return/^L/.test(a)?0:/-L$/.test(a)?1:/^R/.test(a)?4:/-R$/.test(a)?3:2};
const dhCentral=a=>Math.abs(dhSideOrd(a)-2);
/* Starting XI -> lines from goalkeeper forward, each line ordered left -> right.
   Uses the formation's own line sizes (e.g. 3-4-2-1) filled by positional depth;
   a player is only ever placed in goal if the source lists him as the goalkeeper. */
function dhLineRows(r){
  const st=(r.roster||[]).filter(x=>x.starter);
  const ab=x=>x.position&&x.position.abbreviation;
  const gk=st.filter(x=>dhPosLine(ab(x))===0),out=st.filter(x=>dhPosLine(ab(x))!==0).map((x,i)=>({x,i,d:dhPosLine(ab(x)),c:dhCentral(ab(x))})).sort((a,b)=>a.d-b.d||b.c-a.c||a.i-b.i).map(o=>o.x);
  const shape=String(r.formation||'').split('-').map(Number).filter(n=>n>0);
  let rows;
  if(gk.length===1&&shape.length&&shape.reduce((a,b)=>a+b,0)===out.length){let k=0;rows=[gk,...shape.map(n=>out.slice(k,k+=n))]}
  else{const g={};st.forEach(x=>{const l=dhPosLine(ab(x));(g[l]=g[l]||[]).push(x)});rows=Object.keys(g).map(Number).sort((a,b)=>a-b).map(l=>g[l])}
  return rows.map(row=>row.slice().sort((a,b)=>dhSideOrd(ab(a))-dhSideOrd(ab(b))||(+a.formationPlace||0)-(+b.formationPlace||0)));
}
function dhStatMap(arr){const m={};(arr||[]).forEach(s=>{m[s.name]=s.value!=null?s.value:s.displayValue});return m}
function dhPitch(sport,league,rosters){
  const sides=['home','away'].map(ha=>rosters.find(r=>r.homeAway===ha)).filter(Boolean);if(sides.length<2)return'';
  const dots=sides.map((r,si)=>{
    const rows=dhLineRows(r);
    return rows.map((arr,li)=>{
      const xPct=rows.length>1?6+li*(40/(rows.length-1)):10;const X=si===0?xPct:100-xPct;
      return arr.map((x,i)=>{let y=(i+1)/(arr.length+1)*100;if(si===1)y=100-y;const a=x.athlete||{};const m=dhStatMap(x.stats);
        const goals=+m.totalGoals||0,yc=+m.yellowCards||0,rc=+m.redCards||0;
        return `<a class="dh-dot ${si?'away':'home'}" style="left:${X}%;top:${y}%" href="${a.id&&DH_ID.test(a.id)?lk('dplayer',sport,league,a.id):'#data'}" title="${esc(a.displayName||'')}">
          <span class="dh-dot-c">${dhPic(a.id?`https://a.espncdn.com/i/headshots/soccer/players/full/${a.id}.png`:'',a.displayName||'',34,'',{s:sport,c:r.team&&r.team.displayName})}<span class="dh-jn">${esc(x.jersey||'')}</span></span>
          <span class="dh-dot-n">${esc(a.shortName||a.lastName||a.displayName||'')}${goals?` <b title="Goals">⚽${goals>1?goals:''}</b>`:''}${yc?' <i class="dh-yc"></i>':''}${rc?' <i class="dh-rc"></i>':''}${x.subbedOut?' <b class="dh-off" title="Substituted">⇄</b>':''}</span></a>`}).join('')}).join('')}).join('');
  return `<div class="card dh-pitch-card"><div class="dh-pitch-h"><span>${dhLogo(sides[0].team&&sides[0].team.logo||(sides[0].team&&sides[0].team.logos&&sides[0].team.logos[0]&&sides[0].team.logos[0].href),sides[0].team&&sides[0].team.displayName,22)} <b>${esc(sides[0].team&&sides[0].team.displayName||'')}</b> <span class="mono faint">${esc(sides[0].formation||'')}</span></span><span><span class="mono faint">${esc(sides[1].formation||'')}</span> <b>${esc(sides[1].team&&sides[1].team.displayName||'')}</b> ${dhLogo(sides[1].team&&sides[1].team.logo||(sides[1].team&&sides[1].team.logos&&sides[1].team.logos[0]&&sides[1].team.logos[0].href),sides[1].team&&sides[1].team.displayName,22)}</span></div>
    <div class="dh-pitch"><svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="98" height="58"/><line x1="50" y1="1" x2="50" y2="59"/><circle cx="50" cy="30" r="7"/><rect x="1" y="16" width="13" height="28"/><rect x="86" y="16" width="13" height="28"/><rect x="1" y="24" width="5" height="12"/><rect x="94" y="24" width="5" height="12"/></svg>${dots}</div></div>`;
}
function dhLineupLists(sport,league,rosters){
  return `<div class="dh-2col">${['home','away'].map(ha=>{const r=rosters.find(x=>x.homeAway===ha);if(!r)return'';const all=r.roster||[];
    const row=x=>{const a=x.athlete||{};const m=dhStatMap(x.stats);const bits=[];if(+m.totalGoals)bits.push('⚽'+(+m.totalGoals>1?m.totalGoals:''));if(+m.goalAssists)bits.push('🅰'+(+m.goalAssists>1?m.goalAssists:''));if(+m.yellowCards)bits.push('<i class="dh-yc"></i>');if(+m.redCards)bits.push('<i class="dh-rc"></i>');if(x.subbedIn)bits.push('<b class="pos">↑</b>');if(x.subbedOut)bits.push('<b class="neg">↓</b>');
      return `<a class="dh-lrow" href="${a.id&&DH_ID.test(a.id)?lk('dplayer',sport,league,a.id):'#data'}"><span class="mono faint">${esc(x.jersey||'')}</span><span>${esc(a.displayName||'')}</span><span class="faint">${esc(x.position&&x.position.abbreviation||'')}</span><span class="dh-lb">${bits.join(' ')}</span></a>`};
    return `<div class="card dh-list"><div class="dh-tbl-h">${esc(r.team&&r.team.displayName||'')} <span class="mono faint">${esc(r.formation||'')}</span></div>${all.filter(x=>x.starter).map(row).join('')}<div class="dh-grp" style="padding:8px 12px 2px">Substitutes</div>${all.filter(x=>!x.starter).map(row).join('')||'<div class="empty">—</div>'}</div>`}).join('')}</div>`;
}
const DH_SOC_STATS=[['possessionPct','Possession %'],['totalShots','Shots'],['shotsOnTarget','On target'],['wonCorners','Corners'],['accuratePasses','Accurate passes'],['passPct','Pass accuracy'],['totalTackles','Tackles'],['interceptions','Interceptions'],['saves','Saves'],['foulsCommitted','Fouls'],['offsides','Offsides'],['yellowCards','Yellow cards'],['redCards','Red cards']];
function dhTeamStats(sport,bx){
  const ts=(bx&&bx.teams)||[];if(ts.length<2)return'';
  const H=ts.find(t=>t.homeAway==='home')||ts[0],A=ts.find(t=>t.homeAway==='away')||ts[1];
  const hm={},am={};(H.statistics||[]).forEach(s=>hm[s.name]=s);(A.statistics||[]).forEach(s=>am[s.name]=s);
  let rows=sport==='soccer'?DH_SOC_STATS.filter(([n])=>hm[n]&&am[n]).map(([n,l])=>[n,l]):(H.statistics||[]).filter(s=>am[s.name]).map(s=>[s.name,s.label||s.displayName||s.name]);
  rows=rows.slice(0,18);if(!rows.length)return'';
  return `<div class="card dh-stats"><div class="dh-tbl-h">Team stats</div>${rows.map(([n,l])=>{const hv=hm[n].displayValue,av=am[n].displayValue;let x=dhNum(hv),y=dhNum(av);
    if(n==='passPct'){x=x!=null&&x<=1?x*100:x;y=y!=null&&y<=1?y*100:y}
    const tot=(x||0)+(y||0);const hp=tot>0&&x!=null&&y!=null?Math.round(x/tot*100):50;
    return `<div class="dh-srow"><span class="mono">${esc(n==='passPct'&&x!=null?Math.round(x)+'%':hv)}</span><span class="dh-sl">${esc(l)}</span><span class="mono">${esc(n==='passPct'&&y!=null?Math.round(y)+'%':av)}</span><div class="dh-sbar"><i style="width:${hp}%"></i><b style="width:${100-hp}%"></b></div></div>`}).join('')}</div>`;
}
function dhBoxPlayers(sport,league,bx){
  const ps=(bx&&bx.players)||[];if(!ps.length)return'';
  return ps.map(tp=>`<div class="card dh-table-card"><div class="dh-tbl-h">${dhLogo(tp.team&&tp.team.logo,tp.team&&tp.team.displayName,20)} ${esc(tp.team&&tp.team.displayName||'')} — player stats</div>
    ${(tp.statistics||[]).map(g=>{const labels=g.labels||g.names||[];const ath=(g.athletes||[]).filter(a=>a.athlete);if(!ath.length)return'';
      return `${g.name||g.text?`<div class="dh-grp" style="padding:8px 12px 0">${esc(g.text||g.name)}</div>`:''}<div class="dh-scroll"><table class="dh-tbl"><thead><tr><th class="l">Player</th>${labels.map(l=>`<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>
      ${ath.map(a=>{const at=a.athlete;return `<tr${a.starter?' class="st"':''}><td class="l"><a class="dh-tm" href="${at.id&&DH_ID.test(at.id)?lk('dplayer',sport,league,at.id):'#data'}">${dhPic(at.headshot&&at.headshot.href,at.displayName,26,'',{s:sport,c:tp.team&&tp.team.displayName})}<span>${esc(at.shortName||at.displayName||'')}</span><span class="faint">${esc(at.position&&at.position.abbreviation||'')}</span></a></td>
        ${a.didNotPlay?`<td colspan="${labels.length}" class="faint l">${esc(a.reason||'Did not play')}</td>`:(a.stats||[]).map(v=>`<td class="mono">${esc(v)}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>`}).join('')}</div>`).join('');
}
function dhKeyEvents(d){
  const ev=(d.keyEvents||[]).filter(e=>{const t=((e.type||{}).type||'')+' '+((e.type||{}).text||'');return /goal|card|substitution|penalty|var/i.test(t)});
  if(!ev.length)return'';
  return `<div class="card dh-list"><div class="dh-tbl-h">Key events</div>${ev.map(e=>{const t=(e.type||{}).text||'';const ic=/goal/i.test(t)||e.scoringPlay?'⚽':/red/i.test(t)?'<i class="dh-rc"></i>':/yellow/i.test(t)?'<i class="dh-yc"></i>':/sub/i.test(t)?'⇄':'•';
    return `<div class="dh-kev"><span class="mono">${esc((e.clock||{}).displayValue||'')}</span><span class="dh-kic">${ic}</span>${dhLogo(e.team&&e.team.logo||(e.team&&e.team.logos&&e.team.logos[0]&&e.team.logos[0].href),e.team&&e.team.displayName,18)}<span>${esc(e.text||e.shortText||t)}</span></div>`}).join('')}</div>`;
}
function dhLeaders(sport,league,d){
  const L=d.leaders||[];if(!L.length||sport==='soccer')return'';
  const blocks=L.map(t=>{const cats=(t.leaders||[]).filter(c=>c.leaders&&c.leaders[0]);if(!cats.length)return'';
    return `<div class="card dh-list"><div class="dh-tbl-h">${dhLogo(t.team&&t.team.logo,t.team&&t.team.displayName,20)} ${esc(t.team&&t.team.displayName||'')} leaders</div>${cats.slice(0,4).map(c=>{const x=c.leaders[0],a=x.athlete||{};
      return `<a class="dh-lrow" href="${a.id&&DH_ID.test(a.id)?lk('dplayer',sport,league,a.id):'#data'}">${dhPic(a.headshot&&a.headshot.href,a.displayName,30)}<span><b>${esc(a.displayName||'')}</b><br><span class="faint">${esc(c.displayName||'')}</span></span><span class="mono b">${esc(x.displayValue||'')}</span></a>`}).join('')}</div>`}).join('');
  return blocks?`<div class="dh-2col">${blocks}</div>`:'';
}
function vDMatch(p){
  const [sport,league,id]=dhParts(p);const lg=dhLeague(sport,league);
  if(!lg||lg.src!=='espn'||!DH_ID.test(id||''))return notFound('Match','#data');
  return `<div class="dh">${dhAsync([['summary',{sport,league:lg.id,id}]],d=>{
    if(dhBad(d))return dhErr(d);
    const hc=((d.header||{}).competitions||[])[0]||{};const cs=hc.competitors||[];
    const H=dhSide(cs.find(c=>c.homeAway==='home')||cs[0]),A=dhSide(cs.find(c=>c.homeAway==='away')||cs[1]);
    const st=(hc.status||{}).type||{};const pre=st.state==='pre',live=st.state==='in';
    const gi=d.gameInfo||{};const ven=gi.venue||{};
    const lines=H.lines.length&&A.lines.length?`<div class="card dh-scroll"><table class="dh-tbl"><thead><tr><th class="l">Team</th>${H.lines.map((_,i)=>`<th>${sport==='soccer'?(i?'2H':'1H'):sport==='volleyball'?'S'+(i+1):i+1}</th>`).join('')}<th>T</th></tr></thead><tbody>${[H,A].map(s=>`<tr><td class="l">${esc(s.name)}</td>${s.lines.map(v=>`<td class="mono">${esc(v)}</td>`).join('')}<td class="mono b">${esc(s.score)}</td></tr>`).join('')}</tbody></table></div>`:'';
    const rosters=d.rosters||[];
    const side=(s,r)=>`<a class="dh-mh-team${r?' r':''}" href="${s.id&&DH_ID.test(s.id)?lk('dteam',sport,lg.id,s.id):'#data'}">${dhLogo(s.logo,s.name,64)}<b>${esc(s.name)}</b><span class="faint">${esc(s.rec)}</span></a>`;
    return `<div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,lg.id)}">${esc(lg.name)}</a> › Match</div>
      <section class="card dh-mh">
        ${side(H,false)}
        <div class="dh-mh-c">${live?'<b class="dh-live">LIVE</b>':''}<div class="dh-mh-sc mono">${pre?'vs':`${esc(H.score)}<em>–</em>${esc(A.score)}`}</div><div class="muted">${esc(pre?dhTime(hc.date):st.detail||st.shortDetail||'')}</div>
          <div class="faint" style="font-size:12px">${esc([ven.fullName,ven.address&&ven.address.city,gi.attendance?Number(gi.attendance).toLocaleString()+' fans':''].filter(Boolean).join(' · '))}</div>${dhTag('espn')}</div>
        ${side(A,true)}
      </section>
      ${(gi.officials||[]).length?`<div class="faint dh-off-l">Officials: ${esc(gi.officials.map(o=>o.displayName||o.fullName).filter(Boolean).join(', '))}</div>`:''}
      ${lines}
      ${sport==='soccer'&&rosters.length?`<h2 class="dh-h2">Line-ups</h2>${dhPitch(sport,lg.id,rosters)}${dhLineupLists(sport,lg.id,rosters)}`:''}
      ${dhKeyEvents(d)}
      ${dhLeaders(sport,lg.id,d)}
      ${dhTeamStats(sport,d.boxscore)}
      ${dhBoxPlayers(sport,lg.id,d.boxscore)}
      ${pre&&!rosters.length?'<p class="faint">Line-ups, events and stats appear here as soon as the source publishes them (usually ~1 hour before kick-off).</p>':''}`;
  },dhSkel(8))}</div>`;
}

/* ---------------- player pages ---------------- */
function vDPlayer(p){
  const [sport,league,id]=dhParts(p);const lg=dhLeague(sport,league);
  if(!lg||lg.src!=='espn'||!DH_ID.test(id||''))return notFound('Player','#data');
  const base={sport,league:lg.id,id};
  return `<div class="dh">${dhAsync([['athlete',base],['athstats',base]],(ad,sd)=>{
    if(dhBad(ad))return dhErr(ad);
    const a=ad.athlete||{};const t=a.team||{};
    const head=(a.headshot&&a.headshot.href)||'';
    const facts=[['Position',a.position&&a.position.displayName],['Team',t.displayName],['Age',a.age],['Born',[a.displayDOB,a.displayBirthPlace].filter(Boolean).join(' · ')],['Height',a.displayHeight],['Weight',a.displayWeight],['Nationality',a.citizenship||(a.flag&&a.flag.alt)],['Experience',a.displayExperience],['Hand',a.hand&&a.hand.displayValue],['Status',a.status&&a.status.name]].filter(x=>x[1]);
    const sum=((a.statsSummary||{}).statistics||[]);
    const cats=dhBad(sd)?[]:(sd.categories||[]).filter(c=>(c.statistics||[]).length);
    return `<div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,lg.id)}">${esc(lg.name)}</a> › ${esc(a.displayName||'Player')}</div>
      <section class="card dh-phero">
        ${dhPic(head,a.displayName,148,'xl',{s:sport,c:t.displayName})}
        <div class="dh-phero-b"><div class="dh-kick">${esc(dhSportName(sport))}${a.jersey?' · #'+esc(a.jersey):''}</div><h1>${dhFlag(a.flag&&a.flag.href,a.citizenship)}${esc(a.displayName||'')}</h1>
          ${t.id&&DH_ID.test(t.id)?`<a class="dh-tm" href="${lk('dteam',sport,lg.id,t.id)}">${dhLogo(t.logos&&t.logos[0]&&t.logos[0].href||t.logo,t.displayName,22)}<span>${esc(t.displayName||'')}</span></a>`:''}
          <dl class="dh-facts">${facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          ${(a.injuries||[]).length?`<div class="dh-inj">${esc((a.injuries[0].status||'Injured')+(a.injuries[0].details&&a.injuries[0].details.type?' — '+a.injuries[0].details.type:''))}</div>`:''}
          ${dhTag('espn')}
        </div>
      </section>
      ${sum.length?`<h2 class="dh-h2">${esc((a.statsSummary||{}).displayName||'Season summary')}</h2><div class="dh-kpis">${sum.map(s=>`<div class="card dh-kpi"><b class="mono">${esc(s.displayValue)}</b><span>${esc(s.shortDisplayName||s.displayName||s.name)}</span>${s.rankDisplayValue?`<em class="faint">${esc(s.rankDisplayValue)}</em>`:''}</div>`).join('')}</div>`:''}
      ${cats.map(c=>`<div class="card dh-table-card"><div class="dh-tbl-h">${esc(c.displayName||c.name||'Stats')}</div><div class="dh-scroll"><table class="dh-tbl"><thead><tr><th class="l">Season</th>${(c.labels||[]).map(l=>`<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>
        ${c.statistics.slice().reverse().slice(0,12).map(r=>`<tr><td class="l">${esc((r.season&&r.season.displayName)||'')}${r.teamSlug?` <span class="faint">${esc(r.teamSlug.replace(/-/g,' '))}</span>`:''}</td>${(r.stats||[]).map(v=>`<td class="mono">${esc(v)}</td>`).join('')}</tr>`).join('')}
        ${(c.totals||[]).length?`<tr class="st"><td class="l b">Career</td>${c.totals.map(v=>`<td class="mono b">${esc(v)}</td>`).join('')}</tr>`:''}</tbody></table></div></div>`).join('')}
      ${!sum.length&&!cats.length?'<div class="card empty">The source has not published season statistics for this player.</div>':''}`;
  },dhSkel(6))}</div>`;
}
function vDTsdbPlayer(p){
  const [id]=dhParts(p);if(!DH_ID.test(id||''))return notFound('Player','#data');
  return `<div class="dh">${dhAsync([['tsdbplayer',{id}]],d=>{
    if(dhBad(d))return dhErr(d);
    const x=((d.players||d.player)||[])[0];if(!x)return dhErr({__status:404});
    const img=x.strCutout||x.strRender||x.strThumb;
    const facts=[['Sport',x.strSport],['Team',x.strTeam],['Position',x.strPosition],['Number',x.strNumber],['Born',[x.dateBorn,x.strBirthLocation].filter(Boolean).join(' · ')],['Nationality',x.strNationality],['Height',x.strHeight],['Weight',x.strWeight],['Status',x.strStatus]].filter(f=>f[1]);
    const desc=String(x.strDescriptionEN||'').split(/\n+/).slice(0,2).join(' ').slice(0,900);
    const gallery=[x.strThumb,x.strFanart1,x.strFanart2,x.strFanart3,x.strBanner].map(dhSafeUrl).filter(Boolean);
    return `<div class="crumb"><a href="#data">Live Data</a> › Player</div>
      <section class="card dh-phero">${dhPic(img,x.strPlayer,148,'xl cut')}
        <div class="dh-phero-b"><div class="dh-kick">${esc(x.strSport||'')}</div><h1>${esc(x.strPlayer||'')}</h1>
          <dl class="dh-facts">${facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${dhTag('tsdb')}</div></section>
      ${desc?`<p class="muted dh-desc">${esc(desc)}${desc.length>=900?'…':''}</p>`:''}
      ${gallery.length?`<div class="dh-gallery">${gallery.map(u=>`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`).join('')}</div>`:''}`;
  },dhSkel(5))}</div>`;
}
function vDSearch(p){
  const q=(dhParts(p)[0]||'').trim();
  const form=`<form class="dh-search" data-dh-form="search" role="search"><input name="q" maxlength="40" value="${esc(q)}" placeholder="Search players in every sport" aria-label="Search players"><button class="btn pri" type="submit">Search</button></form>`;
  if(!/^[\p{L}\p{N} .'-]{2,40}$/u.test(q))return `<div class="dh"><div class="crumb"><a href="#data">Live Data</a> › Search</div>${form}<div class="card empty">Type at least two letters (letters, numbers, spaces, . ' - only).</div></div>`;
  return `<div class="dh"><div class="crumb"><a href="#data">Live Data</a> › Search</div>${form}${dhAsync([['tsdbsearch',{q}]],d=>{
    if(dhBad(d))return dhErr(d);
    const ps=(d.player||[]).filter(x=>x.idPlayer);
    if(!ps.length)return'<div class="card empty">No players found. Try the full surname.</div>';
    return `<div class="dh-pgrid">${ps.map(x=>`<a class="card dh-pcard" href="${lk('dtsdbplayer',x.idPlayer)}">${dhPic(x.strCutout||x.strThumb,x.strPlayer,58)}<div class="dh-pc-b"><div class="dh-pc-n"><b>${esc(x.strPlayer||'')}</b></div><div class="muted">${esc([x.strSport,x.strPosition].filter(Boolean).join(' · '))}</div><div class="faint dh-pc-c">${esc([x.strTeam,x.strNationality].filter(Boolean).join(' · '))}</div></div></a>`).join('')}</div>`;
  },dhSkel(6))}</div>`;
}

/* ---------------- per-sport live blocks used by News and Ratings ---------------- */
const DH_NEWS_LEAGUES={soccer:['eng.1','uefa.champions','esp.1','ita.1'],basketball:['nba','wnba','mens-college-basketball'],hockey:['nhl'],tennis:['atp','wta'],volleyball:['womens-college-volleyball','mens-college-volleyball']};
const DH_RESULT_LEAGUES={soccer:['eng.1','esp.1','ita.1','ger.1','fra.1'],basketball:['nba','wnba'],hockey:['nhl'],tennis:['atp','wta'],volleyball:['womens-college-volleyball','mens-college-volleyball']};
/* live ESPN headlines for one sport, newest first, de-duplicated across leagues */
function dhHeadlines(sport,limit){
  const lgs=(DH_NEWS_LEAGUES[sport]||[]).filter(id=>dhLeague(sport,id));
  if(!lgs.length)return'';
  return dhAsync(lgs.map(id=>['news',{sport,league:id,limit:'15'}]),(...ds)=>{
    const seen=new Set(),arts=[];
    ds.forEach((d,i)=>{if(dhBad(d))return;(d.articles||[]).forEach(a=>{if(!a.headline||seen.has(a.headline))return;seen.add(a.headline);arts.push(Object.assign({_lg:lgs[i]},a))})});
    if(!arts.length)return ds.every(dhBad)?dhErr(ds[0]):`<div class="card empty">No ${esc(dhSportName(sport))} headlines right now.</div>`;
    arts.sort((a,b)=>new Date(b.published)-new Date(a.published));
    return `<div class="dh-news">${arts.slice(0,limit||12).map(a=>{const img=(a.images||[])[0];const href=a.links&&a.links.web&&a.links.web.href;const lg=dhLeague(sport,a._lg);
      return `<article class="card dh-art">${img&&dhSafeUrl(img.url)?`<img src="${esc(dhSafeUrl(img.url))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-onerror="rm">`:''}
        <div><div class="faint" style="font-size:11px;display:flex;gap:6px;align-items:center">${sportIcon(sport,13)}${esc(lg?lg.name:'')} · ${esc(dhDay(a.published))}</div><h3>${esc(a.headline)}</h3><p class="muted">${esc(a.description||'')}</p>${dhExt(href,'Read on ESPN')}</div></article>`}).join('')}</div>`;
  },dhSkel(4));
}
/* finished games for one sport over the last few days (tennis: current tournaments) */
function dhRecentResults(sport,limit){
  const lgs=(DH_RESULT_LEAGUES[sport]||[]).filter(id=>dhLeague(sport,id));
  if(!lgs.length)return'';
  const days=sport==='tennis'?[null]:[0,1,2].map(k=>{const d=new Date();d.setDate(d.getDate()-k);return dhYmd(d)});
  const loaders=[];lgs.forEach(id=>days.forEach(dt=>loaders.push(['scoreboard',dt?{sport,league:id,dates:dt}:{sport,league:id}])));
  return dhAsync(loaders,(...ds)=>{
    if(sport==='tennis'){const ms=[];ds.forEach((d,i)=>{if(!dhBad(d))dhTennisMatches(d).filter(x=>((x.c.status||{}).type||{}).state==='post').forEach(x=>ms.push(Object.assign(x,{league:loaders[i][1].league})))});
      return ms.length?`<div class="card dh-list">${ms.slice(0,limit||12).map(dhTennisRow).join('')}</div>`:'<div class="card empty">No completed tennis matches in the current draws.</div>'}
    const seen=new Set(),evs=[];
    ds.forEach((d,i)=>{if(dhBad(d))return;(d.events||[]).forEach(e=>{if(seen.has(e.id)||dhEv(e).state!=='post')return;seen.add(e.id);evs.push({e,lg:loaders[i][1].league})})});
    if(!evs.length)return ds.every(dhBad)?dhErr(ds[0]):`<div class="card empty">No ${esc(dhSportName(sport))} results in the last three days.</div>`;
    evs.sort((a,b)=>new Date(b.e.date)-new Date(a.e.date));
    return `<div class="card dh-list">${evs.slice(0,limit||12).map(x=>dhMatchRow(sport,x.lg,x.e)).join('')}</div>`;
  },dhSkel(5));
}

/* ---------------- events ---------------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-dh]');if(!b)return;
  const act=b.dataset.dh;
  if(act==='day'){const k=b.dataset.k,d=+b.dataset.d;
    if(d===0)delete DH.date[k];else{const cur=DH.date[k]?dhYmdDate(DH.date[k]):new Date();cur.setDate(cur.getDate()+d);DH.date[k]=dhYmd(cur)}
    render();}
  else if(act==='retry'){DH.mem.clear();render();}
});
document.addEventListener('submit',e=>{
  const f=e.target.closest&&e.target.closest('[data-dh-form]');if(!f)return;
  e.preventDefault();
  const q=String((f.q&&f.q.value)||'').trim().slice(0,40);
  if(q)location.hash=lk('dsearch',q);
});
document.addEventListener('input',e=>{
  const inp=e.target.closest&&e.target.closest('[data-dh-filter]');if(!inp)return;
  const q=fold(inp.value.trim());
  document.querySelectorAll(inp.dataset.dhFilter).forEach(el=>{el.style.display=!q||(el.dataset.name||'').includes(q)?'':'none'});
});
