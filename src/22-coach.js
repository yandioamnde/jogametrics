/* =====================================================================
   Coach profile (#coach/:team): biography and career from Wikidata and
   Wikipedia (public/coach-details.json, built by scripts/update-coach-details.mjs),
   the record since appointment computed from this site's results, fixtures,
   squad, transfers and fan views. A fact that no source states is left out;
   estimates stay labelled as demo.
   ===================================================================== */
const CD={map:null,updated:'',state:''};
function coLoad(){if(CD.state)return;CD.state='loading';
  fetch('coach-details.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{CD.map=j.coaches||{};CD.updated=j.updated||'';CD.state='ok'}).catch(()=>{CD.state='fail'})
    .finally(()=>{if(['coach','sources'].includes(parseRoute().r))render()})}
const coDetails=c=>c&&CD.map?CD.map[c.sport+'|'+fold(c.name)]||null:null;

/* ---------- small formatters ---------- */
function coDate(s){s=String(s||'');if(/^\d{4}-\d{2}-\d{2}$/.test(s))return new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
  if(/^\d{4}-\d{2}$/.test(s))return new Date(s+'-15T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});return s}
function coAge(born){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(born||'')))return null;const b=new Date(born+'T12:00:00'),n=new Date();return n.getFullYear()-b.getFullYear()-((n.getMonth()<b.getMonth()||(n.getMonth()===b.getMonth()&&n.getDate()<b.getDate()))?1:0)}
function coTenure(since,short){const s=Date.parse(since);if(!isFinite(s)||s>Date.now())return'';const a=new Date(s),n=new Date();let m=(n.getFullYear()-a.getFullYear())*12+n.getMonth()-a.getMonth()-(n.getDate()<a.getDate()?1:0);
  const y=Math.floor(m/12);m%=12;if(short)return[y?y+' yr':'',m||!y?m+' mo':''].filter(Boolean).join(' ');return[y?y+(y===1?' year':' years'):'',m||!y?m+(m===1?' month':' months'):''].filter(Boolean).join(' ')}
const coYears=s=>s.from||s.to?`${String(s.from||'?').slice(0,4)} – ${s.to?String(s.to).slice(0,4):'present'}`:'Dates not recorded';
const coRow=(l,v)=>`<div class="co-row"><span>${esc(l)}</span><b>${v}</b></div>`;
const coCard=(title,body,sub)=>`<div class="card pad">${blkH(title,sub||'')}${body}</div>`;
const coEmpty=t=>`<p class="faint">${esc(t)}</p>`;
const coKpi=(l,v,s)=>`<div class="card kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s||''}</div></div>`;

const coTeamName=n=>String(n).replace(' association football team',' football team');

/* ---------- record since appointment (football: from the results embedded in this site) ---------- */
function coRecord(t,since){const from=Date.parse(since);if(!isFinite(from))return null;
  const rs=RES.filter(r=>(r.h===t||r.a===t)&&r.t>=from).sort((a,b)=>a.t-b.t);
  const z=()=>({p:0,w:0,d:0,l:0,gf:0,ga:0,cs:0,blank:0});const T=z(),H=z(),A=z(),comps={},run={w:0,u:0,wl:0},best={w:0,u:0,wl:0};let win=null,loss=null;
  rs.forEach(r=>{const home=r.h===t,gf=home?r.hs:r.as,ga=home?r.as:r.hs,o=gf>ga?'w':gf<ga?'l':'d';const c=comps[r.comp]||(comps[r.comp]=z());
    [T,home?H:A,c].forEach(x=>{x.p++;x[o]++;x.gf+=gf;x.ga+=ga;if(!ga)x.cs++;if(!gf)x.blank++});
    run.w=o==='w'?run.w+1:0;run.u=o!=='l'?run.u+1:0;run.wl=o!=='w'?run.wl+1:0;Object.keys(best).forEach(k=>best[k]=Math.max(best[k],run[k]));
    if(gf>ga&&(!win||gf-ga>win.m))win={r,m:gf-ga};if(ga>gf&&(!loss||ga-gf>loss.m))loss={r,m:ga-gf}});
  const first=RES.length?Math.min(...RES.map(r=>r.t)):0;
  return{rs,T,H,A,comps,best,win,loss,partial:from<first,first}}
const coPct=(a,b)=>b?Math.round(a/b*100)+'%':'–';
const coPpg=x=>x&&x.p?((x.w*3+x.d)/x.p).toFixed(2):'–';
const coGame=(r)=>{const m=resM(r);return`<a href="${lk('match',m.id)}">${esc(r.h)} ${r.hs}–${r.as} ${esc(r.a)}</a><span class="faint"> · ${esc(fmtDate(r.t))}</span>`};

/* ---------- tabs ---------- */
function coFixtures(t,sport){const list=MATCHES.filter(m=>m.sport===sport&&m.ko>Date.now()&&m.st==='ns'&&(cn(m.h)===t||cn(m.a)===t)).sort((a,b)=>a.ko-b.ko).slice(0,5);
  return coCard('Next fixtures',list.map(m=>mlink(m,{day:true})).join('')||coEmpty('No upcoming fixtures in this data.'))}
function coBio(c,d){if(!c)return coCard('Biography',coEmpty('No coach is listed for this team.'));
  if(CD.state==='loading'||!CD.state)return coCard('Biography','<p class="faint" role="status">Loading background…</p>');
  if(CD.state==='fail')return coCard('Biography',coEmpty('The background file could not be loaded.'));
  if(!d||!d.bio)return coCard('Biography',coEmpty('No verified biography was found for this coach, so none is shown.'));
  return coCard('Biography',`${String(d.bio).split(/\r?\n/).map(p=>`<p class="co-bio">${esc(p)}</p>`).join('')}`)}
function coFacts(c,d){if(!c)return'';const age=coAge(d&&d.born)||c.age;
  const rows=[['Born',d&&d.born?esc(coDate(d.born))+(age?` <span class="faint">(age ${age})</span>`:''):age?'Age '+esc(age):''],['Birthplace',d&&d.birthplace?esc(d.birthplace):''],
    ['Citizenship',d&&d.citizenship?esc(d.citizenship.join(', ')):esc(c.nat||'')],['Height',d&&d.height?esc(d.height)+' cm':''],['Played as',d&&d.position?esc(d.position.join(', ')):''],['Languages',d&&d.languages?esc(d.languages.join(', ')):''],
    ['Appointed',c.since?esc(coDate(c.since)):''],['Time in charge',esc(coTenure(c.since))],['Contract until',c.until?esc(c.until):''],['Preferred shape',c.form?esc(c.form):'']].filter(x=>x[1]);
  return coCard('Personal details',rows.map(x=>coRow(x[0],x[1])).join(''))}
function coGlance(d){if(!d)return'';const man=d.managerial||[],play=d.playing||[],prev=man.filter(s=>s.to).sort((a,b)=>String(b.to).localeCompare(String(a.to)))[0];
  const rows=[['Coaching spells listed',man.length||''],['Previous coaching job',prev?esc(prev.team)+` <span class="faint">${esc(coYears(prev))}</span>`:''],['Teams played for',play.length?new Set(play.map(s=>s.team)).size:''],['Honours and awards listed',d.awards?d.awards.length:'']].filter(x=>x[1]!=='');
  return rows.length?coCard('Career at a glance',rows.map(x=>coRow(x[0],x[1])).join('')):''}
function coRecent(t,rec,sport){const list=rec?rec.rs.slice(-6).reverse():null;
  if(list)return coCard('Latest results under this coach',list.map(r=>`<div class="co-res">${pill(outcome({h:r.h,a:r.a,hs:r.hs,as:r.as},t))}<span>${coGame(r)}</span></div>`).join('')||coEmpty('No results since the appointment yet.'));
  const ms=MATCHES.filter(m=>m.sport===sport&&m.st==='ft'&&(cn(m.h)===t||cn(m.a)===t)).sort((a,b)=>b.ko-a.ko).slice(0,6);
  return coCard('Latest results',ms.map(m=>mlink(m,{day:true})).join('')||coEmpty('No results for this team in this data.'))}
function coCareer(d){if(!d||(!d.managerial&&!d.playing))return coCard('Career',coEmpty(CD.state==='loading'?'Loading…':'No career history is recorded for this coach.'));
  const man=(d.managerial||[]).slice().reverse(),play=(d.playing||[]).slice().reverse();const total=k=>play.reduce((a,s)=>a+(s[k]||0),0),has=play.some(s=>s.apps!=null);
  return `${man.length?`<div class="card" style="overflow:hidden;margin-bottom:12px"><div class="grp-h">Coaching career</div><div class="tblw"><table class="ptbl co-tbl"><thead><tr><th>Team</th><th>Years</th><th class="r">Length</th></tr></thead><tbody>${man.map(s=>{const a=+String(s.from).slice(0,4),b=s.to?+String(s.to).slice(0,4):new Date().getFullYear();return`<tr style="cursor:default"><td>${esc(coTeamName(s.team))}</td><td class="mono">${esc(coYears(s))}</td><td class="r mono">${a?(b-a<1?'<1 yr':(b-a)+' yr'):'–'}</td></tr>`}).join('')}</tbody></table></div></div>`:coCard('Coaching career',coEmpty('No coaching spells are recorded for this coach.'))}
    ${play.length?`<div class="card" style="overflow:hidden"><div class="grp-h">Playing career${has?`<span class="faint" style="margin-left:auto;font-weight:400">${total('apps')} listed appearances, ${total('goals')} goals or points</span>`:''}</div><div class="tblw"><table class="ptbl co-tbl"><thead><tr><th>Team</th><th>Years</th><th class="r">Apps</th><th class="r">Goals</th></tr></thead><tbody>${play.map(s=>`<tr style="cursor:default"><td>${esc(coTeamName(s.team))}</td><td class="mono">${esc(coYears(s))}</td><td class="r mono">${s.apps!=null?+s.apps:'–'}</td><td class="r mono">${s.goals!=null?+s.goals:'–'}</td></tr>`).join('')}</tbody></table></div></div>`:''}
    <p class="faint co-src">This history can be incomplete or behind. Spells without a date are listed as such.</p>`}
function coHonours(d){const list=d&&d.awards||[];
  return coCard('Honours and awards',(list.map(a=>coRow(a.name,a.years.length?`<span class="mono">${esc(a.years.join(', '))}</span>`:'<span class="faint">year not recorded</span>')).join('')||coEmpty(CD.state==='loading'?'Loading…':'No honours are recorded for this coach. That does not mean there are none.'))+'<p class="faint co-src">This list is incomplete: many club trophies are missing.</p>')}
function coLeague(t,sport){const league=sport==='basketball'?'nba':sport==='hockey'?'nhl':'';if(!league)return'';
  return dhAsync([['standings',{sport,league}]],data=>{if(dhBad(data))return coCard('This season',coEmpty('The live standings could not be loaded.'));
    const hit=dhStandGroups(data).flatMap(g=>g.entries.map(e=>({g:g.name,e}))).find(x=>cn((x.e.team||{}).displayName||'')===t);if(!hit)return coCard('This season',coEmpty('This team is not in the live '+league.toUpperCase()+' standings.'));
    const s={};(hit.e.stats||[]).forEach(x=>s[x.name]=x.displayValue);
    const rows=[['Conference',hit.g],['Record',s.overall||(s.wins!=null?s.wins+'-'+s.losses:'')],['Win percentage',s.winPercent],['League points',sport==='hockey'?s.points:''],['Seed',s.playoffSeed],['Home',s.Home],['Away',s.Road],['Points scored per game',s.avgPointsFor],['Points allowed per game',s.avgPointsAgainst],['Streak',s.streak]].filter(x=>x[1]!=null&&x[1]!=='');
    return coCard('This season (live)',rows.map(x=>coRow(x[0],esc(x[1]))).join('')+'<p class="faint co-src">The team record may include games coached by someone else.</p>',league.toUpperCase())},dhSkel(3))}
function coRecordTab(t,c,rec){const sport=c?c.sport:'soccer';
  if(sport!=='soccer')return coLeague(t,sport)||coCard('Record',coEmpty('There is no results feed for this sport that can be tied to a coach.'));
  if(!rec)return coCard('Record since appointment',coEmpty('The appointment date is not known, so no record is attributed to this coach.'));
  if(!rec.rs.length)return coCard('Record since appointment',coEmpty('This site has no results for the team since the appointment.'));
  const line=(l,x)=>`<tr style="cursor:default"><td>${esc(l)}</td><td class="r mono">${x.p}</td><td class="r mono">${x.w}</td><td class="r mono">${x.d}</td><td class="r mono">${x.l}</td><td class="r mono">${x.gf}–${x.ga}</td><td class="r mono">${coPct(x.w,x.p)}</td><td class="r mono">${coPpg(x)}</td></tr>`;
  const table=(title,rows)=>`<div class="card" style="overflow:hidden;margin-bottom:12px"><div class="grp-h">${title}</div><div class="tblw"><table class="ptbl"><thead><tr><th></th><th class="r">P</th><th class="r">W</th><th class="r">D</th><th class="r">L</th><th class="r">Goals</th><th class="r">Win</th><th class="r">Pts/g</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  const T=rec.T,seasons={};rec.rs.forEach(r=>(seasons[r.season]=seasons[r.season]||[]).push(r));
  const sum1=l=>l.reduce((x,r)=>{const home=r.h===t,gf=home?r.hs:r.as,ga=home?r.as:r.hs;x.p++;x[gf>ga?'w':gf<ga?'l':'d']++;x.gf+=gf;x.ga+=ga;return x},{p:0,w:0,d:0,l:0,gf:0,ga:0});
  return `${rec.partial?`<div class="note">This site's results begin on ${esc(fmtDate(rec.first))}, so the early part of this spell is not counted.</div>`:''}
    <div class="kpis">${coKpi('Goals per game',(T.gf/T.p).toFixed(2),'conceded '+(T.ga/T.p).toFixed(2))}${coKpi('Clean sheets',T.cs,coPct(T.cs,T.p)+' of games')}${coKpi('Failed to score',T.blank,coPct(T.blank,T.p)+' of games')}${coKpi('Goal difference',(T.gf-T.ga>=0?'+':'')+(T.gf-T.ga),T.gf+' scored, '+T.ga+' conceded')}</div>
    ${table('Home and away',line('All games',T)+line('Home',rec.H)+line('Away',rec.A))}
    ${table('By season',Object.keys(seasons).sort().reverse().map(s=>line(s,sum1(seasons[s]))).join(''))}
    ${table('By competition',Object.entries(rec.comps).sort((a,b)=>b[1].p-a[1].p).map(([k,x])=>line(k,x)).join(''))}
    <div class="cgrid">${coCard('Runs',coRow('Longest winning run',rec.best.w+' games')+coRow('Longest unbeaten run',rec.best.u+' games')+coRow('Longest run without a win',rec.best.wl+' games'))}
    ${coCard('Landmarks',coRow('Biggest win',rec.win?coGame(rec.win.r):'–')+coRow('Heaviest defeat',rec.loss?coGame(rec.loss.r):'–'))}</div>
    ${coCard('Form, last 15',`<div class="co-form">${rec.rs.slice(-15).map(r=>pill(outcome({h:r.h,a:r.a,hs:r.hs,as:r.as},t))).join('')}</div><p class="faint co-src">Oldest first. Computed from this site's results since 2022-23; it is not an official record.</p>`)}`}
function coSquad(t,c){const sport=c?c.sport:'soccer';
  if(sport!=='soccer'){const list=typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.filter(p=>p.sport===sport&&cn(p.team)===t):[];
    return coCard('Players tracked for this team',list.map(p=>`<div class="co-row"><span>${plLink(p)||esc(p.n)}</span><b class="faint">${esc(p.pos)} · ${esc(p.age)} yrs</b></div>`).join('')||coEmpty('No tracked players for this team.'))}
  const roster=plTeamPlayers(t),xi=lineup(t).xi.filter(s=>s.p),by=f=>roster.slice().sort(f);const people=l=>l.map(p=>coRowP(p)).join('')||coEmpty('No tracked players.');
  return `<div class="kpis">${coKpi('Tracked players',roster.length)}${coKpi('Squad value',roster.length?fm(sum(roster,p=>p.val)):'–','Jun 2025')}${coKpi('Average age',roster.length?avg(roster,p=>p.age).toFixed(1):'–')}${coKpi('Projected XI age',xi.length?avg(xi,s=>s.p.age).toFixed(1):'–',xi.length+' of 11 slots filled')}</div>
    <div class="cgrid">${coCard('Most valuable',people(by((a,b)=>b.val-a.val).slice(0,6)))}${coCard('Youngest',people(by((a,b)=>a.age-b.age||b.val-a.val).slice(0,6)))}</div>
    <div class="card pad" style="margin-top:12px">${blkH('Playing style '+DEMO,'estimates, no tracking data')}${coRow('Preferred shape',esc(c&&c.form||'Not recorded'))}${coRow('Pressing style',['High press','Mid block','Counter press','Low block'][hash('pr'+t)%4])}${coRow('Substitutions per game',(2.6+rnd('coach'+t)()*1.8).toFixed(1))}</div>`}
const coRowP=p=>`<div class="co-row"><span>${plLink(p)}</span><b class="mono">${fm(p.val)} <span class="faint">${esc(p.age)} yrs</span></b></div>`;
function coTransfers(t){const arr=NEWS.filter(n=>n.kind==='transfer'&&n.to===t),dep=NEWS.filter(n=>n.kind==='transfer'&&n.from===t),sp=sum(arr,n=>n.fee),inc=sum(dep,n=>n.fee);
  const list=(title,l)=>`<div class="card"><div class="grp-h">${title}</div>${l.map(n=>`<div class="co-row" style="padding:7px 14px"><span>${plLink(PLI[n.pl[0]])}</span><b class="mono">${n.fee?fmtEur(n.fee):'–'}</b></div>`).join('')||'<div class="empty">None</div>'}</div>`;
  return `<div class="kpis">${coKpi('Bought',fmtEur(sp),arr.length+' players')}${coKpi('Sold',fmtEur(inc),dep.length+' players')}${coKpi('Net',(inc-sp>=0?'+':'−')+fmtEur(Math.abs(inc-sp)),'since Jun 2025')}</div>${notice('Counts the tracked players only and is not split by coach.')}<div class="cgrid">${list('Bought',arr)}${list('Sold',dep)}</div>`}
function coReviews(t){const tags=['Bus parker','Gegenpressing','Flexible tactician','Stubborn','Youth developer','Great in cups'],tv=SD.tags['c'+t]||{},mine=SD.mvVotes['coach'+t];
  const i=TI[t]||{},cur=teamSeason(t,FX&&FX.season);const odds=Math.round(clamp(55-ppg(cur.T)*17-(i.rank?(30-i.rank)*.3:0),3,70));
  return `<div class="card pad">${blkH('Style tags '+DEMO,'click to add your vote')}<div class="chips">${tags.map(g=>`<button class="chip ${tv[g]?'on':''}" data-sh="tagc" data-t="${esc(t)}" data-v="${esc(g)}">${esc(g)} <b>${Math.floor(rnd('ct'+t+g)()*300)+(tv[g]?1:0)}</b></button>`).join('')}</div></div>
    <div class="card pad" style="margin-top:12px">${blkH('Rate the coach','half stars, saved with your data')}<div class="rate">${[1,2,3,4,5,6,7,8,9,10].map(v=>`<button class="${(mine||0)>=v/2?'on':''}" data-sh="ratec" data-t="${esc(t)}" data-v="${v/2}" aria-label="${v/2} stars">★</button>`).join('')}</div><div class="muted" style="font-size:13px">${mine?'Your rating: '+mine+' ★':'You have not rated this coach.'}</div></div>
    ${cur.T.p?`<div class="card pad" style="margin-top:12px">${blkH('Job security '+DEMO,'a made-up formula from results and rating, not betting odds')}${coRow('Estimated chance of leaving by season end',odds+'%')}</div>`:''}`}

/* ---------- sources and licences: the one place credits are shown ----------
   Biographies are Wikipedia text under CC BY-SA 4.0, which requires credit, so every article is linked here. */
function vSources(){coLoad();
  const link=(href,label)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const bios=CD.map?Object.entries(CD.map).filter(([,d])=>d.wiki&&d.bio).map(([,d])=>d.wiki).sort((a,b)=>a.localeCompare(b)):[];
  const checked=(typeof COACH_LIVE!=='undefined'?COACH_LIVE.items:[]).filter(x=>/^https:\/\//.test(x.source||''));
  return `<div class="dh"><div class="dh-head"><div><h1>Sources and licences</h1><div class="muted">Where the data on this site comes from.</div></div></div>
    <div class="card pad ac-doc"><h2>Data</h2><ul><li>${link('https://www.espn.com','ESPN')}: live scores, tables, squads, statistics, news and logos.</li><li>${link('https://www.thesportsdb.com','TheSportsDB')}: volleyball, some hockey and player photos.</li>
    <li>Transfermarkt data through the open ${link('https://github.com/salimt/football-datasets','salimt/football-datasets')} dump: player values, transfers and injuries.</li><li>${link('https://fixturedownload.com','fixturedownload.com')}: football fixtures and results.</li>
    <li>${link('https://www.wikidata.org','Wikidata')} (CC0): coaches and their careers. Wikimedia Commons and FlagCDN: photos and flags.</li></ul>
    ${checked.length?`<h2>Appointments checked by hand</h2><p>Where Wikidata states no current head coach, or an old one, the appointment was checked against these reports.</p><ul>${checked.map(x=>`<li>${link(esc(x.source),esc(x.name+', '+x.team))} <span class="faint">checked ${esc(coDate(x.checked))}</span></li>`).join('')}</ul>`:''}
    <h2>Coach biographies</h2><p>Biographies are shortened from the English Wikipedia articles below, written by their contributors and licensed under ${link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}. Pronunciation guides were removed. Collected ${esc(coDate(CD.updated))}.</p>
    <p class="co-credits">${bios.map(t=>link('https://en.wikipedia.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_')),esc(t))).join(', ')||(CD.state==='fail'?'The list could not be loaded.':'Loading…')}</p></div></div>`}

/* ---------- page ---------- */
function vCoach(name){const dec=decodeURIComponent(name);const c=typeof coachOf==='function'?(coachOf(dec)||COACH_LIST.find(x=>fold(x.name)===fold(dec))):null;
  const t=c?cn(c.team):cn(dec);if(!TI[t]&&!c)return notFound('Coach','#players');coLoad();
  const sport=c?c.sport:'soccer',d=coDetails(c),rec=sport==='soccer'&&c&&c.since?coRecord(t,c.since):null;
  const my=SD.coachNames[t]||(c?c.name:''),age=coAge(d&&d.born)||(c&&c.age)||'';
  const tabs_=[['overview','Overview'],['career','Career'],['honours','Honours'],['record','Record'],['squad','Squad & style'],...(sport==='soccer'?[['transfers','Transfers']]:[]),['reviews','Fan views']];
  let tab=curTab('coach'+t,'overview');if(!tabs_.some(x=>x[0]===tab))tab='overview';
  const body=tab==='career'?coCareer(d):tab==='honours'?coHonours(d):tab==='record'?coRecordTab(t,c,rec):tab==='squad'?coSquad(t,c):tab==='transfers'?coTransfers(t):tab==='reviews'?coReviews(t)
    :`<div class="cgrid">${coBio(c,d)}${coFacts(c,d)}</div><div class="cgrid" style="margin-top:12px">${coRecent(t,rec,sport)}${coFixtures(t,sport)}</div>${coGlance(d)?`<div style="margin-top:12px">${coGlance(d)}</div>`:''}${sport==='basketball'||sport==='hockey'?`<div style="margin-top:12px">${coLeague(t,sport)}</div>`:''}`;
  const fig=figure({coach:true,team:t,label:'Head coach of '+t});
  const photo=c&&c.img?`<img class="coach-hero-img" src="${esc(c.img)}" alt="${esc(my)}" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><div style="display:none">${fig}</div>`:fig;
  const kpis=rec&&rec.rs.length?[coKpi('Time in charge',esc(coTenure(c.since,true))||'–','since '+esc(coDate(c.since))),coKpi('Games on record',rec.T.p,`${rec.T.w}W ${rec.T.d}D ${rec.T.l}L`),coKpi('Win rate',coPct(rec.T.w,rec.T.p),rec.partial?'part of the spell':'since appointment'),coKpi('Points per game',coPpg(rec.T),'3 for a win, 1 for a draw')]
    :[coKpi('Time in charge',c&&esc(coTenure(c.since,true))||'–',c&&c.since?'since '+esc(coDate(c.since)):'date not known'),coKpi('Age',age||'–'),coKpi('Coaching spells',d&&d.managerial?d.managerial.length:'–','recorded'),coKpi('Honours',d&&d.awards?d.awards.length:'–','recorded')];
  const line=[c&&c.nat?`${esc(c.nat)} ${crest(c.nat,15)}`:'',age?'Age '+esc(age):'',d&&d.birthplace?'Born in '+esc(d.birthplace):'',c&&c.until?'Contract to '+esc(c.until):''].filter(Boolean).join(' · ');
  return `<div class="crumb"><a href="${TI[t]?lk('team',t):'#players'}">${esc(t)}</a> / Head Coach</div><div class="card th"><div class="th-top" style="align-items:flex-start"><div class="fig-wrap"><div class="fig-box small coach-photo-box">${photo}</div><div class="faint" style="font-size:10px;text-align:center">${c&&c.img?'Coach portrait':'Illustrated placeholder'}</div></div>
    <div style="min-width:0;flex:1"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">${crest(t,22)}<b>${esc(t)}</b><span class="bdg ok">${esc(SPORTS[sport])}</span>${c&&c.form?`<span class="bdg k">${esc(c.form)}</span>`:''}${c&&c.verified?`<span class="bdg">Checked ✓ ${esc(c.verified)}</span>`:''}</div>
    <h1 style="font-size:28px">${esc(my||'Head coach')}</h1>${c&&my!==c.name?`<div class="faint" style="font-size:12px">Your label. The details shown are for ${esc(c.name)}.</div>`:''}<div class="muted" style="font-size:13px;margin:4px 0 10px">${line}</div>
    <label class="inl">Custom label <input id="coachname" data-t="${esc(t)}" value="${esc(my)}" placeholder="Type a name" maxlength="40"></label>
    <div class="kpis" style="margin:12px 0 0">${kpis.join('')}</div></div></div></div>
    ${c&&!c.verified?'<div class="note">This appointment comes from the site\'s built-in list and has not been independently confirmed. It may be out of date: check the biography.</div>':''}
    ${tabs('coach'+t,tabs_,'overview')}<div class="tabbody">${body}</div>`}
