/* =====================================================================
   "Rate & Review This Match" on every match page, and direct messages
   (#messages, #messages/:userId) with role badges and rich cards.
   Demo scope: other people are fictional and nothing is delivered anywhere.
   ===================================================================== */
const RV_TAGS=['HighPress','LowBlock','TacticalMasterclass','Chaotic','Comeback','KeeperShow'];
const RV={open:{},reply:'',shown:{}};
const MSG={draft:null};

/* ---------- match reviews ---------- */
const rvList=key=>storageAdapter.list('reviews').filter(r=>r.key===key).sort((a,b)=>b.up.length-a.up.length||b.ts-a.ts);
const rvStars=v=>`<span class="rv-stars" title="${v} out of 5"><span style="width:${v/5*100}%">★★★★★</span>★★★★★</span>`;
function rvPanel(info){const me=jmMeId(),list=rvList(info.key),mine=list.find(r=>r.by===me);const lists=storageAdapter.list('mlists');
  const av=list.length?avg(list,r=>r.rating):0;
  return `<section class="card pad rv" id="rvpanel"><div class="blk-h">Rate &amp; Review This Match <span>${list.length?`${rvStars(Math.round(av*2)/2)} ${av.toFixed(1)} from ${list.length}`:'Be the first to review'}</span></div>
  <form data-rv-form="review" data-key="${esc(info.key)}" data-title="${esc(info.title)}" data-sport="${esc(info.sport)}" data-mid="${esc(info.mid||'')}"><div class="form">
    <label class="full">Your rating: <output>${mine?mine.rating:4}</output> stars<input type="range" name="rating" min="0.5" max="5" step="0.5" value="${mine?mine.rating:4}" data-rvrange></label>
    <div class="full chips">${RV_TAGS.map(t=>`<label class="chip tg"><input type="checkbox" name="tag" value="${t}" ${mine&&mine.tags.includes(t)?'checked':''}> #${t}</label>`).join('')}</div>
    <label>Man of the Match<input name="motm" list="rvplayers" maxlength="60" value="${esc(mine?mine.motm:'')}" placeholder="Pick or type a player"><datalist id="rvplayers">${(info.players||[]).map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
    <label class="chk"><input type="checkbox" name="spoiler" ${mine&&mine.spoiler?'checked':''}> Contains spoilers</label>
    <label class="full">Your opinion<textarea name="text" required maxlength="800" placeholder="What decided this match?">${esc(mine?mine.text:'')}</textarea></label>
    <div class="full btns"><button class="btn pri" type="submit">${mine?'Update review':'Publish review'}</button><a class="btn" href="#profile" style="text-decoration:none">My match diary</a></div></div></form>
  <form data-rv-form="list" data-key="${esc(info.key)}" data-title="${esc(info.title)}" data-href="${esc(location.hash)}" data-mid="${esc(info.mid||'')}" class="sc-filters" style="padding:10px 0"><label>Add to a public list <select name="list"><option value="">New list…</option>${lists.map(l=>`<option value="${esc(l.id)}">${esc(l.title)} (${l.items.length}${l.items.some(i=>i.key===info.key)?', added':''})</option>`).join('')}</select></label><label>New list name <input name="title" maxlength="60"></label><button class="btn sm" type="submit">Add match</button></form>
  ${list.map(r=>`<article class="rv-item"><div class="rv-h">${scFace(jmPerson(r.by)||{name:'?'},34)}<div><b>${esc(jmName(r.by))}</b> ${roleBdg(r.by)} ${r.demo?DEMO:''}<div>${rvStars(r.rating)} ${r.tags.map(t=>`<span class="chip">#${esc(t)}</span>`).join(' ')}</div></div><span class="faint" style="margin-left:auto;font-size:11px">${esc(rel(r.ts))}</span></div>
    <p>${r.spoiler&&!RV.shown[r.id]&&r.by!==me?`<button class="btn sm" data-rv="show" data-id="${esc(r.id)}">Show spoiler review</button>`:esc(r.text)}</p>${r.motm?`<div class="faint" style="font-size:12px">Man of the Match: <b>${esc(r.motm)}</b></div>`:''}
    <div class="btns"><button class="btn sm${r.up.includes(me)?' pri':''}" data-rv="up" data-id="${esc(r.id)}">▲ Upvote ${r.up.length}</button><button class="btn sm" data-rv="reply" data-id="${esc(r.id)}">Reply (${(r.replies||[]).length})</button>${r.by===me?`<button class="btn sm" data-rv="del" data-id="${esc(r.id)}">Delete</button>`:''}</div>
    ${(r.replies||[]).map(x=>`<div class="rv-reply"><b>${esc(jmName(x.by))}</b> ${roleBdg(x.by)} ${esc(x.text)}</div>`).join('')}
    ${RV.reply===r.id?`<form data-rv-form="reply" data-id="${esc(r.id)}" class="sc-filters" style="padding:6px 0"><input name="text" required maxlength="300" placeholder="Write a reply" style="max-width:420px;flex:1"><button class="btn sm pri" type="submit">Post</button></form>`:''}</article>`).join('')}</section>`}
const rvJump=`<div class="rv-jump"><button class="btn pri" data-rv="jump">★ Rate &amp; Review This Match</button></div>`;
const _rvMatch=vMatch;
vMatch=function(id){const h=_rvMatch(id);const m=findMatch(id);if(!m||(m.st==='ns'&&!isLive(m)))return h;
  const players=m.sport==='soccer'?uniq([...plTeamPlayers(m.h).slice(0,14),...plTeamPlayers(m.a).slice(0,14)].map(p=>p.n)):(typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.filter(p=>p.sport===m.sport&&(p.team===m.h||p.team===m.a)).map(p=>p.n):[]);
  return rvJump+h+rvPanel({key:m.id,mid:m.id,title:mTitle(m),sport:m.sport,players})};
const _rvDMatch=vDMatch;
vDMatch=function(p){const h=_rvDMatch(p);const [sport,league,id,view]=dhParts(p);const lg=dhLeague(sport,league);if(!lg||lg.src!=='espn'||!DH_ID.test(id||''))return h;
  const body=dhAsync([['summary',{sport,league,id}]],d=>{if(dhBad(d))return'';const T=tcTeams(d);if(T.state==='pre')return'<div class="card pad rv"><div class="faint">Reviews open at kick-off.</div></div>';
    const players=uniq([...(d.rosters||[]).flatMap(r=>(r.roster||[]).map(x=>(x.athlete||{}).displayName)),...(((d.boxscore||{}).players)||[]).flatMap(t=>(t.statistics||[]).flatMap(s=>(s.athletes||[]).map(a=>(a.athlete||{}).displayName)))].filter(Boolean));
    return rvPanel({key:'espn:'+league+':'+id,title:`${T.H.name} ${T.H.score}–${T.A.score} ${T.A.name}`,sport,players})},dhSkel(2));
  return `<div class="dh" style="padding-bottom:0">${rvJump}</div>`+h+`<div class="dh">${body}</div>`};
/* public match lists also appear in Ratings -> Lists */
const _rvRatingsLists=ratingsLists;
ratingsLists=function(){const l=storageAdapter.list('mlists');return (l.length?`<div class="cgrid" style="margin-bottom:12px">${l.map(x=>`<div class="card pad"><div class="blk-h">${esc(x.title)} <span>${x.items.length} matches</span></div><div class="faint" style="font-size:12px">by ${esc(jmName(x.by))} ${roleBdg(x.by)} ${x.demo?DEMO:''}</div>${x.items.slice(0,8).map(i=>`<a class="rk-row" style="grid-template-columns:1fr" href="${/^#/.test(i.href)?esc(i.href):'#ratings'}"><span>${esc(i.title)}</span></a>`).join('')}${x.by===jmMeId()?`<button class="btn sm" data-rv="dellist" data-id="${esc(x.id)}">Delete list</button>`:''}</div>`).join('')}</div>`:'')+_rvRatingsLists()};
function rvSyncDiary(f,r){const mid=f.dataset.mid;const entry={id:'rv-'+r.key+'-'+r.by,mid:mid||'',title:f.dataset.title,sport:f.dataset.sport,date:iso(Date.now()),rating:r.rating,liked:r.rating>=4.5,how:'replay',tags:r.tags,spoiler:r.spoiler,mvp:r.motm,review:r.text};
  const i=diary.findIndex(x=>x.id===entry.id);if(i>=0)diary[i]=entry;else diary.unshift(entry);saveDiary()}

/* ---------- messages ---------- */
const msgThread=(a,b)=>[a,b].sort().join('~');
const msgList=other=>{const t=msgThread(jmMeId(),other);return storageAdapter.list('messages').filter(m=>m.thread===t).sort((a,b)=>a.ts-b.ts)};
function msgThreads(){const me=jmMeId(),by={};storageAdapter.list('messages').forEach(m=>{if(m.from!==me&&m.to!==me)return;const o=m.from===me?m.to:m.from;if(!by[o]||by[o].ts<m.ts)by[o]=m});return Object.entries(by).sort((a,b)=>b[1].ts-a[1].ts)}
function msgOpen(other,card){if(!jmPerson(other)||other===jmMeId()){toast('Pick someone else to message');return}MSG.draft=card?{to:other,card}:null;const h=lk('messages',other);if(location.hash===h)render();else location.hash=h}
const msgCardLabel=c=>c.type==='cv'?'Player CV card':c.type==='offer'?'Club offer card':'Match tactics card';
function msgCard(c){
  if(c.type==='cv'){const p=scById(c.ref);return p?`<div class="msg-card"><div class="msg-k">Player CV</div><a class="sc-who" href="#cv/p/${esc(p.id)}">${scFace(p,42)}<span><b>${esc(p.name)}</b><span class="faint">${esc(p.pos)} · ${esc(p.age)} yrs · ${esc(p.city)}</span></span></a><div class="chips">${scVBdg(p.id)}<span class="chip">${esc(p.avail)}</span></div></div>`:'<div class="msg-card faint">This profile is no longer available.</div>'}
  if(c.type==='offer'){const o=storageAdapter.get('offers',c.ref);return o?`<div class="msg-card"><div class="msg-k">Club offer</div>${ofCardHtml(o,true)}</div>`:'<div class="msg-card faint">This offer was removed.</div>'}
  if(c.type==='tactics'){const [league,id]=String(c.ref).split('/');if(!dhLeague('soccer',league)||!DH_ID.test(id||''))return'';return `<div class="msg-card"><div class="msg-k">Match tactics</div><b>${esc(c.title||'Match analysis')}</b><a class="btn sm" style="text-decoration:none" href="${lk('dmatch','soccer',league,id,'tactics')}">Open Tactics Analysis</a></div>`}
  return''}
function msgAttachOptions(other){const me=jmMeId();const out=[];
  [me,other].forEach(id=>{const p=scById(id);if(p)out.push([`cv|${p.id}`,'CV: '+p.name])});
  if(!scById(me)&&!scById(other))scListed().slice(0,8).forEach(p=>out.push([`cv|${p.id}`,'CV: '+p.name]));
  storageAdapter.list('offers').filter(o=>(o.from===me&&o.to===other)||(o.to===me&&o.from===other)).forEach(o=>out.push([`offer|${o.id}`,`Offer: ${o.type} · ${o.club}`]));
  Object.entries(TP.ai).forEach(([ck])=>out.push([`tactics|${ck}`,'Tactics: match '+ck]));
  if(MSG.recent)out.push([`tactics|${MSG.recent.ref}`,'Tactics: '+MSG.recent.title]);
  return out}
function vMessages(path){const other=dhParts(path)[0];const me=jmMeId();const threads=msgThreads();const o=other&&jmPerson(other)&&other!==me?jmPerson(other):null;
  const people=[...storageAdapter.list('accounts'),...scListed()].filter(p=>p.id!==me&&p.name);
  const draft=o&&MSG.draft&&MSG.draft.to===other?MSG.draft.card:null;
  const minor=o&&scById(other)&&+scById(other).age<18&&jmRole()!=='player';
  return scPage('messages','Messages',acUser()?'Messages to real accounts are delivered. Seeded demo people never reply on their own.':'Demo: messages are stored in this browser and are not delivered to anyone. <a href="#signin">Sign in</a> for real chat.',
  `<div class="msg${o?' open':''}"><aside class="card msg-list"><div class="pad" style="padding:10px"><select data-msgnew aria-label="Start a new conversation"><option value="">New conversation…</option>${people.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${JM_ROLES[p.role||'player']}</option>`).join('')}</select></div>
    ${threads.map(([id,last])=>{const p=jmPerson(id);return `<a class="msg-row${id===other?' on':''}" href="${lk('messages',id)}">${scFace(p||{name:'?'},38)}<span><b>${esc(jmName(id))}</b> ${roleBdg(id)}<span class="faint">${esc(cut(last.text||msgCardLabel(last.card||{}),44))}</span></span></a>`}).join('')||'<div class="empty">No conversations for this role yet.</div>'}</aside>
  <section class="card msg-main">${o?`<header class="msg-head"><a class="btn sm msg-back" href="#messages" style="text-decoration:none">‹</a>${scFace(o,38)}<div><b>${esc(o.name)}</b> ${roleBdg(other)}<div class="faint" style="font-size:12px">${esc(jmOrg(other))}${o.demo?' · fictional demo account':o.real?' · real account, identity not verified':''}</div></div>${o.real&&o.username?`<a class="btn sm" href="#u/${esc(o.username)}" style="text-decoration:none">Profile</a>`:''}${acIsReal(other)?`<button class="btn sm" data-ac="report" data-id="${esc(other)}">Report</button><button class="btn sm" data-ac="block" data-id="${esc(other)}">Block</button>`:''}${scById(other)?`<a class="btn sm" style="margin-left:auto;text-decoration:none" href="#cv/p/${esc(other)}">View CV</a>`:''}</header>
    ${minor?'<div class="note">This player is under 18. In a real service a parent or guardian would have to approve and see this conversation.</div>':''}
    <div class="msg-body" id="msgbody">${msgList(other).map(m=>`<div class="msg-b${m.from===me?' me':''}">${m.text?`<p>${esc(m.text)}</p>`:''}${m.card?msgCard(m.card):''}<span class="faint">${esc(fmtDT(m.ts))}${m.demo?' · demo':''}${m.sim?' · simulated reply':''}</span></div>`).join('')||'<div class="empty">Say hello.</div>'}</div>
    <form class="msg-form" data-msg-form data-to="${esc(other)}">${draft?`<div class="msg-draft">Attached: <b>${esc(msgCardLabel(draft))}</b><button type="button" class="btn sm" data-msgdrop>Remove</button></div>${msgCard(draft)}`:`<select name="attach" aria-label="Attach a card"><option value="">Attach a card…</option>${msgAttachOptions(other).map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select>`}
      <div class="msg-send"><input name="text" maxlength="600" placeholder="Write a message" autocomplete="off"><button class="btn pri" type="submit">Send</button></div>
      ${acIsReal(other)?'':`<button type="button" class="btn sm" data-msgsim="${esc(other)}">Simulate a reply (demo)</button>`}</form>`:'<div class="empty" style="padding:60px 20px">Choose a conversation, or start a new one.</div>'}</section></div>`)}
function msgAfter(){const b=document.getElementById('msgbody');if(b)b.scrollTop=b.scrollHeight}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  const mb=t.closest('[data-msg]');if(mb){msgOpen(mb.dataset.msg);return}
  const card=t.closest('[data-msgcard]');if(card){MSG.recent={ref:card.dataset.ref,title:card.dataset.title};
    modal(`<div class="blk-h">Share with<button type="button" class="icon-btn" data-sh="close" aria-label="Close">✕</button></div><div class="chips">${[...storageAdapter.list('accounts'),...scListed()].filter(p=>p.id!==jmMeId()&&p.name).slice(0,16).map(p=>`<button class="chip" data-msgto="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>`,'wide');return}
  const to=t.closest('[data-msgto]');if(to&&MSG.recent){closeModal();msgOpen(to.dataset.msgto,{type:'tactics',ref:MSG.recent.ref,title:MSG.recent.title});return}
  if(t.closest('[data-msgdrop]')){MSG.draft=null;render();return}
  const sim=t.closest('[data-msgsim]');if(sim){const o=sim.dataset.msgsim,me=jmMeId();const lines=['Thanks, I will get back to you tomorrow.','Sounds good. Can you share more details?','Received. Let me check the schedule.'];
    storageAdapter.put('messages',{id:jmId('m'),thread:msgThread(me,o),from:o,to:me,text:lines[msgList(o).length%lines.length],card:null,sim:true,ts:Date.now()});render();return}
  const b=t.closest('[data-rv]');if(!b)return;const a=b.dataset.rv,r=b.dataset.id&&storageAdapter.get('reviews',b.dataset.id),me=jmMeId();
  if(a==='jump'){const p=document.getElementById('rvpanel');if(p)p.scrollIntoView({behavior:'smooth',block:'start'});else toast('Reviews open once the match has started')}
  else if(a==='up'&&r){r.up=r.up.includes(me)?r.up.filter(x=>x!==me):[...r.up,me];storageAdapter.put('reviews',r);render()}
  else if(a==='reply'&&r){RV.reply=RV.reply===r.id?'':r.id;render()}
  else if(a==='show'){RV.shown[b.dataset.id]=true;render()}
  else if(a==='del'&&r){storageAdapter.remove('reviews',r.id);const i=diary.findIndex(x=>x.id==='rv-'+r.key+'-'+r.by);if(i>=0){diary.splice(i,1);saveDiary()}render()}
  else if(a==='dellist'){storageAdapter.remove('mlists',b.dataset.id);render()}});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.matches&&t.matches('[data-msgnew]')&&t.value)msgOpen(t.value)});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.matches&&t.matches('[data-rvrange]'))t.parentNode.querySelector('output').textContent=t.value});
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-rv-form],[data-msg-form]');if(!f)return;e.preventDefault();const fd=new FormData(f),d=Object.fromEntries(fd),me=jmMeId();
  if(f.hasAttribute('data-msg-form')){const to=f.dataset.to;let card=MSG.draft&&MSG.draft.to===to?MSG.draft.card:null;
    if(!card&&d.attach){const [type,ref]=d.attach.split('|');card={type,ref,title:type==='tactics'&&MSG.recent?MSG.recent.title:''}}
    const text=scStr(d.text,600);if(!text&&!card){toast('Write a message or attach a card');return}
    if(acIsReal(to)){acSend('message',{to,text,card},'Sent').then(ok=>{if(ok){MSG.draft=null;render()}});return}
    storageAdapter.put('messages',{id:jmId('m'),thread:msgThread(me,to),from:me,to,text,card,ts:Date.now()});MSG.draft=null;render();return}
  const kind=f.dataset.rvForm;
  if(kind==='review'){const key=f.dataset.key;const old=rvList(key).find(r=>r.by===me);const rating=clamp(Math.round(+d.rating*2)/2,.5,5);
    const r={id:old?old.id:jmId('r'),key,by:me,rating,tags:fd.getAll('tag').filter(t=>RV_TAGS.includes(t)),motm:scStr(d.motm,60),text:scStr(d.text,800),spoiler:!!d.spoiler,up:old?old.up:[],replies:old?old.replies:[],ts:Date.now()};
    if(!r.text)return;storageAdapter.put('reviews',r);rvSyncDiary(f,r);render();toast('Review published and saved to your Match Diary')}
  else if(kind==='reply'){const r=storageAdapter.get('reviews',f.dataset.id);const text=scStr(d.text,300);if(r&&text){r.replies=[...(r.replies||[]),{id:jmId('rp'),by:me,text,ts:Date.now()}];storageAdapter.put('reviews',r);RV.reply='';render()}}
  else if(kind==='list'){let l=d.list&&storageAdapter.get('mlists',d.list);if(!l){const title=scStr(d.title,60);if(!title){toast('Name the new list');return}l={id:jmId('l'),by:me,title,items:[]}}
    if(l.items.some(i=>i.key===f.dataset.key)){toast('Already in that list');return}l.items.push({key:f.dataset.key,title:f.dataset.title,href:f.dataset.href});l.demo=false;storageAdapter.put('mlists',l);render();toast('Added to '+l.title)}});
