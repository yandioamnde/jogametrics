/* =====================================================================
   components: crests, posters, full-length figures, pitch, radar, charts
   ===================================================================== */
const TC={'arsenal':['#d8232a','#ffffff'],'chelsea':['#034694','#ffffff'],'liverpool':['#c8102e','#ffffff'],'man city':['#6cabdd','#1c2c5b'],'man utd':['#da291c','#fbe122'],
 'spurs':['#132257','#ffffff'],'newcastle':['#241f20','#ffffff'],'aston villa':['#670e36','#95bfe5'],'everton':['#003399','#ffffff'],'fulham':['#ffffff','#111111'],
 'brighton':['#0057b8','#ffffff'],'brentford':['#e30613','#ffffff'],'crystal palace':['#1b458f','#c4122e'],'bournemouth':['#da291c','#111111'],"nott'm forest":['#dd0000','#ffffff'],
 'leeds':['#ffffff','#1d428a'],'sunderland':['#eb172b','#ffffff'],'coventry':['#59cbe8','#ffffff'],'hull':['#f5a12d','#111111'],'ipswich':['#3a64a3','#ffffff'],
 'fc barcelona':['#a50044','#004d98'],'real madrid':['#ffffff','#00529f'],'atletico de madrid':['#cb3524','#272e61'],'sevilla fc':['#ffffff','#d4021d'],'real betis':['#0bb363','#ffffff'],
 'real sociedad':['#0067b1','#ffffff'],'villarreal cf':['#fbe10f','#005187'],'athletic club':['#ee2523','#ffffff'],'valencia cf':['#ffffff','#111111'],'celta':['#8ac3ee','#ffffff'],
 'ca osasuna':['#d91a21','#0a346f'],'getafe cf':['#005999','#ffffff'],'inter':['#0068a8','#111111'],'milan':['#fb090b','#111111'],'juventus':['#111111','#ffffff'],'napoli':['#12a0d7','#ffffff'],
 'roma':['#8e1f2f','#f0bc42'],'lazio':['#87d8f7','#ffffff'],'atalanta':['#1e71b8','#111111'],'fiorentina':['#482e92','#ffffff'],'bologna':['#1a2f48','#a21c26'],'torino':['#8a1e1e','#ffffff'],
 'como':['#0b3b8f','#ffffff'],'fc bayern munchen':['#dc052d','#ffffff'],'borussia dortmund':['#fde100','#111111'],'bayer 04 leverkusen':['#e32221','#111111'],'rb leipzig':['#dd0741','#ffffff'],
 'vfb stuttgart':['#ffffff','#e32219'],'eintracht frankfurt':['#e1000f','#111111'],'sv werder bremen':['#1d9053','#ffffff'],'paris saint-germain':['#004170','#da291c'],
 'olympique de marseille':['#2faee0','#ffffff'],'olympique lyonnais':['#ffffff','#1c2c5b'],'as monaco':['#e51b22','#ffffff'],'losc lille':['#e01e13','#24216b'],'rc lens':['#fcd116','#e01e13'],
 'ogc nice':['#111111','#c8102e'],'stade rennais fc':['#e13327','#111111'],'benfica':['#e83030','#ffffff'],'porto':['#003876','#ffffff'],'sporting cp':['#00734a','#ffffff'],
 'ajax':['#d2122e','#ffffff'],'psv':['#ed1c24','#ffffff'],'feyenoord':['#e2001a','#ffffff'],'galatasaray':['#a90432','#fdb912'],'fenerbahce':['#fedf00','#002d72'],'besiktas':['#111111','#ffffff'],
 'celtic':['#138a46','#ffffff'],'club brugge':['#0066b2','#111111'],'shakhtar':['#f58220','#111111'],
 'england':['#ffffff','#cf081f'],'france':['#1d3b8b','#ffffff'],'spain':['#c60b1e','#ffc400'],'germany':['#ffffff','#111111'],'italy':['#0066b2','#ffffff'],'portugal':['#c8102e','#046a38'],
 'netherlands':['#f36c21','#ffffff'],'belgium':['#e30613','#fdda24'],'croatia':['#ffffff','#e30613'],'brazil':['#ffdc02','#009c3b'],'argentina':['#75aadb','#ffffff'],'scotland':['#0b2a6f','#ffffff'],
 'wales':['#c8102e','#ffffff'],'norway':['#ba0c2f','#00205b'],'denmark':['#c8102e','#ffffff'],'sweden':['#006aa7','#fecc00'],'poland':['#ffffff','#dc143c'],'switzerland':['#d52b1e','#ffffff'],
 'austria':['#ed2939','#ffffff'],'greece':['#0d5eaf','#ffffff'],'turkiye':['#e30a17','#ffffff'],'serbia':['#c6363c','#0c4076'],'ukraine':['#005bbb','#ffd500'],'czechia':['#d7141a','#11457e'],
 'hungary':['#cd2a3e','#436f4d'],'romania':['#fcd116','#002b7f'],'ireland':['#169b62','#ffffff'],'republic of ireland':['#169b62','#ffffff'],'northern ireland':['#1f8a3a','#ffffff'],'iceland':['#02529c','#dc1e35'],
 'finland':['#ffffff','#003580'],'slovakia':['#0b4ea2','#ee1c25'],'slovenia':['#ffffff','#005da4'],'bulgaria':['#ffffff','#00966e'],'israel':['#ffffff','#0038b8'],'albania':['#e41e20','#111111'],
 'georgia':['#ffffff','#d6001c'],'kosovo':['#244aa5','#d0a650'],'bosnia and herzegovina':['#002f6c','#fecb00']};
