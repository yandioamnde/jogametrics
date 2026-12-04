/* =====================================================================
   SportHub add-on for Fieldglass — core: helpers, storage, teams, Elo,
   players, competitions. Everything here is derived from the data that
   is already embedded in the page (fixtures, results, Transfermarkt).
   Anything that has no data source is generated deterministically and
   tagged "Demo" in the interface.
   ===================================================================== */
const enc=encodeURIComponent;
const lk=(...a)=>'#'+a.map(x=>enc(x)).join('/');
const fold=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const rnd=seed=>mulberry32(hash(String(seed)));
const DAY=864e5;
const dayStart=(off=0)=>{const d=new Date();d.setHours(0,0,0,0);return +d+off*DAY};
const fmtDT=t=>new Date(t).toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const fmtDate=t=>new Date(t).toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'});
const iso=t=>new Date(t).toISOString().slice(0,10);
function rel(t){const d=t-Date.now(),a=Math.abs(d),m=Math.round(a/6e4);let s;if(m<60)s=m+'m';else if(m<1440)s=Math.floor(m/60)+'h '+(m%60)+'m';else{const dd=Math.floor(m/1440);s=dd+'d '+Math.floor((m%1440)/60)+'h'}return d>0?'in '+s:s+' ago'}
const slug=s=>fold(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const uniq=a=>[...new Set(a)];
const sum=(a,f)=>a.reduce((s,x)=>s+(f?f(x):x),0);
const avg=(a,f)=>a.length?sum(a,f)/a.length:0;
const fm=v=>v>=10?'€'+Math.round(v)+'m':v>0?'€'+v.toFixed(1).replace(/\.0$/,'')+'m':'€0';
const ord=n=>{const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};
const DEMO='<span class="demo-tag" title="Generated demo data. No live source behind it.">Demo</span>';
const REAL='<span class="real-tag2" title="Computed from real data embedded in this page">Data</span>';
const DERIVED='<span class="drv-tag" title="Derived from the embedded results by a Fieldglass formula">Derived</span>';

/* ---------- persistent state (versioned, safe read) ---------- */
const DEFSD=()=>({v:1,subs:{teams:[],players:[],comps:[]},preds:{},pts:0,topics:[],comments:{},likes:{},votes:{},watch:[],mw:[],leagues:[],
  dream:{formation:'4-3-3',budget:1500,slots:{}},grounds:[],lists:[],apps:[],favs:[],reviews:[],pfan:{},tags:{},polls:{},react:{},
  name:'You',coachNames:{},mvVotes:{},rumor:{},faqOpen:{},kudos:0,teamPolls:{},anChecks:{},cases:[],xiPreds:{}});
let SD=(()=>{const d=DEFSD();try{const s=store.get('fieldglass.sh.v1',null);if(s&&s.v===1){for(const k in d)if(s[k]!==undefined)d[k]=s[k];}}catch(e){}
  if(!d.subs||!Array.isArray(d.subs.teams)){d.subs={teams:[],players:[],comps:[]}}return d})();
const persist=()=>store.set('fieldglass.sh.v1',SD);

/* ---------- team names: unify the different spellings in the feeds ---------- */
const STOPW=new Set('fc cf afc sc ac as ss ssc acf bc fsv vfb vfl sv tsg rcd ud ca cd de calcio club sl kv sk jk bk 1 04 05 07 1907 1909 fk nk ogc rc ssd'.split(' '));
const strip=n=>fold(n).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w&&!STOPW.has(w)).join(' ');
const AL={'barcelona':'FC Barcelona','atleti':'Atlético de Madrid','b. dortmund':'Borussia Dortmund','bayern munchen':'FC Bayern München','bayern munich':'FC Bayern München',
 'leverkusen':'Bayer 04 Leverkusen','leipzig':'RB Leipzig','stuttgart':'VfB Stuttgart','hoffenheim':'TSG Hoffenheim','paris':'Paris Saint-Germain',
 'lille':'LOSC Lille','lyon':'Olympique Lyonnais','olympique lyon':'Olympique Lyonnais','marseille':'Olympique de Marseille','olympique marseille':'Olympique de Marseille',
 'lens':'RC Lens','rennes':'Stade Rennais FC','villarreal':'Villarreal CF','inter milan':'Inter','internazionale':'Inter','ac milan':'Milan',
 'manchester city':'Man City','manchester united':'Man Utd','tottenham hotspur':'Spurs','newcastle united':'Newcastle','nottingham forest':"Nott'm Forest",
 'leeds united':'Leeds','brighton & hove albion':'Brighton','ipswich town':'Ipswich','athletic bilbao':'Athletic Club','ssc napoli':'Napoli',
 'real betis balompie':'Real Betis','fenerbahce':'Fenerbahçe','psv eindhoven':'PSV','ajax amsterdam':'Ajax','sl benfica':'Benfica','fc porto':'Porto',
 'club brugge kv':'Club Brugge','sunderland afc':'Sunderland','afc bournemouth':'Bournemouth','celta vigo':'Celta','rc celta':'Celta','sevilla fc':'Sevilla FC',
 'bologna fc 1909':'Bologna','como 1907':'Como','hamburger sv':'Hamburger SV','shakhtar donetsk':'Shakhtar','sparta prague':'Sparta Praha','slavia prague':'Slavia Praha',
 'salzburg':'Salzburg','red bull salzburg':'Salzburg','olympiakos piraeus':'Olympiacos','celtic fc':'Celtic'};
