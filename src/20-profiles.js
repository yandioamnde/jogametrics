/* =====================================================================
   Member profiles: #u (mine) · #u/:username · #editprofile · #members
   One profile per account. Private until the owner turns it on; other
   people's profiles are shown only to signed-in members aged 18 and over.
   Everything here comes from the server, which decides what may be shown.
   ===================================================================== */
const PR={at:null,key:null,data:null,err:null,draft:null,mq:'',members:null,merr:null};
const prPhotoOk=s=>typeof s==='string'&&s.length<=60000&&/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s);
function prAvatar(p,size){const inner=prPhotoOk(p&&p.photo)?`<img src="${p.photo}" alt="">`:esc(dhInit(p&&p.name));
  return `<span class="pr-av" style="width:${size}px;height:${size}px;font-size:${Math.round(size*.36)}px">${inner}</span>`}
const prRole=r=>`<span class="role ${esc(r)}">${esc(JM_ROLES[r]||'Member')}</span>`;
const prPlace=p=>[p.city,p.country].filter(Boolean).join(', ');
const prShell=body=>`<div class="dh pr">${body}</div>`;
const prCard=(title,body)=>`<div class="card pad"><div class="blk-h">${title}</div>${body}</div>`;
const prLink=(href,label,pri)=>`<a class="btn sm${pri?' pri':''}" href="${href}" style="text-decoration:none">${label}</a>`;
const prGuest=text=>prShell(`<div class="card pad pr-empty"><h1>Member profiles</h1><p class="muted">${text}</p><div class="btns">${prLink('#register','Create an account',true)}${prLink('#signin','Sign in')}</div></div>`);
const prLoading=()=>prShell('<div class="card pad pr-empty muted" role="status">Loading…</div>');
function prFail(e){if(e.status===401){acLeave();acReload('#signin');return prLoading()}
  return prShell(`<div class="card pad pr-empty"><h1>${e.status===404?'Profile not available':'Profile'}</h1><p class="muted">${esc(e.message)}</p><div class="btns">${prLink('#u','My profile',true)}${prLink('#members','Find members')}</div></div>`)}

/* ---------- loading ---------- */
function prLoad(key){PR.key=key;PR.data=null;PR.err=null;prFetch(key)}
function prFetch(key){return acApi('profile'+(key?'?u='+encodeURIComponent(key):''))
  .then(r=>{if(PR.key!==key)return;PR.data=r;PR.err=null;render()}).catch(e=>{if(PR.key!==key)return;PR.err=e;render()})}
/* What is loaded belongs to one address. The router usually draws before our hashchange listener runs,
   so both the pages and the listener compare addresses instead of relying on who goes first. */
function prReset(at){PR.at=at;PR.key=null;PR.data=null;PR.err=null;PR.draft=null;PR.members=null;PR.merr=null}
const prEnter=()=>{if(PR.at!==location.hash)prReset(location.hash)};
window.addEventListener('hashchange',()=>{if(PR.at!==location.hash)prReset(null)});

/* ---------- profile page ---------- */
function vUser(path){prEnter();const me=acUser();if(!me)return prGuest('Sign in to create your profile and see other members.');
  const name=String(dhParts(path)[0]||'').toLowerCase(),key=name===me.username.toLowerCase()?'':name;
  if(PR.key!==key)prLoad(key);
  if(PR.err)return prFail(PR.err);
  return PR.data?prPage(PR.data):prLoading()}
