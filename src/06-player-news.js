/* =====================================================================
   views: player page, news feed and news item
   ===================================================================== */
function commentsBox(key,title='Discussion'){const l=SD.comments[key]||[];
  return `<div class="card pad" style="margin-top:12px"><div class="blk-h">${title}<span>${l.length} ${l.length===1?'comment':'comments'} · saved in this browser only</span></div>
  <form data-sh-form="comment" data-key="${esc(key)}" class="cform"><textarea name="t" maxlength="500" placeholder="Add a comment" required aria-label="Comment"></textarea><button class="btn pri" type="submit">Post</button></form>
  ${l.map(c=>`<div class="cmt"><b>${esc(c.a)}</b> <span class="faint" style="font-size:12px">${esc(fmtDT(c.ts))}</span><p>${esc(c.t)}</p><span class="btns"><button class="btn sm" data-sh="clike" data-id="${c.id}">♥ ${c.likes||0}</button><button class="btn sm" data-sh="cdel" data-key="${esc(key)}" data-id="${c.id}">Delete</button></span></div>`).join('')||'<div class="faint" style="font-size:13px;margin-top:8px">Be the first to comment.</div>'}</div>`}
function pollBox(key,q,opts){const mine=SD.polls[key];const r=rnd('poll'+key);const base=opts.map(()=>20+Math.floor(r()*60));
  const tot=sum(base)+(mine?40:0);const bonus=opts.map(o=>o===mine?40:0);
  return `<div class="card pad" style="margin-top:12px"><div class="blk-h">Quick poll ${DEMO}</div><div style="font-weight:600;margin-bottom:8px">${esc(q)}</div>${opts.map((o,i)=>{const v=Math.round((base[i]+bonus[i])/tot*100);return`<button class="poll ${mine===o?'on':''}" data-sh="poll" data-k="${esc(key)}" data-v="${esc(o)}"><i style="width:${mine?v:0}%"></i><span>${esc(o)}</span><b class="mono">${mine?v+'%':''}</b></button>`}).join('')}<div class="faint" style="font-size:11px">${mine?'Thanks, your vote is saved. The other votes are a demo audience.':'Vote to see the split.'}</div></div>`}
