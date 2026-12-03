/* =====================================================================
   storageAdapter — the only place the new modules read or write data.
   A driver implements: load() -> snapshot | Promise, upsert(collection,row,snapshot),
   remove(collection,id,snapshot), replace(snapshot). Swapping localStorage for a
   REST backend (for example Supabase /rest/v1/<collection>) means writing one
   driver with fetch(); no view code changes.
   Video files go to IndexedDB through storageAdapter.media.
   All seed rows are fictional and carry demo:true.
   ===================================================================== */
const JM_DB_KEY='jm.db.v1';
const localDriver={name:'local',
  load(){try{return JSON.parse(localStorage.getItem(JM_DB_KEY)||'null')}catch(e){return null}},
  replace(s){try{localStorage.setItem(JM_DB_KEY,JSON.stringify(s));return true}catch(e){return false}},
  upsert(c,row,s){return this.replace(s)},
  remove(c,id,s){return this.replace(s)}};
const mediaDriver=(function(){const mem=new Map();let db=null;
  const open=()=>db||(db=new Promise(res=>{try{const r=indexedDB.open('jm.media',1);r.onupgradeneeded=()=>r.result.createObjectStore('v');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}}));
  const run=(mode,fn)=>open().then(d=>d?new Promise(res=>{const tx=d.transaction('v',mode);const q=fn(tx.objectStore('v'));tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>res(null)}):null);
  return{put:(id,blob)=>{mem.set(id,blob);return run('readwrite',s=>s.put(blob,id))},
    get:id=>mem.has(id)?Promise.resolve(mem.get(id)):run('readonly',s=>s.get(id)),
    remove:id=>{mem.delete(id);return run('readwrite',s=>s.delete(id))}}})();

const JM_COLS=['people','accounts','offers','messages','reviews','mlists','injuries','sessions','checks','highlights','analyses','ratings'];
const storageAdapter={driver:localDriver,media:mediaDriver,data:null,
  init(){const apply=s=>{this.data=s&&s.v===1?s:jmSeed();JM_COLS.forEach(c=>{if(!Array.isArray(this.data[c]))this.data[c]=[]});this.data.meta=this.data.meta||{}};
    const r=this.driver.load();
    if(r&&typeof r.then==='function'){apply(null);r.then(s=>{apply(s);render()})}else{apply(r);if(!r){jmMigrate(this.data);this.driver.replace(this.data)}}},
  list(c){return this.data[c].slice()},
  get(c,id){return this.data[c].find(x=>x.id===id)||null},
  put(c,row){const a=this.data[c],i=a.findIndex(x=>x.id===row.id);if(i>=0)a[i]=row;else a.unshift(row);this.saved(this.driver.upsert(c,row,this.data));return row},
  remove(c,id){this.data[c]=this.data[c].filter(x=>x.id!==id);this.saved(this.driver.remove(c,id,this.data))},
  meta(k,def){const v=this.data.meta[k];return v===undefined?def:v},
  setMeta(k,v){this.data.meta[k]=v;this.saved(this.driver.replace(this.data))},
  clearDemo(){JM_COLS.forEach(c=>{this.data[c]=this.data[c].filter(x=>!x.demo||/^me/.test(x.id))});this.data.meta.demoCleared=true;this.saved(this.driver.replace(this.data))},
  reset(){this.data=jmSeed();this.saved(this.driver.replace(this.data))},
  saved(ok){if(ok===false&&typeof toast==='function')toast('Browser storage is full or blocked: this change will not survive a reload')}};
const jmId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- identity and roles ---------- */
const JM_ROLES={player:'Player',scout:'Scout',coach:'Coach'};
const jmRole=()=>JM_ROLES[storageAdapter.meta('role')]?storageAdapter.meta('role'):'player';
const jmMeId=(role=jmRole())=>role==='player'?'me':'me-'+role;
const jmPerson=id=>storageAdapter.get('people',id)||storageAdapter.get('accounts',id);
const jmName=id=>{const p=jmPerson(id);return p&&p.name||'Unknown user'};
const jmRoleOf=id=>{const p=jmPerson(id);return p?p.role||'player':'player'};
const roleBdg=id=>{const r=jmRoleOf(id);return `<span class="role ${r}">${JM_ROLES[r]}</span>`};
const jmOrg=id=>{const p=jmPerson(id);return p?p.org||p.club||'':''};

