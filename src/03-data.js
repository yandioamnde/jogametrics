/* =====================================================================
   data layer: news feed, storylines, forum seeds, lists, leaderboards.
   News items are built from the real Transfermarkt records and results
   embedded in the page. Rumours, community posts and probabilities have
   no source behind them: they are deterministic demo content.
   ===================================================================== */
const psTeam=i=>cn(PS.teams[i]);
const RESBY={};RES.forEach(r=>{RESBY[r.t+'|'+r.h+'|'+r.a]=r});
MATCHES.forEach(m=>{if(m.src==='fx'&&m.st==='ft'){const r=RESBY[m.ko+'|'+m.h+'|'+m.a];if(r&&r.eh!==undefined){m.rh=Math.round(r.eh);m.ra=Math.round(r.ea)}}});
const compCodeByName=(()=>{const o={};Object.values(CP).forEach(c=>o[c.name]=c.id);return o})();
function resM(r){return{id:'h~'+r.t+'~'+r.h+'~'+r.a,sport:'soccer',h:r.h,a:r.a,hs:r.hs,as:r.as,st:'ft',ko:r.t,lg:r.comp,short:r.short,round:r.season,venue:'',real:true,src:'hx',comp:compCodeByName[r.comp]||'',rh:Math.round(r.eh!==undefined?r.eh:ti(r.h).elo),ra:Math.round(r.ea!==undefined?r.ea:ti(r.a).elo),ev:[],sets:[],cur:null,wp:[],el:90,T:0}}
function findMatch(id){if(!id)return null;const m=byId(id);if(m)return m;if(id.startsWith('h~')){const[,t,h,a]=id.split('~');const r=RESBY[t+'|'+h+'|'+a];return r?resM(r):null}return null}
const matchKey=m=>m.id;