const KNOWN=new Set();
if(FX)FX.teams.forEach(t=>KNOWN.add(canon(t)));
if(HX)HX.teams.forEach(t=>KNOWN.add(canon(t)));
const TIDX={};
const _cnm={};
function cn(n){n=canon(String(n==null?'':n));if(_cnm[n]!==undefined)return _cnm[n];const k=fold(n);let r;
  if(AL[k])r=AL[k];else if(KNOWN.has(n))r=n;else{const s=strip(n);r=TIDX[s]||n}
  return(_cnm[n]=r)}
[...(FX?FX.teams:[]),...(HX?HX.teams:[])].forEach(t=>{const c=AL[fold(canon(t))]||canon(t);const s=strip(c);if(!TIDX[s])TIDX[s]=c});
/* rewrite team names in the existing data so one club has one name everywhere */
MATCHES.forEach(m=>{if(m.src==='fx'){m.h=cn(m.h);m.a=cn(m.a)}});
RES.forEach(r=>{r.h=cn(r.h);r.a=cn(r.a)});
TEAMSET.length=0;TEAMSET.push(...uniq(RES.flatMap(r=>[r.h,r.a]).concat(MATCHES.filter(m=>m.src==='fx').flatMap(m=>[m.h,m.a]))).sort((a,b)=>a.localeCompare(b)));

/* ---------- team registry + Elo (Fieldglass Elo from results since 2022-23) ---------- */
const TI={};
const ti=n=>TI[n]||(TI[n]={name:n,type:'club',comps:new Set(),venues:{},elo:1500,played:0,key:slug(n)});
RES.forEach(r=>{ti(r.h);ti(r.a);if(r.short==='UNL'||r.short==='WC'||r.short==='CA'){TI[r.h].type='national';TI[r.a].type='national'}});
MATCHES.forEach(m=>{if(m.src!=='fx')return;ti(m.h).comps.add(m.comp);ti(m.a).comps.add(m.comp);if(m.venue)TI[m.h].venues[m.venue]=(TI[m.h].venues[m.venue]||0)+1});
const ELO={};const eg=n=>ELO[n]===undefined?1500:ELO[n];
RES.slice().sort((a,b)=>a.t-b.t).forEach(r=>{const neutral=r.short==='WC'||r.short==='CA';const dr=eg(r.h)-eg(r.a)+(neutral?0:60);const e=1/(1+Math.pow(10,-dr/400));
  r.eh=eg(r.h);r.ea=eg(r.a);const s=r.hs>r.as?1:r.hs<r.as?0:.5;const gd=Math.abs(r.hs-r.as);const g=gd<=1?1:gd===2?1.5:(11+gd)/8;const k=20*g;
  ELO[r.h]=eg(r.h)+k*(s-e);ELO[r.a]=eg(r.a)-k*(s-e);ti(r.h).played++;ti(r.a).played++});
Object.keys(TI).forEach(n=>{TI[n].elo=Math.round(eg(n))});
['club','national'].forEach(tp=>{Object.values(TI).filter(t=>t.type===tp&&t.played>=6).sort((a,b)=>b.elo-a.elo).forEach((t,i)=>t.rank=i+1)});
MATCHES.forEach(m=>{if(m.src==='fx'){m.rh=ti(m.h).elo;m.ra=ti(m.a).elo}});
const teamVenue=n=>{const v=TI[n]&&TI[n].venues;if(!v)return'';return Object.keys(v).sort((a,b)=>v[b]-v[a])[0]||''};
const hasTeam=n=>!!TI[n];
const teamLink=(n,cls='')=>{const c=cn(n);return TI[c]?`<a class="tl ${cls}" href="${lk('team',c)}">${esc(c)}</a>`:esc(n)};