/* ---------- seed ---------- */
const JM_ATTRS={Technical:['finishing','passing','dribbling','defending'],Tactical:['positioning','decisions','pressing'],Physical:['speed','strength','stamina','agility'],Mental:['composure','leadership','workrate']};
const JM_ATTR_KEYS=Object.values(JM_ATTRS).flat();
function jmAttrs(seed,boost){const r=rnd('attr'+seed),o={};JM_ATTR_KEYS.forEach(k=>o[k]=Math.round(clamp(44+r()*36+((boost||{})[k]||0),20,95)));return o}
const JM_BOOST={ST:{finishing:22,speed:8,defending:-18},Winger:{dribbling:20,speed:18,agility:14,defending:-12},CAM:{passing:18,decisions:12},CM:{passing:14,stamina:14,positioning:8},CDM:{defending:16,positioning:14,pressing:12},CB:{defending:24,strength:16,finishing:-18},FB:{stamina:18,speed:10,defending:10},GK:{composure:18,positioning:14,finishing:-24,dribbling:-16}};
function jmSeed(){
  const now=Date.now(),day=d=>iso(now-d*DAY);
  const P=(id,name,age,pos,pos2,city,country,nat,club,avail,h,w,foot,st,spd,video,extra)=>Object.assign({id,demo:true,role:'player',name,age,sport:'soccer',pos,pos2,city,country,nationality:nat,club,avail,height:h,weight:w,foot,
    stats:{apps:st[0],goals:st[1],assists:st[2],yc:st[3],injDays:st[4]},topSpeed:spd,topSpeedSrc:'self-reported',attrs:jmAttrs(id,JM_BOOST[pos]),
    history:[{club,from:'2025',to:'now',level:'Academy',apps:st[0],goals:st[1]},{club:city+' Youth School',from:'2019',to:'2025',level:'Youth',apps:'',goals:''}],
    bio:'Fictional demo profile for testing the marketplace.',videoScore:video||0,load:st[4]>30?'high':st[4]>12?'elevated':'low',shareHealth:true,views:Math.round(rnd('v'+id)()*60),created:now-(rnd('c'+id)()*40)*DAY},extra||{});
  const people=[
    P('p1','Arman Seitov',19,'ST','Winger','Almaty','Kazakhstan','Kazakh','Almaty Apex Academy','Open to Trials',182,74,'right',[24,17,6,2,4],33.1,78),
    P('p2','Dias Kenes',21,'CM','CDM','Astana','Kazakhstan','Kazakh','Astana Steppe FC','Free Agent',178,72,'left',[28,4,11,5,16],30.4,71),
    P('p3','Nursultan Abay',18,'Winger','ST','Shymkent','Kazakhstan','Kazakh','Shymkent Southern Stars','Open to Trials',174,66,'right',[22,9,12,1,0],34.0,84),
    P('p4','Yerlan Ospan',22,'CB','FB','Oskemen','Kazakhstan','Kazakh','Oskemen Ridge Academy','Free Agent',191,84,'right',[30,3,1,7,44],30.1,0),
    P('p5','Timur Zhak',19,'GK','','Pavlodar','Kazakhstan','Kazakh','Pavlodar River Youth','Open to Trials',193,85,'right',[18,0,0,1,8],27.6,62),
    P('p6','Alikhan Mur',20,'FB','Winger','Karaganda','Kazakhstan','Kazakh','Karaganda Forge FC','Under Contract',177,70,'left',[26,2,9,4,6],32.2,0),
    P('p7','Sanzhar Bek',17,'CAM','CM','Aktobe','Kazakhstan','Kazakh','Aktobe West Academy','Open to Trials',172,63,'both',[20,8,10,0,0],31.0,69),
    P('p8','Jasur Karim',20,'CDM','CB','Tashkent','Uzbekistan','Uzbek','Tashkent Chinor Academy','Free Agent',184,78,'right',[27,2,5,8,10],30.8,0),
    P('p9','Bektur Asan',23,'ST','','Bishkek','Kyrgyzstan','Kyrgyz','Bishkek Summit SC','Free Agent',186,80,'right',[25,13,3,3,22],31.7,58),
    P('p10','Tiago Marinho',18,'Winger','CAM','Porto','Portugal','Portuguese','Porto Marinha Academy','Open to Trials',171,64,'left',[29,11,14,2,0],34.4,88),
    P('p11','Lukas Brandt',21,'CB','CDM','Leipzig','Germany','German','Leipzig Nordpark U23','Under Contract',189,82,'right',[31,2,2,6,3],31.5,0),
    P('p12','Kwame Asare',19,'CM','CAM','Accra','Ghana','Ghanaian','Accra Coastal Stars','Free Agent',180,73,'right',[26,6,8,3,9],32.8,75),
    P('p13','Madina Tole',18,'Outside hitter','Opposite','Shymkent','Kazakhstan','Kazakh','Shymkent Spike Club','Open to Trials',184,70,'right',[22,0,0,0,0],'',0,{sport:'volleyball'}),
    P('p14','Nurlan Berik',23,'Point guard','Shooting guard','Karaganda','Kazakhstan','Kazakh','Karaganda Forge Basket','Free Agent',188,82,'right',[26,312,141,9,12],'',0,{sport:'basketball'})];
  const me=P('me','Your Player Profile',19,'CM','CAM','Almaty','Kazakhstan','','My Academy','Open to Trials',178,72,'right',[18,5,7,2,10],'',0,{demo:true,bio:'Edit this template to create your own profile.',views:3,shareHealth:false,load:''});
  people.unshift(me);
  const A=(id,name,role,org,city,bio)=>({id,demo:!/^me/.test(id),role,name,org,city,bio});
  const accounts=[A('me-scout','You (scout)','scout','Your scouting desk','Almaty',''),A('me-coach','You (coach)','coach','Your team','Almaty',''),
    A('a1','Gulnara Saken','scout','Steppe Talent Network (demo)','Astana','Youth scout, midfielders and wingers.'),A('a2','Marat Dzhun','coach','Almaty Apex Academy','Almaty','U21 head coach.'),
    A('a3','Rui Valente','scout','Atlantic Pathways (demo)','Porto','European trial placements.'),A('a4','Sabine Koch','coach','Leipzig Nordpark U23','Leipzig','Development coach.'),
    A('a5','Yaw Mensima','scout','Gulf of Guinea Scouting (demo)','Accra','West African academies.'),A('a6','Olzhas Temir','coach','Oskemen Ridge Academy','Oskemen','Academy director.')];
  const O=(id,from,to,club,type,role,start,dur,loc,terms,note,status,ago)=>({id,demo:true,from,to,club,type,role,start,duration:dur,location:loc,terms,note,status,ts:now-ago*DAY});
  const offers=[O('o1','a2','me','Almaty Apex Academy','Trial Invite','Central midfielder',day(-12),'1 week','Almaty','Accommodation and meals covered','We watched your last two matches.','Pending',1),
    O('o2','a1','me','Astana Steppe FC','Academy Spot','Attacking midfielder',day(-30),'1 season','Astana','Stipend and schooling support','Come for a talk first.','Pending',3),
    O('o3','a3','me','Porto Marinha Academy','Trial Invite','Midfielder',day(-45),'10 days','Porto','Travel not included','','Declined',9),
    O('o4','me-scout','p3','Your scouting desk','Trial Invite','Winger',day(-20),'1 week','Almaty','Travel covered','Guardian welcome to attend.','Pending',2),
    O('o5','me-scout','p12','Your scouting desk','Semi-Pro Contract','Central midfielder',day(-60),'6 months','Almaty','Monthly stipend','','Accepted',6)];
  const M=(from,to,text,h,card)=>({id:jmId('m'),demo:true,thread:[from,to].sort().join('~'),from,to,text,card:card||null,ts:now-h*3600e3});
  const messages=[M('a2','me','Salem! I coach the U21s here. Would a one-week trial work for you?',30),M('a2','me','The formal invite is attached.',29,{type:'offer',ref:'o1'}),M('me','a2','Thank you, coach. What should I bring?',27),
    M('a1','me','Your passing range stood out. Can you share your profile?',70),M('me','a1','Of course, here it is.',68,{type:'cv',ref:'me'}),
    M('me-scout','p12','Hello Kwame, we have a six-month offer for you.',140),M('p12','me-scout','Received. I accept and will confirm travel dates.',130)];
  const injuries=[{id:'i1',demo:true,owner:'me',zone:'hamstring',date:day(120),severity:'Moderate',status:'Recovered',notes:'Sprinting in training'},{id:'i2',demo:true,owner:'me',zone:'ankle',date:day(9),severity:'Minor',status:'Recovering',notes:'Rolled it on a poor pitch'}];
  const sessions=[];[[24,[300,5]],[17,[310,6]],[10,[330,6]],[3,[360,6]]].forEach(([ago,[min,rpe]],i)=>[0,2].forEach((o,k)=>sessions.push({id:'s'+i+k,demo:true,owner:'me',date:day(ago-o+1),type:k?'Match':'Training',minutes:k?90:min-90,rpe})));
  const fin=(typeof MATCHES!=='undefined'?MATCHES:[]).filter(m=>m.src==='fx'&&m.st==='ft').sort((a,b)=>b.ko-a.ko).slice(0,4);
  const txt=['Brave pressing from the first minute and it paid off.','The low block was disciplined, but the transitions were wasteful.','A tactical masterclass in the second half.','Pure chaos. Neither midfield could slow it down.'];
  const tg=[['HighPress'],['LowBlock'],['TacticalMasterclass'],['Chaotic']];
  const reviews=[];fin.forEach((m,i)=>[['a1',4.5],['a4',3.5]].forEach(([by,r],k)=>reviews.push({id:'r'+i+k,demo:true,key:m.id,by,rating:k?r-(i%2)*.5:r,tags:tg[(i+k)%4],motm:'',text:txt[(i+k)%4],spoiler:false,up:[],replies:k?[]:[{id:'rp'+i,by:'a2',text:'Agreed, the midfield battle decided it.',ts:now-5*3600e3}],ts:now-(i+k+1)*7*3600e3})));
  const analyses=people.filter(p=>p.videoScore).map(p=>({id:'v-'+p.id,demo:true,owner:p.id,source:'demo',score:p.videoScore,ts:p.created,metrics:null}));
  const mlists=[{id:'l1',demo:true,by:'a1',title:'Pressing worth studying',items:fin.slice(0,3).map(m=>({key:m.id,title:`${m.h} ${m.hs}–${m.as} ${m.a}`,href:lk('match',m.id)}))}];
  return{v:1,meta:{role:'player'},ratings:[],people,accounts,offers,messages,reviews,mlists,injuries,sessions,checks:[],highlights:[{id:'h1',demo:true,owner:'p1',title:'Finishing compilation (demo entry, no video)',tag:'#Finishing',url:'',mediaId:'',ts:now-5*DAY}],analyses}}
/* carry over data saved by the previous scouting version */
function jmMigrate(db){try{const s=JSON.parse(localStorage.getItem('jm.scout.v1')||'null');if(s&&s.me&&s.me.name){const o=s.me,me=db.people.find(p=>p.id==='me');
    Object.assign(me,{demo:false,name:o.name,age:o.age||me.age,sport:o.sport||me.sport,pos:o.pos||me.pos,pos2:o.pos2||'',city:o.city||'',country:o.country||'',height:o.height||'',weight:o.weight||'',foot:o.foot||'right',bio:o.bio||'',stats:{apps:o.apps||0,goals:o.goals||0,assists:o.assists||0,yc:o.yc||0,injDays:o.injDays||0}})}
  const w=JSON.parse(localStorage.getItem('jm.load.v1')||'null');if(w){(w.weeks||[]).forEach((x,i)=>db.sessions.unshift({id:'old'+i,owner:'me',date:x.w,type:'Training',minutes:+x.min||0,rpe:+x.rpe||1}))}}catch(e){}}
storageAdapter.init();