function hsl2hex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));const x=v=>Math.round(255*v).toString(16).padStart(2,'0');return '#'+x(f(0))+x(f(8))+x(f(4))}
const lum=hex=>{const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return(.299*r+.587*g+.114*b)/255};
function tcol(n){const c=cn(n);const k=fold(c);if(TC[k])return TC[k];const h=hash(k)%360;return[hsl2hex(h,52,36),'#ffffff']}
function initials(n){const c=cn(n).replace(/^(FC|AC|AS|SS|SSC|RC|SV|VfB|VfL|CA|RCD|UD|AFC|1\.)\s+/i,'');const w=c.split(/[\s-]+/).filter(x=>x&&!/^(de|of|the|and|&)$/i.test(x));
  if(w.length===1)return w[0].slice(0,3).toUpperCase();return w.slice(0,3).map(x=>x[0]).join('').toUpperCase()}
function crestSvg(n,s=28){const[c1,c2]=tcol(n),ini=initials(n),tx=lum(c1)>.62?'#111':'#fff',st=lum(c1)>.85?'#999':c2;
  return `<svg class="crest" width="${s}" height="${s}" viewBox="0 0 40 40" role="img" aria-label="${esc(n)} crest"><path d="M20 2l15 5v12c0 10-6.5 16.5-15 19C11.5 35.5 5 29 5 19V7z" fill="${c1}" stroke="${st}" stroke-width="2.4"/><text x="20" y="${ini.length>2?24:25}" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="700" font-size="${ini.length>2?10.5:14}" fill="${tx}">${esc(ini)}</text></svg>`}
function crest(n,s=28){const url=typeof teamLogoUrl==='function'?teamLogoUrl(n):'';if(!url)return crestSvg(n,s);
  const isFlag=url.includes('flagcdn.com');
  return `<span class="crest-w" style="width:${s}px;height:${s}px">${crestSvg(n,s)}<img class="crest-img${isFlag?' flag':''}" src="${esc(url)}" alt="${esc(n)}" width="${s}" height="${s}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok');if(this.previousElementSibling)this.previousElementSibling.style.display='none'" onerror="this.remove()"></span>`}
function crestIn(n,x,y,s){const[c1,c2]=tcol(n),ini=initials(n),tx=lum(c1)>.62?'#111':'#fff',st=lum(c1)>.85?'#999':c2,k=s/40;
  const url=typeof teamLogoUrl==='function'?teamLogoUrl(n):'';
  if(!url)return `<g transform="translate(${x-s/2},${y-s/2}) scale(${k})"><path d="M20 2l15 5v12c0 10-6.5 16.5-15 19C11.5 35.5 5 29 5 19V7z" fill="${c1}" stroke="${st}" stroke-width="2.4"/><text x="20" y="${ini.length>2?24:25}" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="700" font-size="${ini.length>2?10.5:14}" fill="${tx}">${esc(ini)}</text></g>`;
  const pad=s*0.04;
  return `<g><circle cx="${x}" cy="${y}" r="${(s/2+4).toFixed(1)}" fill="rgba(11,15,20,0.48)" stroke="rgba(255,255,255,0.18)" stroke-width="1"/><image href="${esc(url)}" x="${(x-s/2+pad).toFixed(1)}" y="${(y-s/2+pad).toFixed(1)}" width="${(s-pad*2).toFixed(1)}" height="${(s-pad*2).toFixed(1)}" preserveAspectRatio="xMidYMid meet"/></g>`}