function prHero(r){const p=r.profile,self=r.self;
  const meta=[p.org,prPlace(p),p.sport&&SPORTS[p.sport],p.team&&'Supports '+p.team,'Joined '+new Date(p.joined).toLocaleDateString([],{month:'long',year:'numeric'})].filter(Boolean);
  const actions=self
    ?`${prLink('#editprofile','Edit profile',true)}<button class="btn sm" data-pr="copy" data-name="${esc(p.username)}">Copy profile link</button>${prLink('#profile','Match diary')}${prLink('#members','Find members')}${prLink('#account','Settings')}`
    :`<button class="btn sm${p.isFollowing?'':' pri'}" data-pr="follow" data-id="${esc(p.id)}" data-on="${p.isFollowing?1:0}" aria-pressed="${!!p.isFollowing}">${p.isFollowing?'Following ✓':'Follow'}</button>${p.canMessage?'<button class="btn sm" data-pr="message">Message</button>':''}<button class="btn sm" data-ac="report" data-id="${esc(p.id)}">Report</button><button class="btn sm" data-pr="block">Block</button>`;
  return `<section class="card pr-hero">${prAvatar(p,104)}<div class="pr-main"><h1>${esc(p.name)}</h1>
    <div class="pr-id"><span class="muted">@${esc(p.username)}</span>${prRole(p.role)}<span class="bdg mid" title="Names, ages, roles and clubs are typed in by members">Not verified</span>${p.followsYou?'<span class="chip">Follows you</span>':''}</div>
    <div class="pr-meta">${meta.map(x=>`<span>${esc(x)}</span>`).join('')}</div>
    ${p.bio?`<p class="pr-bio">${esc(p.bio)}</p>`:self?'<p class="faint">No bio yet.</p>':''}
    <div class="pr-counts"><span><b>${+p.followers||0}</b> follower${p.followers===1?'':'s'}</span><span><b>${+p.following||0}</b> following</span></div>
    <div class="btns">${actions}</div></div></section>`}
function prVisibility(r){if(!r.self)return r.profile.open?'':'<div class="note">This member has only published a player card.</div>';
  const card=r.profile.player;
  if(!r.adult)return '<div class="note"><b>Private.</b> Only you can see this page. Public profiles are for members aged 18 and over.</div>';
  if(r.settings.visible)return `<div class="note"><b>Visible</b> to signed-in members aged 18 and over. ${r.settings.activity?'Your diary summary is shared.':'Your diary summary is private.'}</div>`;
  return `<div class="note"><b>${card?'Partly visible.':'Private.'}</b> ${card?'Members can see your name and published player card, but not your bio or diary.':'Only you can see this page.'} <a href="#editprofile">Change who can see it</a></div>`}
function prPlayer(r){const c=r.profile.player;
  if(!c)return r.self&&r.profile.role==='player'?prCard('Player card',`<p class="muted">Add your position, club and statistics so scouts can find you.${r.adult?' Publish it from Settings when it is ready.':''}</p><div class="btns">${prLink('#cv/edit','Fill in my player CV',true)}${r.adult?prLink('#account','Publish settings'):''}</div>`):'';
  const facts=[['Position',c.pos],['Age',c.age],['Sport',SPORTS[c.sport]],['Club',c.club],['Availability',c.avail],['Matches',c.apps],['Goals / points',c.goals],['Assists',c.assists]].filter(x=>x[1]!==''&&x[1]!=null);
  return prCard('Player card <span>self-reported</span>',`<dl class="dh-facts">${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="btns">${r.self?prLink('#cv','Edit my player CV'):prLink('#cv/p/'+esc(r.profile.id),'View full CV')}</div>`)}