/* ---------- multi-sport player profile ---------- */
function vMsPlayer(mp){
  const labs=mp.live&&mp.sport==='tennis'?['RANK','POINTS','PREVIOUS']:mp.live&&mp.sport==='volleyball'?['ROLE','HEIGHT','INFO']:{basketball:['PPG','RPG','APG'],tennis:['WINS','TITLES','WIN %'],hockey:['GOALS','ASSISTS','POINTS'],volleyball:['PTS/MATCH','BLOCKS/S','ATK %']}[mp.sport]||['STAT 1','STAT 2','STAT 3'];
  const r=rnd('msat'+mp.id);const o=mp.ovr;
  const axes=[['ATT','Attacking',Math.round(clamp(o-3+(r()-.5)*10,55,98))],['CRE','Creativity',Math.round(clamp(o-5+(r()-.5)*12,50,97))],['DEF','Defending',Math.round(clamp(o-10+(r()-.5)*16,45,95))],['TAC','Tactical',Math.round(clamp(o-4+(r()-.5)*10,55,97))],['TEC','Technical',Math.round(clamp(o-2+(r()-.5)*8,58,98))]];
  const sc=(mp.ovr/10).toFixed(1),fan=clamp((mp.ovr-48)/10,3.2,4.9).toFixed(1);
  const cObj=typeof coachOf==='function'?coachOf(mp.team):null;
  const liveBadge=mp.live?REAL:DEMO;
  return `<div class="crumb"><a href="#players">Players</a> / ${esc(SPORTS[mp.sport])} / ${esc(mp.n)}</div>
  <section class="card pl-showcase">
    <div class="pl-grid">
      <div class="pl-bio">
        <div class="pl-club-line">${crest(mp.team,24)} <span>${esc(mp.team)}</span> <span class="bdg ok">${esc(mp.pos)}</span></div>
        <div class="pl-name-row"><h1>${esc(mp.n)}</h1><span class="pl-num mono">${esc(SPORTS[mp.sport])}</span></div>
        <div class="pl-meta">
          ${mp.age?`<div><span class="gold-l">Age:</span> ${mp.age}</div>`:''}
          ${mp.h?`<div><span class="gold-l">Height:</span> ${esc(mp.h)}</div>`:''}
          <div><span class="gold-l">Season / Tour:</span> ${esc(mp.contract||'2026-27')}${mp.gp?' · '+mp.gp+' GP':''}</div>
          ${mp.nat?`<div><span class="gold-l">Nationality:</span> ${esc(mp.nat)} ${crest(mp.nat,16)}</div>`:''}
          ${cObj?`<div><span class="gold-l">Coach:</span> <a class="tl" href="${lk('coach',cObj.team)}">${esc(cObj.name)}</a></div>`:''}
        </div>
        <div class="btns" style="margin-top:12px">
          ${mp.espnId&&mp.lg?`<a class="btn sm pri" href="${lk('dplayer',mp.sport,mp.lg,mp.espnId)}" style="text-decoration:none">Live ESPN stats →</a>`:''}
          <a class="btn sm" href="#analytics" style="text-decoration:none">${esc(SPORTS[mp.sport])} Tactics &amp; Analytics →</a>
        </div>
      </div>
      <div class="pl-valcol">
        <div class="price-row"><div class="price-pill"><div class="faint" style="font-size:11px">Overall Impact Rating ${DERIVED}</div><div class="price-big mono">${sc} / 10</div></div><div class="price-arrow up">↑</div></div>
        <div class="attr-list" style="margin-top:14px">${axes.map(([code,full,val])=>`<div class="attr"><span class="muted"><b>${code}</b> ${esc(full)}</span><span class="bar"><i style="width:${val}%;background:var(--accent)"></i></span><span class="mono" style="text-align:right;font-weight:700">${val}</span></div>`).join('')}</div>
      </div>
      <div class="pl-photocol"><div class="halo-stage"><div class="halo-disc"></div>${mp.img?`<img class="halo-img portrait" src="${esc(mp.img)}" alt="${esc(mp.n)}" referrerpolicy="no-referrer" data-onerror="rm">`:''}</div></div>
    </div>
    <div class="pl-bottom">
      <div class="pl-counters">
        <div class="pl-cnt"><span class="pl-ci">01</span><span>${labs[0]}</span><b class="mono">${esc(String(mp.s1))}</b></div>
        <div class="pl-cnt"><span class="pl-ci">02</span><span>${labs[1]}</span><b class="mono">${esc(String(mp.s2))}</b></div>
        <div class="pl-cnt"><span class="pl-ci">03</span><span>${labs[2]}</span><b class="mono">${esc(String(mp.s3))}</b></div>
        <div class="faint" style="font-size:11px">${esc(SPORTS[mp.sport])} 2026–27 profile ${liveBadge}</div>
      </div>
      <div class="pl-rings">
        ${donutRing(mp.ovr,'Impact Score',sc+' / 10')}
        ${donutRing(Math.round(+fan/5*100),'Fan Rating',fan+' ★')}
        ${donutRing(Math.round(avg(axes,x=>x[2])),'Skill Avg',Math.round(avg(axes,x=>x[2]))+' / 99')}
      </div>
      <div class="pl-radar-mini">${radar(axes,'var(--accent)',230)}</div>
    </div>
  </section>
  ${commentsBox('pl'+mp.id,'Player discussion')}`;
}
/* ---------- player ---------- */
function vPlayer(id){if(typeof MS_BY_ID!=='undefined'&&MS_BY_ID[id])return vMsPlayer(MS_BY_ID[id]);const p=PLI[+id];if(!p)return notFound('Player','#players');const tab=curTab('pl'+p.id,'overview');const L=plLatest(p),inj=plInjury(p),fan=plFan(p),score=plScore(p),gk=isGK(p);
  const ds=p.ch==null||p.ch<=-1?0:p.val-p.val/(1+p.ch);const watch=SD.watch.includes(p.id);
  const tabL=[['overview','Overview & stats'],['dossier','Scouting dossier'],['skills','Skills insight'],['health','Health'],['transfers','Transfers & value'],['injuries','Injuries & discipline'],['reviews','Fan reviews']];
  const lastI=(p.d.inj||[])[0];const status=inj?`<span class="bdg bad">Injured · back around ${esc(fmtD(inj[3]))}</span>`:`<span class="bdg ok">No current injury on record</span>`;
  let body='';
  if(tab==='dossier')body=skDossier(p);
  if(tab==='skills')body=skProBlock(p);
  if(tab==='health')body=hlProBlock(p);
  if(tab==='overview'){const by=pseasons(p);const show=UI.pss?by:by.slice(0,6);const tot=by.reduce((t,g)=>{t.apps+=g.apps;t.g+=g.g;t.a+=g.a;t.cs+=g.cs;t.ga+=g.ga;t.yc+=g.yc;t.rc+=g.rc;return t},{apps:0,g:0,a:0,cs:0,ga:0,yc:0,rc:0});
    const axes=playerAttrs(p);
    const form=lastOf(p.tk,12);
    body=`<div class="cgrid"><div class="card pad">${blkH('Attribute Overview (ATT · CRE · DEF · TAC · TEC) '+DERIVED,'0–99 scale')}<div style="max-width:290px;margin:0 auto">${radar(axes,'var(--accent)',260)}</div><div class="attr-list">${axes.map(([code,full,val])=>`<div class="attr"><span class="muted"><b>${code}</b> ${esc(full)}</span><span class="bar"><i style="width:${val}%;background:var(--accent)"></i></span><span class="mono" style="text-align:right;font-weight:700">${val}</span></div>`).join('')}</div></div>
    <div class="card pad">${blkH('Zone map '+DEMO,'illustrative, no tracking data')}<div style="max-width:200px;margin:0 auto">${heatmap(p.pos,p.id)}</div><div class="faint" style="font-size:11px;text-align:center;margin-top:6px">Typical zones for a ${esc(p.posFull)}</div></div></div>
    <div class="card pad" style="margin-top:12px">${blkH('Season statistics '+REAL,'all competitions')}<div class="facts" style="margin-top:0"><div class="fact"><div class="l">Apps</div><div class="v">${tot.apps}</div></div><div class="fact"><div class="l">${gk?'Clean sheets':'Goals'}</div><div class="v">${gk?tot.cs:tot.g}</div></div><div class="fact"><div class="l">${gk?'Conceded':'Assists'}</div><div class="v">${gk?tot.ga:tot.a}</div></div></div>
    <div class="tblw"><table class="stbl"><thead><tr><th>Season</th><th>Club</th><th>Apps</th><th>${gk?'CS':'G'}</th><th>${gk?'GA':'A'}</th><th>Cards</th></tr></thead><tbody>${show.map(g=>`<tr><td>${esc(fmtSeason(g.s))}</td><td style="max-width:150px;overflow:hidden;text-overflow:ellipsis">${esc(g.teams.join(', '))}</td><td>${g.apps}</td><td class="w">${gk?g.cs:g.g}</td><td>${gk?g.ga:g.a}</td><td>${g.yc}${g.rc?' · '+g.rc+' red':''}</td></tr>`).join('')}</tbody></table></div>${by.length>6?`<div class="btns" style="margin-top:6px"><button class="btn sm" data-sh="pss">${UI.pss?'Fewer seasons':'All '+by.length+' seasons'}</button></div>`:''}
    ${L?`<div class="blk-h" style="margin-top:14px">${esc(fmtSeason(L.s))} by competition</div>${L.rows.map(r=>`<div class="attr" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(r.comp)} <span class="faint">· ${esc(r.team)}</span></span><span class="mono">${r.apps} apps · ${gk?r.cs+' CS':r.g+' G · '+r.a+' A'}</span></div>`).join('')}`:''}
    <div class="faint" style="font-size:11px;margin-top:8px">Shots, passes, tackles, xG and minutes are not tracked, so they are not shown.</div></div>
    <div class="card pad" style="margin-top:12px">${blkH('Last 12 games of '+esc(p.tk),'team results: player match logs are not in the data')}${form.map(m=>`<a class="hrow" href="${lk('match',m.id)}" style="text-decoration:none;color:inherit"><span class="mono faint">${esc(shortDate(m.ko))}</span><span class="tn ${m.hs>m.as?'w':''}">${esc(m.h)}</span><b class="mono">${m.hs}–${m.as}</b><span class="tn ${m.as>m.hs?'w':''}">${esc(m.a)}</span><span class="faint mono">${esc(m.short)}</span><span>${pill(outcome({h:m.h,a:m.a,hs:m.hs,as:m.as},p.tk))}</span></a>`).join('')||'<div class="faint">No recent games.</div>'}</div>
    ${p.d.nat&&p.d.nat[0]?`<div class="card pad" style="margin-top:12px">${blkH('International')}<div class="attr" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(p.d.nat[4]||p.nat)}${p.d.nat[2]?` <span class="faint">· debut ${esc(fmtD(p.d.nat[2]))}</span>`:''}</span><span class="mono">${p.d.nat[0]} caps · ${p.d.nat[1]} goals</span></div></div>`:''}`}
  if(tab==='transfers'){const tr=(p.d.tr||[]);const opts=rumorOptions(p);const mine=SD.rumor['p'+p.id];
    body=`<div class="card pad">${blkH('Market value over the career '+REAL,'dashed lines mark transfers · €m')}${valueChart(p)}</div>
    <div class="card" style="margin-top:12px;overflow:hidden"><div class="grp-h">Transfer history ${REAL}</div>${tr.length?tr.map(r=>`<div class="tr-row"><span class="mono faint" style="font-size:12px;width:74px">${esc(fmtD(r[0]))}</span><span style="min-width:0"><div class="path" style="color:var(--ink)">${teamLink(psTeam(r[1]))} → ${teamLink(psTeam(r[2]))}</div><div class="path">${r[5]?'valued '+fmtEur(r[5]):''}</div></span><span class="mono" style="font-weight:600;font-size:12px">${r[4]?fmtEur(r[4]):esc(r[3]||'–')}</span></div>`).join(''):'<div class="empty">No transfers on record.</div>'}</div>
    <div class="card pad" style="margin-top:12px">${blkH('Next club: rumours and probabilities '+DEMO,'prediction, not a market')}${opts.map(o=>`<div class="rum"><span>${o.club==='Stays'?'Stays at '+esc(p.tk):crest(o.club,18)+' '+esc(o.club)}</span><span class="bar"><i style="width:${o.p}%"></i></span><b class="mono">${o.p}%</b><button class="btn sm ${mine===o.club?'pri':''}" data-sh="rumpick" data-id="p${p.id}" data-v="${esc(o.club)}">${mine===o.club?'Your pick':'Pick'}</button></div>`).join('')}<div class="faint" style="font-size:11px;margin-top:6px">${mine?'Your free forecast is saved. Virtual only, never turned into money.':'Make a free forecast. No stake involved.'}</div></div>`}
  if(tab==='injuries'){const inj2=p.d.inj||[];const days=sum(inj2,r=>r[4]||0);const sea=pseasons(p).filter(g=>g.apps).slice(0,10);
    body=`<div class="card pad">${blkH('Current status')}${status}<div class="muted" style="font-size:13px;margin-top:6px">${inj?esc(inj[1])+', expected back '+esc(fmtD(inj[3])):lastI?'Last injury: '+esc(lastI[1])+' ('+esc(fmtD(lastI[2]))+'). There is no live injury feed, so check the club for news.':'No injuries recorded.'}</div></div>
    <div class="card" style="margin-top:12px;overflow:hidden"><div class="grp-h">Injury history ${REAL} <span class="faint" style="margin-left:auto;font-weight:400">${inj2.length} injuries · ${days} days missed</span></div>${inj2.length?`<div class="tblw"><table class="ptbl"><thead><tr><th>Injury</th><th>From</th><th>To</th><th class="r">Days</th><th class="r">Games</th></tr></thead><tbody>${inj2.map(r=>`<tr style="cursor:default"><td>${esc(r[1])}</td><td class="mono">${esc(fmtD(r[2]))}</td><td class="mono">${esc(r[3]?fmtD(r[3]):'')}</td><td class="r mono">${r[4]||0}</td><td class="r mono">${r[5]||0}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">No injuries on record.</div>'}</div>
    <div class="card" style="margin-top:12px;overflow:hidden"><div class="grp-h">Cards by season ${REAL}</div><div class="tblw"><table class="ptbl"><thead><tr><th>Season</th><th class="r">Apps</th><th class="r">Yellow</th><th class="r">Red</th></tr></thead><tbody>${sea.map(g=>`<tr style="cursor:default"><td>${esc(fmtSeason(g.s))}</td><td class="r mono">${g.apps}</td><td class="r mono">${g.yc}</td><td class="r mono">${g.rc}</td></tr>`).join('')}</tbody></table></div></div><div class="faint" style="font-size:11px;margin-top:6px">Fouls and suspensions are not in the data.</div>`}
  if(tab==='reviews'){const tagL=['Clutch','Made of glass','Workhorse','Playmaker maestro','Natural finisher','Leader','Flair'];const tv=SD.tags['p'+p.id]||{};const rv=SD.reviews.filter(x=>x.pid===p.id);const seeds=[{a:HANDLES[p.id%HANDLES.length],t:`${p.n} is the one who makes ${p.tk} tick. Watch the movement off the ball.`,r:4.5},{a:HANDLES[(p.id+5)%HANDLES.length],t:`Good numbers, but I want to see it against the top six.`,r:3.5},{a:HANDLES[(p.id+9)%HANDLES.length],t:`One of the best in his position right now. Easy pick for my dream team.`,r:5}];
    body=`<div class="cgrid"><div class="card pad">${blkH('Fan rating')}<div style="display:flex;align-items:baseline;gap:8px"><span class="mono" style="font-size:34px;font-weight:700">${fan.v.toFixed(1)}</span><span class="faint">/ 5 · ${fan.n.toLocaleString()} votes</span> ${DEMO}</div><div class="rate">${[1,2,3,4,5,6,7,8,9,10].map(v=>`<button class="${fan.mine>=v/2?'on':''}" data-sh="ratep" data-id="${p.id}" data-v="${v/2}" aria-label="${v/2} stars">★</button>`).join('')}</div><div class="faint" style="font-size:12px">${fan.mine?'Your vote: '+fan.mine+' ★':'Tap to rate this season.'}</div></div>
    <div class="card pad">${blkH('Style tags '+DEMO,'click to add your vote')}<div class="chips">${tagL.map(g=>`<button class="chip ${tv[g]?'on':''}" data-sh="tagp" data-id="${p.id}" data-v="${esc(g)}" style="font-size:${12+Math.floor(rnd('tg'+p.id+g)()*5)}px">${esc(g)} <b>${Math.floor(rnd('tc'+p.id+g)()*400)+(tv[g]?1:0)}</b></button>`).join('')}</div></div></div>
    <div class="card pad" style="margin-top:12px">${blkH('Write a review','saved in this browser only')}<form data-sh-form="preview" data-id="${p.id}" class="cform"><select name="r" aria-label="Rating">${[5,4.5,4,3.5,3,2.5,2,1.5,1,.5].map(v=>`<option value="${v}">${v} ★</option>`).join('')}</select><textarea name="t" maxlength="400" placeholder="What do you think of ${esc(p.n)}?" required></textarea><button class="btn pri" type="submit">Post</button></form></div>
    <div class="card pad" style="margin-top:12px">${blkH('Mini reviews')}${[...rv.map(x=>({a:x.a,t:x.t,r:x.rating,mine:x.id})),...seeds.map(s=>({...s,demo:1}))].map(x=>`<div class="cmt"><b>${esc(x.a)}</b> ${stars(x.r)} ${x.demo?DEMO:''}<p>${esc(x.t)}</p>${x.mine?`<button class="btn sm" data-sh="rvdel" data-id="${x.mine}">Delete</button>`:''}</div>`).join('')}</div>${commentsBox('pl'+p.id,'Player thread')}`}
  const fig=figure({team:p.tk,gk,mark:lastNames(p.n)[0],label:p.n});
  const pUrl=typeof playerPhotoUrl==='function'?playerPhotoUrl(p.id):'';
  const isCut=typeof playerIsCutout==='function'&&playerIsCutout(p.id);
  const sNum=(typeof PLAYER_NUMS!=='undefined'&&PLAYER_NUMS[p.id])||'';
  const pm=(typeof PLAYER_META!=='undefined'&&PLAYER_META[String(p.id)])||{};
  const byAll=pseasons(p),Lyc=L?L.yc:0,Lrc=L?L.rc:0,Lapps=L?L.apps:0,Lg=L?L.g:0,La=L?L.a:0,Lcs=L?L.cs:0;
  const hasVal=p.val!=null&&isFinite(p.val);
  const predVal=hasVal?Math.max(1,Math.round(p.val*(1+clamp((p.ch||0)*0.35,-0.2,0.35)))):0;
  const axes=playerAttrs(p);
  const gPart=Lapps?clamp(Math.round(((gk?Lcs:(Lg+La))/Math.max(1,Lapps))*100),5,98):0;
  const photoHtml=pUrl
    ?`<div class="halo-stage"><div class="halo-disc"></div><img class="halo-img ${isCut?'cutout':'portrait'}" src="${esc(pUrl)}" alt="${esc(p.n)}" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><div class="halo-fb" style="display:none">${fig}</div></div>`
    :`<div class="halo-stage"><div class="halo-disc"></div><div class="halo-fb">${fig}</div></div>`;
  const valColHtml=hasVal
    ?`<div class="price-row">
        <div class="price-pill"><div class="faint" style="font-size:11px">Price projection ${DERIVED}</div><div class="price-big mono">€ ${predVal} M</div></div>
        <div class="price-arrow ${(p.ch||0)>=0?'up':'dn'}" title="12m trend">${(p.ch||0)>=0?'↑':'↓'}</div>
      </div>
      <div style="margin:10px 0 4px"><span class="faint" style="font-size:11px">Current market value (${esc(fmtMonth(p.asOf))}):</span><div class="mono" style="font-size:20px;font-weight:700">€ ${p.val} M <span class="${(p.ch||0)>=0?'pos':'neg'}" style="font-size:12px">${p.ch==null?'':(ds>=0?'+':'−')+'€'+Math.abs(ds).toFixed(0)+'m ('+sgn(p.ch*100,0)+'%)'}</span></div></div>
      ${valueChartHero(p)}`
    :`<div class="price-row">
        <div class="price-pill"><div class="faint" style="font-size:11px">2026–27 ${gk?'Clean Sheets':'G + A'} ${REAL}</div><div class="price-big mono">${gk?Lcs:(Lg+La)}</div></div>
      </div>
      <div style="margin:10px 0 4px"><span class="faint" style="font-size:11px">Per match (${Lapps} apps):</span><div class="mono" style="font-size:20px;font-weight:700">${Lapps?((gk?Lcs:(Lg+La))/Lapps).toFixed(2):'0.00'} ${gk?'CS/G':'G+A/G'}</div></div>
      <div class="attr-list" style="margin-top:10px">${axes.slice(0,4).map(([code,full,val])=>`<div class="attr"><span class="muted"><b>${code}</b> ${esc(full)}</span><span class="bar"><i style="width:${val}%;background:var(--accent)"></i></span><span class="mono" style="text-align:right;font-weight:700">${val}</span></div>`).join('')}</div>`;
  return `<div class="crumb"><a href="#players">Players</a> / ${teamLink(p.tk)} / ${esc(p.n)}</div>
  <section class="card pl-showcase">
    <div class="pl-grid">
      <div class="pl-bio">
        <div class="pl-club-line">${crest(p.tk,24)} ${teamLink(p.tk)} <span class="bdg ok">${esc(p.pos)}</span></div>
        <div class="pl-name-row"><h1>${esc(p.n)}</h1><span class="pl-num mono">${sNum?'#'+esc(sNum):esc(p.pos)}</span></div>
        <div class="pl-meta">
          <div><span class="gold-l">Age:</span> ${p.age}${pm.dob?' <span class="faint">('+esc(pm.dob)+')</span>':''}</div>
          <div><span class="gold-l">Height:</span> ${esc(p.h||'–')} cm</div>
          <div><span class="gold-l">Position:</span> ${esc(p.posFull)}</div>
          <div><span class="gold-l">Contract:</span> to ${esc(p.contract)}</div>
          ${p.nat?`<div><span class="gold-l">Nationality:</span> ${esc(p.nat)} ${crest(p.nat,16)}</div>`:''}
          ${pm.ag?`<div><span class="gold-l">Agent:</span> ${esc(pm.ag)}</div>`:''}
          <div><span class="gold-l">Status:</span> ${status}</div>
        </div>
        <div class="pl-icons-row">${footIcon(p.foot)}${cardsIcon(Lyc,Lrc)}</div>
        <div class="btns" style="margin-top:10px">
          <button class="btn sm ${SD.subs.players.includes(p.id)?'':'pri'}" data-sh="subp" data-id="${p.id}">${SD.subs.players.includes(p.id)?'✓ Following':'♥ Follow'}</button>
          <button class="btn sm ${watch?'':'pri'}" data-sh="watch" data-id="${p.id}">${watch?'✓ Watchlist':'+ Watchlist'}</button>
          ${p.espnId?`<a class="btn sm" href="${lk('dplayer','soccer',p.lg||'eng.1',p.espnId)}" style="text-decoration:none">Live ESPN stats →</a>`:''}
          ${p.id<10000000?`<a class="btn sm" href="https://www.transfermarkt.com/-/profil/spieler/${p.id}" target="_blank" rel="noopener" style="text-decoration:none">Transfermarkt ↗</a>`:''}
        </div>
      </div>
      <div class="pl-valcol">${valColHtml}</div>
      <div class="pl-photocol">${photoHtml}</div>
    </div>
    <div class="pl-bottom">
      <div class="pl-counters">
        <div class="pl-cnt"><span class="pl-ci">⚽</span><span>${gk?'CLEAN SHEETS':'GOALS'}</span><b class="mono">${gk?Lcs:Lg}</b></div>
        <div class="pl-cnt"><span class="pl-ci">🎯</span><span>${gk?'CONCEDED':'ASSISTS'}</span><b class="mono">${gk?(L?L.ga:0):La}</b></div>
        <div class="pl-cnt"><span class="pl-ci">🏟</span><span>APPEAR.</span><b class="mono">${Lapps}</b></div>
        <div class="faint" style="font-size:11px">${L?'Season '+esc(fmtSeason(L.s)):'Latest season'} · ${REAL}</div>
      </div>
      <div class="pl-rings">
        ${donutRing(Math.round(score*10),'Rating Score',score.toFixed(1)+' / 10')}
        ${donutRing(Math.round((fan.v/5)*100),'Fan Rating',fan.v.toFixed(1)+' ★')}
        ${donutRing(gPart,gk?'Clean Sheet %':'Goal Contrib.',Lapps?Lapps+' apps':'–')}
      </div>
      <div class="pl-radar-mini">${radar(axes,'var(--accent)',230)}</div>
    </div>
  </section>
   ${tabs('pl'+p.id,tabL,'overview')}<div class="tabbody">${body}</div>`}
function rumorOptions(p){const r=rnd('rumopt'+p.id);const clubs=Object.values(TI).filter(t=>t.type==='club'&&t.rank&&t.rank<=16&&t.name!==p.tk).map(t=>t.name);const pick=[];const n=newsById('rum'+p.id);if(n)pick.push(n.to);
  while(pick.length<4){const c=clubs[Math.floor(r()*clubs.length)];if(!pick.includes(c))pick.push(c)}
  const stay=Math.round(50+r()*35);const raw=pick.map((_,i)=>Math.pow(r(),1.6)+(i===0?.3:0));const t=sum(raw);const rest=100-stay;
  return[{club:'Stays',p:stay},...pick.map((c,i)=>({club:c,p:Math.max(1,Math.round(raw[i]/t*rest))}))].sort((a,b)=>b.p-a.p)}
/* ---------- news ---------- */
function newsCard(n){const p=n.pl[0]!=null?PLI[n.pl[0]]:null;const tm=n.tm.filter(hasTeam);
  return `<article class="card ncard"><div class="n-top"><span class="bdg k">${esc(NKIND[n.kind]||n.kind)}</span>${bdg(n.st)}${n.demo?DEMO:''}<span class="faint" style="margin-left:auto;font-size:12px">${esc(fmtDate(n.ts))}</span></div>
   <h3><a href="${lk('news',n.id)}">${esc(n.title)}</a></h3><p class="muted" style="margin:4px 0 8px;font-size:13px">${esc(n.body)}</p>
   ${n.kind==='transfer'&&n.mv&&n.fee?`<div class="fvm"><span>Fee ${fmtEur(n.fee)} vs value ${fmtEur(n.mv)}</span><b class="${n.fee>=n.mv?'neg':'pos'}">${sgn((n.fee/n.mv-1)*100,0)}%</b></div>`:''}
   ${n.prob!=null?`<div class="fvm"><span>Probability (demo)</span><b>${n.prob}%</b></div>`:''}
   <div class="chips" style="margin-top:6px">${p?`<a class="chip" href="${lk('player',p.id)}">${esc(p.n)}</a>`:''}${tm.map(t=>`<a class="chip" href="${lk('team',t)}">${esc(t)}</a>`).join('')}<span class="faint" style="font-size:11px;margin-left:auto">${esc(n.src)}</span></div></article>`}
function newsFiltered(){const f=UI.nf,q=fold(f.q||'');const now=Date.now();const win={d7:7,d30:30,d90:90}[f.when]||0;
  const subs=SD.subs;return NEWS.filter(n=>(f.sport==='all'||n.sport===f.sport)&&(f.kind==='all'||n.kind===f.kind)&&(!win||n.ts>now-win*DAY)&&(!q||fold(n.title+' '+n.body+' '+n.tm.join(' ')).includes(q))&&(!f.mine||n.pl.some(i=>subs.players.includes(i))||n.tm.some(t=>subs.teams.includes(t))||(n.comp&&subs.comps.includes(n.comp))))}
function vNews(){const tab=curTab('news','feed');const f=UI.nf;
  /* the sport pills drive the whole News section */
  f.sport=state.sport;const sp=f.sport,inSp=n=>sp==='all'||n.sport===sp,spName=sp==='all'?'':(SPORTS[sp]||sp);
  const flash=NEWS.filter(n=>inSp(n)&&(n.kind==='transfer'||n.kind==='injury'||n.kind==='scandal'||(sp!=='all'&&sp!=='soccer'))).slice(0,6);
  const feed=newsFiltered();const subs=SD.subs;const mineN=NEWS.filter(n=>n.pl.some(i=>subs.players.includes(i))||n.tm.some(t=>subs.teams.includes(t))||(n.comp&&subs.comps.includes(n.comp)));
  let body='';
  if(tab==='feed')body=`<div class="card pad" style="margin-bottom:12px"><div class="toolbar"><label class="inl">Sport <select id="nfs">${[['all','All'],...Object.entries(SPORTS)].map(([v,l])=>`<option value="${v}" ${f.sport===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="inl">Type <select id="nfk"><option value="all">All</option>${Object.entries(NKIND).map(([v,l])=>`<option value="${v}" ${f.kind===v?'selected':''}>${l}</option>`).join('')}</select></label><label class="inl">When <select id="nfw">${[['any','Any time'],['d7','Last 7 days'],['d30','Last 30 days'],['d90','Last 90 days']].map(([v,l])=>`<option value="${v}" ${f.when===v?'selected':''}>${l}</option>`).join('')}</select></label><input class="search" id="nfq" type="search" placeholder="Search news, player or club" value="${esc(f.q||'')}" aria-label="Search news"></div></div>
    <div id="nflist" class="ngrid">${feed.slice(0,UI.nn||30).map(newsCard).join('')||'<div class="card empty">No news for these filters.</div>'}</div>${feed.length>(UI.nn||30)?`<div class="btns" style="justify-content:center;margin-top:10px"><button class="btn" data-sh="nmore">Show more (${feed.length-(UI.nn||30)} left)</button></div>`:''}`;
  if(tab==='feed'&&sp!=='all')body+=`<section style="margin-top:18px"><div class="sec-h"><h3 style="display:flex;align-items:center;gap:8px">${sportIcon(sp,18)} Live ${esc(spName)} headlines</h3><span class="faint" style="font-size:12px">updated every few minutes</span></div>${typeof dhHeadlines==='function'?dhHeadlines(sp,12):''}</section>`;
  if(tab==='radar'&&sp!=='all'&&sp!=='soccer')body=notice('The transfer radar covers football. Pick Soccer or All sports to see it.');
  else if(tab==='radar'){const t=NEWS.filter(n=>n.kind==='transfer').slice(0,40);body=`<div class="card" style="overflow:hidden"><div class="grp-h">Transfer radar ${REAL}<span class="faint" style="margin-left:auto;font-weight:400">fee against market value at the time</span></div>${t.map(n=>{const p=PLI[n.pl[0]];const r=n.mv?n.fee/n.mv:0;return`<a class="tr-row hl" href="${lk('news',n.id)}"><span class="mono faint" style="font-size:12px;width:62px">${esc(fmtDate(n.ts))}</span><span style="min-width:0"><div class="who">${esc(p.n)} <span class="tt ${n.ttype==='Loan'?'loan':n.fee?'permanent':'free'}">${esc(n.ttype)}</span></div><div class="path">${esc(n.from)} → ${esc(n.to)}</div></span><span style="text-align:right"><div class="mono" style="font-weight:700">${n.fee?fmtEur(n.fee):'–'}</div><div class="faint mono" style="font-size:11px">${n.mv?(n.fee?Math.round(r*100)+'% of '+fmtEur(n.mv):'value '+fmtEur(n.mv)):''}</div></span></a>`}).join('')}</div>`}
  if(tab==='coach'&&typeof coachMarket==='function')body=coachMarket(sp);
  else if(tab==='coach'){const c=NEWS.filter(n=>n.kind==='coach'&&inSp(n));body=`${notice('Coach market items are <b>demo analysis</b> built from real recent form. Probabilities are not predictions you should rely on.')}<div class="ngrid">${c.map(newsCard).join('')||'<div class="card empty">No coach stories right now.</div>'}</div>`}
  if(tab==='stories'&&sp!=='all'&&sp!=='soccer')body=notice('Storylines follow footballers. Pick Soccer or All sports to see them.');
  else if(tab==='stories')body=`<div class="ngrid">${STORIES.map(s=>{const p=PLI[s.pid];return`<div class="card pad"><div class="blk-h">Storyline<span>${s.items.length} items</span></div><h3>${esc(p.n)}: the latest</h3><ol class="story">${s.items.slice(-6).map(n=>`<li><span class="mono faint" style="font-size:12px">${esc(fmtDate(n.ts))}</span> <a href="${lk('news',n.id)}">${esc(n.title)}</a> ${bdg(n.st)}</li>`).join('')}</ol></div>`}).join('')||'<div class="card empty">No storylines yet.</div>'}</div>`;
  if(tab==='mine'){const n=subs.teams.length+subs.players.length+subs.comps.length;body=n?`${notice(`Following ${subs.teams.length} teams, ${subs.players.length} players, ${subs.comps.length} competitions. <a href="#profile">Manage</a>`)}<div class="ngrid">${mineN.slice(0,40).map(newsCard).join('')||'<div class="card empty">Nothing new about your follows.</div>'}</div>`:`<div class="card empty" style="padding:36px"><b>Follow clubs, players or competitions</b><p class="muted">Open any team, player or competition and press Follow. Your feed appears here. Saved in this browser.</p></div>`}
  return `${secH('News','Built from transfer records, results and our own demo rumours. Each card shows how reliable the source is.')}
  ${flash.length?`<div class="flash"><span class="flash-l">⚡ Flash</span>${flash.map(n=>`<a href="${lk('news',n.id)}">${esc(n.title)}</a>`).join('')}</div>`:''}${tabs('news',[['feed','Feed'],['radar','Transfer radar'],['coach','Coach market'],['stories','Storylines'],['mine','My follows ('+mineN.length+')']],'feed')}<div class="tabbody">${body}</div>`}
function vNewsItem(id){const n=newsById(id);if(!n)return notFound('News item','#news');const p=n.pl[0]!=null?PLI[n.pl[0]]:null;const story=storyOf(n);
  const nxTeam=n.tm.map(t=>nextOf(t)).filter(Boolean).sort((a,b)=>a.ko-b.ko)[0];const mine=SD.react[n.id],rb=reactBase(n.id);const rum=SD.rumor[n.id];
  let blocks='';
  if(n.kind==='transfer'&&p){const diff=n.mv&&n.fee?(n.fee/n.mv-1)*100:null;blocks+=`<div class="card pad" style="margin-top:12px">${blkH('Transfer radar '+REAL)}<div class="facts"><div class="fact"><div class="l">Type</div><div class="v" style="font-size:13px">${esc(n.ttype)}</div></div><div class="fact"><div class="l">Fee</div><div class="v">${n.fee?fmtEur(n.fee):'–'}</div></div><div class="fact"><div class="l">Value then</div><div class="v">${n.mv?fmtEur(n.mv):'–'}</div></div></div>${diff!=null?`<div class="verdict n">The fee is <b>${Math.abs(diff).toFixed(0)}% ${diff>=0?'above':'below'}</b> the market value at the time.</div>`:''}<div class="muted" style="font-size:13px;margin:8px 0">Contract to ${esc(p.contract)} · agent not in data · deal terms such as bonuses and buy options are not in the dump.</div>${valueChart(p)}</div>`}
  if(n.kind==='injury'&&p){const nx=nextOf(p.tk);blocks+=`<div class="card pad" style="margin-top:12px">${blkH('Status and impact '+DERIVED)}<div class="muted" style="font-size:14px">${n.inj.cur?`${esc(p.n)} is <b>out</b> until about ${esc(fmtD(n.inj.to))}. ${nx?(Date.parse(n.inj.to)>nx.ko?'He is expected to <b>miss</b> '+esc(nx.h+' v '+nx.a)+' ('+esc(rel(nx.ko))+').':'He should be back before '+esc(nx.h+' v '+nx.a)+'.'):''}`:'This injury is over according to the record.'}</div>${p.val?`<div class="faint" style="font-size:12px;margin-top:6px">Market value ${fm(p.val)}. Lost availability shows in his season score: ${plScore(p).toFixed(1)}.</div>`:''}</div>`}
  if(n.prob!=null){blocks+=`<div class="card pad" style="margin-top:12px">${blkH('Probability '+DEMO,'last 14 days, not a market')}<div class="mono" style="font-size:36px;font-weight:700">${n.prob}%</div>${chart(n.ser,{lo:0,hi:100,fmt:v=>Math.round(v)+'%',color:'var(--accent)',xl:['14 days ago','Now'],label:'Probability over time'})}<div style="margin-top:10px;font-weight:600">${n.kind==='coach'?'Will the coach be gone by the end of the season?':'Will this move happen?'}</div><div class="btns" style="margin-top:6px"><button class="btn ${rum==='yes'?'pri':''}" data-sh="rumvote" data-id="${n.id}" data-v="yes">Yes</button><button class="btn ${rum==='no'?'pri':''}" data-sh="rumvote" data-id="${n.id}" data-v="no">No</button></div><div class="faint" style="font-size:12px;margin-top:6px">${rum?`Your pick: ${rum}. Demo audience now: ${n.prob+(rum==='yes'?2:-2)}% say yes. Virtual vote, no points or money.`:'Vote with virtual reputation. No stake.'}</div></div>`}
  if(n.kind==='result'||n.kind==='scandal'){const m=byId(n.mid);if(m)blocks+=`<div class="card pad" style="margin-top:12px">${blkH('The game')}<a class="mrow" href="${lk('match',m.id)}" style="padding:4px 0;border:0"><span class="mst">FT</span><span class="mt"><span class="tn">${esc(m.h)}</span><b>${m.hs}</b><span class="tn">${esc(m.a)}</span><b>${m.as}</b></span><span class="faint mono" style="font-size:11px;text-align:right">${esc(m.short)}</span></a></div>`}
  const poll=n.kind==='transfer'?[`Will this strengthen ${n.to}?`,['Yes','No','Too early']]:n.kind==='injury'?['Is the club right to rest him?',['Yes','No','Not sure']]:n.kind==='coach'?['Is the criticism fair?',['Yes','No','Too early']]:['How big is this?',['Big','Average','Small']];
  return `<div class="crumb"><a href="#news">News</a> / ${esc(NKIND[n.kind]||n.kind)}</div><article class="card pad"><div class="n-top"><span class="bdg k">${esc(NKIND[n.kind]||n.kind)}</span>${bdg(n.st)}${n.demo?DEMO:''}<span class="faint" style="margin-left:auto;font-size:12px">${esc(fmtDT(n.ts))}</span></div>
   <h1 style="font-size:26px;margin:8px 0">${esc(n.title)}</h1><p style="font-size:15px;color:var(--ink-2)">${esc(n.body)}</p>
   <div class="src"><b>Source:</b> ${esc(n.src)} · ${n.st==='official'?'<span class="pos">Primary record</span>':`Reliability ${Math.round(40+rnd('src'+n.src)()*40)}% ${DEMO}`}</div>
   <div class="chips" style="margin-top:10px">${p?`<a class="chip" href="${lk('player',p.id)}">${esc(p.n)}</a>`:''}${n.tm.filter(hasTeam).map(t=>`<a class="chip" href="${lk('team',t)}">${esc(t)}</a>`).join('')}</div></article>
   ${nxTeam?`<div class="card pad" style="margin-top:12px">${blkH('News → game','closest match for the clubs involved')}<a class="mrow" href="${lk('match',nxTeam.id)}" style="padding:4px 0;border:0"><span class="mst">${esc(nxTeam.time)}</span><span class="mt"><span class="tn">${esc(nxTeam.h)}</span><b></b><span class="tn">${esc(nxTeam.a)}</span><b></b></span><span class="faint mono" style="font-size:11px;text-align:right">${esc(rel(nxTeam.ko))}</span></a></div>`:''}${blocks}
   <div class="card pad" style="margin-top:12px">${blkH('Community reaction '+DEMO)}<div class="btns">${REACTS.map((r,i)=>`<button class="btn ${mine===r?'pri':''}" data-sh="react" data-id="${n.id}" data-v="${r}">${r} <b class="mono">${rb[i]+(mine===r?1:0)}</b></button>`).join('')}</div></div>
   ${pollBox('n'+n.id,poll[0],poll[1])}
   ${story.length>1?`<div class="card pad" style="margin-top:12px">${blkH('Storyline','all related items in order')}<ol class="story">${story.map(x=>`<li class="${x.id===n.id?'cur':''}"><span class="mono faint" style="font-size:12px">${esc(fmtDate(x.ts))}</span> <a href="${lk('news',x.id)}">${esc(x.title)}</a></li>`).join('')}</ol></div>`:''}
   ${commentsBox('n'+n.id)}`}