/* ---------- competitions ---------- */
const CP={};
if(FX)FX.comps.forEach(c=>CP[c[0]]={id:c[0],name:c[1],short:c[2],country:c[3]||'',sport:'soccer'});
if(HX)HX.comps.forEach(c=>{if(!CP[c[0]])CP[c[0]]={id:c[0],name:c[1],short:c[2],country:'',sport:'soccer'}});
const PSCOMP={epl:'Premier League','la-liga':'LaLiga','serie-a':'Serie A',bundesliga:'Bundesliga','ligue-1':'Ligue 1','champions-league':'Champions League','europa-league':'Europa League'};
const COMP_W={'champions-league':60,epl:55,'la-liga':50,bundesliga:40,'serie-a':40,'ligue-1':25,'europa-league':20,'nations-league':15,'world-cup':70,'copa-america':40};
function matchComp(m){if(m.comp)return m.comp;return 'ts-'+slug(m.lg||SPORTS[m.sport])}
let _cc={n:-1,v:null};
function allComps(){if(_cc.n===MATCHES.length)return _cc.v;const o=Object.assign({},CP);
  MATCHES.forEach(m=>{if(m.src==='fx')return;const id=matchComp(m);if(!o[id])o[id]={id,name:m.lg||SPORTS[m.sport],short:'',country:'',sport:m.sport,ts:true}});
  _cc={n:MATCHES.length,v:o};return o}
const compName=id=>(allComps()[id]||{}).name||id;
const compsOfSport=s=>Object.values(allComps()).filter(c=>c.sport===s).sort((a,b)=>(COMP_W[b.id]||0)-(COMP_W[a.id]||0)||a.name.localeCompare(b.name));
const matchesOfComp=id=>MATCHES.filter(m=>matchComp(m)===id);
const compSeasons=id=>{const c=CP[id];if(!c)return[];return uniq(RES.filter(r=>r.comp===c.name).map(r=>r.season)).sort().reverse()};

/* ---------- standings ---------- */
function standings(rows){const T={};const g=n=>T[n]||(T[n]={t:n,p:0,w:0,d:0,l:0,gf:0,ga:0,gd:0,pts:0,form:[]});
  rows.slice().sort((a,b)=>a.t-b.t).forEach(r=>{const h=g(r.h),a=g(r.a);h.p++;a.p++;h.gf+=r.hs;h.ga+=r.as;a.gf+=r.as;a.ga+=r.hs;
    if(r.hs>r.as){h.w++;a.l++;h.pts+=3;h.form.push('W');a.form.push('L')}else if(r.hs<r.as){a.w++;h.l++;a.pts+=3;h.form.push('L');a.form.push('W')}else{h.d++;a.d++;h.pts++;a.pts++;h.form.push('D');a.form.push('D')}});
  return Object.values(T).map(x=>(x.gd=x.gf-x.ga,x)).sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.t.localeCompare(b.t))}
function standTable(rows,hl=[],opts={}){if(!rows.length)return'<div class="empty">No results yet for this selection.</div>';const off=opts.start||0;
  return `<div class="tblw"><table class="ptbl stand"><thead><tr><th>#</th><th>Team</th><th class="r">P</th><th class="r">W</th><th class="r">D</th><th class="r">L</th><th class="r hide-s">GF</th><th class="r hide-s">GA</th><th class="r">GD</th><th class="r">Pts</th><th class="hide-s">Form</th></tr></thead><tbody>
  ${rows.map((x,i)=>`<tr class="${hl.includes(x.t)?'sel':''}" style="cursor:default"><td class="mono faint">${off+i+1}</td><td>${crest(x.t,18)} ${teamLink(x.t)}</td><td class="r mono">${x.p}</td><td class="r mono">${x.w}</td><td class="r mono">${x.d}</td><td class="r mono">${x.l}</td><td class="r mono hide-s">${x.gf}</td><td class="r mono hide-s">${x.ga}</td><td class="r mono">${x.gd>0?'+':''}${x.gd}</td><td class="r mono" style="font-weight:700">${x.pts}</td><td class="hide-s">${x.form.slice(-5).map(pill).join('')}</td></tr>`).join('')}</tbody></table></div>`}

/* ---------- players: derived values on top of Transfermarkt data ---------- */
const PSP=(PS&&PS.p)||{};
const PLI={};
RP.forEach(p=>{p.tk=cn(p.team);p.d=PSP[String(p.id)]||{st:[],tr:[],inj:[],nat:null};PLI[p.id]=p});
const skey=s=>{let m=String(s).match(/^(\d{2})\/\d{2}$/);if(m)return 2000+ +m[1]+.5;m=String(s).match(/^(\d{4})/);return m?+m[1]-.1:0};
function pseasons(p){if(p._ss)return p._ss;const S=PS.seasons,Tm=PS.teams,C=PS.comps,by=[],ix={};
  (p.d.st||[]).forEach(r=>{const s=S[r[0]];let g=ix[s];if(!g){g=ix[s]={s,key:skey(s),teams:[],apps:0,g:0,a:0,ga:0,yc:0,rc:0,cs:0,rows:[]};by.push(g)}
    const tn=Tm[r[2]];if(!g.teams.includes(tn))g.teams.push(tn);g.apps+=r[3];g.g+=r[4];g.a+=r[5];g.ga+=r[10]||0;g.yc+=r[7];g.rc+=r[8];g.cs+=r[9];g.rows.push({comp:C[r[1]],team:tn,apps:r[3],g:r[4],a:r[5],yc:r[7],rc:r[8],cs:r[9],ga:r[10]||0})});
  by.sort((a,b)=>b.key-a.key);return(p._ss=by)}