const cut=(s,n)=>{s=String(s);return s.length>n?s.slice(0,n-1)+'…':s};
let _uid=0;
/* match poster: original artwork in the club colours, like a collector card */
function poster(m,o={}){const id='pg'+(++_uid);let c1=tcol(m.h)[0],c2=tcol(m.a)[0];if(Math.abs(lum(c1)-lum(c2))<.12&&c1!==c2)c2=tcol(m.a)[1];
  const done=m.st==='ft'||isLive(m),big=m.st==='ns'?'VS':`${m.hs} – ${m.as}`;
  const w=o.w?` style="width:${o.w}px"`:'';
  const when=m.ko?new Date(m.ko).toLocaleDateString([],{day:'numeric',month:'short',year:'numeric'}):'';
  const rr=rnd('poster'+m.id);const rings=[0,1,2].map(i=>`<circle cx="${60+rr()*80}" cy="${120+rr()*80}" r="${30+i*26}" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>`).join('');
  return `<svg class="poster" viewBox="0 0 200 280"${w} role="img" aria-label="${esc(mTitle(m))} poster (generated artwork)"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".1"/><stop offset=".55" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs>
  <rect width="200" height="280" rx="10" fill="url(#${id})"/>${rings}
  <path d="M0 200 Q100 150 200 200" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><line x1="100" y1="120" x2="100" y2="280" stroke="#fff" stroke-opacity=".12" stroke-width="2"/><circle cx="100" cy="215" r="32" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>
  <rect width="200" height="280" rx="10" fill="url(#${id}s)"/>
  ${crestIn(m.h,52,62,46)}${crestIn(m.a,148,62,46)}
  <text x="52" y="102" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="600" font-size="9.5" fill="#fff">${esc(cut(m.h,15))}</text><text x="148" y="102" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="600" font-size="9.5" fill="#fff">${esc(cut(m.a,15))}</text>
  <text x="100" y="${done?186:182}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-weight="700" font-size="${done?36:30}" fill="#fff">${big}</text>
  <text x="100" y="206" text-anchor="middle" font-family="Inter,sans-serif" font-weight="600" font-size="9" fill="#fff" fill-opacity=".85" letter-spacing=".6">${isLive(m)?'● LIVE':m.st==='ft'?'FULL TIME':m.ko?esc(new Date(m.ko).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})):''}</text>
  <text x="100" y="244" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="10" fill="#fff">${esc(cut(m.lg||'',26))}</text>
  <text x="100" y="258" text-anchor="middle" font-family="Inter,sans-serif" font-size="8.5" fill="#fff" fill-opacity=".75">${esc(cut([when,m.venue].filter(Boolean).join(' · '),34))}</text></svg>`}
/* full-length illustrated figure: placeholder silhouette in the club kit (no licensed photo) */
function figure(o){const[c1,c2]=o.team?tcol(o.team):['#3b4351','#8b95a5'];const gk=o.gk,coach=o.coach;const skin='#aeb6c2',skin2='#98a1af';
  const tx=lum(c1)>.62?'#111':'#fff';const jersey=gk?'#ffb703':c1,shorts=gk?'#111827':c2,sock=gk?'#ffb703':c1;
  const ini=esc(o.mark||'');
  const arm=(sx)=>`<g transform="${sx<0?'translate(160,0) scale(-1,1)':''}"><path d="M44 70 L20 112 L33 120 L53 88 Z" fill="${coach?'#1c2330':jersey}"/><path d="M20 112 L12 158 L25 162 L33 120 Z" fill="${coach?'#1c2330':skin}"/>${gk?'<circle cx="17" cy="168" r="9" fill="#e8eef7"/>':coach?'<circle cx="17" cy="166" r="6" fill="'+skin+'"/>':'<circle cx="17" cy="166" r="6" fill="'+skin+'"/>'}</g>`;
  const body=coach?`<path d="M40 70 Q80 56 120 70 L126 200 L34 200 Z" fill="#1c2330"/><path d="M70 62 L80 120 L90 62 Z" fill="#f4f6f8"/><path d="M78 74 L82 74 L84 118 L80 126 L76 118 Z" fill="${c1}"/><path d="M34 200 L126 200 L122 236 L38 236Z" fill="#161c27"/>`
    :`<path d="M44 70 Q80 58 116 70 L124 128 L108 132 L108 170 L52 170 L52 132 L36 128 Z" fill="${jersey}"/><path d="M68 62 Q80 76 92 62" fill="none" stroke="${shorts}" stroke-width="4"/><text x="80" y="118" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-weight="700" font-size="30" fill="${tx}" fill-opacity=".9">${ini}</text><path d="M52 170 L108 170 L112 222 L84 226 L80 198 L76 226 L48 222 Z" fill="${shorts}"/>`;
  const legs=coach?`<path d="M44 236 L76 236 L72 372 L52 372Z" fill="#161c27"/><path d="M84 236 L116 236 L108 372 L88 372Z" fill="#161c27"/><path d="M46 372 L74 372 L80 392 L40 392Z" fill="#0b0e14"/><path d="M86 372 L114 372 L120 392 L80 392Z" fill="#0b0e14"/>`
    :`<path d="M50 222 L76 226 L72 300 L56 300Z" fill="${skin}"/><path d="M84 226 L110 222 L104 300 L88 300Z" fill="${skin}"/><path d="M56 300 L72 300 L70 368 L58 368Z" fill="${sock}"/><path d="M88 300 L104 300 L102 368 L90 368Z" fill="${sock}"/><path d="M56 322 L72 322 M88 322 L104 322" stroke="${shorts}" stroke-width="5"/><path d="M52 368 L74 368 L80 388 L44 388Z" fill="#10141c"/><path d="M86 368 L108 368 L116 388 L80 388Z" fill="#10141c"/>`;
  return `<svg class="figure" viewBox="0 0 160 410" role="img" aria-label="${esc(o.label||'Illustrated figure')} (illustrated placeholder, not a photograph)"><ellipse cx="80" cy="396" rx="52" ry="8" fill="#000" fill-opacity=".25"/>${legs}${arm(1)}${arm(-1)}${body}<rect x="72" y="50" width="16" height="16" fill="${skin2}"/><circle cx="80" cy="32" r="21" fill="${skin}"/><path d="M60 30 Q62 10 80 10 Q98 10 100 30 Q90 20 80 20 Q70 20 60 30Z" fill="${skin2}"/></svg>`}