function prActivity(r){const a=r.profile.activity;if(!a)return'';
  const own=r.self&&!(r.settings.visible&&r.settings.activity)?'<span>only you see this</span>':'';
  const kpi=(l,v)=>`<div class="card kpi"><div class="l">${l}</div><div class="v">${v}</div></div>`;
  const recent=a.recent.map(e=>`<div class="pr-row">${e.sport?sportIcon(e.sport,14):''}<span class="pr-grow">${esc(e.title)}<span class="faint">${esc(e.date)}</span></span>${e.rating!==''?stars(e.rating):''}</div>`).join('');
  return prCard('Match diary '+own,`<div class="kpis">${kpi('Matches logged',+a.matches||0)}${kpi('Average rating',a.average===''?'–':esc(a.average))}${kpi('Prediction points',+a.points||0)}</div>
    ${recent||(r.self?'<p class="muted">Nothing logged yet.</p><div class="btns"><button class="btn sm pri" data-sh="log" data-id="">Log your first match</button></div>':'<p class="muted">Nothing logged yet.</p>')}
    ${a.teams.length?`<div class="lbl" style="margin-top:12px">Teams followed</div><div class="chips">${a.teams.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>`:''}`)}
function prPerson(m){const body=`${prAvatar(m,38)}<span class="pr-grow"><b>${esc(m.name)}</b><span class="faint">@${esc(m.username)}${m.listed?'':' · private profile'}</span></span>${prRole(m.role)}`;
  return m.listed?`<a class="pr-row" href="#u/${esc(m.username)}">${body}</a>`:`<div class="pr-row">${body}</div>`}
function prPage(r){const lists=r.self?prCard(`Followers <span>${r.followers.length}</span>`,r.followers.map(prPerson).join('')||'<p class="faint">Nobody follows you yet.</p>')
    +prCard(`Following <span>${r.following.length}</span>`,r.following.map(prPerson).join('')||'<p class="faint">You do not follow anyone yet. <a href="#members">Find members</a></p>'):'';
  return prShell(`${prHero(r)}${prVisibility(r)}<div class="pr-grid">${prActivity(r)}${prPlayer(r)}${lists}</div>`)}

/* ---------- edit ---------- */
function vEditProfile(){prEnter();const me=acUser();if(!me)return prGuest('Sign in to edit your profile.');
  if(PR.key!=='')prLoad('');
  if(PR.err)return prFail(PR.err);
  const r=PR.data;if(!r||!r.self)return prLoading();
  if(!PR.draft){const p=r.profile;PR.draft={name:p.name,org:p.org,bio:p.bio,city:p.city,country:p.country,sport:p.sport,team:p.team,photo:p.photo,visible:r.settings.visible,activity:r.settings.activity,messages:r.settings.messages}}
  const d=PR.draft;
  const field=(label,key,attrs)=>`<label>${label}<input data-prf="${key}" value="${esc(d[key]||'')}" ${attrs}></label>`;
  const check=(key,label)=>`<label class="chk"><input type="checkbox" data-prf="${key}" ${d[key]?'checked':''} ${r.adult?'':'disabled'}> ${label}</label>`;
  return prShell(`<div class="dh-head"><div><h1>Edit profile</h1><div class="muted">@${esc(r.profile.username)}. Do not enter phone numbers, addresses or ID numbers.</div></div></div>
  <form class="card pad ac-form" data-pr-form="edit">
    <div class="pr-photo"><span id="prphoto">${prAvatar(d,88)}</span><label>Photo (JPEG or PNG, resized on your device)<input type="file" accept="image/png,image/jpeg" data-pr-photo></label><button type="button" class="btn sm" data-pr="delphoto" ${d.photo?'':'hidden'}>Remove photo</button></div>
    ${field('Name','name','required minlength="2" maxlength="40" autocomplete="name"')}${field('Club or academy','org','maxlength="60"')}
    <label>Bio<textarea data-prf="bio" maxlength="400" rows="4">${esc(d.bio||'')}</textarea></label>
    ${field('City','city','maxlength="40"')}${field('Country','country','maxlength="40"')}
    <label>Favourite sport<select data-prf="sport"><option value="">Not set</option>${SC_SPORTS.map(s=>`<option value="${s}" ${d.sport===s?'selected':''}>${esc(SPORTS[s])}</option>`).join('')}</select></label>
    ${field('Favourite team','team','maxlength="60"')}
    <fieldset class="pr-priv"><legend>Who can see it</legend>
      ${check('visible','Show my profile to signed-in members aged 18 and over')}
      ${check('activity','Include my match diary summary: counts, five latest entries without review text, followed teams and prediction points')}
      ${check('messages','Let members who can see my profile send me messages')}
      <div class="faint">${r.adult?'The second and third choices apply only while your profile is shown. A published player card has its own switch in Settings.':'Your profile stays private until you are 18.'}</div></fieldset>
    <div class="ac-err" role="alert"></div>
    <div class="btns"><button class="btn pri" type="submit">Save profile</button>${prLink('#u','Cancel')}</div></form>`)}
function prSetPhoto(value){if(!PR.draft)return;PR.draft.photo=value;const box=document.getElementById('prphoto');if(box)box.innerHTML=prAvatar(PR.draft,88);const del=document.querySelector('[data-pr="delphoto"]');if(del)del.hidden=!value}
function prReadPhoto(file){if(!/^image\/(png|jpeg)$/.test(file.type)){toast('Choose a JPEG or PNG image');return}
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=192;const s=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,192,192);URL.revokeObjectURL(url);
    let out=c.toDataURL('image/jpeg',.82);if(out.length>40000)out=c.toDataURL('image/jpeg',.55);
    if(out.length>40000){toast('That image is too detailed. Try another one');return}prSetPhoto(out)};
  img.onerror=()=>{URL.revokeObjectURL(url);toast('That image could not be read')};img.src=url}
