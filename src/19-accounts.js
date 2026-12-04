/* =====================================================================
   Accounts: #register · #signin · #recover · #account
   Passwords go only to this site's server and are never stored in the browser.
   Signed in: your data syncs to your account, and offers and messages with other
   real accounts are delivered. Signed out: the site works as a guest demo.
   ===================================================================== */
const AC_KEY='jm.auth',AC_GUEST='jm.guest',AC_REV='jm.rev';
const AC_DATA=['jm.db.v1','fieldglass.diary.v1','fieldglass.sh.v1'];
const AC_PRIVATE=['offers','messages','reviews','mlists','injuries','sessions','checks','highlights','analyses','ratings'];
const AC={live:false,checked:false,configured:true,pending:null,contacts:{},blocked:[],published:false,lastPush:'',sig:'',pushing:false,syncState:'',error:''};
function acUser(){try{const u=JSON.parse(localStorage.getItem(AC_KEY)||'null');return u&&/^u_[0-9a-f]{16}$/.test(u.id)?u:null}catch(e){return null}}
const acIsReal=id=>/^u_[0-9a-f]{16}$/.test(String(id));
async function acApi(route,body){
  if(!/^https?:$/.test(location.protocol))throw Object.assign(new Error('Accounts need the website, not a local file.'),{status:503});
  const r=await fetch('/api/acc-'+route,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(j.error||'The request failed. Try again.'),{status:r.status,data:j});
  return j}

/* ---------- local data for guest and account ---------- */
function acPrivate(){const d=storageAdapter.data,db={people:d.people.filter(p=>p.id==='me'&&!p.demo),accounts:d.accounts.filter(p=>/^me-/.test(p.id))};
  AC_PRIVATE.forEach(c=>db[c]=d[c].filter(x=>!x.demo&&!x.real));return{db,diary,sd:SD}}
function acBuild(user,saved){const db=jmSeed(),mine=x=>/^me(-|$)/.test(String(x));
  db.offers=db.offers.filter(o=>!mine(o.from)&&!mine(o.to));db.messages=db.messages.filter(m=>!mine(m.from)&&!mine(m.to));
  ['injuries','sessions','checks','highlights','analyses','ratings'].forEach(c=>db[c]=db[c].filter(x=>!mine(x.owner)));
  const me=db.people.find(p=>p.id==='me');
  Object.assign(me,{name:user.name,demo:true,pos:'',pos2:'',city:'',country:'',nationality:'',club:'',bio:'',history:[],stats:{apps:'',goals:'',assists:'',yc:'',injDays:''},height:'',weight:'',topSpeed:'',views:0,shareHealth:false,load:''});
  db.accounts.filter(a=>mine(a.id)).forEach(a=>{a.name=user.name;a.org=user.org||''});
  const s=saved&&saved.db||{};
  ['people','accounts'].forEach(c=>(s[c]||[]).forEach(r=>{const i=db[c].findIndex(x=>r&&x.id===r.id&&mine(r.id));if(i>=0)db[c][i]=r}));
  AC_PRIVATE.forEach(c=>(s[c]||[]).filter(r=>r&&r.id&&!r.demo&&!r.real).forEach(r=>db[c].unshift(r)));
  const own=db.people.find(p=>p.id==='me');own.age=user.age;if(own.demo)own.name=user.name;db.meta={role:user.role};
  localStorage.setItem('jm.db.v1',JSON.stringify(db));
  localStorage.setItem('fieldglass.diary.v1',JSON.stringify(saved&&Array.isArray(saved.diary)?saved.diary:[]));
  if(saved&&saved.sd&&saved.sd.v===1)localStorage.setItem('fieldglass.sh.v1',JSON.stringify(saved.sd));else localStorage.removeItem('fieldglass.sh.v1')}