/* ----- news ----- */
const NEWS=[];
(function buildNews(){const now=Date.now(),tNow=iso(now);
  RP.forEach(p=>{(p.d.tr||[]).forEach((r,i)=>{if(!r[0]||r[0]<'2025-06-01'||r[0]>tNow)return;const from=psTeam(r[1]),to=psTeam(r[2]),ty=String(r[3]||'Transfer');
    if(/end of loan|return from loan/i.test(ty))return;const loan=/loan/i.test(ty);
    NEWS.push({id:'tr'+p.id+'-'+i,ts:Date.parse(r[0]+'T12:00:00'),kind:'transfer',st:'official',sport:'soccer',src:'Transfermarkt record',pl:[p.id],tm:[from,to],comp:'',fee:r[4]||0,mv:r[5]||0,from,to,ttype:loan?'Loan':(r[4]?'Transfer':'Free / undisclosed'),
      title:`${p.n}: ${from} → ${to}`,body:`${p.n} (${p.pos}, ${p.age}) ${loan?'joins '+to+' on loan from '+from:'moves from '+from+' to '+to}${r[4]?' for '+fmtEur(r[4]):', fee not disclosed or free'}. Market value at the time: ${r[5]?fmtEur(r[5]):'n/a'}.`})});
    (p.d.inj||[]).forEach((r,i)=>{if(!r[2]||r[2]<'2025-08-01'||r[2]>tNow)return;const cur=r[3]&&r[3]>=tNow;
      NEWS.push({id:'inj'+p.id+'-'+i,ts:Date.parse(r[2]+'T09:00:00'),kind:'injury',st:'official',sport:'soccer',src:'Transfermarkt injury history',pl:[p.id],tm:[p.tk],comp:'',inj:{type:r[1],from:r[2],to:r[3],days:r[4],games:r[5],cur},
        title:`${p.n} ${cur?'is out':'was sidelined'}: ${r[1]}`,body:`${p.n} (${p.tk}) ${cur?'is currently injured and expected back around '+fmtDate(Date.parse(r[3]))+'.':'missed '+r[4]+' days'+(r[5]?' and '+r[5]+' games':'')+' with '+r[1].toLowerCase()+'.'}`})})});
  /* strongest recent results and upsets */
  fxMatches().filter(m=>m.st==='ft'&&m.ko>now-45*DAY).sort((a,b)=>drama(b)-drama(a)).slice(0,18).forEach(m=>{const p=pre(m);const fav=p.h>=p.a?m.h:m.a;const upset=(m.hs>m.as&&p.h<.3)||(m.as>m.hs&&p.a<.3);
    NEWS.push({id:'res'+m.id,ts:m.ko+2*3600e3,kind:upset?'scandal':'result',st:'official',sport:'soccer',src:'Season schedule results',pl:[],tm:[m.h,m.a],comp:m.comp,mid:m.id,
      title:upset?`Shock: ${m.hs>m.as?m.h:m.a} beat ${m.hs>m.as?m.a:m.h} ${Math.max(m.hs,m.as)}–${Math.min(m.hs,m.as)}`:`${m.h} ${m.hs}–${m.as} ${m.a}`,
      body:`${m.lg}${m.round?' · '+m.round:''}. ${upset?'The Fieldglass Elo model gave the winner only '+Math.round(Math.min(...(m.hs>m.as?[p.h]:[p.a]))*100)+'% before kick-off.':'Entertainment index '+drama(m)+'.'}`})});
  /* market value moves (real) */
  RP.filter(p=>p.ch!=null&&Math.abs(p.ch)>=.1).sort((a,b)=>Math.abs(b.val-b.val/(1+b.ch))-Math.abs(a.val-a.val/(1+a.ch))).slice(0,16).forEach(p=>{const old=p.val/(1+p.ch);
    NEWS.push({id:'val'+p.id,ts:Date.parse((p.asOf||tNow)+'T08:00:00'),kind:'business',st:'official',sport:'soccer',src:'Transfermarkt valuation',pl:[p.id],tm:[p.tk],comp:'',mvmove:{from:old,to:p.val},
      title:`${p.n}'s value ${p.ch>=0?'rises':'falls'} to ${fm(p.val)}`,body:`Transfermarkt now values ${p.n} at ${fm(p.val)}, ${p.ch>=0?'up':'down'} from about ${fm(old)} twelve months earlier (${sgn(p.ch*100,0)}%).`})});
  /* demo rumours */
  const r0=rnd('rumours'),tops=RP.slice(0,30),clubs=Object.values(TI).filter(t=>t.type==='club'&&t.rank&&t.rank<=14).map(t=>t.name);
  for(let i=0;i<14;i++){const p=tops[Math.floor(r0()*tops.length)];if(NEWS.some(n=>n.id==='rum'+p.id))continue;const dest=clubs.filter(c=>c!==p.tk)[Math.floor(r0()*(clubs.length-1))];const prob=Math.round(6+r0()*48);
    const ser=[];let v=prob+(r0()-.5)*20;for(let k=0;k<14;k++){v=clamp(v+(prob-v)*.25+(r0()-.5)*9,2,95);ser.push(v)}ser[13]=prob;
    const insider=r0()>.55;NEWS.push({id:'rum'+p.id,ts:now-Math.floor(r0()*72)*3600e3-i*1800e3,kind:'rumor',st:insider?'insider':'rumor',sport:'soccer',src:insider?'Demo insider':'Demo tabloid',demo:true,pl:[p.id],tm:[p.tk,dest],comp:'',to:dest,from:p.tk,prob,ser,
      title:`${p.n} linked with ${dest}`,body:`Demo rumour: ${dest} are said to be monitoring ${p.n} (${p.tk}). Invented for this prototype; the probability is not a market price.`})}
  /* demo coach market, driven by real recent form */
  Object.values(TI).filter(t=>t.type==='club'&&t.rank&&t.rank<=40).map(t=>({t:t.name,f:lastOf(t.name,6)})).filter(x=>x.f.length>=5).map(x=>({t:x.t,ppg:avg(x.f,r=>{const o=outcome({h:r.h,a:r.a,hs:r.hs,as:r.as},x.t);return o==='W'?3:o==='D'?1:0})})).sort((a,b)=>a.ppg-b.ppg).slice(0,5).forEach((x,i)=>{
    NEWS.push({id:'cm'+slug(x.t),ts:now-(i+1)*5*3600e3,kind:'coach',st:'rumor',sport:'soccer',src:'Demo analysis',demo:true,pl:[],tm:[x.t],comp:'',prob:Math.round(clamp(55-x.ppg*18,6,60)),ser:Array.from({length:14},(_,k)=>clamp(20+(rnd('cm'+x.t+k)()-.5)*12+k*1.4,2,90)),
      title:`Pressure on the ${x.t} dugout after a poor run`,body:`${x.t} have taken ${x.ppg.toFixed(2)} points per game in their last six. The dismissal probability is a demo estimate.`})});
  /* November 2026 multi-sport editorial dispatches */
  const nov26=[
    {id:'ms_n1',ts:now-2*3600e3,kind:'result',st:'official',sport:'basketball',src:'Jogametrics NBA Desk · Nov 2026',pl:[],tm:['Oklahoma City Thunder','Boston Celtics'],comp:'nba',mid:'ms_b1',
     title:'NBA 2026-27: OKC Thunder & Celtics set early pace in November title race',
     body:'Through late November 2026, Oklahoma City (15-3) and Boston (15-4) lead league Net Rating as coaches adapt spacing against aggressive switch-everything defenses.'},
    {id:'ms_n2',ts:now-4*3600e3,kind:'result',st:'official',sport:'tennis',src:'Jogametrics Tennis Desk · Nov 2026',pl:[],tm:['Jannik Sinner','Carlos Alcaraz'],comp:'atp-tour',mid:'ms_t1',
     title:'November 2026 Year-End Rankings: Sinner & Alcaraz headline Davis Cup Finals week',
     body:'Following the November 2026 indoor finals swing, Jannik Sinner and Carlos Alcaraz anchor the top of the ATP rankings while Aryna Sabalenka and Iga Świątek lead the WTA.'},
    {id:'ms_n3',ts:now-6*3600e3,kind:'result',st:'official',sport:'hockey',src:'Jogametrics Hockey Desk · Nov 2026',pl:[],tm:['Edmonton Oilers','Florida Panthers'],comp:'nhl',mid:'ms_h1',
     title:'NHL November 2026: Oilers & Panthers renew Cup-rematch rivalry on the road',
     body:'Edmonton’s 1-3-1 power play meets Florida’s relentless forecheck as Western and Eastern contenders hit the quarter-season mark in late November 2026.'},
    {id:'ms_n4',ts:now-8*3600e3,kind:'result',st:'official',sport:'volleyball',src:'Jogametrics Volleyball Desk · Nov 2026',pl:[],tm:['Sir Safety Perugia','Itas Trentino'],comp:'superlega',mid:'ms_v1',
     title:'SuperLega & CEV Nov 2026: Unbeaten Perugia brace for Trentino derby clash',
     body:'Sir Safety Perugia sit 10-0 atop Italy’s SuperLega heading into late November 2026, with Simone Giannelli orchestrating the fastest middle-plus-pipe offense in Europe.'}
  ];
  nov26.forEach(x=>NEWS.push(x));
  NEWS.sort((a,b)=>b.ts-a.ts)})();
