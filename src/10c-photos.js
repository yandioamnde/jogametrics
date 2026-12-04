/* =====================================================================
   Player photo finder — fills avatars that are still showing initials.
   Any avatar rendered with data-pn (name), data-ps (sport) and optionally
   data-pc (club) is looked up, in order:
     1. TheSportsDB player search — accepted only for the same name, same sport,
        and (when a club is known) the same club, or a single exact-name match
     2. Wikipedia page summary — accepted only for the same name and a description
        that names the sport (e.g. "Austrian footballer"); "<name> (footballer)" etc.
        is tried when the plain title is ambiguous
     3. Wikipedia search (see phWikiFind), checked against the club
   Nothing verified → the initials stay. Results are remembered per browser.
   ===================================================================== */
const PH_SPORT={soccer:{tsdb:'Soccer',re:/foot ?ball|soccer/i,dis:['footballer','soccer']},basketball:{tsdb:'Basketball',re:/basketball/i,dis:['basketball']},
  hockey:{tsdb:'Ice Hockey',re:/ice hockey/i,dis:['ice hockey']},tennis:{tsdb:'Tennis',re:/tennis/i,dis:['tennis']},volleyball:{tsdb:'Volleyball',re:/volleyball/i,dis:['volleyball']}};
const PH={mem:new Map(),q:[],busy:0,key:'jm.photos.v2',queued:new Set(),bad:new Set()};
(function(){try{const o=JSON.parse(localStorage.getItem(PH.key)||'{}');const now=Date.now();Object.entries(o).forEach(([k,v])=>{if(v&&(v.u||now-v.t<7*864e5))PH.mem.set(k,v)})}catch(e){}})();
function phSave(){try{const o={};[...PH.mem.entries()].slice(-800).forEach(([k,v])=>o[k]=v);localStorage.setItem(PH.key,JSON.stringify(o))}catch(e){}}
const phKey=(n,s)=>fold(n)+'|'+s;
const phSame=(a,b)=>{const x=fold(a).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(),y=fold(b).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();return !!x&&x===y};