/* pitch with a projected XI */
const FORM={'4-3-3':[['GK',50,92],['RB',85,74],['CB',62,77],['CB',38,77],['LB',15,74],['CM',72,52],['DM',50,57],['CM',28,52],['RW',82,24],['ST',50,17],['LW',18,24]],
 '4-4-2':[['GK',50,92],['RB',85,74],['CB',62,77],['CB',38,77],['LB',15,74],['RM',86,50],['CM',62,55],['CM',38,55],['LM',14,50],['ST',62,21],['ST',38,21]],
 '4-2-3-1':[['GK',50,92],['RB',85,74],['CB',62,77],['CB',38,77],['LB',15,74],['DM',62,58],['DM',38,58],['RW',80,38],['AM',50,36],['LW',20,38],['ST',50,16]],
 '3-5-2':[['GK',50,92],['CB',72,77],['CB',50,80],['CB',28,77],['RM',90,52],['CM',66,55],['DM',50,61],['CM',34,55],['LM',10,52],['ST',62,21],['ST',38,21]],
 '3-4-3':[['GK',50,92],['CB',72,77],['CB',50,80],['CB',28,77],['RM',86,52],['CM',60,55],['CM',40,55],['LM',14,52],['RW',80,24],['ST',50,17],['LW',20,24]]};
const PREF={GK:['GK'],RB:['RB','CB','RM'],LB:['LB','CB','LM'],CB:['CB','DM'],DM:['DM','CM','CB'],CM:['CM','DM','AM'],AM:['AM','SS','CM','RW','LW'],RM:['RM','RW','CM'],LM:['LM','LW','CM'],RW:['RW','RM','ST','AM'],LW:['LW','LM','ST','AM'],ST:['ST','SS','AM','RW','LW']};
function lineup(team){const roster=plTeamPlayers(team);const forms=Object.keys(FORM);const f=forms[hash('form'+team)%forms.length];const used=new Set();
  const xi=FORM[f].map(([role,x,y])=>{let pick=null;for(const pos of PREF[role]){pick=roster.find(p=>!used.has(p.id)&&p.pos===pos);if(pick)break}if(pick)used.add(pick.id);return{role,x,y,p:pick}});
  return{formation:f,xi,bench:roster.filter(p=>!used.has(p.id)).slice(0,9),roster}}
function pitchSVG(team,L){const[c1,c2]=tcol(team),tx=lum(c1)>.62?'#111':'#fff';
  const stripes=Array.from({length:8},(_,i)=>`<rect x="0" y="${i*50}" width="300" height="50" fill="${i%2?'#1c6b3a':'#1f7440'}"/>`).join('');
  const dots=L.xi.map(s=>{const x=s.x*3,y=s.y*4.2;if(!s.p)return`<g><circle cx="${x}" cy="${y}" r="14" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="3 3"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" fill="#fff" fill-opacity=".6" font-family="Inter,sans-serif">?</text><text x="${x}" y="${y+26}" text-anchor="middle" font-size="8.5" fill="#fff" fill-opacity=".6" font-family="Inter,sans-serif">${s.role}</text></g>`;
    return`<a href="${lk('player',s.p.id)}"><g><circle cx="${x}" cy="${y}" r="14" fill="${c1}" stroke="${lum(c1)>.85?'#999':c2}" stroke-width="2.4"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${tx}" font-family="JetBrains Mono,monospace">${s.p.pos}</text><text x="${x}" y="${y+26}" text-anchor="middle" font-size="9" font-weight="600" fill="#fff" font-family="Inter,sans-serif" paint-order="stroke" stroke="#0a3a1d" stroke-width="2.5">${esc(cut(lastNames(s.p.n),13))}</text></g></a>`}).join('');
  return `<svg class="pitch" viewBox="0 0 300 400" role="img" aria-label="${esc(team)} projected line-up in a ${L.formation}">${stripes}<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"><rect x="8" y="8" width="284" height="384"/><line x1="8" y1="200" x2="292" y2="200"/><circle cx="150" cy="200" r="34"/><rect x="80" y="8" width="140" height="58"/><rect x="80" y="334" width="140" height="58"/><rect x="115" y="8" width="70" height="24"/><rect x="115" y="368" width="70" height="24"/></g>${dots}</svg>`}