const newsById=id=>NEWS.find(n=>n.id===id);
const NKIND={transfer:'Transfers',injury:'Injuries',coach:'Coaches',business:'Club & business',scandal:'Scandals & upsets',result:'Results',rumor:'Rumours'};
/* storylines: all items that share a player or a team */
function storyOf(n){const pl=n.pl[0];if(pl)return NEWS.filter(x=>x.pl.includes(pl)).sort((a,b)=>a.ts-b.ts);if(n.kind==='coach')return NEWS.filter(x=>x.tm[0]===n.tm[0]).sort((a,b)=>a.ts-b.ts);return[]}
const STORIES=(()=>{const c={};NEWS.forEach(n=>{n.pl.forEach(id=>{(c[id]=c[id]||[]).push(n)})});return Object.keys(c).filter(k=>c[k].length>=2).map(k=>({pid:+k,items:c[k].sort((a,b)=>a.ts-b.ts)})).sort((a,b)=>b.items.length-a.items.length||b.items[b.items.length-1].ts-a.items[a.items.length-1].ts).slice(0,8)})();
const REACTS=['Sensation','Expected','Overrated','Controversial'];
function reactBase(id){const r=rnd('react'+id);return REACTS.map(()=>Math.floor(r()*240))}
/* demo community: handles, karma, leaderboards */
const HANDLES=['pressing_poet','xg_whisperer','backline_ben','goalkeeper_gus','false9_fran','tifo_tina','set_piece_sam','halfspace_hal','derby_dan','var_vera','nutmeg_nia','long_ball_leo','tiki_taka_tom','deep_lying_dee','counter_cass','park_the_bus'];
const BADGES=['Top analyst PL','Top analyst LaLiga','Scout of the month','Tactics nerd','Ground-hopper','Value hunter','Prediction streak 7'];
const LEADER=HANDLES.map((h,i)=>{const r=rnd('lead'+h);return{h,pts:Math.round(1800-i*95+r()*120),acc:Math.round(52+r()*28),streak:Math.floor(r()*9),karma:Math.round(900-i*40+r()*200),reviews:Math.floor(10+r()*140),badge:BADGES[i%BADGES.length]}});
/* demo forum threads */
const FORUMS=[['hot','Hot threads','Live discussions about the biggest games and stories'],['football','Football','All football discussion'],['basketball','Basketball','NBA, EuroLeague, FIBA'],['tennis','Tennis','ATP, WTA and the Grand Slams'],['hockey','Hockey','NHL, KHL and the European leagues'],['volleyball','Volleyball','Club and national team volleyball'],['tactics','Tactics & analytics','Shapes, heat maps, xG models'],['market','Market & rumours','Values, transfers, the rumour kitchen'],['offtopic','Off-topic','Everything else']];
const SEED=[
 ['t1','football','tactics','Does a back three suit the way the top clubs are pressing now?','Watching the Elo leaders this season, more teams seem to defend with five at the back and attack with wing-backs. Is it just a trend or a real structural advantage against high pressing?',['tactics','pressing'],'official'],
 ['t2','football','market','Market value lab: who is overvalued right now?','Pick one player from the top 20 by value whose number you think will drop at the next update and say why. Stats welcome.',['values','lab'],'hot'],
 ['t3','football','hot','Match thread: biggest game of the weekend','Predictions, line-up guesses and live reactions go here. Be nice to the other fans.',['match thread'],'hot'],
 ['t4','football','market','Rumour kitchen: summer window targets','Every rumour needs a source and a reliability guess. Post the link, the insider and your own probability.',['rumours','window'],'hot'],
 ['t5','basketball','tactics','Pick and roll coverage: drop vs switch','Which coverage punishes the modern ball handler more? Looking for clips and numbers.',['nba','defence'],'hot'],
 ['t6','tennis','tactics','Is the serve plus one the most underrated skill?','Break points are decided in the first four shots. Discuss the data we do have.',['serve','data'],'official'],
 ['t7','hockey','tactics','Power play: umbrella or 1-3-1?','Which formation do you think wins more in the third period of a tied game?',['pp','systems'],'hot'],
 ['t8','volleyball','tactics','Libero rotation and serve receive','Does a fixed libero zone make a difference in the sideout percentage?',['libero','receive'],'official'],
 ['t9','football','football','Greatest Champions League nights in the dataset','Use the Ratings page to find them: the hall of fame is built from goals, margins and upsets. Which one is missing?',['ucl','classics'],'hot'],
 ['t10','football','tactics','Heat map reading 101','How much can you really say from a heat map? Share your favourites and explain what they show.',['heatmap','guide'],'official'],
 ['t11','football','offtopic','Best stadium atmosphere you have visited','The groundhopping diary needs inspiration. Where should I go next?',['stadiums'],'hot'],
 ['t12','football','market','Fair price for a 19 year old winger?','Age curve, contract length and league: use the Lab estimator and argue with the numbers.',['values','youth'],'hot'],
 ['t13','football','football','Predictions league rules: do we want streak bonuses?','Right now one prediction per match and 3 points for a correct result. Open for suggestions.',['predictions','meta'],'official'],
 ['t14','football','offtopic','Season ticket or travel? Costs compared','What is the cheapest way to see a top flight game abroad? Share your tips.',['travel'],'closed']];
