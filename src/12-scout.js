/* =====================================================================
   Roles, player CVs, highlight hub, talent marketplace and offers
   #marketplace (#scout) · #cv · #cv/p/:id (scout-ready view) · #cv/view/:data · #offers
   Data goes through storageAdapter only. Shared CV links carry the profile in the
   URL hash, so every field is re-validated and escaped when a link is opened.
   ===================================================================== */
const SC_AVAIL=['Free Agent','Open to Trials','Under Contract'];
const SC_SPORTS=['soccer','basketball','hockey','tennis','volleyball'];
const SC_TAGS=['#Finishing','#PressResistance','#1v1Defending','#Passing','#Pace','#Goalkeeping','#SetPieces','#Other'];
const OF_TYPES=['Trial Invite','Academy Spot','Semi-Pro Contract','Pro Contract'];
const SC_F={q:'',sport:'all',pos:'',city:'',min:16,max:45,avail:'all',score:0,speed:0,foot:'all',low:false,sort:'boost'};
const SC_SEEN=new Set();
/* ---------- validation ---------- */
const scStr=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0009\u000b-\u001f]/g,'').slice(0,n).trim();
const scInt=(v,lo,hi)=>{const n=Math.round(+v);return isFinite(n)&&String(v==null?'':v).trim()!==''?Math.min(hi,Math.max(lo,n)):''};
function scVideo(u){try{const x=new URL(String(u||''));if(x.protocol!=='https:')return null;const h=x.hostname.replace(/^www\.|^m\./,'');
  let id='';if(h==='youtu.be')id=x.pathname.slice(1);else if(h==='youtube.com')id=x.searchParams.get('v')||(x.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)||[])[1]||'';
  if(/^[A-Za-z0-9_-]{11}$/.test(id))return{yt:id,url:'https://www.youtube.com/watch?v='+id};
  if(h==='tiktok.com'||h==='vm.tiktok.com')return{url:x.href};return null}catch(e){return null}}
const scPhotoOk=s=>/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(String(s||''))&&s.length<200000;
function scClean(o){o=o||{};const st=o.stats||{};
  return{id:scStr(o.id,40)||'me',role:'player',name:scStr(o.name,40),age:scInt(o.age,16,60),sport:SC_SPORTS.includes(o.sport)?o.sport:'soccer',nationality:scStr(o.nationality,40),pos:scStr(o.pos,40),pos2:scStr(o.pos2,40),city:scStr(o.city,40),country:scStr(o.country,40),club:scStr(o.club,60),
    avail:SC_AVAIL.includes(o.avail)?o.avail:'Open to Trials',height:scInt(o.height,120,240),weight:scInt(o.weight,35,180),foot:['right','left','both'].includes(o.foot)?o.foot:'right',
    stats:{apps:scInt(st.apps,0,200),goals:scInt(st.goals,0,500),assists:scInt(st.assists,0,500),yc:scInt(st.yc,0,100),injDays:scInt(st.injDays,0,1000)},topSpeed:scInt(o.topSpeed,5,38),topSpeedSrc:'self-reported',
    history:(Array.isArray(o.history)?o.history:[]).slice(0,12).map(h=>({club:scStr(h&&h.club,60),from:scStr(h&&h.from,10),to:scStr(h&&h.to,10),level:scStr(h&&h.level,30),apps:scInt(h&&h.apps,0,500),goals:scInt(h&&h.goals,0,999)})).filter(h=>h.club),
    bio:scStr(o.bio,400),attrs:Object.fromEntries(JM_ATTR_KEYS.map(k=>[k,scInt((o.attrs||{})[k],1,99)||50]))}}
const scEncode=p=>{const o=scClean(p);delete o.id;return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function scDecode(s){try{if(!/^[A-Za-z0-9_-]{10,6000}$/.test(s))return null;const p=scClean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))));p.id='shared';return p.name?p:null}catch(e){return null}}