/* the account name is the one name: copy it to the player CV, staff profiles and forum posts */
function prSyncNames(u){const me=storageAdapter.get('people','me');if(me&&me.name!==u.name){me.name=u.name;storageAdapter.put('people',me)}
  ['me-scout','me-coach'].forEach(id=>{const a=storageAdapter.get('accounts',id);if(a&&(a.name!==u.name||a.org!==(u.org||''))){a.name=u.name;a.org=u.org||'';storageAdapter.put('accounts',a)}});
  if(SD.name!==u.name){SD.name=u.name;persist()}}

/* ---------- members ---------- */
function prMemberCard(m){return `<a class="card pr-member" href="#u/${esc(m.username)}">${prAvatar(m,54)}<span class="pr-grow"><b>${esc(m.name)}</b><span class="faint">@${esc(m.username)}</span><span class="faint">${esc([m.org,prPlace(m)].filter(Boolean).join(' · '))}</span><span class="chips">${prRole(m.role)}${m.player?'<span class="chip">Player card</span>':''}${m.sport&&SPORTS[m.sport]?`<span class="chip">${esc(SPORTS[m.sport])}</span>`:''}</span></span></a>`}
function prMemberList(){if(PR.merr)return `<div class="card pad muted">${esc(PR.merr)}</div>`;
  if(!PR.members)return '<div class="card pad muted" role="status">Loading…</div>';
  return PR.members.map(prMemberCard).join('')||`<div class="card pad muted">${PR.mq?'No member matches that search.':'No other member is visible yet. You can be the first: turn your profile on in <a href="#editprofile">Edit profile</a>.'}</div>`}
function prFind(){const q=PR.mq;PR.members=null;PR.merr=null;PR.asked=q;
  const paint=()=>{const l=document.getElementById('prlist');if(l)l.innerHTML=prMemberList()};paint();
  acApi('members'+(q?'?q='+encodeURIComponent(q):'')).then(r=>{if(PR.asked!==q)return;PR.members=r.members;paint()}).catch(e=>{if(PR.asked!==q)return;PR.merr=e.message;PR.members=[];paint()})}
function vMembers(){prEnter();const me=acUser();if(!me)return prGuest('Sign in to find other members.');
  if(!me.adult)return prShell('<div class="card pad pr-empty"><h1>Members</h1><p class="muted">Browsing member profiles is for accounts aged 18 and over.</p></div>');
  if(!PR.members&&!PR.merr)setTimeout(()=>{if(!PR.members&&!PR.merr&&document.getElementById('prlist'))prFind()},0);
  return prShell(`<div class="dh-head"><div><h1>Members</h1><div class="muted">People who chose to show their profile. Names, roles and clubs are not verified.</div></div></div>
    <form class="card pad sc-filters" data-pr-form="find"><label class="sc-q">Search<input name="q" maxlength="40" value="${esc(PR.mq)}" placeholder="Name, username, club, city or team"></label><button class="btn sm pri" type="submit">Search</button></form>
    <div class="pr-members" id="prlist">${prMemberList()}</div>`)}