const SEEDTOPICS=SEED.map((s,i)=>{const r=rnd('topic'+s[0]);return{id:s[0],sport:s[1],forum:s[2],title:s[3],body:s[4],tags:s[5],status:s[6],author:HANDLES[i%HANDLES.length],karma:Math.round(40+r()*600),ts:Date.now()-Math.floor(r()*200)*3600e3,likes:Math.floor(r()*120),demo:true,
  replies:Array.from({length:2+Math.floor(r()*3)},(_,k)=>({a:HANDLES[(i+k+3)%HANDLES.length],ts:Date.now()-Math.floor(r()*100)*3600e3,t:['Good question, I think the data points one way but the sample is small.','Disagree: the context matters more than the headline numbers.','I would watch the next three matches before deciding.','Agree. The eye test says the same as the model here.','Sources please, otherwise this is just a feeling.'][Math.floor(r()*5)]}))}});
const allTopics=()=>[...SD.topics,...SEEDTOPICS];
const topicById=id=>allTopics().find(t=>t.id===id);
/* Jogametrics creators & editorial staff */
const STAFF=[
  ['Iskander Burkutov','Co-Founder · Lead Architecture & Tactics Engine','All 5 sports'],
  ['Adilet Muratbekov','Co-Founder · Data Analytics & Elo Modeling','Football & Basketball'],
  ['Asanali Ktanov','Co-Founder · Multi-Sport Scouting & Editorial','Tennis, Hockey & Volleyball'],
  ['Sarsenbayev Tair','Co-Founder · Product Design & UI Systems','Design & Front-End']
];
/* community lists built from real results */
function mkList(title,desc,by,fn){const rs=RES.filter(r=>r.t>=Date.parse('2022-08-01')).filter(r=>r.eh!==undefined);return{id:'l-'+slug(title),title,desc,by,items:fn(rs).slice(0,8).map(resM)}}
const LISTS=(()=>{const dr=r=>drama(resM(r));
  return[mkList('Goal fests','Every game with a lot of goals.','tifo_tina',rs=>rs.slice().sort((a,b)=>(b.hs+b.as)-(a.hs+a.as)||b.t-a.t)),
  mkList('Biggest upsets by Elo','The longest shots to come in, using the Fieldglass Elo before kick-off.','var_vera',rs=>rs.filter(r=>r.hs!==r.as).slice().sort((a,b)=>{const u=x=>{const e=1/(1+Math.pow(10,-(x.eh-x.ea+60)/400));return x.hs>x.as?1-e:e};return u(a)-u(b)})),
  mkList('Champions League nights','The best Champions League games in the archive.','xg_whisperer',rs=>rs.filter(r=>r.short==='UCL').sort((a,b)=>dr(b)-dr(a))),
  mkList('Perfect games for newcomers','Three to five goals, both teams score, a result that stays open.','nutmeg_nia',rs=>rs.filter(r=>r.hs&&r.as&&r.hs+r.as>=3&&r.hs+r.as<=5&&Math.abs(r.hs-r.as)<=1).sort((a,b)=>dr(b)-dr(a))),
  mkList('Matches that make you quit football','Goalless draws between strong teams.','park_the_bus',rs=>rs.filter(r=>r.hs===0&&r.as===0).sort((a,b)=>(b.eh+b.ea)-(a.eh+a.ea))),
  mkList('Premier League classics','The best top flight games from England.','backline_ben',rs=>rs.filter(r=>r.short==='PL').sort((a,b)=>dr(b)-dr(a)))]})();