/* SofaScore-style 5-axis skills: ATT Attacking, CRE Creativity, DEF Defending, TAC Tactical, TEC Technical (0-99) */
function playerAttrs(p){
  const L=plLatest(p),apps=L?Math.max(1,L.apps):1,gk=isGK(p),pos=POSG[p.pos]||'MID';
  const sc=plScore(p),v=clamp(p.val/180,0,1),by=pseasons(p),totApps=sum(by,g=>g.apps);
  const g90=L?L.g/apps:0,a90=L?L.a/apps:0,cs90=L?L.cs/apps:0,ga90=L?L.ga/apps:1.2,cards=L?(L.yc+2.5*L.rc)/apps:0.15;
  const r=rnd('att'+p.id),nz=()=>(r()-.5)*6;
  const c99=x=>Math.round(clamp(x,28,96));
  if(gk)return[
    ['ATT','Attacking',c99(36+v*12+nz())],
    ['CRE','Creativity',c99(44+v*18+nz())],
    ['DEF','Defending',c99(66+cs90*38-ga90*6+v*12+nz())],
    ['TAC','Tactical',c99(64+clamp(totApps/300,0,1)*16+v*10+nz())],
    ['TEC','Technical',c99(56+v*22+(sc-6)*5+nz())]
  ];
  const bATT=pos==='FWD'?68:pos==='MID'?56:40;
  const bCRE=pos==='MID'?66:pos==='FWD'?58:48;
  const bDEF=pos==='DEF'?72:pos==='MID'?58:38;
  return[
    ['ATT','Attacking',c99(bATT+Math.min(22,g90*34)+v*10+nz())],
    ['CRE','Creativity',c99(bCRE+Math.min(22,a90*46)+v*11+nz())],
    ['DEF','Defending',c99(bDEF+(p.pos==='DM'?14:0)+(p.pos==='CB'?8:0)+v*8-cards*8+nz())],
    ['TAC','Tactical',c99(56+clamp(totApps/320,0,1)*15+(sc-6)*6+v*10-cards*6+nz())],
    ['TEC','Technical',c99(60+v*18+(sc-6)*5+Math.min(10,(g90+a90)*14)+nz())]
  ];
}
/* 5-axis pentagon radar with ATT/CRE/DEF/TAC/TEC labels + numeric badges */
function radar(axes,color='var(--accent)',size=250){const n=axes.length,cx=size/2,cy=size/2+4,R=size/2-46;
  const pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[cx+Math.cos(a)*R*v,cy+Math.sin(a)*R*v]};
  const grid=[.25,.5,.75,1].map(k=>`<polygon points="${axes.map((_,i)=>pt(i,k).map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" style="stroke:var(--line);stroke-width:${k===1?1.4:1}"/>`).join('');
  const spokes=axes.map((_,i)=>{const p=pt(i,1);return`<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" style="stroke:var(--line);stroke-width:1"/>`}).join('');
  const vals=axes.map(a=>a.length===3?a[2]/100:a[1]);
  const poly=vals.map((v,i)=>pt(i,clamp(v,.08,1)).map(x=>x.toFixed(1)).join(',')).join(' ');
  const dots=vals.map((v,i)=>{const p=pt(i,clamp(v,.08,1));return`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" style="fill:${color};stroke:var(--bg);stroke-width:1.4"/>`}).join('');
  const labs=axes.map((a,i)=>{const p=pt(i,1.26);const code=a[0],full=a.length===3?a[1]:'',num=a.length===3?a[2]:Math.round(a[1]*100);
    return`<g><text x="${p[0].toFixed(1)}" y="${(p[1]-3).toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font:700 10.5px 'Space Grotesk',Inter,sans-serif">${esc(code)} <tspan style="fill:${color};font-family:'JetBrains Mono',monospace">${num}</tspan></text>${full?`<text x="${p[0].toFixed(1)}" y="${(p[1]+9).toFixed(1)}" text-anchor="middle" style="fill:var(--ink-3);font:500 8.5px Inter,sans-serif">${esc(full)}</text>`:''}</g>`}).join('');
  return `<svg class="radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Player skills radar: ATT, CRE, DEF, TAC, TEC">${grid}${spokes}<polygon points="${poly}" style="fill:${color};fill-opacity:.26;stroke:${color};stroke-width:2.2;stroke-linejoin:round"/>${dots}${labs}</svg>`}
/* circular golden progress ring (reference UI style) */
function donutRing(pctVal,label,sub=''){const p=clamp(Math.round(pctVal),0,100),r=34,c=2*Math.PI*r,off=c*(1-p/100);
  return `<div class="donut"><svg viewBox="0 0 88 88" width="84" height="84" role="img" aria-label="${esc(label)}: ${p}%"><circle cx="44" cy="44" r="${r}" fill="none" stroke="rgba(0,0,0,0.38)" stroke-width="8"/><circle cx="44" cy="44" r="${r}" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 44 44)"/><text x="44" y="48" text-anchor="middle" fill="var(--ink)" font-family="Space Grotesk,Inter,sans-serif" font-weight="700" font-size="16">${p}%</text></svg><div class="donut-l">${esc(label)}</div>${sub?`<div class="faint" style="font-size:10px">${esc(sub)}</div>`:''}</div>`}
