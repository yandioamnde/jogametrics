/* =====================================================================
   Scouting: player CV (#cv), talent marketplace (#scout), offers (#offers)
   Demo scope: everything lives in this browser. Nothing is sent anywhere.
   Seed profiles are fictional. Shared CV links carry the profile in the URL
   hash, so every field is re-validated and escaped when a link is opened.
   ===================================================================== */
const SC_KEY='jm.scout.v1';
const SC_AVAIL=['Free agent','Open to trials','Under contract'];
const SC_SPORTS=['soccer','basketball','hockey','tennis','volleyball'];
const SC=(function(){const d={me:null,offers:[]};try{const s=JSON.parse(localStorage.getItem(SC_KEY)||'null');if(s){d.me=s.me||null;d.offers=Array.isArray(s.offers)?s.offers:[]}}catch(e){}return d})();
const scSave=()=>{try{localStorage.setItem(SC_KEY,JSON.stringify({me:SC.me,offers:SC.offers}))}catch(e){}};
const SC_F={sport:'all',pos:'',city:'',min:16,max:45,avail:'all',comp:0,load:'all'};
const scSeed=[['s1','Arman S.',19,'soccer','Striker','Winger','Almaty','Open to trials',182,74,'right',[24,17,6],'typical'],
 ['s2','Dias K.',21,'soccer','Central midfielder','Defensive midfielder','Astana','Free agent',178,72,'left',[28,4,11],'typical'],
 ['s3','Madina T.',18,'volleyball','Outside hitter','Opposite','Shymkent','Open to trials',184,70,'right',[22,0,0],'low'],
 ['s4','Nurlan B.',23,'basketball','Point guard','Shooting guard','Karaganda','Free agent',188,82,'right',[26,12,7],'caution'],
 ['s5','Ilya P.',20,'hockey','Defenceman','','Ust-Kamenogorsk','Under contract',186,88,'left',[31,3,14],'typical'],
 ['s6','Aliya N.',17,'tennis','Singles','Doubles','Almaty','Open to trials',172,61,'right',[19,0,0],'typical'],
 ['s7','Yerlan A.',22,'soccer','Centre-back','Right-back','Aktobe','Free agent',191,84,'right',[30,3,1],'high'],
 ['s8','Timur Z.',19,'soccer','Goalkeeper','','Pavlodar','Open to trials',193,85,'right',[18,0,0],'typical']]
 .map(r=>({id:r[0],demo:true,name:r[1],age:r[2],sport:r[3],pos:r[4],pos2:r[5],city:r[6],country:'Kazakhstan',avail:r[7],height:r[8],weight:r[9],foot:r[10],apps:r[11][0],goals:r[11][1],assists:r[11][2],yc:2,injDays:r[12]==='high'?46:6,clubs:'Academy side | 2022–2025',bio:'Fictional demo profile used to show how the marketplace works.',video:'',load:r[12]}));

/* ---------- validation ---------- */
const scStr=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0009\u000b-\u001f]/g,'').slice(0,n).trim();
const scInt=(v,lo,hi)=>{const n=Math.round(+v);return isFinite(n)&&String(v).trim()!==''?Math.min(hi,Math.max(lo,n)):''};
function scVideo(u){try{const x=new URL(String(u||''));if(x.protocol!=='https:')return null;const h=x.hostname.replace(/^www\.|^m\./,'');
  let id='';if(h==='youtu.be')id=x.pathname.slice(1);else if(h==='youtube.com')id=x.searchParams.get('v')||(x.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)||[])[1]||'';
  if(/^[A-Za-z0-9_-]{11}$/.test(id))return{yt:id,url:'https://www.youtube.com/watch?v='+id};
  if(h==='tiktok.com'||h==='vm.tiktok.com')return{url:x.href};return null}catch(e){return null}}