function acStashGuest(){if(localStorage.getItem(AC_GUEST))return;const o={};AC_DATA.forEach(k=>o[k]=localStorage.getItem(k));localStorage.setItem(AC_GUEST,JSON.stringify(o))}
function acLeave(){AC.live=false;let o={};try{o=JSON.parse(localStorage.getItem(AC_GUEST)||'{}')}catch(e){}
  AC_DATA.forEach(k=>{if(o[k]!=null)localStorage.setItem(k,o[k]);else localStorage.removeItem(k)});[AC_GUEST,AC_KEY,AC_REV].forEach(k=>localStorage.removeItem(k))}
function acReload(hash){history.replaceState(null,'',location.pathname+location.search+hash);location.reload()}
async function acEnter(user,importData,dest){const s=await acApi('sync');acStashGuest();localStorage.setItem(AC_KEY,JSON.stringify(user));localStorage.setItem(AC_REV,s.rev||0);acBuild(user,s.data||importData||null);AC.live=false;acReload(dest||'#u')}

/* ---------- sync ---------- */
async function acPush(){if(!AC.live||AC.pushing)return;const data=acPrivate(),text=JSON.stringify(data);if(text===AC.lastPush)return;AC.pushing=true;
  try{const r=await acApi('sync',{rev:+localStorage.getItem(AC_REV)||0,data});localStorage.setItem(AC_REV,r.rev);AC.lastPush=text;acSyncNote('All changes saved');prSynced()}
  catch(e){if(e.status===409){AC.live=false;acBuild(acUser(),e.data.data);localStorage.setItem(AC_REV,e.data.rev);acReload(location.hash)}else if(e.status===401){acLeave();acReload('#signin')}else acSyncNote('Not saved yet: '+e.message)}
  finally{AC.pushing=false}}
function acSyncNote(t){AC.syncState=t;const el=document.getElementById('acsync');if(el)el.textContent=t}
function acLeaving(){if(!AC.live)return;const data=acPrivate(),text=JSON.stringify(data);if(text===AC.lastPush||text.length>60000)return;
  fetch('/api/acc-sync',{method:'POST',keepalive:true,credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({rev:+localStorage.getItem(AC_REV)||0,data})}).catch(()=>{})}
window.addEventListener('pagehide',acLeaving);

/* ---------- real accounts: directory, offers, messages ---------- */
function acMerge(inbox,profiles){const u=acUser(),mine=jmMeId(),map=id=>id===u.id?mine:id;
  const sig=JSON.stringify([inbox,profiles]);if(sig===AC.sig)return;AC.sig=sig;const d=storageAdapter.data;
  ['people','accounts','offers','messages','highlights'].forEach(c=>d[c]=d[c].filter(x=>!x.real));
  profiles.filter(p=>acIsReal(p.id)).forEach(p=>{d.people.push(Object.assign({},p,{real:true,demo:false,shareHealth:false,views:0}));(p.links||[]).forEach((l,i)=>d.highlights.push({id:'hl-'+p.id+i,owner:p.id,title:l.title,tag:l.tag,url:l.url,mediaId:'',ts:p.created,real:true}))});
  (inbox.people||[]).forEach(p=>{if(acIsReal(p.id)&&!d.people.some(x=>x.id===p.id))d.accounts.push({id:p.id,username:p.username,role:p.role,name:p.name,org:p.org,city:'',bio:'',real:true,demo:false})});
  Object.values(AC.contacts).forEach(c=>{if(!d.people.some(x=>x.id===c.id)&&!d.accounts.some(x=>x.id===c.id))d.accounts.push(Object.assign({},c))}); /* members opened from their profile, before a first message */
  (inbox.offers||[]).forEach(o=>d.offers.push(Object.assign({},o,{from:map(o.from),to:map(o.to),real:true})));
  (inbox.messages||[]).forEach(m=>{const from=map(m.from),to=map(m.to);let card=m.card;if(card&&card.type==='cv'&&card.ref===u.id)card={type:'cv',ref:'me'};d.messages.push({id:m.id,thread:msgThread(from,to),from,to,text:m.text,card,ts:m.ts,real:true})});
  storageAdapter.driver.replace(d);acRefresh()}