const plLatest=p=>pseasons(p).find(g=>/^\d\d\/\d\d$/.test(g.s))||null;
function plScore(p){const L=plLatest(p),gk=p.pos==='GK',apps=L?L.apps:0;let s;
  if(gk){const cs=apps?L.cs/apps:0;s=6.1+2*Math.min(1,cs/.5)}else{const gap=apps?(L.g+.7*L.a)/apps:0;s=6+2.4*Math.min(1,gap/.9)}
  s+=.9*Math.min(1,p.val/150);if(apps<8)s-=.3;return Math.round(clamp(s,5,9.8)*10)/10}
function plFan(p){const r=rnd('fan'+p.id);const base=clamp(2.7+(plScore(p)-6.2)*.62+(r()-.5)*.5,1.2,4.9);const n=200+Math.floor(r()*2800);const u=SD.pfan[p.id];
  const v=u?(base*n+u)/(n+1):base;return{v:Math.round(v*10)/10,n:n+(u?1:0),mine:u||0}}
function plInjury(p){const t=iso(Date.now());return(p.d.inj||[]).find(r=>r[3]&&r[3]>=t&&r[2]<=t)||null}
const plTeamPlayers=t=>RP.filter(p=>p.tk===t).sort((a,b)=>(b.val||0)-(a.val||0)||(plLatest(b)?plLatest(b).g+plLatest(b).a:0)-(plLatest(a)?plLatest(a).g+plLatest(a).a:0));
const plLink=(p,cls='')=>`<a class="tl ${cls}" href="${lk('player',p.id)}">${esc(p.n)}</a>`;
const isGK=p=>p.pos==='GK';
const POSG={GK:'GK',CB:'DEF',RB:'DEF',LB:'DEF',DM:'MID',CM:'MID',AM:'MID',LM:'MID',RM:'MID',LW:'FWD',RW:'FWD',SS:'FWD',ST:'FWD'};
const lastNames=n=>{const w=String(n).split(' ');return w.length>1?w.slice(1).join(' '):n};

/* ---------- venues (for the stadium diary) ---------- */
const VENUES=(()=>{const o={};MATCHES.forEach(m=>{if(m.src==='fx'&&m.venue&&!o[m.venue])o[m.venue]={name:m.venue,team:m.h,comp:m.comp}});return Object.values(o).sort((a,b)=>a.name.localeCompare(b.name))})();

/* ---------- match helpers ---------- */
const fxMatches=()=>MATCHES.filter(m=>m.src==='fx');
const isDone=m=>m.st==='ft';
const isUp=m=>m.st==='ns'&&!isLive(m);
const nextOf=t=>fxMatches().filter(m=>m.st==='ns'&&m.ko>Date.now()-3e6&&(m.h===t||m.a===t)).sort((a,b)=>a.ko-b.ko)[0];
const lastOf=(t,n=5)=>fxMatches().filter(m=>m.st==='ft'&&(m.h===t||m.a===t)).sort((a,b)=>b.ko-a.ko).slice(0,n);
const mTitle=m=>m.st==='ns'?`${m.h} v ${m.a}`:`${m.h} ${m.hs}–${m.as} ${m.a}`;
function pre(m){return winProb(Object.assign({},m,{st:'ns',hs:0,as:0,el:0}))}
function drama(m){/* how entertaining a finished game looked on paper: goals, margin, favourite upset */
  if(m.st!=='ft')return 0;const g=m.hs+m.as,gd=Math.abs(m.hs-m.as);const p=pre(m);const up=m.hs>m.as?1-p.h:m.as>m.hs?1-p.a:.3;
  return Math.round((Math.min(g,8)*9+(gd<=1?12:0)+(m.hs&&m.as?10:0)+up*30+(COMP_W[m.comp]||10)/3)*10)/10}
const compW=m=>COMP_W[m.comp]||8;
const eloOf=n=>TI[n]?TI[n].elo:1500;
const hype=m=>(eloOf(m.h)+eloOf(m.a))/2+compW(m)*2+(isLive(m)?500:0);