async function phTsdb(name,sport,club){
  const S=PH_SPORT[sport];if(!S||!/^[\p{L}\p{N} .'-]{2,40}$/u.test(name))return'';
  const d=await dhGet('tsdbsearch',{q:name});
  const c=(d.player||[]).filter(p=>p.strSport===S.tsdb&&(phSame(p.strPlayer,name)||(p.strPlayerAlternate&&phSame(p.strPlayerAlternate,name))));
  const withImg=c.filter(p=>p.strCutout||p.strThumb||p.strRender);
  let pick=null;
  if(club)pick=withImg.find(p=>llSim(club,p.strTeam)>=0.5||(p.strTeam2&&llSim(club,p.strTeam2)>=0.5));
  if(!pick&&c.length===1&&withImg.length===1)pick=withImg[0];
  return pick?dhSafeUrl(pick.strCutout||pick.strThumb||pick.strRender):'';
}
async function phWiki(name,sport){
  const S=PH_SPORT[sport];if(!S)return'';
  const titles=[name,...S.dis.map(d=>`${name} (${d})`)];
  for(const t of titles){
    if(!/^[\p{L}\p{N} .'()-]{2,80}$/u.test(t))continue;
    let d;try{d=await dhGet('wikisum',{title:t})}catch(e){continue}
    if(!d||d.type!=='standard'||!d.thumbnail||!d.thumbnail.source)continue;
    const base=String(d.title||'').replace(/\s*\(.*\)$/,'');
    if(!phSame(base,name))continue;
    if(!S.re.test(d.description||''))continue;
    return dhSafeUrl(d.thumbnail.source);
  }
  return'';
}
/* 3. Wikipedia search, for articles titled e.g. "Josh King (footballer, born 2007)". Same name, a description
   naming the sport (not a manager or retired player) and a picture are required; when the club is known the
   opening paragraph must also name it, otherwise only a single such article is accepted. */
const PH_CLUB_SKIP=new Set(['fc','afc','cf','sc','ac','cd','ud','sd','rc','sv','vfb','vfl','bc','hc','club','de','the','of','and','football','calcio','city','united','real','sporting','athletic','atletico']);
function phClubWords(club){return fold(String(club||'')).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=3&&!PH_CLUB_SKIP.has(w))}
async function phWikiFind(name,sport,club){
  const S=PH_SPORT[sport];if(!S)return'';
  let q=`${name} ${S.dis[0]}`;if(q.length>40)q=name;
  if(!/^[\p{L}\p{N} .'-]{2,40}$/u.test(q))return'';
  const d=await dhGet('wikifind',{q});
  const ok=((d&&d.query&&d.query.pages)||[]).filter(p=>p&&p.thumbnail&&p.thumbnail.source&&
    phSame(String(p.title||'').replace(/\s*\(.*\)$/,''),name)&&S.re.test(p.description||'')&&!/manager|coach|former|retired|referee|umpire|executive|politician/i.test(p.description||''));
  const words=phClubWords(club);let pick=null;
  if(words.length){const hits=ok.filter(p=>{const t=fold(p.extract||'');return words.every(w=>t.includes(w))});if(hits.length===1)pick=hits[0]}
  else if(ok.length===1)pick=ok[0];
  return pick?dhSafeUrl(pick.thumbnail.source):'';
}
async function phLookup(name,sport,club){
  const k=phKey(name,sport);const hit=PH.mem.get(k);if(hit)return hit.u;
  let u='',err=false;
  try{u=await phTsdb(name,sport,club)}catch(e){err=true}
  if(!u){try{u=await phWiki(name,sport)}catch(e){err=true}}
  if(!u){try{u=await phWikiFind(name,sport,club)}catch(e){err=true}}
  /* "no photo" is remembered for a week, but after a failed request (e.g. a source saying "too many requests")
     only for this visit: the saved entry is dated so it runs out ten minutes from now */
  PH.mem.set(k,{u,t:!u&&err?Date.now()-7*864e5+6e5:Date.now()});phSave();
  return u;
}
function phApply(u,name,sport){
  document.querySelectorAll('[data-pn]').forEach(el=>{
    if(PH.bad.has(u)||el.dataset.ps!==sport||!phSame(el.dataset.pn,name)||el.querySelector('img'))return;
    const img=document.createElement('img');img.src=u;img.alt=name;img.loading='lazy';img.referrerPolicy='no-referrer';img.dataset.onerror='rm';
    el.insertBefore(img,el.firstChild);el.dataset.pfound='1';
  })}
/* no verified photo: draw a club-colour shirt behind the initials, never someone else's face */
function phKit(name,sport){document.querySelectorAll('[data-pn]').forEach(el=>{
  if(el.dataset.ps!==sport||!phSame(el.dataset.pn,name)||el.querySelector('img')||el.classList.contains('kit'))return;
  el.style.setProperty('--kit',el.dataset.pc&&typeof tcol==='function'?tcol(cn(el.dataset.pc))[0]:`var(--${sport})`);el.classList.add('kit')})}
function phPump(){
  while(PH.busy<2&&PH.q.length){
    const it=PH.q.shift();PH.busy++;
    phLookup(it.n,it.s,it.c).then(u=>{if(u)phApply(u,it.n,it.s);else phKit(it.n,it.s)}).finally(()=>{PH.busy--;PH.queued.delete(phKey(it.n,it.s));phPump()});
  }
}
/* the large photo on a player's page: looked up once when it is missing or its saved picture failed */
function phHalo(){
  document.querySelectorAll('.halo-stage[data-hn]').forEach(st=>{
    const img=st.querySelector('img.halo-img');
    if(st.dataset.phq||(img&&!(img.complete&&!img.naturalWidth)&&img.style.display!=='none'))return;
    const n=st.dataset.hn,s=st.dataset.hs||'soccer';if(!n||!PH_SPORT[s])return;st.dataset.phq='1';
    phLookup(n,s,st.dataset.hc||'').then(u=>{if(!u||!st.isConnected)return;
      let im=img;if(!im){im=document.createElement('img');im.className='halo-img portrait';im.alt=n;im.referrerPolicy='no-referrer';im.dataset.onerror='swap';st.insertBefore(im,st.querySelector('.halo-fb'))}
      im.className='halo-img '+(/\/cutout\//.test(u)?'cutout':'portrait');im.src=u;im.style.display='';const fb=st.querySelector('.halo-fb');if(fb)fb.style.display='none'}).catch(()=>{})})}
function phScan(){
  phHalo();
  document.querySelectorAll('[data-pn]').forEach(el=>{
    if(el.querySelector('img'))return;
    const n=el.dataset.pn,s=el.dataset.ps,c=el.dataset.pc||'';if(!n||!PH_SPORT[s])return;
    const k=phKey(n,s);const hit=PH.mem.get(k);
    if(hit){if(hit.u)phApply(hit.u,n,s);else phKit(n,s);return}
    if(PH.queued.has(k))return;PH.queued.add(k);PH.q.push({n,s,c});
  });
  phPump();
}
let _phT=null;const phSoon=()=>{clearTimeout(_phT);_phT=setTimeout(phScan,250)};
new MutationObserver(phSoon).observe(document.body,{childList:true,subtree:true});
/* an image that fails to load is removed by the CSP shim; look for a better one */
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.classList&&t.classList.contains('halo-img')){phSoon();return}
  if(t&&t.tagName==='IMG'&&t.closest&&t.closest('[data-pn]')){if(t.closest('[data-pfound]'))PH.bad.add(t.src);phSoon()}},true);
phSoon();
const phAttrs=(name,sport,club)=>name&&sport?` data-pn="${esc(name)}" data-ps="${esc(sport)}"${club?` data-pc="${esc(club)}"`:''}`:'';