/* small circular real player avatar with fallback initials */
/* data-pn lets the photo finder (10c-photos.js) fill it when there is no photo or the saved one fails to load */
function playerAvatar(p,s=32){const url=typeof playerPhotoUrl==='function'?playerPhotoUrl(p.id):'';const ini=initials(p.n).slice(0,2);
  const pa=typeof phAttrs==='function'?phAttrs(p.n,p.sport||'soccer',p.team):'';
  if(!url)return `<span class="pav"${pa} style="width:${s}px;height:${s}px">${esc(ini)}</span>`;
  return `<span class="pav"${pa} style="width:${s}px;height:${s}px"><span>${esc(ini)}</span><img src="${esc(url)}" alt="${esc(p.n)}" width="${s}" height="${s}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok')" onerror="this.remove()"></span>`}
/* preferred foot footprints SVG + red/yellow cards badge (reference UI style) */
function footIcon(foot){const L=/left|both/i.test(foot||''),R=/right|both/i.test(foot||'')||!L;
  const f1=`<path d="M16 4c4 0 7 4 7 10 0 5-2 9-2 14 0 3 1 5 1 8 0 4-2.5 7-6 7s-5.5-3-5.5-7c0-4 1-7 .5-11-.5-4-1.5-8-1.5-12C9.5 7 12.5 4 16 4z"`;
  return `<svg class="foot-svg" viewBox="0 0 56 48" width="54" height="46" role="img" aria-label="Preferred foot: ${esc(foot||'right')}">${f1} fill="${L?'#fff':'none'}" stroke="#fff" stroke-width="1.6" opacity="${L?1:.48}"/><g transform="translate(56,0) scale(-1,1)">${f1} fill="${R?'#fff':'none'}" stroke="#fff" stroke-width="1.6" opacity="${R?1:.48}"/></g></svg>`}
function cardsIcon(yc,rc){return `<svg class="cards-svg" viewBox="0 0 58 48" width="56" height="46" role="img" aria-label="${yc} yellow, ${rc} red cards"><g transform="rotate(-12 18 24)"><rect x="8" y="8" width="20" height="28" rx="3" fill="#b8253c"/><text x="18" y="26" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-weight="700" font-size="11">${rc}</text></g><g transform="rotate(10 38 26)"><rect x="26" y="10" width="22" height="30" rx="3" fill="#F5E24D"/><text x="37" y="29" text-anchor="middle" fill="#190A3A" font-family="JetBrains Mono,monospace" font-weight="700" font-size="11">${yc}</text></g></svg>`}
/* golden glowing area market-value chart with magenta milestone bubbles (reference UI style) */
function valueChartHero(p){const d=p.hist,hd=p.hd;if(!d||d.length<2)return'<div class="faint" style="font-size:12px">Single valuation on record.</div>';
  const id='vh'+(++_uid),W=420,H=158,L=14,Rp=16,T=34,B=24,hi=Math.max(...d)*1.18||1;
  const x=i=>L+(W-L-Rp)*i/Math.max(1,d.length-1),y=v=>T+(H-T-B)*(1-v/hi);
  const pts=d.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1));const line='M'+pts.join('L');
  const area=line+`L${x(d.length-1).toFixed(1)},${H-B}L${L},${H-B}Z`;
  const picks=uniq([0,Math.floor(d.length/2),d.length-1]);
  const peakIdx=d.indexOf(Math.max(...d));if(!picks.includes(peakIdx)&&d.length>4)picks[1]=peakIdx;
  const bubbles=picks.map(idx=>{const cx=x(idx),cy=Math.max(15,y(d[idx])-16);const val=d[idx]>=10?Math.round(d[idx]):d[idx].toFixed(1);
    return `<g><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12" fill="var(--magenta)" opacity=".88"/><text x="${cx.toFixed(1)}" y="${(cy+3.5).toFixed(1)}" text-anchor="middle" fill="#fff" font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="700">${val}</text></g>`}).join('');
  const lastI=d.length-1,lx=x(lastI),ly=y(d[lastI]);
  const years=uniq([0,Math.floor(d.length*.25),Math.floor(d.length*.5),Math.floor(d.length*.75),lastI]).map(i=>`<text x="${x(i).toFixed(1)}" y="${H-6}" text-anchor="middle" fill="var(--ink-3)" font-family="JetBrains Mono,monospace" font-size="9.5">${esc(String(hd[i]||'').slice(0,4))}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Market value curve"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9b5de5" stop-opacity=".35"/><stop offset="55%" stop-color="#d4b83b" stop-opacity=".58"/><stop offset="100%" stop-color="#F5E24D" stop-opacity=".88"/></linearGradient></defs><path d="${area}" fill="url(#${id})"/><path d="${line}" fill="none" stroke="#F5E24D" stroke-width="2.2" stroke-linejoin="round"/><line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${H-B}" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3" opacity=".8"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4.5" fill="#ff5c77" stroke="#fff" stroke-width="1.4"/>${bubbles}${years}</svg>`}