function scClean(o){o=o||{};const v=scVideo(o.video);
  return{id:scStr(o.id,40)||'me',name:scStr(o.name,40),age:scInt(o.age,16,60),sport:SC_SPORTS.includes(o.sport)?o.sport:'soccer',pos:scStr(o.pos,40),pos2:scStr(o.pos2,40),city:scStr(o.city,40),country:scStr(o.country,40),
    avail:SC_AVAIL.includes(o.avail)?o.avail:'Open to trials',height:scInt(o.height,120,240),weight:scInt(o.weight,35,180),foot:['right','left','both'].includes(o.foot)?o.foot:'right',
    apps:scInt(o.apps,0,200),goals:scInt(o.goals,0,500),assists:scInt(o.assists,0,500),yc:scInt(o.yc,0,100),injDays:scInt(o.injDays,0,1000),clubs:scStr(o.clubs,500),bio:scStr(o.bio,400),video:v?v.url:'',load:['low','typical','caution','high'].includes(o.load)?o.load:''}}
function scComplete(p){const f=['name','age','pos','city','country','height','weight','apps','clubs','bio','video'];return Math.round(f.filter(k=>String(p[k]==null?'':p[k])!=='').length/f.length*100)}
const scAll=()=>[...(SC.me&&SC.me.name?[Object.assign({},SC.me,{id:'me'})]:[]),...scSeed];
const scById=id=>scAll().find(p=>p.id===id);
const scEncode=p=>{const o=Object.assign({},p);delete o.load;delete o.id;return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function scDecode(s){try{if(!/^[A-Za-z0-9_-]{10,4000}$/.test(s))return null;const b=atob(s.replace(/-/g,'+').replace(/_/g,'/'));const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0))));const p=scClean(o);p.id='shared';return p.name?p:null}catch(e){return null}}

/* ---------- shared UI ---------- */
function scTabs(cur){return `<div class="tabs dh-tabs">${[['scout','Marketplace'],['cv','My player CV'],['offers','Offers'],['benchmark','Benchmark lab'],['injury','Injury hub']].map(([r,l])=>`<a class="tab${r===cur?' on':''}" href="#${r}">${l}</a>`).join('')}</div>`}
const scPage=(cur,title,sub,body)=>`<div class="dh sc"><div class="dh-head"><div><h1>${title}</h1><div class="muted">${sub}</div></div></div>${scTabs(cur)}${body}</div>`;
const scLoadBdg=l=>l?`<span class="sc-load ${l}">Workload: ${esc(l)}</span>`:'';
const scFace=(p,s)=>`<span class="sc-face" style="width:${s}px;height:${s}px;--kit:var(--${p.sport})">${esc(dhInit(p.name))}</span>`;
function scCard(p){return `<article class="card sc-card"><a class="sc-who" href="#cv/p/${esc(p.id)}">${scFace(p,52)}<span><b>${esc(p.name)}</b><span class="faint">${sportIcon(p.sport,13)} ${esc(p.pos||SPORTS[p.sport])} · ${esc(p.age)} yrs</span><span class="faint">${esc([p.city,p.country].filter(Boolean).join(', '))}</span></span></a>
  <div class="chips"><span class="chip">${esc(p.avail)}</span>${p.demo?DEMO:'<span class="bdg ok">Your profile</span>'}${scLoadBdg(p.load)}</div>
  <div class="sc-meter" title="Profile completeness"><i style="width:${scComplete(p)}%"></i></div><div class="faint" style="font-size:11px">${scComplete(p)}% complete · stats are self-reported</div>
  <div class="btns"><a class="btn sm" href="#cv/p/${esc(p.id)}" style="text-decoration:none">View CV</a><button class="btn sm pri" data-sc="offer" data-id="${esc(p.id)}">Send offer</button></div></article>`}