/* ---------- derived ---------- */
const scById=id=>storageAdapter.get('people',id);
const scListed=()=>storageAdapter.list('people').filter(p=>p.name&&(p.id!=='me'||!p.demo));
const scAnalysis=id=>storageAdapter.list('analyses').filter(a=>a.owner===id).sort((a,b)=>b.ts-a.ts)[0]||null;
function scVideoInfo(id){const real=storageAdapter.list('analyses').filter(a=>a.owner===id&&a.source!=='sample').sort((a,b)=>b.ts-a.ts)[0];return real?{score:real.score,demo:real.source==='demo'}:null}
const scVBdg=id=>{const v=scVideoInfo(id);return v?`<span class="vchk" title="Motion metrics were extracted from a video. This does not verify identity or ability.">✓ Video-checked${v.demo?' (demo)':''} · ${v.score}</span>`:''};
function scComplete(p){const f=['name','age','pos','city','country','nationality','height','weight','club','bio'];const base=f.filter(k=>String(p[k]==null?'':p[k])!=='').length+((p.history||[]).length?1:0)+(storageAdapter.list('highlights').some(h=>h.owner===p.id)?1:0);return Math.round(base/12*100)}
/* Scout Boost = 60% video score + 40% profile completeness, plus 30 for any video check */
const scBoost=p=>{const v=scVideoInfo(p.id);return scComplete(p)*.4+(v?30+v.score*.6:0)};
const scRisk=p=>p.id==='me'?(p.shareHealth&&typeof hlRisk==='function'?hlRisk('me').level.toLowerCase():''):(p.shareHealth?p.load:'');
const scRiskBdg=p=>{const r=scRisk(p);return r?`<span class="sc-load ${r}">Injury risk: ${esc(r)}</span>`:''};
const scRealBdg=p=>`<span class="bdg ok">Real account</span><span class="bdg mid">Unverified</span>${p.selfVideoScore!==''&&p.selfVideoScore!=null?`<span class="chip" title="Sent by the player's device and not checked by the server, so it does not boost ranking">Self-submitted video score ${esc(p.selfVideoScore)}</span>`:''}`;
function scFace(p,size){if(p&&scPhotoOk(p.photo))return `<span class="sc-face" style="width:${size}px;height:${size}px"><img src="${p.photo}" alt="${esc(p.name)}"></span>`;
  return `<span class="sc-face kitted" style="width:${size}px;height:${size}px;--kit:var(--${(p&&p.sport)||'soccer'})">${esc(dhInit(p&&p.name))}</span>`}

/* ---------- shared UI ---------- */
function scTabs(cur){const unread=0;return `<div class="tabs dh-tabs">${[['marketplace','Marketplace'],['cv','My CV'],['offers','Offers'],['messages','Messages'],['videolab','Video lab'],['skills','Skills insight'],['compare','Compare'],['benchmark','Benchmark lab'],['health','Health']].map(([r,l])=>`<a class="tab${r===cur?' on':''}" href="#${r}">${l}</a>`).join('')}</div>`}
const scPage=(cur,title,sub,body)=>`<div class="dh sc"><div class="dh-head"><div><h1>${title}</h1><div class="muted">${sub}</div></div><div class="faint" style="font-size:12px">Signed in as <b>${esc(jmName(jmMeId()))}</b> ${roleBdg(jmMeId())}</div></div>${scTabs(cur)}${body}</div>`;

/* ---------- marketplace ---------- */
function scFiltered(){const f=SC_F,q=fold(f.q);
  const l=scListed().filter(p=>{const v=scVideoInfo(p.id);return(f.sport==='all'||p.sport===f.sport)&&(!q||fold(p.name+' '+p.club+' '+p.pos+' '+p.city).includes(q))&&(!f.pos||fold(p.pos+' '+p.pos2).includes(fold(f.pos)))&&(!f.city||fold(p.city+' '+p.country).includes(fold(f.city)))
    &&(p.age===''||(p.age>=f.min&&p.age<=f.max))&&(f.avail==='all'||p.avail===f.avail)&&(!f.score||(v&&v.score>=f.score))&&(!f.speed||(+p.topSpeed||0)>=f.speed)&&(f.foot==='all'||p.foot===f.foot)&&(!f.low||scRisk(p)==='low')});
  const ord={boost:(a,b)=>scBoost(b)-scBoost(a),rating:(a,b)=>((scVideoInfo(b.id)||{}).score||0)-((scVideoInfo(a.id)||{}).score||0),newest:(a,b)=>(b.created||0)-(a.created||0),age:(a,b)=>(+a.age||99)-(+b.age||99)};
  return l.sort(ord[f.sort]||ord.boost)}
function scCard(p){const v=scVideoInfo(p.id);return `<article class="card sc-card${v?' boosted':''}">${v&&SC_F.sort==='boost'?'<div class="sc-boost">▲ Scout Boosted</div>':''}<a class="sc-who" href="#cv/p/${esc(p.id)}">${scFace(p,54)}<span><b>${esc(p.name)}</b><span class="faint">${sportIcon(p.sport,13)} ${esc(p.pos||SPORTS[p.sport])} · ${esc(p.age)} yrs · ${esc(p.foot)} foot</span><span class="faint">${esc([p.city,p.country].filter(Boolean).join(', '))}</span></span></a>
  <div class="chips"><span class="chip">${esc(p.avail)}</span>${p.real?scRealBdg(p):p.demo?DEMO:'<span class="bdg ok">Your profile</span>'}${scVBdg(p.id)}${scRiskBdg(p)}</div>
  <div class="faint" style="font-size:12px">${p.topSpeed?`Top speed ${esc(p.topSpeed)} km/h (${esc(p.topSpeedSrc||'self-reported')})`:'No speed recorded'} · ${scComplete(p)}% complete${p.real?'':` · ${p.views||0} scout views (simulated)`}</div>
  <div class="sc-meter" title="Profile completeness"><i style="width:${scComplete(p)}%"></i></div>
  <div class="btns"><a class="btn sm" href="#cv/p/${esc(p.id)}" style="text-decoration:none">View CV</a><button class="btn sm pri" data-sc="offer" data-id="${esc(p.id)}">Send Offer / Trial Invite</button>${p.id!==jmMeId()?`<button class="btn sm" data-msg="${esc(p.id)}">Message</button>`:''}</div></article>`}