/* illustrative heat zones (no tracking data) */
function heatmap(pos,seed){const r=rnd('heat'+seed);const Z={GK:[[50,90,1]],CB:[[50,70,1],[32,72,.7],[68,72,.7]],RB:[[84,66,1],[70,50,.6],[60,76,.5]],LB:[[16,66,1],[30,50,.6],[40,76,.5]],DM:[[50,58,1],[34,60,.6],[66,60,.6]],CM:[[50,48,1],[32,52,.7],[68,50,.7]],AM:[[50,36,1],[30,40,.6],[70,40,.6],[50,50,.5]],LM:[[14,44,1],[26,28,.6]],RM:[[86,44,1],[74,28,.6]],LW:[[16,28,1],[30,22,.7],[24,44,.5]],RW:[[84,28,1],[70,22,.7],[76,44,.5]],SS:[[50,26,1],[34,34,.7],[66,34,.7]],ST:[[50,18,1],[38,24,.7],[62,24,.7]]}[pos]||[[50,50,1]];
  const blobs=Z.flatMap(([x,y,w])=>[0,1,2,3].map(i=>{const dx=(r()-.5)*14,dy=(r()-.5)*14;return`<circle cx="${(x+dx)*3}" cy="${(y+dy)*4.2}" r="${34+i*8}" fill="${i<2?'#ffd43b':'#ff6b2c'}" fill-opacity="${(.16*w).toFixed(2)}"/>`}));
  return `<svg class="pitch" viewBox="0 0 300 400" role="img" aria-label="Illustrative zone map for a ${esc(pos)}"><rect width="300" height="400" fill="#1d6b3b"/><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"><rect x="8" y="8" width="284" height="384"/><line x1="8" y1="200" x2="292" y2="200"/><circle cx="150" cy="200" r="34"/><rect x="80" y="8" width="140" height="58"/><rect x="80" y="334" width="140" height="58"/></g>${blobs.join('')}</svg>`}