function scFiltered(){const f=SC_F;return scAll().filter(p=>(f.sport==='all'||p.sport===f.sport)&&(!f.pos||fold(p.pos+' '+p.pos2).includes(fold(f.pos)))&&(!f.city||fold(p.city+' '+p.country).includes(fold(f.city)))&&(p.age===''||(p.age>=f.min&&p.age<=f.max))&&(f.avail==='all'||p.avail===f.avail)&&scComplete(p)>=f.comp&&(f.load==='all'||p.load===f.load))}
const scList=()=>{const l=scFiltered();return l.length?l.map(scCard).join(''):'<div class="card empty">No players match these filters.</div>'};
function vScout(){const f=SC_F;
  const sel=(k,opts)=>`<select data-scf="${k}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(f[k])===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const inp=(k,ph,type='text')=>`<input data-scf="${k}" type="${type}" value="${esc(f[k])}" placeholder="${ph}" maxlength="40">`;
  return scPage('scout','Talent marketplace','Find players and send a structured trial offer. Demo: profiles are fictional and offers stay in this browser.',
  `<div class="card pad sc-filters"><label>Sport ${sel('sport',[['all','All'],...SC_SPORTS.map(s=>[s,SPORTS[s]])])}</label><label>Position ${inp('pos','Any')}</label><label>City or region ${inp('city','Any')}</label><label>Age from ${inp('min','16','number')}</label><label>to ${inp('max','45','number')}</label><label>Availability ${sel('avail',[['all','Any'],...SC_AVAIL.map(a=>[a,a])])}</label><label>Completeness ${sel('comp',[[0,'Any'],[60,'60%+'],[80,'80%+'],[100,'100%']])}</label><label>Workload ${sel('load',[['all','Any'],['low','Low'],['typical','Typical'],['caution','Caution'],['high','High']])}</label></div>
   <div class="cm-grid" id="sclist">${scList()}</div>`)}
function scOfferForm(id){const p=scById(id);if(!p)return;
  modal(`<form data-sc-form="offer" data-id="${esc(id)}"><div class="blk-h">Offer to ${esc(p.name)}<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><div class="form">
    <label>Club<input name="club" required maxlength="60"></label><label>Role<input name="role" required maxlength="60" placeholder="Trial, academy place, squad player"></label>
    <label>Date<input name="date" type="date" required></label><label class="full">Terms<textarea name="terms" maxlength="400" placeholder="Length, expenses, what to bring"></textarea></label>
    <div class="full btns"><button class="btn pri" type="submit">Send offer (demo)</button></div></div></form>`,'wide')}
function vOffers(){return scPage('offers','Offers','Demo inbox: you play both the scout and the player. Nothing leaves this browser.',
  SC.offers.length?`<div class="cm-grid">${SC.offers.map(o=>`<article class="card sc-card"><div class="cm-top"><span class="sc-st ${o.status.toLowerCase()}">${esc(o.status)}</span><span class="faint" style="font-size:11px">${esc(fmtDate(o.ts))}</span></div>
    <h3>${esc(o.club)} → ${esc(o.name)}</h3><div class="muted">${esc(o.role)} · ${esc(o.date)}</div>${o.terms?`<p class="muted">${esc(o.terms)}</p>`:''}${o.counter?`<div class="note">Counter: ${esc(o.counter)}</div>`:''}
    ${o.status==='Sent'?`<div class="btns"><button class="btn sm pri" data-sc="accept" data-id="${esc(o.id)}">Accept</button><button class="btn sm" data-sc="counter" data-id="${esc(o.id)}">Counter</button><button class="btn sm" data-sc="decline" data-id="${esc(o.id)}">Decline</button></div>`:`<div class="btns"><button class="btn sm" data-sc="remove" data-id="${esc(o.id)}">Remove</button></div>`}</article>`).join('')}</div>`
  :'<div class="card empty">No offers yet. Open the marketplace and send one.</div>')}

/* ---------- CV ---------- */
function scView(p,own){const v=scVideo(p.video);const link=location.origin+location.pathname+'#cv/view/'+scEncode(p);
  const facts=[['Age',p.age],['Position',p.pos],['Second position',p.pos2],['City',[p.city,p.country].filter(Boolean).join(', ')],['Height',p.height?p.height+' cm':''],['Weight',p.weight?p.weight+' kg':''],['Preferred side',p.foot],['Availability',p.avail]].filter(x=>x[1]!==''&&x[1]!=null);
  const stats=[['Matches',p.apps],['Goals / points',p.goals],['Assists',p.assists],['Cautions',p.yc],['Injury days',p.injDays]].filter(x=>x[1]!=='');
  const clubs=p.clubs.split('\n').map(l=>l.split('|').map(s=>s.trim())).filter(a=>a[0]);
  return `<section class="card dh-phero">${scFace(p,120)}<div class="dh-phero-b"><div class="dh-kick">${esc(SPORTS[p.sport])} · player CV</div><h1>${esc(p.name)}</h1>
      <div class="chips">${p.demo?DEMO+'<span class="faint" style="font-size:12px">fictional profile</span>':'<span class="bdg mid">Self-reported, not verified</span>'}${scLoadBdg(p.load)}</div>
      <dl class="dh-facts">${facts.map(([k,x])=>`<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
      <div class="btns">${own?`<button class="btn sm" data-sc="copy" data-link="${esc(link)}">Copy share link</button><a class="btn sm" href="#cv/edit" style="text-decoration:none">Edit</a>`:p.id!=='shared'?`<button class="btn sm pri" data-sc="offer" data-id="${esc(p.id)}">Send offer</button>`:''}<a class="btn sm" href="#benchmark" style="text-decoration:none">Benchmark lab</a></div></div></section>
    ${p.bio?`<p class="muted dh-desc">${esc(p.bio)}</p>`:''}
    ${stats.length?`<h2 class="dh-h2">Last season</h2><div class="dh-kpis">${stats.map(([k,x])=>`<div class="card dh-kpi"><b class="mono">${esc(x)}</b><span>${k}</span></div>`).join('')}</div>`:''}
    ${clubs.length?`<h2 class="dh-h2">Club history</h2><div class="card dh-list">${clubs.map(a=>`<div class="dh-kev" style="grid-template-columns:1fr auto"><b>${esc(a[0])}</b><span class="faint">${esc(a[1]||'')}</span></div>`).join('')}</div>`:''}
    ${v?`<h2 class="dh-h2">Highlights</h2><div class="card pad">${v.yt?`<div class="sc-video"><button class="btn pri" data-sc="play" data-yt="${esc(v.yt)}">▶ Load YouTube video</button><span class="faint" style="font-size:12px">Nothing is requested from YouTube until you press play.</span></div>`:`<a class="dh-ext" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer nofollow">Open TikTok video ↗</a>`}</div>`:''}`}
function scForm(){const p=SC.me||scClean({});
  const i=(k,l,extra='')=>`<label>${l}<input name="${k}" value="${esc(p[k]==null?'':p[k])}" ${extra}></label>`;
  const s=(k,l,opts)=>`<label>${l}<select name="${k}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${p[k]===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<form class="card pad" data-sc-form="cv"><div class="form">
    ${i('name','Name','required maxlength="40"')}${i('age','Age (16+)','type="number" min="16" max="60" required')}
    ${s('sport','Sport',SC_SPORTS.map(x=>[x,SPORTS[x]]))}${s('avail','Availability',SC_AVAIL.map(x=>[x,x]))}
    ${i('pos','Primary position','maxlength="40"')}${i('pos2','Secondary position','maxlength="40"')}${i('city','City','maxlength="40"')}${i('country','Country','maxlength="40"')}
    ${i('height','Height (cm)','type="number" min="120" max="240"')}${i('weight','Weight (kg)','type="number" min="35" max="180"')}${s('foot','Preferred side',[['right','Right'],['left','Left'],['both','Both']])}
    ${i('apps','Matches last season','type="number" min="0" max="200"')}${i('goals','Goals / points','type="number" min="0" max="500"')}${i('assists','Assists','type="number" min="0" max="500"')}${i('yc','Cautions','type="number" min="0" max="100"')}${i('injDays','Days out injured','type="number" min="0" max="1000"')}
    <label class="full">Club history (one per line: Club | years)<textarea name="clubs" maxlength="500">${esc(p.clubs)}</textarea></label>
    <label class="full">About<textarea name="bio" maxlength="400">${esc(p.bio)}</textarea></label>
    ${i('video','Highlight link (YouTube or TikTok, https)','type="url" maxlength="200"')}
    <label class="chk full"><input type="checkbox" name="showload" ${p.load?'checked':''}> Show my current workload flag from the Injury hub on this profile (health information, off by default)</label>
    <div class="full btns"><button class="btn pri" type="submit">Save profile</button>${SC.me?'<button type="button" class="btn" data-sc="delete">Delete profile</button>':''}</div></div>
    <p class="faint" style="font-size:12px">Saved only in this browser. Don't enter phone numbers, addresses or ID numbers. A share link contains everything on the profile except the workload flag.</p></form>`}
function vCV(p){const [mode,arg]=dhParts(p);
  if(mode==='view'){const x=scDecode(arg||'');return scPage('cv','Shared player CV','Opened from a link. The details are whatever the sender typed.',x?scView(x,false):'<div class="card empty">This link is not a valid player CV.</div>')}
  if(mode==='p'){const x=scById(arg);return scPage('scout','Player CV',x&&x.demo?'Fictional demo profile':'Your profile',x?scView(x,x.id==='me'):'<div class="card empty">Profile not found.</div>')}
  const edit=mode==='edit'||!(SC.me&&SC.me.name);
  return scPage('cv','My player CV','Build a shareable profile with history, stats and highlights.',edit?scForm():scView(Object.assign({},SC.me,{id:'me'}),true))}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sc]');if(!b)return;const a=b.dataset.sc,id=b.dataset.id;const o=SC.offers.find(x=>x.id===id);
  if(a==='offer')scOfferForm(id);
  else if(a==='accept'&&o){o.status='Accepted';scSave();render()}
  else if(a==='decline'&&o){o.status='Declined';scSave();render()}
  else if(a==='remove'){SC.offers=SC.offers.filter(x=>x.id!==id);scSave();render()}
  else if(a==='counter'&&o){modal(`<form data-sc-form="counter" data-id="${esc(id)}"><div class="blk-h">Counter offer<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><div class="form"><label class="full">What would you change?<textarea name="counter" required maxlength="300"></textarea></label><div class="full btns"><button class="btn pri" type="submit">Send counter</button></div></div></form>`,'wide')}
  else if(a==='delete'){if(window.confirm('Delete your player CV from this browser?')){SC.me=null;scSave();render()}}
  else if(a==='copy'){const l=b.dataset.link;(navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast('Share link copied')).catch(()=>{window.prompt('Copy this link',l)})}
  else if(a==='play'){const y=b.dataset.yt;if(!/^[A-Za-z0-9_-]{11}$/.test(y))return;const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+y+'?autoplay=1';f.title='Highlight video';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups');f.referrerPolicy='strict-origin-when-cross-origin';f.className='sc-frame';b.parentNode.replaceWith(f)}
});
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-sc-form]');if(!f)return;e.preventDefault();const d=Object.fromEntries(new FormData(f));const kind=f.dataset.scForm;
  if(kind==='cv'){if(d.video&&!scVideo(d.video)){toast('Use an https YouTube or TikTok link');return}if(+d.age<16){toast('Profiles are for players aged 16 or over');return}
    const p=scClean(d);p.id='me';p.load=d.showload&&typeof inFlag==='function'?inFlag():'';if(d.showload&&!p.load)toast('Log four weeks in the Injury hub to get a workload flag');SC.me=p;scSave();if(location.hash==='#cv')render();else location.hash='#cv';toast('Profile saved')}
  else if(kind==='offer'){const p=scById(f.dataset.id);if(!p)return;SC.offers.unshift({id:'o'+Date.now(),pid:p.id,name:p.name,club:scStr(d.club,60),role:scStr(d.role,60),date:scStr(d.date,10),terms:scStr(d.terms,400),status:'Sent',counter:'',ts:Date.now()});scSave();closeModal();location.hash='#offers';toast('Offer saved (demo, nothing sent)')}
  else if(kind==='counter'){const o=SC.offers.find(x=>x.id===f.dataset.id);if(o){o.status='Countered';o.counter=scStr(d.counter,300);scSave()}closeModal();render()}
});
const scFilterInput=e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.scf)return;const k=t.dataset.scf;SC_F[k]=k==='min'?(+t.value||16):k==='max'?(+t.value||60):k==='comp'?+t.value:t.value;const l=document.getElementById('sclist');if(l)l.innerHTML=scList()};
document.addEventListener('input',scFilterInput);document.addEventListener('change',scFilterInput);