const scListHtml=()=>{const l=scFiltered();return `<div class="faint sc-count">${l.length} player${l.length===1?'':'s'}</div><div class="cm-grid">${l.map(scCard).join('')||'<div class="card empty">No players match these filters.</div>'}</div>`};
function vScout(){const f=SC_F;
  const sel=(k,opts)=>`<select data-scf="${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(f[k])===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const inp=(k,ph,type='text')=>`<input data-scf="${k}" type="${type}" value="${esc(f[k]||'')}" placeholder="${ph}" maxlength="40">`;
  return scPage('marketplace','Talent marketplace',acUser()?(acUser().adult?'Published real accounts appear next to fictional demo profiles.':'Real accounts are shown to members aged 18 and over. These are fictional demo profiles.'):'Seeded people and clubs are fictional. <a href="#signin">Sign in</a> to meet real accounts.',
  `<div class="card pad sc-filters"><label class="sc-q">Search ${inp('q','Name, club, position or city')}</label><label>Sport ${sel('sport',[['all','All'],...SC_SPORTS.map(s=>[s,SPORTS[s]])])}</label><label>Position ${inp('pos','Any')}</label><label>City or region ${inp('city','Any')}</label><label>Age from ${inp('min','16','number')}</label><label>to ${inp('max','45','number')}</label>
   <label>Availability ${sel('avail',[['all','Any'],...SC_AVAIL.map(a=>[a,a])])}</label><label>Min video score ${sel('score',[[0,'Any'],[50,'50+'],[65,'65+'],[75,'75+'],[85,'85+']])}</label><label>Min top speed ${sel('speed',[[0,'Any'],[28,'28 km/h'],[30,'30 km/h'],[32,'32 km/h'],[34,'34 km/h']])}</label><label>Preferred foot ${sel('foot',[['all','Any'],['right','Right'],['left','Left'],['both','Both']])}</label>
   <label class="sc-check"><input type="checkbox" data-scf="low" ${f.low?'checked':''}> Low Risk Only</label><label>Sort ${sel('sort',[['boost','Scout Boost'],['rating','Highest video rating'],['newest','Newest'],['age','Age']])}</label></div>
   <div class="faint" style="font-size:12px;margin-bottom:8px">Scout Boost ranks by 40% profile completeness, plus 30 points and 60% of the score for profiles with a video check. Injury risk appears only when the player chose to share it.</div>
   <div id="sclist">${scListHtml()}</div>`)}

/* ---------- offers ---------- */
function scOfferForm(id){const p=scById(id);if(!p)return;
  if(id===jmMeId()){toast('That is your own profile');return}
  if(jmRole()==='player'){if(acUser()){toast('Offers are sent from scout and coach accounts');return}modal(`<div class="blk-h">Offers come from scouts and coaches<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><p class="muted">You are using the Player role. Switch role to send an offer.</p><div class="btns"><button class="btn pri" data-role="scout" data-then="${esc(id)}">Continue as Scout</button><button class="btn" data-role="coach" data-then="${esc(id)}">Continue as Coach</button></div>`,'wide');return}
  const me=jmPerson(jmMeId());
  modal(`<form data-sc-form="offer" data-id="${esc(id)}"><div class="blk-h">Offer to ${esc(p.name)}<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><div class="form">
    <label>Club / Academy name<input name="club" required maxlength="60" value="${esc(me&&me.org||'')}"></label><label>Offer type<select name="type">${OF_TYPES.map(t=>`<option>${t}</option>`).join('')}</select></label>
    <label>Position / role<input name="role" required maxlength="60" value="${esc(p.pos||'')}"></label><label>Start date<input name="start" type="date" required></label><label>Duration<input name="duration" required maxlength="40" placeholder="1 week, 1 season"></label><label>Location<input name="location" required maxlength="60"></label>
    <label class="full">Compensation / terms<textarea name="terms" maxlength="300"></textarea></label><label class="full">Personal note<textarea name="note" maxlength="400"></textarea></label>
    ${+p.age<18?'<label class="chk full sc-minor"><input type="checkbox" name="guardian" required> This player is under 18. I will involve a parent or guardian before any contact outside this platform.</label>':''}
    <div class="full btns"><button class="btn pri" type="submit">${p.real?'Send offer':'Send offer (demo)'}</button></div></div></form>`,'wide')}
function ofCardHtml(o,inChat){const me=jmMeId(),incoming=o.to===me,other=incoming?o.from:o.to;const open=o.status==='Pending'||o.status==='Negotiating';
  const rows=[['Role',o.role],['Starts',o.start],['Duration',o.duration],['Location',o.location],['Terms',o.terms]].filter(r=>r[1]);
  return `<article class="card sc-card of-card"><div class="cm-top"><span class="sc-st ${o.status.toLowerCase()}">${esc(o.status)}</span><span class="faint" style="font-size:11px">${esc(o.type)} · ${esc(fmtDate(o.ts))}</span></div>
    <h3>${esc(o.club)}</h3><div class="faint" style="font-size:12px">${incoming?'From':'To'} <a href="${scById(other)?'#cv/p/'+esc(other):'#messages/'+esc(other)}">${esc(jmName(other))}</a> ${roleBdg(other)}</div>
    <dl class="of-dl">${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>${o.note?`<p class="muted">“${esc(o.note)}”</p>`:''}
    <div class="btns">${incoming&&open?`<button class="btn sm pri" data-sc="accept" data-id="${esc(o.id)}">Accept</button><button class="btn sm" data-sc="decline" data-id="${esc(o.id)}">Decline</button>${inChat?'':`<button class="btn sm" data-sc="negotiate" data-id="${esc(o.id)}">Negotiate in Chat</button>`}`:''}
    ${!incoming&&open?(o.real?`<button class="btn sm" data-sc="withdraw" data-id="${esc(o.id)}">Withdraw</button>`:`<button class="btn sm" data-sc="sim-accept" data-id="${esc(o.id)}">Simulate accept (demo)</button><button class="btn sm" data-sc="sim-decline" data-id="${esc(o.id)}">Simulate decline (demo)</button>`):''}
    ${inChat?'':`${incoming||!open?'':`<button class="btn sm" data-sc="negotiate" data-id="${esc(o.id)}">Open chat</button>`}${open||o.real?'':`<button class="btn sm" data-sc="remove" data-id="${esc(o.id)}">Remove</button>`}`}</div></article>`}
function vOffers(){const me=jmMeId(),all=storageAdapter.list('offers').sort((a,b)=>b.ts-a.ts);const inc=all.filter(o=>o.to===me),out=all.filter(o=>o.from===me);
  return scPage('offers','Offers inbox','Players answer offers; scouts and coaches track what they sent. Switch role in the header to see the other side.',
  `<h2 class="dh-h2">Incoming (${inc.length})</h2><div class="cm-grid">${inc.map(o=>ofCardHtml(o)).join('')||'<div class="card empty">No incoming offers for this role.</div>'}</div>
   <h2 class="dh-h2">Sent (${out.length})</h2><div class="cm-grid">${out.map(o=>ofCardHtml(o)).join('')||'<div class="card empty">Nothing sent from this role yet. <a href="#marketplace">Find players</a>.</div>'}</div>`)}

/* ---------- CV ---------- */
function scHighlights(owner,own){const l=storageAdapter.list('highlights').filter(h=>h.owner===owner).sort((a,b)=>b.ts-a.ts);
  return `<div class="cm-grid">${l.map(h=>{const v=scVideo(h.url);return `<article class="card sc-card"><div class="cm-top"><b>${esc(h.title)}</b><span class="chip">${esc(h.tag)}</span></div>
    <div class="sc-video">${v&&v.yt?`<button class="btn sm pri" data-sc="play" data-yt="${esc(v.yt)}">▶ Load YouTube video</button>`:v?`<a class="dh-ext" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer nofollow">Open video ↗</a>`:h.mediaId?`<button class="btn sm pri" data-sc="playfile" data-media="${esc(h.mediaId)}">▶ Preview uploaded video</button>`:'<span class="faint">No video attached</span>'}</div>
    ${own?`<button class="btn sm" data-sc="delhl" data-id="${esc(h.id)}">Remove</button>`:''}</article>`}).join('')||'<div class="card empty">No highlight reels yet.</div>'}</div>
  ${own?`<form class="card pad sc-filters" data-sc-form="highlight" style="margin-top:12px"><label>Title <input name="title" required maxlength="60"></label><label>Tag <select name="tag">${SC_TAGS.map(t=>`<option>${t}</option>`).join('')}</select></label><label>YouTube or TikTok link <input name="url" type="url" maxlength="200" placeholder="https://"></label><label>or a video file (max 60 MB) <input name="file" type="file" accept="video/*"></label><button class="btn sm pri" type="submit">Add highlight</button></form><div class="faint" style="font-size:12px">Uploaded files stay on this device. Share links carry web links only.</div>`:''}`}
function scProfile(p,own){const shared=p.id==='shared';const facts=[['Age',p.age],['Nationality',p.nationality],['Position',p.pos],['Second position',p.pos2],['City',[p.city,p.country].filter(Boolean).join(', ')],['Current club',p.club],['Height',p.height?p.height+' cm':''],['Weight',p.weight?p.weight+' kg':''],['Preferred foot',p.foot],['Top speed',p.topSpeed?p.topSpeed+' km/h ('+(p.topSpeedSrc||'self-reported')+')':'']].filter(x=>x[1]!==''&&x[1]!=null);
  const st=p.stats||{},stats=[['Matches',st.apps],['Goals / points',st.goals],['Assists',st.assists],['Cautions',st.yc],['Injury days',st.injDays]].filter(x=>x[1]!==''&&x[1]!=null);
  const tab=shared?'overview':curTab('cvp','overview');
  let body='';
  if(tab==='overview')body=`${p.bio?`<p class="muted dh-desc">${esc(p.bio)}</p>`:''}${stats.length?`<h2 class="dh-h2">Last season <span class="faint" style="font-size:12px">self-reported</span></h2><div class="dh-kpis">${stats.map(([k,x])=>`<div class="card dh-kpi"><b class="mono">${esc(x)}</b><span>${k}</span></div>`).join('')}</div>`:''}
    <h2 class="dh-h2">Club and academy history</h2><div class="card sc-time">${(p.history||[]).map((h,i)=>`<div class="sc-tl"><span class="mono faint">${esc(h.from)}–${esc(h.to)}</span><div><b>${esc(h.club)}</b><div class="faint">${esc([h.level,h.apps!==''&&h.apps!=null?h.apps+' apps':'',h.goals!==''&&h.goals!=null?h.goals+' goals':''].filter(Boolean).join(' · '))}</div></div>${own?`<button class="btn sm" data-sc="delhist" data-i="${i}">Remove</button>`:''}</div>`).join('')||'<div class="empty">No history added.</div>'}</div>
    ${own?`<form class="card pad sc-filters" data-sc-form="history" style="margin-top:10px"><label>Club or academy <input name="club" required maxlength="60"></label><label>From <input name="from" required maxlength="10" placeholder="2024"></label><label>To <input name="to" required maxlength="10" placeholder="now"></label><label>Level <input name="level" maxlength="30" placeholder="Academy"></label><label>Apps <input name="apps" type="number" min="0" max="500"></label><label>Goals <input name="goals" type="number" min="0" max="999"></label><button class="btn sm pri" type="submit">Add to timeline</button></form>`:''}`;
  else if(tab==='skills')body=typeof skUserBlock==='function'?skUserBlock(p):'';
  else if(tab==='video')body=scHighlights(p.id,own);
  else if(tab==='health'){const r=own||p.shareHealth?(p.id==='me'?hlRisk('me'):null):null;body=own?`<div class="card pad"><div class="blk-h">Injury readiness</div>${hlRiskHtml(hlRisk('me'))}<label class="chk"><input type="checkbox" data-sc-share ${p.shareHealth?'checked':''}> Share my injury-risk level with scouts (off by default for new profiles)</label><div class="btns"><a class="btn sm" href="#health" style="text-decoration:none">Open Injury & Health</a></div></div>`
      :`<div class="card pad"><div class="blk-h">Injury readiness</div>${r&&p.shareHealth?hlRiskHtml(r):p.shareHealth&&p.load?`<span class="sc-load ${esc(p.load)}">Injury risk: ${esc(p.load)}</span> ${DEMO}`:'<div class="faint">The player has not shared health information.</div>'}</div>`}
  return `<section class="card dh-phero">${scFace(p,128)}<div class="dh-phero-b"><div class="dh-kick">${esc(SPORTS[p.sport])} · player CV${own?'':' · scout view'}</div><h1>${esc(p.name)}</h1>
      <div class="chips"><span class="chip">${esc(p.avail)}</span>${p.real?scRealBdg(p):p.demo?DEMO+'<span class="faint" style="font-size:12px">fictional or template profile</span>':'<span class="bdg mid">Self-reported</span>'}${shared?'':scVBdg(p.id)}${shared?'':scRiskBdg(p)}${p.real&&p.username?`<a class="chip" href="#u/${esc(p.username)}">@${esc(p.username)}</a>`:''}</div>
      <dl class="dh-facts">${facts.map(([k,x])=>`<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
      <div class="btns">${own?`<a class="btn sm pri" href="#cv/edit" style="text-decoration:none">Edit profile</a><a class="btn sm" href="#cv/p/me" style="text-decoration:none">Preview as scout</a><button class="btn sm" data-sc="copy" data-link="${esc(location.origin+location.pathname+'#cv/view/'+scEncode(p))}">Copy share link</button><a class="btn sm" href="#videolab" style="text-decoration:none">AI Video Lab</a>`
        :shared?'':`${p.id!==jmMeId()?`<button class="btn sm pri" data-sc="offer" data-id="${esc(p.id)}">Send Offer / Trial Invite</button><button class="btn sm" data-msg="${esc(p.id)}">Message</button>`:'<a class="btn sm" href="#cv" style="text-decoration:none">Back to editing</a>'}<a class="btn sm" href="#compare/m${esc(p.id)}" style="text-decoration:none">Compare</a>`}</div>
      ${shared||p.real?'':`<div class="faint" style="font-size:12px;margin-top:6px">${p.views||0} scout views (simulated for the demo)</div>`}</div></section>
    ${shared?'':tabs('cvp',[['overview','Overview'],['skills','Skills insight'],['video','Highlights'],['health','Health']],'overview')}<div class="tabbody">${body}</div>`}
function scForm(){const p=scById('me'),st=p.stats||{};
  const i=(k,l,val,extra='')=>`<label>${l}<input name="${k}" value="${esc(val==null?'':val)}" ${extra}></label>`;
  const s=(k,l,val,opts)=>`<label>${l}<select name="${k}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${val===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<form class="card pad" data-sc-form="cv"><div class="form">
    <label class="full">Photo (optional, resized on your device)<span class="sc-photo">${scFace(p,64)}<input type="file" accept="image/png,image/jpeg" data-sc-photo>${p.photo?'<button type="button" class="btn sm" data-sc="delphoto">Remove photo</button>':''}</span></label>
    ${acUser()?i('name','Full name (change it in Edit profile)',acUser().name,'readonly maxlength="40"'):i('name','Full name',p.demo?'':p.name,'required maxlength="40"')}${i('age','Age (16+)',p.age,'type="number" min="16" max="60" required')}${i('nationality','Nationality',p.nationality,'maxlength="40"')}${s('sport','Sport',p.sport,SC_SPORTS.map(x=>[x,SPORTS[x]]))}
    ${i('pos','Primary position',p.pos,'required maxlength="40"')}${i('pos2','Secondary position',p.pos2,'maxlength="40"')}${i('city','City or region',p.city,'maxlength="40"')}${i('country','Country',p.country,'maxlength="40"')}${i('club','Current club',p.club,'maxlength="60"')}${s('avail','Availability',p.avail,SC_AVAIL.map(x=>[x,x]))}
    ${i('height','Height (cm)',p.height,'type="number" min="120" max="240"')}${i('weight','Weight (kg)',p.weight,'type="number" min="35" max="180"')}${s('foot','Preferred foot',p.foot,[['right','Right'],['left','Left'],['both','Both']])}${i('topSpeed','Top speed km/h (self-reported)',p.topSpeedSrc==='timed'?'':p.topSpeed,'type="number" min="5" max="38"')}
    ${i('apps','Matches last season',st.apps,'type="number" min="0" max="200"')}${i('goals','Goals / points',st.goals,'type="number" min="0" max="500"')}${i('assists','Assists',st.assists,'type="number" min="0" max="500"')}${i('yc','Cautions',st.yc,'type="number" min="0" max="100"')}${i('injDays','Days out injured',st.injDays,'type="number" min="0" max="1000"')}
    <label class="full">Bio<textarea name="bio" maxlength="400">${esc(p.demo?'':p.bio)}</textarea></label>
    <div class="full lbl">Self-assessment (1–99), used by Skills Insight</div>
    ${Object.entries(JM_ATTRS).map(([g,ks])=>`<fieldset class="full sc-attr"><legend>${g}</legend>${ks.map(k=>`<label>${k}<input type="range" min="1" max="99" name="at_${k}" value="${(p.attrs||{})[k]||50}"><output>${(p.attrs||{})[k]||50}</output></label>`).join('')}</fieldset>`).join('')}
    <div class="full btns"><button class="btn pri" type="submit">Save profile</button><a class="btn" href="#cv" style="text-decoration:none">Cancel</a></div></div>
    <p class="faint" style="font-size:12px">Saved only in this browser. Don't enter phone numbers, addresses or ID numbers.</p></form>`}
function scStaff(){const me=jmPerson(jmMeId());return `<form class="card pad" data-sc-form="staff"><div class="form"><label>Your name<input name="name" required maxlength="40" value="${esc(me.name)}"></label><label>Club or academy affiliation<input name="org" maxlength="60" value="${esc(me.org||'')}"></label><label>City<input name="city" maxlength="40" value="${esc(me.city||'')}"></label><label class="full">About<textarea name="bio" maxlength="300">${esc(me.bio||'')}</textarea></label><div class="full btns"><button class="btn pri" type="submit">Save</button><a class="btn" href="#marketplace" style="text-decoration:none">Search players</a></div></div></form>`}
function vCV(path){const [mode,arg]=dhParts(path);
  if(mode==='view'){const x=scDecode(arg||'');return scPage('cv','Shared player CV','Opened from a link. The details are whatever the sender typed.',x?scProfile(x,false):'<div class="card empty">This link is not a valid player CV.</div>')}
  if(mode==='p'){const x=scById(arg);if(x&&x.id!==jmMeId()&&!SC_SEEN.has(x.id)){SC_SEEN.add(x.id);x.views=(x.views||0)+1;storageAdapter.put('people',x)}
    return scPage('marketplace','Scout-ready profile','This is what scouts and coaches see.',x?scProfile(x,false):'<div class="card empty">Profile not found.</div>')}
  if(jmRole()!=='player'&&acUser())return scPage('cv','My profile','Players see your name and club on your offers and messages.','<div class="card empty">Your name, club, photo and bio are on your profile. <a href="#u">View my profile</a></div>');
  if(jmRole()!=='player')return scPage('cv',`My ${JM_ROLES[jmRole()].toLowerCase()} profile`,'Players see this name and affiliation on offers and messages.',scStaff());
  const me=scById('me');if(mode==='edit')return scPage('cv','Edit my player CV','Your digital football CV.',scForm());
  return scPage('cv','My player CV',me.demo?'This is a template. Press "Edit profile" to make it yours.':'Your digital football CV.',scProfile(me,true))}

/* ---------- header role switcher + events ---------- */
function scMountHeader(){const box=document.querySelector('.hdr-acts');if(!box||document.getElementById('role'))return;
  box.insertAdjacentHTML('afterbegin',`<select id="role" class="lang-sel" aria-label="Your role" title="Switch role">${Object.entries(JM_ROLES).map(([k,v])=>`<option value="${k}" ${k===jmRole()?'selected':''}>${v}</option>`).join('')}</select><a class="icon-btn" href="#messages" data-r="messages" aria-label="Messages" title="Messages"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-linejoin:round"/></svg></a>`)}
setTimeout(scMountHeader,0);
const scSetRole=r=>{if(!JM_ROLES[r])return;if(acUser()&&r!==acUser().role){toast('Your account has a fixed role');return}storageAdapter.setMeta('role',r);const s=document.getElementById('role');if(s)s.value=r};
function scPlayFile(btn){storageAdapter.media.get(btn.dataset.media).then(blob=>{if(!blob){toast('The video file is no longer on this device');return}const v=document.createElement('video');v.controls=true;v.className='sc-frame';v.src=URL.createObjectURL(blob);btn.replaceWith(v)})}
document.addEventListener('click',e=>{
  const rb=e.target.closest&&e.target.closest('[data-role]');if(rb){scSetRole(rb.dataset.role);closeModal();render();if(rb.dataset.then)scOfferForm(rb.dataset.then);return}
  const b=e.target.closest&&e.target.closest('[data-sc]');if(!b)return;const a=b.dataset.sc,id=b.dataset.id;const o=id&&storageAdapter.get('offers',id);
  const setStatus=s=>{if(o.real){acSend('offerstatus',{id:o.id,status:s},'Offer '+s.toLowerCase()).then(()=>render());return}o.status=s;storageAdapter.put('offers',o);render();toast('Offer '+s.toLowerCase())};
  if(a==='offer')scOfferForm(id);
  else if(a==='accept'&&o)setStatus('Accepted');else if(a==='decline'&&o)setStatus('Declined');
  else if(a==='sim-accept'&&o)setStatus('Accepted');else if(a==='sim-decline'&&o)setStatus('Declined');
  else if(a==='withdraw'&&o)setStatus('Withdrawn');
  else if(a==='negotiate'&&o){if(o.status==='Pending'&&o.to===jmMeId()){if(o.real)acSend('offerstatus',{id:o.id,status:'Negotiating'},'Opening chat');else{o.status='Negotiating';storageAdapter.put('offers',o)}}msgOpen(o.to===jmMeId()?o.from:o.to,{type:'offer',ref:o.id})}
  else if(a==='remove'){storageAdapter.remove('offers',id);render()}
  else if(a==='delhl'){const h=storageAdapter.get('highlights',id);if(h&&h.mediaId)storageAdapter.media.remove(h.mediaId);storageAdapter.remove('highlights',id);render()}
  else if(a==='delhist'){const me=scById('me');me.history.splice(+b.dataset.i,1);storageAdapter.put('people',me);render()}
  else if(a==='delphoto'){const me=scById('me');delete me.photo;storageAdapter.put('people',me);render()}
  else if(a==='copy'){const l=b.dataset.link;(navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast('Share link copied')).catch(()=>{window.prompt('Copy this link',l)})}
  else if(a==='play'){const y=b.dataset.yt;if(!/^[A-Za-z0-9_-]{11}$/.test(y))return;const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+y+'?autoplay=1';f.title='Highlight video';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups');f.referrerPolicy='strict-origin-when-cross-origin';f.className='sc-frame';b.replaceWith(f)}
  else if(a==='playfile')scPlayFile(b)});
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-sc-form]');if(!f)return;e.preventDefault();const d=Object.fromEntries(new FormData(f));const kind=f.dataset.scForm;
  if(kind==='cv'){if(+d.age<16){toast('Profiles are for players aged 16 or over');return}const old=scById('me');
    const c=scClean(Object.assign({},old,d,{stats:{apps:d.apps,goals:d.goals,assists:d.assists,yc:d.yc,injDays:d.injDays},history:old.demo?[]:old.history,attrs:Object.fromEntries(JM_ATTR_KEYS.map(k=>[k,d['at_'+k]]))}));
    const timed=old.topSpeedSrc==='timed'&&!d.topSpeed;
    storageAdapter.put('people',Object.assign(c,{id:'me',demo:false,photo:old.photo,views:old.demo?0:old.views,created:old.demo?Date.now():old.created,shareHealth:old.demo?false:old.shareHealth,topSpeed:timed?old.topSpeed:c.topSpeed,topSpeedSrc:timed?'timed':'self-reported'}));
    location.hash='#cv';toast('Profile saved')}
  else if(kind==='staff'){const me=jmPerson(jmMeId());Object.assign(me,{name:scStr(d.name,40),org:scStr(d.org,60),city:scStr(d.city,40),bio:scStr(d.bio,300)});storageAdapter.put('accounts',me);render();toast('Saved')}
  else if(kind==='history'){const me=scById('me');me.history=scClean(Object.assign({},me,{history:[d,...(me.history||[])]})).history;storageAdapter.put('people',me);render()}
  else if(kind==='highlight'){const file=f.elements.file.files[0];const url=d.url?scVideo(d.url):null;
    if(d.url&&!url){toast('Use an https YouTube or TikTok link');return}if(!file&&!url){toast('Add a link or a video file');return}
    if(file&&(!/^video\//.test(file.type)||file.size>60e6)){toast('Choose a video file under 60 MB');return}
    const mediaId=file?jmId('f'):'';const save=()=>{storageAdapter.put('highlights',{id:jmId('h'),owner:'me',title:scStr(d.title,60),tag:SC_TAGS.includes(d.tag)?d.tag:'#Other',url:url?url.url:'',mediaId,ts:Date.now()});render();toast('Highlight added')};
    if(file)storageAdapter.media.put(mediaId,file).then(save);else save()}
  else if(kind==='offer'){const p=scById(f.dataset.id);if(!p||jmRole()==='player')return;
    if(p.real){acSend('offer',{to:p.id,club:d.club,type:d.type,role:d.role,start:d.start,duration:d.duration,location:d.location,terms:d.terms,note:d.note},'Offer sent').then(ok=>{if(ok){closeModal();location.hash='#offers'}});return}
    storageAdapter.put('offers',{id:jmId('o'),from:jmMeId(),to:p.id,club:scStr(d.club,60),type:OF_TYPES.includes(d.type)?d.type:OF_TYPES[0],role:scStr(d.role,60),start:scStr(d.start,10),duration:scStr(d.duration,40),location:scStr(d.location,60),terms:scStr(d.terms,300),note:scStr(d.note,400),status:'Pending',ts:Date.now()});
    closeModal();location.hash='#offers';toast('Offer saved (demo, nothing sent)')}});
const scFilterInput=e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.scf)return;const k=t.dataset.scf;SC_F[k]=k==='low'?t.checked:k==='min'?(+t.value||16):k==='max'?(+t.value||60):(k==='score'||k==='speed')?+t.value:t.value;const l=document.getElementById('sclist');if(l)l.innerHTML=scListHtml()};
document.addEventListener('input',scFilterInput);
document.addEventListener('change',e=>{scFilterInput(e);const t=e.target;if(!t)return;
  if(t.id==='role'){scSetRole(t.value);closeModal();render();toast('Now using the '+JM_ROLES[t.value]+' role')}
  else if(t.matches&&t.matches('[data-sc-share]')){const me=scById('me');me.shareHealth=t.checked;storageAdapter.put('people',me);render()}
  else if(t.matches&&t.matches('[data-sc-photo]')&&t.files[0]){const file=t.files[0];if(!/^image\/(png|jpeg)$/.test(file.type))return;const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=224;const s=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,224,224);URL.revokeObjectURL(url);const me=scById('me');me.photo=c.toDataURL('image/jpeg',.8);storageAdapter.put('people',me);toast('Photo saved');const box=t.parentNode.querySelector('.sc-face');if(box)box.outerHTML=scFace(me,64)};
    img.onerror=()=>toast('That image could not be read');img.src=url}});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.type==='range'&&t.name&&t.name.startsWith('at_'))t.nextElementSibling.textContent=t.value});