/* value history with transfer markers */
function valueChart(p){const d=p.hist,hd=p.hd;if(!d||d.length<2)return'<div class="faint" style="font-size:13px">Only one valuation on record.</div>';
  let svg=chart(d,{lo:0,fmt:v=>v<10?v.toFixed(1):Math.round(v),color:COL('soccer'),xl:[fmtMonth(hd[0]),fmtMonth(hd[hd.length-1])],label:'Market value history'});
  const W=600,H=200,L=42,Rp=10,T=10,B=24,n=d.length;const ys=(p.d.tr||[]).filter(r=>r[0]).slice(0,14);let mk='';
  ys.forEach(r=>{const ym=r[0].slice(0,7);let best=-1,bd=1e9;hd.forEach((h,i)=>{const dd=Math.abs((+h.slice(0,4)*12+ +h.slice(5,7))-(+ym.slice(0,4)*12+ +ym.slice(5,7)));if(dd<bd){bd=dd;best=i}});
    if(best<0||bd>6)return;const x=L+(W-L-Rp)*best/Math.max(1,n-1);mk+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${T}" y2="${H-B}" style="stroke:var(--accent);stroke-width:1;stroke-dasharray:3 3;opacity:.7"/><circle cx="${x.toFixed(1)}" cy="${T+4}" r="3.5" style="fill:var(--accent)"><title>${esc(fmtD(r[0]))}: ${esc(PS.teams[r[1]])} → ${esc(PS.teams[r[2]])}${r[4]?' · '+fmtEur(r[4]):''}</title></circle>`});
  return svg.replace(/<\/svg>$/,mk+'</svg>')}
/* comparison bar */
function cmpRow(label,a,b,f,inv){const A=+a||0,B=+b||0,t=A+B||1;const pa=A/t*100,pb=B/t*100;const fa=f?f(a):a,fb=f?f(b):b;const win=inv?(A<B?'h':B<A?'a':''):(A>B?'h':B>A?'a':'');
  return `<div class="stat"><div class="r"><b class="${win==='h'?'pos':''}">${fa}</b><span class="muted">${esc(label)}</span><b class="${win==='a'?'pos':''}">${fb}</b></div><div class="sbar"><i style="flex:${pa};background:${win==='a'?'var(--ink-3)':'var(--accent)'}"></i><i style="flex:${pb};background:${win==='h'?'var(--ink-3)':'var(--ink-2)'}"></i></div></div>`}
/* generic UI bits */
const curTab=(k,def)=>UI.tab[k]||def;
function tabs(k,list,def){const c=curTab(k,def);return `<div class="tabs" role="tablist">${list.map(([v,l])=>`<button role="tab" aria-selected="${c===v}" class="${c===v?'on':''}" data-sh="tab" data-k="${k}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`}
const bdg=(kind)=>({official:'<span class="bdg ok">Official</span>',insider:'<span class="bdg mid">Trusted insider</span>',rumor:'<span class="bdg bad">Rumour</span>',data:'<span class="bdg ok">Record</span>'}[kind]||'');
const secH=(t,sub,extra='')=>`<div class="sec-h"><div><h2>${t}</h2>${sub?`<div class="sub" style="margin:2px 0 0">${sub}</div>`:''}</div>${extra}</div>`;
const blkH=(t,s='')=>`<div class="blk-h">${t}${s?`<span>${s}</span>`:''}</div>`;
/* line-art sport icons, coloured with each sport's theme colour */

/* paths live inside the function: the base app renders before later constants initialise */
function sportIcon(s,size){const p=({
  soccer:'<circle cx="12" cy="12" r="9"/><path d="M12 7.6l3.5 2.5-1.3 4.1H9.8l-1.3-4.1z"/><path d="M12 3v4.6M20.6 9.3l-5.1.8M17.4 19.1l-3.2-4.9M6.6 19.1l3.2-4.9M3.4 9.3l5.1.8"/>',
  basketball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/><path d="M5.7 5.6c2.7 3.3 2.7 9.5 0 12.8M18.3 5.6c-2.7 3.3-2.7 9.5 0 12.8"/>',
  hockey:'<path d="M15.5 3l-5.2 14.3a2.6 2.6 0 0 1-2.4 1.7H3.5v-2.6h3.6"/><ellipse cx="17.3" cy="17.6" rx="3.7" ry="1.5"/><path d="M13.6 17.6v1.3c0 .8 1.7 1.5 3.7 1.5s3.7-.7 3.7-1.5v-1.3"/>',
  tennis:'<circle cx="12" cy="12" r="9"/><path d="M5.2 6.1c3.3 2.9 3.3 8.9 0 11.8M18.8 6.1c-3.3 2.9-3.3 8.9 0 11.8"/>',
  volleyball:'<circle cx="12" cy="12" r="9"/><path d="M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5"/><path d="M12 3c3.6 2.2 5.1 6.4 3.9 10.2M19.8 16.5c-3.7 1.5-8.2.9-10.7-2.3M4.2 16.5C3.6 12.6 5.9 8.4 9.4 6.4"/>'
})[s];const z=size||14;
  return p?`<i class="spi" style="color:var(--${s});width:${z}px;height:${z}px" title="${typeof SPORTS!=='undefined'&&SPORTS[s]||''}" aria-hidden="true"><svg viewBox="0 0 24 24">${p}</svg></i>`:`<i class="dot" style="background:var(--${s},var(--ink-3))"></i>`}
const sportDot=s=>sportIcon(s,15);
const notice=t=>`<div class="note">${t}</div>`;
function mlink(m,o={}){const ft=m.st==='ft',hw=ft&&m.hs>m.as,aw=ft&&m.as>m.hs;
  return `<a class="mrow" href="${lk('match',m.id)}"><span class="mst ${isLive(m)?'live':''}">${o.day&&m.ko?`<span style="display:block;font-size:10px">${esc(fmtDay(m.ko))}</span>`:''}${esc(clock(m))}</span><span class="mt"><span class="tn ${hw?'w':aw?'l':''}">${crest(m.h,16)} ${esc(m.h)}</span><b>${m.st==='ns'?'':m.hs}</b><span class="tn ${aw?'w':hw?'l':''}">${crest(m.a,16)} ${esc(m.a)}</span><b>${m.st==='ns'?'':m.as}</b></span><span class="faint mono" style="font-size:11px;text-align:right;line-height:1.3">${esc(m.short||'')}${m.round?'<br>'+esc(m.round.replace('Matchday ','MD ')):''}</span></a>`}
function groupedMatches(ms,o={}){const g={};ms.forEach(m=>{const cid=matchComp(m);const k=(m.lg||SPORTS[m.sport])+'|'+m.sport+'|'+cid;(g[k]=g[k]||[]).push(m)});
  return Object.keys(g).map(k=>{const[l,s,cid]=k.split('|');return `<div class="card grp"><div class="grp-h">${typeof compBadge==='function'?compBadge(cid,18):sportDot(s)}<a href="${lk('comp',cid)}" style="text-decoration:none;color:inherit;font-weight:600">${esc(l)}</a><span class="faint" style="margin-left:auto;font-weight:400">${g[k].length}</span></div>${g[k].sort((a,b)=>(a.ko||0)-(b.ko||0)).map(m=>mlink(m,o)).join('')}</div>`}).join('')}
/* modal */
function modal(html,cls=''){closeModal();const d=document.createElement('div');d.id='shm';d.className='shm';d.innerHTML=`<div class="shm-bg" data-sh="close"></div><div class="shm-box card ${cls}" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(d);document.body.style.overflow='hidden';const f=d.querySelector('input,select,textarea,button');if(f&&!f.matches('[data-sh=close]'))f.focus()}
function closeModal(){const d=document.getElementById('shm');if(d)d.remove();document.body.style.overflow=''}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