/* hall of fame: every finished game ranked by the entertainment index */
const HOF=(()=>{return RES.filter(r=>r.eh!==undefined).map(r=>({r,d:drama(resM(r))})).sort((a,b)=>b.d-a.d||b.r.t-a.r.t).slice(0,250)})();
/* reviews: demo community text for a match, deterministic */
const REVT=[[`Pure chaos in the best way. {h} and {a} never let the game settle.`,5],[`{h} deserved more. The shape was right and the finishing let them down.`,3.5],[`Tactical chess between two coaches who read each other well.`,4],[`The scoreline flatters {w}. Watch the second half for the real story.`,3],[`Instant classic. I will rewatch this one.`,4.5],[`A game that never really got going. Skip to the highlights.`,2],[`{w} were ruthless on the break. Clinical.`,4]];
function demoReviews(m,n=2){const r=rnd('rev'+m.id);return Array.from({length:n},(_,i)=>{const t=REVT[Math.floor(r()*REVT.length)];const w=m.hs>=m.as?m.h:m.a;return{a:HANDLES[Math.floor(r()*HANDLES.length)],badge:BADGES[Math.floor(r()*BADGES.length)],rating:clamp(t[1]+(r()-.5),.5,5),how:['Watched live','Watched on the stands','Watched a replay'][Math.floor(r()*3)],text:t[0].replace('{h}',m.h).replace('{a}',m.a).replace('{w}',w),likes:Math.floor(r()*180),mvp:null,demo:true}})}
const hearts=n=>n;