/* after a sync, an open "my profile" page picks up the new diary summary */
function prSynced(){if(PR.key===''&&PR.data&&PR.at===location.hash&&parseRoute().r==='u')prFetch('')}

/* ---------- diary page and header ---------- */
function prDiaryHead(){const u=acUser();return u?`${prAvatar(u,54)}<div style="flex:1;min-width:0"><b style="font-size:18px">${esc(u.name)}</b><div class="faint" style="font-size:12px">@${esc(u.username)} · this diary syncs to your account</div></div>${prLink('#u','View my profile',true)}${prLink('#editprofile','Edit profile')}`:''}
function prHeader(){const u=acUser(),a=document.getElementById('acbtn');if(!u||!a)return;
  a.innerHTML=`${prAvatar(u,26)}<span>${esc(cut(String(u.name).split(' ')[0],12))}</span>`}
setTimeout(()=>{const u=acUser();if(u){prHeader();prSyncNames(u)}},60);

/* ---------- events ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pr]');if(!b)return;const a=b.dataset.pr,p=PR.data&&PR.data.profile;
  if(a==='delphoto'){prSetPhoto('');const f=document.querySelector('[data-pr-photo]');if(f)f.value=''}
  else if(a==='copy'){const link=location.origin+location.pathname+'#u/'+b.dataset.name;(navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(()=>toast('Profile link copied')).catch(()=>{window.prompt('Copy this link',link)})}
  else if(a==='follow'){b.disabled=true;const on=b.dataset.on==='1';try{await acApi('follow',{user:b.dataset.id,follow:!on});await prFetch(PR.key);toast(on?'Unfollowed':'Following')}catch(err){toast(err.message);b.disabled=false}}
  else if(a==='message'&&p){const c={id:p.id,username:p.username,role:p.role,name:p.name,org:p.org,city:p.city,bio:'',real:true,demo:false};AC.contacts[p.id]=c;if(!jmPerson(p.id))storageAdapter.put('accounts',Object.assign({},c));msgOpen(p.id)}
  else if(a==='block'&&p){if(!window.confirm('Block this account? Neither of you will see the other\'s profile, messages or offers.'))return;if(await acSend('block',{user:p.id,blocked:true},'Blocked')){delete AC.contacts[p.id];AC.blocked.push({id:p.id,name:p.name});location.hash='#members'}}});
const prEdit=e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.prf||!PR.draft)return;PR.draft[t.dataset.prf]=t.type==='checkbox'?t.checked:t.value};
document.addEventListener('input',prEdit);
document.addEventListener('change',e=>{prEdit(e);const t=e.target;if(t&&t.matches&&t.matches('[data-pr-photo]')&&t.files[0])prReadPhoto(t.files[0])});
document.addEventListener('submit',async e=>{const f=e.target.closest&&e.target.closest('[data-pr-form]');if(!f)return;e.preventDefault();
  if(f.dataset.prForm==='find'){PR.mq=f.elements.q.value.trim();prFind();return}
  const btn=f.querySelector('[type="submit"]');if(btn.disabled||!PR.draft)return;btn.disabled=true;acShowError(f,'');
  try{const r=await acApi('saveprofile',PR.draft);localStorage.setItem(AC_KEY,JSON.stringify(r.user));prSyncNames(r.user);prHeader();PR.key=null;PR.draft=null;location.hash='#u';toast('Profile saved')}
  catch(err){if(err.status===401){acLeave();acReload('#signin');return}acShowError(f,err.message)}finally{btn.disabled=false}});