function acRefresh(){const{r}=parseRoute();if(!['marketplace','scout','offers','messages','cv','account'].includes(r))return;
  const a=document.activeElement;if(a&&a.closest&&a.closest('#view')&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  if([...document.querySelectorAll('#view input[name="text"],#view textarea')].some(x=>x.value&&x.value!==x.defaultValue)||document.getElementById('shm'))return;
  render()}
async function acPoll(){const u=acUser();if(!AC.live||!u||!u.adult||document.hidden)return;
  try{const[inbox,dir]=await Promise.all([acApi('inbox'),acApi('directory')]);acMerge(inbox,dir.profiles||[])}catch(e){if(e.status===401){acLeave();acReload('#signin')}}}
async function acSend(route,body,ok){try{await acApi(route,body);AC.sig='';await acPoll();toast(ok);return true}catch(e){toast(e.message);return false}}
function acPublishPayload(){const p=scById('me');const v=storageAdapter.list('analyses').filter(a=>a.owner==='me'&&a.source==='upload').sort((a,b)=>b.ts-a.ts)[0];
  return Object.assign({},p,{photo:p.photo||(acUser()||{}).photo||'',links:storageAdapter.list('highlights').filter(h=>h.owner==='me'&&h.url).slice(0,6).map(h=>({title:h.title,tag:h.tag,url:h.url})),selfVideoScore:v?v.score:''})}
async function acBoot(){const u=acUser();if(!u)return;
  try{const r=await acApi('me');AC.blocked=r.blocked||[];AC.published=!!r.user.published;localStorage.setItem(AC_KEY,JSON.stringify(r.user));prHeader();
    const s=await acApi('sync');if(s.rev>(+localStorage.getItem(AC_REV)||0)&&s.data){acBuild(r.user,s.data);localStorage.setItem(AC_REV,s.rev);acReload(location.hash);return}
    AC.lastPush=s.data?JSON.stringify(s.data):'';AC.live=true;setInterval(acPush,4000);setInterval(acPoll,20000);acPush();acPoll();acRefresh()}
  catch(e){if(e.status===401){acLeave();acReload('#signin')}else acSyncNote('Offline: changes will sync when the server is reachable')}}

/* ---------- views ---------- */
const acShell=(title,sub,body)=>`<div class="dh ac"><div class="dh-head"><div><h1>${title}</h1><div class="muted">${sub}</div></div></div>${AC.configured?'':'<div class="note"><b>Accounts are not set up on this server yet.</b> No database is connected, so you can keep using the site as a guest.</div>'}${body}</div>`;
function acCheck(){if(AC.checked)return;AC.checked=true;acApi('me').catch(e=>{if(e.status===503){AC.configured=false;render()}})}
const acField=(label,name,attrs)=>`<label>${label}<input name="${name}" ${attrs}></label>`;
const acErr=()=>`<div class="ac-err" role="alert" id="acerr"></div>`;
function vSignin(){if(acUser())return vAccount();acCheck();
  return acShell('Sign in','Your profile, offers, messages and diary on any device.',`<form class="card pad ac-form" data-ac-form="signin">${acField('Username','username','required maxlength="24" autocomplete="username" autocapitalize="off"')}${acField('Password','password','type="password" required maxlength="128" autocomplete="current-password"')}${acErr()}<button class="btn pri" type="submit">Sign in</button><div class="ac-links"><a href="#register">Create an account</a><a href="#recover">Forgot your password?</a><a href="#privacy">Privacy notice</a></div></form>`)}
function vRegister(){if(AC.pending)return acRecoveryView();if(acUser())return vAccount();acCheck();
  const max=new Date();max.setFullYear(max.getFullYear()-16);const has=Object.values(acPrivate().db).some(l=>l.length&&l.some(x=>!/^me-/.test(x.id)))||diary.length>0;
  return acShell('Create account','No email needed. Players must be 16 or over; scouts and coaches 18 or over.',`<form class="card pad ac-form" data-ac-form="register">
    ${acField('Username','username','required minlength="3" maxlength="24" pattern="[A-Za-z0-9_.\\-]+" autocomplete="username" autocapitalize="off"')}${acField('Your name','name','required minlength="2" maxlength="40" autocomplete="name"')}
    <label>I am a<select name="role"><option value="player">Player</option><option value="scout">Scout</option><option value="coach">Coach</option></select></label>${acField('Club or academy (scouts and coaches)','org','maxlength="60"')}
    ${acField('Date of birth (never shown to others)','birth',`type="date" required max="${iso(+max)}" min="1936-01-01" autocomplete="bday"`)}
    ${acField('Password (10 characters or more)','password','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}${acField('Repeat password','confirm','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}
    ${has?'<label class="chk"><input type="checkbox" name="import" checked> Bring what I saved as a guest on this device into the account</label>':''}
    <div class="ac-note"><b>Before you sign up.</b> We store your account details, date of birth and what you save while signed in. A player profile is shown to others only if you publish it. The project team can read the database. <a href="#privacy" data-ac="privacy">Read the privacy notice</a></div>
    <label class="chk"><input type="checkbox" name="consent" required> I have read the privacy notice and agree that Jogametrics stores my account details and what I save, and shows my published profile and messages to other signed-in users. This is a student project: don't store sensitive information.</label>
    ${acErr()}<button class="btn pri" type="submit">Create account</button><div class="ac-links"><a href="#signin">I already have an account</a></div></form>`)}
function acRecoveryView(){return acShell('Save your recovery code','It is the only way back in if you forget your password. It is shown once.',`<div class="card pad ac-form"><div class="ac-code mono">${esc(AC.pending.code)}</div><div class="btns"><button class="btn" data-ac="copycode">Copy code</button></div><label class="chk"><input type="checkbox" id="acsaved"> I have saved this code somewhere safe</label><button class="btn pri" data-ac="continue">Continue to my profile</button></div>`)}
function vRecover(){if(AC.pending)return acRecoveryView();acCheck();
  return acShell('Reset password','Use the recovery code you saved when you registered.',`<form class="card pad ac-form" data-ac-form="recover">${acField('Username','username','required maxlength="24" autocomplete="username"')}${acField('Recovery code','code','required maxlength="40" autocomplete="off" autocapitalize="characters"')}${acField('New password','password','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}${acErr()}<button class="btn pri" type="submit">Set new password</button><div class="ac-links"><a href="#signin">Back to sign in</a></div></form>`)}
function vAccount(){const u=acUser();if(!u)return vSignin();const me=scById('me');
  const publish=u.role!=='player'?'<p class="muted">Scout and coach accounts do not publish player profiles. Players see your name and club on your offers and messages.</p>'
    :!u.adult?'<p class="muted">You are under 18, so your profile stays private: it is not listed, and you cannot receive offers or messages from other accounts.</p>'
    :`<p class="muted">${AC.published?'Your player card is <b>public</b> to signed-in adults in the marketplace.':'Your player card is private.'} Publishing shares your player CV, photo and web highlight links. Date of birth, health records and uploaded video files are never shared.</p><div class="btns">${me.demo?'<a class="btn pri" href="#cv/edit" style="text-decoration:none">Fill in your player CV first</a>':`<button class="btn pri" data-ac="publish">${AC.published?'Update player card':'Publish my player card'}</button>`}${AC.published?'<button class="btn" data-ac="unpublish">Unpublish</button>':''}</div>`;
  return acShell('My account',`Signed in as <b>@${esc(u.username)}</b> <span class="role ${esc(u.role)}">${esc(JM_ROLES[u.role])}</span>`,`
  <div class="dh-2col bm"><div><div class="card pad"><div class="blk-h">Your profile <span id="acsync">${esc(AC.syncState||'Syncing…')}</span></div><div class="pr-row">${prAvatar(u,44)}<span class="pr-grow"><b>${esc(u.name)}</b><span class="faint">${esc(u.org||'Photo, bio and who can see it')}</span></span></div>
      <div class="btns" style="margin-top:12px"><a class="btn sm pri" href="#u" style="text-decoration:none">View my profile</a><a class="btn sm" href="#editprofile" style="text-decoration:none">Edit profile</a><a class="btn sm" href="#cv" style="text-decoration:none">Player CV</a><a class="btn sm" href="#offers" style="text-decoration:none">Offers</a><a class="btn sm" href="#messages" style="text-decoration:none">Messages</a></div></div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Player card in the marketplace</div>${publish}</div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Blocked accounts</div>${AC.blocked.length?AC.blocked.map(b=>`<div class="bm-li"><span style="flex:1">${esc(b.name)}</span><button class="btn sm" data-ac="unblock" data-id="${esc(b.id)}">Unblock</button></div>`).join(''):'<div class="faint">Nobody is blocked.</div>'}</div></div>
  <div><div class="card pad"><div class="blk-h">Change password</div><form class="ac-form flat" data-ac-form="password">${acField('Current password','current','type="password" required maxlength="128" autocomplete="current-password"')}${acField('New password','password','type="password" required minlength="10" maxlength="128" autocomplete="new-password"')}${acErr()}<button class="btn sm pri" type="submit">Change password</button><div class="faint" style="font-size:12px">This signs out your other devices.</div></form></div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Session and data</div><div class="btns"><button class="btn sm" data-ac="signout">Sign out</button><button class="btn sm" data-ac="export">Download my data</button></div><div class="ac-links" style="margin-top:10px"><a href="#privacy">Privacy notice</a></div></div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Delete account</div><form class="ac-form flat" data-ac-form="delete">${acField('Password, to confirm','password','type="password" required maxlength="128" autocomplete="current-password"')}<button class="btn sm ac-danger" type="submit">Delete my account permanently</button><div class="faint" style="font-size:12px">Removes your account, saved data, public profile, offers and conversations.</div></form></div></div></div>`)}
/* ---------- privacy notice: keep in step with what lib/accounts.mjs really stores ---------- */
const AC_PRIVACY_SUB='What Jogametrics stores, who can see it and how to remove it. Last updated 4 December 2026.';
const vPrivacy=()=>acShell('Privacy notice',AC_PRIVACY_SUB,`<div class="card pad">${acPrivacyDoc()}</div>`);
/* opened over the sign-up form, so nothing typed there is lost */
const acPrivacyModal=()=>modal(`<div class="blk-h">Privacy notice<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><p class="muted" style="margin:0 0 12px">${AC_PRIVACY_SUB}</p>${acPrivacyDoc()}`,'wide');
function acPrivacyDoc(){return `<article class="ac-doc">
  <h2>Who runs this site</h2>
  <p>Jogametrics is a student hackathon project by Iskander Burkutov, Adilet Muratbekov, Asanali Ktanov and Sarsenbayev Tair. For questions about your data, <a href="https://github.com/yandioamnde/jogametrics/issues" target="_blank" rel="noopener noreferrer">open an issue on GitHub</a>. Issues are public, so do not put personal details in one.</p>
  <h2>Without an account</h2>
  <p>What you save as a guest stays in this browser and is not saved on our server.</p>
  <h2>What an account stores</h2>
  <ul>
    <li><b>Account details:</b> username, name, role, club or academy, date of birth and the date you registered. We do not ask for an email address.</li>
    <li><b>Password and recovery code:</b> only salted hashes (scrypt), never the originals.</li>
    <li><b>What you save while signed in:</b> your profile and photo, match diary, health, injury and training records, video analysis results and skill ratings, highlight entries, reviews, lists, predictions and forum posts. It is copied to your account so you can use it on another device. Uploaded video files are not sent to the server (the optional AI rating sends still frames, see below).</li>
    <li><b>Your member profile:</b> photo, bio, city, country, favourite sport and team, your choices about who can see it, who you follow and who follows you.</li>
    <li><b>Contact with others:</b> offers, messages, the accounts you block and the reports you send.</li>
    <li><b>IP address:</b> used to limit repeated requests. Counters for registration, sign-in and password recovery are kept with it for up to one hour (sign-in counters also with the username). The hosting provider keeps its own request logs.</li>
    <li><b>Cookie and browser storage:</b> one sign-in cookie that lasts 14 days, and a working copy of your data in this browser until you sign out. The site has no advertising or analytics trackers. On a shared device, sign out when you finish.</li>
  </ul>
  <h2>Who can see it</h2>
  <ul>
    <li><b>Your member profile is private until you turn it on</b>, which needs an age of 18 or over. Signed-in adults then see your name, username, role, club or academy, registration date, photo, bio, city, country, favourite sport and team, and follower and following counts.</li>
    <li><b>Your diary summary</b> is added only if you also choose to share it: number of matches logged, average rating, your five latest entries (title, sport, rating and date), followed teams and prediction points. Review text and health records are not part of it.</li>
    <li><b>If you follow someone</b>, they see your name, username, role and club or academy, even if your profile is private.</li>
    <li><b>Other signed-in adults</b> see a player card only if you are 18 or over and publish it. It shows your name, age (not your date of birth), sport, nationality, positions, city, country, club, availability, height, weight, preferred foot, statistics, top speed, club history, bio, photo, skill ratings, YouTube or TikTok links, video analysis score and registration date.</li>
    <li><b>A published player card</b> also gives you a page under your username that shows your role, club or academy, registration date and follower counts, even if your member profile is hidden.</li>
    <li><b>People you exchange offers or messages with</b> see your name, username, role, club or academy and what you send them. Others can start a conversation only if you allow messages on your profile or have published a player card.</li>
    <li><b>The project team</b> administers the database and can read what is stored there, including dates of birth, health records, messages and reports. Messages are not end-to-end encrypted.</li>
    <li>Health records and uploaded video files are never part of a public profile. Accounts under 18 are not listed and cannot exchange offers or messages.</li>
  </ul>
  <h2>Other services</h2>
  <ul>
    <li><b>Vercel</b> hosts the site and <b>Upstash</b> stores the account database.</li>
    <li><b>Google (Gemini) or Anthropic</b>, only if the site owner has switched AI rating on and you press "Rate the whole clip with AI" (18 or over): up to 20 still frames from your clip and your description of the athlete are sent through our server to that company, which rates the skills. The box you tick names the one in use. Jogametrics does not store the frames; the company handles them under its own terms. On Google's free plan, Google may use what is sent to improve its products and human reviewers may see it. Only send clips of people who agreed to it. We count your ratings per day to limit cost.</li>
    <li>Your browser also loads sports data, images and fonts from other sites, including ESPN, TheSportsDB, Wikipedia and Google Fonts, and from YouTube when you choose to load a video. Those sites receive your IP address and apply their own policies.</li>
  </ul>
  <h2>Keeping and deleting</h2>
  <ul>
    <li>Account data is kept until you delete your account. This is a student project that may lose data or go offline, so keep your own copy of anything important.</li>
    <li>On the <b>My account</b> page you can change your password, unpublish your player card, unblock accounts and download your account details and saved data. The download does not include your member profile, follows, or offers and messages exchanged with other accounts. On the <b>Edit profile</b> page you can change your name, club, photo and bio, or hide your profile again.</li>
    <li><b>Deleting your account</b> removes your account details, saved data, member profile, player card, follows, offers and conversations, for you and for the other person.</li>
    <li>What remains: reports sent by you or about you, and your account number on other people's block lists. Video files stay on your device until you clear this site's data in your browser. We cannot take back what others have already seen or copied.</li>
  </ul>
  <h2>Age and safety</h2>
  <p>Accounts are for people aged 16 or over; scouts and coaches must be 18 or over. Ages, roles and clubs are typed in by users and <b>are not verified</b>. Health records are sensitive: add only what you are comfortable having stored here.</p>
</article>`}


/* ---------- header + events ---------- */
function acMount(){const box=document.querySelector('.hdr-acts');if(!box||document.getElementById('acbtn'))return;const u=acUser();
  if(u){const s=document.getElementById('role');if(s)s.remove();const i=box.querySelector('a[data-r="profile"]');if(i)i.remove()}
  box.insertAdjacentHTML('afterbegin',u?'<a id="acbtn" class="btn sm ac-btn pr-chip" href="#u" data-r="u" title="My profile" aria-label="My profile"></a>':'<a id="acbtn" class="btn sm pri ac-btn" href="#signin" data-r="u">Sign in</a>');
  if(u)prHeader()}
setTimeout(acMount,0);setTimeout(()=>{acBoot()},50);
const acShowError=(f,msg)=>{const el=f.querySelector('.ac-err');if(el)el.textContent=msg;else toast(msg)};
document.addEventListener('submit',async e=>{const f=e.target.closest&&e.target.closest('[data-ac-form]');if(!f)return;e.preventDefault();
  const kind=f.dataset.acForm,d=Object.fromEntries(new FormData(f)),btn=f.querySelector('[type="submit"]');if(btn.disabled)return;btn.disabled=true;acShowError(f,'');
  try{
    if(kind==='signin'){const r=await acApi('login',{username:d.username,password:d.password});await acEnter(r.user,null)}
    else if(kind==='register'){if(d.password!==d.confirm)throw new Error('The two passwords do not match.');const keep=d.import?acPrivate():null;
      const r=await acApi('register',{username:d.username,name:d.name,role:d.role,org:d.org,birth:d.birth,password:d.password,consent:!!d.consent});
      AC.pending={user:r.user,code:r.recoveryCode,keep,dest:'#editprofile'};render();window.scrollTo(0,0)}
    else if(kind==='recover'){const r=await acApi('recover',{username:d.username,code:d.code,password:d.password});AC.pending={user:r.user,code:r.recoveryCode,keep:null};render()}
    else if(kind==='password'){await acApi('password',{current:d.current,password:d.password});f.reset();toast('Password changed')}
    else if(kind==='delete'){if(!window.confirm('Permanently delete your account and everything saved in it? This cannot be undone.'))return;await acApi('delete',{password:d.password});acLeave();acReload('#home')}
    else if(kind==='report'){if(await acSend('report',{user:f.dataset.id,reason:d.reason},'Reported and blocked')){closeModal();location.hash='#messages'}}
  }catch(err){acShowError(f,err.message)}finally{btn.disabled=false}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ac]');if(!b)return;const a=b.dataset.ac,id=b.dataset.id;
  if(a==='privacy'){e.preventDefault();acPrivacyModal()}
  else if(a==='copycode'){(navigator.clipboard?navigator.clipboard.writeText(AC.pending.code):Promise.reject()).then(()=>toast('Copied')).catch(()=>toast('Select the code and copy it'))}
  else if(a==='continue'){if(!document.getElementById('acsaved').checked){toast('Confirm that you saved the code');return}const p=AC.pending;try{await acEnter(p.user,p.keep,p.dest);AC.pending=null}catch(err){toast(err.message)}}
  else if(a==='signout'){await acPush();try{await acApi('logout',{})}catch(err){}acLeave();acReload('#home')}
  else if(a==='publish'){try{await acApi('publish',{profile:acPublishPayload()});AC.published=true;render();toast('Player card published')}catch(err){toast(err.message)}}
  else if(a==='unpublish'){try{await acApi('publish',{profile:null});AC.published=false;render();toast('Player card is private again')}catch(err){toast(err.message)}}
  else if(a==='block'){if(!window.confirm('Block this account? Neither of you will see the other\'s messages or offers.'))return;const name=jmName(id);if(await acSend('block',{user:id,blocked:true},'Blocked')){AC.blocked.push({id,name});location.hash='#messages';render()}}
  else if(a==='unblock'){if(await acSend('block',{user:id,blocked:false},'Unblocked')){AC.blocked=AC.blocked.filter(x=>x.id!==id);render()}}
  else if(a==='report'){modal(`<form data-ac-form="report" data-id="${esc(id)}"><div class="blk-h">Report this account<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><div class="form"><label class="full">What happened?<textarea name="reason" required minlength="5" maxlength="500"></textarea></label><div class="ac-err full"></div><div class="full btns"><button class="btn pri" type="submit">Send report and block</button></div></div></form>`,'wide')}
  else if(a==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify({account:acUser(),data:acPrivate()},null,2)],{type:'application/json'}));const l=document.createElement('a');l.href=url;l.download='jogametrics-data.json';l.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}});
window.addEventListener('hashchange',()=>{if(AC.live)acPoll()});
