/* =====================================================================
   Tactics Analysis on every modern match page
   #dmatch/:sport/:league/:id/tactics  and the "Tactics Analysis" tab on #match/:id
   REAL (from ESPN): line-ups, formations, substitutions, team stats, and the
   pitch location of shots, goals, fouls, corners and offsides.
   ESTIMATED (modelled here, labelled on screen): average positions, passing
   links, in/out-of-possession shapes, xG (location only) and PPDA.
   The written report is deterministic; an AI narrative is optional and server-side.
   ===================================================================== */
const TP={phase:'in',side:'h',half:1,pos:true,pass:true,trap:false,heat:false,ai:{}};
const tcNum=v=>{const n=parseFloat(String(v==null?'':v).replace('%',''));return isFinite(n)?n:null};
function tcStats(d,teamId){const t=((d.boxscore||{}).teams||[]).find(x=>String((x.team||{}).id)===String(teamId));const m={};((t||{}).statistics||[]).forEach(s=>m[s.name]=tcNum(s.displayValue));return m}
const tcMin=x=>Math.floor(((x||{}).value||0)/60)+1;
function tcTeams(d){const hc=((d.header||{}).competitions||[])[0]||{};const cs=hc.competitors||[];
  return{H:dhSide(cs.find(c=>c.homeAway==='home')||cs[0]),A:dhSide(cs.find(c=>c.homeAway==='away')||cs[1]),state:((hc.status||{}).type||{}).state||'pre',date:hc.date}}
/* located match events; commentary repeats some plays, so de-duplicate by play id */
function tcEvents(d){const seen=new Set(),out=[];
  (d.commentary||[]).forEach(c=>{const p=c.play;if(!p||!p.team||!p.type)return;const key=p.id||c.sequence;if(seen.has(key))return;seen.add(key);
    const x=+p.fieldPositionX,y=+p.fieldPositionY;
    out.push({type:p.type.text||'',team:p.team.displayName,x,y,has:isFinite(x)&&isFinite(y)&&(x>0||y>0),period:(p.period||{}).number||1,min:tcMin(p.clock),who:(((p.participants||[])[0]||{}).athlete||{}).displayName||''})});
  return out}
const tcIsShot=e=>/^Goal|Shot|Penalty - (Scored|Saved|Missed)|Woodwork/i.test(e.type);
const tcIsGoal=e=>/^Goal|Penalty - Scored/i.test(e.type);
/* location-only expected goals: distance and visible goal angle. x runs 0-100 toward the opposing goal */
function tcXg(e){if(/Penalty/i.test(e.type))return .76;if(!e.has)return null;const dx=Math.max(.5,(100-e.x)*1.05),dy=(e.y-50)*.68,dist=Math.hypot(dx,dy);
  const angle=Math.atan2(7.32*dx,dx*dx+dy*dy-13.4);const v=1/(1+Math.exp(-(-1.1+1.5*(angle<0?angle+Math.PI:angle)-.11*dist)));
  return Math.round(clamp(v*(/Header/i.test(e.type)?.65:1),.01,.9)*100)/100}
function tcShape(f){const p=String(f||'').split('-').map(Number).filter(n=>n>0);if(!p.length)return'Formation not published.';
  const back=p[0],front=p[p.length-1],mid=p.slice(1,-1).reduce((a,b)=>a+b,0);
  return `${f}: ${back===3?'a back three, with width from the wide midfielders':back===5?'a back five protecting the box':'a back four with full-backs covering the flanks'}, ${mid>=5?'a crowded midfield':mid===4?'a balanced midfield four':'a light midfield'}, and ${front>=3?'three forwards':front===2?'a strike pair':'a lone striker'}.`}
function tcBuild(s,f){const poss=s.possessionPct,pass=s.totalPasses,acc=pass?s.accuratePasses/pass*100:null,long=pass?s.totalLongBalls/pass*100:null;
  if(poss==null)return{label:'Not enough data',text:'The source has not published passing data.'};
  const label=long!=null&&long>=16?'Direct':poss>=56?'Patient possession':poss<=44?'Counter-minded':'Mixed';
  return{label,text:`${Math.round(poss)}% of the ball${acc!=null?`, ${Math.round(acc)}% pass accuracy`:''}${long!=null?`, ${Math.round(long)}% of passes long`:''}. Modelled build-up shape: ${String(f||'').startsWith('3')||poss>=50?'3-2-5':'2-4-4'}.`}}
/* PPDA estimate: opponent passes per defensive action, whole pitch (the feed has no zone split for passes) */
function tcPpda(s,opp){const acts=(s.totalTackles||0)+(s.interceptions||0)+(s.foulsCommitted||0);return acts&&opp.totalPasses?opp.totalPasses/acts:null}
const tcPressLabel=v=>v==null?'–':v<=9?'High press':v<=14?'Medium block':'Low block';
const TC_BIN=['1–15','16–30','31–45+','46–60','61–75','76–90+'];
const tcWeight=t=>/^Goal|Penalty - Scored/i.test(t)?3:/Shot On Target|Penalty - Saved/i.test(t)?2:/Shot|Woodwork|Penalty - Missed/i.test(t)?1:/Corner/i.test(t)?.5:0;
const tcBins=ev=>{const b=Array(6).fill(0);ev.forEach(e=>{const w=tcWeight(e.type);if(w)b[Math.min(5,Math.floor((e.min-1)/15))]+=w});return b};
function tcKey(d){return(d.keyEvents||[]).filter(e=>!e.shootout&&e.team).map(e=>({type:(e.type||{}).text||'',scoring:!!e.scoringPlay,teamName:e.team.displayName,teamId:String(e.team.id||''),min:tcMin(e.clock),who:(((e.participants||[])[0]||{}).athlete||{}).displayName||'',players:(e.participants||[]).map(p=>(p.athlete||{}).displayName)}))}
function tcTurning(key,H,A,bh,ba){
  const side=e=>e.teamId===String(H.id)||e.teamName===H.name?'h':'a';const name=s=>s==='h'?H.name:A.name;let h=0,a=0;const c=[];
  const subs=key.filter(e=>/substitution/i.test(e.type)).map(e=>({s:side(e),m:e.min}));
  key.forEach(e=>{const s=side(e),m=e.min;
    if(e.scoring){const before=h-a;s==='h'?h++:a++;const after=h-a;
      const kind=after===0?'equalised':before===0?'went ahead':Math.abs(after)<Math.abs(before)?'pulled one back':'extended the lead';
      const fresh=subs.find(x=>x.s===s&&m-x.m>=0&&m-x.m<=12);
      c.push({m,w:(after===0||before===0?4:2)+m/60+(fresh?.5:0),title:`${name(s)} ${kind} (${h}–${a})`,text:`${e.who?e.who+' scored. ':''}${fresh?`It came ${m-fresh.m} minutes after a substitution.`:''}`})}
    else if(/red card/i.test(e.type))c.push({m,w:6,title:`${name(s)} down to ten`,text:`${e.who?e.who+' was sent off. ':''}The rest of the match was played a player short.`})});
  for(let i=1;i<6;i++){const sw=(bh[i]-ba[i])-(bh[i-1]-ba[i-1]);if(Math.abs(sw)>=4)c.push({m:i*15+1,w:1+Math.abs(sw)/4,title:`Momentum swung to ${name(sw>0?'h':'a')}`,text:`Their shot and corner pressure jumped in minutes ${TC_BIN[i]}.`})}
  return c.sort((x,y)=>y.w-x.w).slice(0,3).sort((x,y)=>x.m-y.m)}
function tcBattle(H,A,sh,sa,fh,fa){
  const long=s=>s.totalPasses?s.totalLongBalls/s.totalPasses:0;
  if(Math.abs(long(sh)-long(sa))>=.06){const d=long(sh)>long(sa);return{title:'Direct play against circulation',text:`${(d?H:A).name} went long far more often, while ${(d?A:H).name} circulated. Second balls in midfield were the contest.`}}
  if(String(fh).startsWith('3')!==String(fa).startsWith('3'))return{title:'Wing-backs against full-backs',text:`${(String(fh).startsWith('3')?H:A).name} used a back three, creating a wide mismatch with the opposing four.`};
  if(Math.abs((sh.totalCrosses||0)-(sa.totalCrosses||0))>=8){const t=(sh.totalCrosses||0)>(sa.totalCrosses||0)?H:A,o=t===H?A:H;return{title:'Crosses against the box defence',text:`${t.name} kept delivering from wide areas, testing ${o.name} in the air.`}}
  const ph=tcPpda(sh,sa),pa=tcPpda(sa,sh);return{title:'The midfield press',text:ph&&pa?`${(ph<pa?H:A).name} pressed harder (estimated PPDA ${Math.min(ph,pa).toFixed(1)} against ${Math.max(ph,pa).toFixed(1)}).`:'Neither side gave a clear pressing signal in the published data.'}}

/* ---------- pitch model ---------- */
/* starting XI for the chosen half; the 2nd-half view applies substitutions made up to minute 46 */
function tcEleven(roster,key,teamId,teamName,half){
  const r=Object.assign({},roster,{roster:(roster.roster||[]).map(x=>Object.assign({},x))});
  if(half===2)key.filter(e=>/substitution/i.test(e.type)&&(e.teamId===String(teamId)||e.teamName===teamName)&&e.min<=47).forEach(e=>{
    const[inN,outN]=e.players;const o=r.roster.find(x=>x.starter&&(x.athlete||{}).displayName===outN),i=r.roster.find(x=>(x.athlete||{}).displayName===inN);
    if(o&&i){i.starter=true;i.position=o.position;i.formationPlace=o.formationPlace;o.starter=false}});
  return r}
function tcRole(ab){const a=String(ab||'').toUpperCase();if(a==='G'||a==='GK')return'GK';if(/^(CD|CB|SW|D)(-|$)/.test(a))return'CB';if(/^(LB|RB|LWB|RWB)/.test(a))return'FB';if(/^(DM|CDM|LDM|RDM)/.test(a))return'DM';if(/^(CAM|AM)(-[LR])?$/.test(a))return'AM';if(/^(LW|RW|LF|RF)|^W/.test(a))return'W';if(/^(F|CF|ST|S)(-|$)/.test(a))return'F';if(/^(LM|RM)/.test(a))return'WM';return'CM'}
/* returns [{x,y,p}] with x 0-100 attacking to the right, y 0 = left touchline */
function tcLayout(r,phase){
  const rows=dhLineRows(r);const all=rows.flat();if(!all.length)return[];
  const P=all.map(p=>{const ab=(p.position||{}).abbreviation||'';return{p,role:tcRole(ab),lat:dhSideOrd(ab)}});
  const gk=P.find(q=>q.role==='GK')||P[0];const out=P.filter(q=>q!==gk);
  const spread=(list,x,lo,hi)=>list.sort((a,b)=>a.lat-b.lat).map((q,i)=>({p:q.p,x,y:list.length===1?(lo+hi)/2:lo+i*(hi-lo)/(list.length-1)}));
  const back3=String(r.formation||'').startsWith('3');
  const att={F:6,W:5,AM:4,WM:3.4,FB:3.2,CM:2.6,DM:1.8,CB:1};
  const sorted=out.slice().sort((a,b)=>att[b.role]-att[a.role]);
  if(phase==='in'){
    const wide=sorted.filter(q=>q.lat===0||q.lat===4);const widths=[wide.find(q=>q.lat===0),wide.find(q=>q.lat===4)].filter(Boolean);
    const front=[...widths,...sorted.filter(q=>!widths.includes(q))].slice(0,5);const rest=sorted.filter(q=>!front.includes(q));
    const back=rest.slice(-3),mid=rest.slice(0,-3);
    return[{p:gk.p,x:7,y:50},...spread(back,28,22,78),...spread(mid,50,35,65),...spread(front,79,9,91)]}
  const nB=back3?5:4,nF=back3?1:2;const def=sorted.slice().reverse();
  const back=def.slice(0,nB),front=sorted.filter(q=>!back.includes(q)).slice(0,nF),mid=sorted.filter(q=>!back.includes(q)&&!front.includes(q));
  return[{p:gk.p,x:6,y:50},...spread(back,22,12,88),...spread(mid,39,14,86),...spread(front,55,38,62)]}
const tcShapeName=(phase,f)=>phase==='in'?'3-2-5 build-up':String(f||'').startsWith('3')?'5-4-1 block':'4-4-2 mid-block';
function tcGrid(ev,cols=6,rows=4){const g=Array.from({length:cols*rows},()=>0);ev.filter(e=>e.has).forEach(e=>{g[Math.min(rows-1,Math.floor(e.y/100*rows))*cols+Math.min(cols-1,Math.floor(e.x/100*cols))]++});return g}
const tcPitchLines=`<g class="tc-lines"><rect x="0" y="0" width="105" height="68"/><line x1="52.5" y1="0" x2="52.5" y2="68"/><circle cx="52.5" cy="34" r="9.15"/><rect x="0" y="13.84" width="16.5" height="40.32"/><rect x="88.5" y="13.84" width="16.5" height="40.32"/><rect x="0" y="24.84" width="5.5" height="18.32"/><rect x="99.5" y="24.84" width="5.5" height="18.32"/></g>`;
function tcPitch(d){
  const T=tcTeams(d),team=TP.side==='h'?T.H:T.A,key=tcKey(d),sx=x=>(x*1.05).toFixed(1),sy=y=>(y*.68).toFixed(1);
  const raw=(d.rosters||[]).find(r=>String((r.team||{}).id)===String(team.id)&&(r.roster||[]).some(x=>x.starter));
  const ev=tcEvents(d).filter(e=>e.team===team.name&&(TP.half===1?e.period===1:e.period>=2));
  const R=raw&&tcEleven(raw,key,team.id,team.name,TP.half);const nodes=R?tcLayout(R,TP.phase):[];
  let layers='';
  if(TP.heat){const g=tcGrid(ev),mx=Math.max(1,...g);layers+=g.map((v,i)=>v?`<rect class="tc-heat" x="${(i%6)*17.5}" y="${Math.floor(i/6)*17}" width="17.5" height="17" style="opacity:${(.12+.6*v/mx).toFixed(2)}"><title>${v} located events</title></rect>`:'').join('')}
  if(TP.trap){const g=tcGrid(ev.filter(e=>/Foul/i.test(e.type)&&e.x>45));g.map((v,i)=>({v,i})).filter(c=>c.v).sort((a,b)=>b.v-a.v).slice(0,3).forEach(c=>layers+=`<g><rect class="tc-trap" x="${(c.i%6)*17.5}" y="${Math.floor(c.i/6)*17}" width="17.5" height="17"/><text class="tc-trapn" x="${(c.i%6)*17.5+8.7}" y="${Math.floor(c.i/6)*17+10}">${c.v}</text></g>`)}
  if(TP.pass&&nodes.length){const seen=new Set(),links=[];nodes.forEach((a,i)=>nodes.map((b,j)=>({j,d:Math.hypot((a.x-b.x)*1.05,(a.y-b.y)*.68)})).filter(o=>o.j!==i).sort((x,y)=>x.d-y.d).slice(0,3).forEach(o=>{const k=Math.min(i,o.j)+'-'+Math.max(i,o.j);if(!seen.has(k)){seen.add(k);links.push({a,b:nodes[o.j],d:o.d})}}));
    const s=tcStats(d,team.id),vol=clamp((s.totalPasses||350)/450,.5,1.5),mid=n=>/^(CM|DM|CB|AM)$/.test(tcRole((n.p.position||{}).abbreviation))?1.35:1;
    layers+=links.map(l=>`<line class="tc-pass" x1="${sx(l.a.x)}" y1="${sy(l.a.y)}" x2="${sx(l.b.x)}" y2="${sy(l.b.y)}" style="stroke-width:${clamp(14/l.d*vol*mid(l.a)*mid(l.b),.25,2.2).toFixed(2)}"/>`).join('')}
  layers+=ev.filter(e=>tcIsShot(e)&&e.has&&!/Penalty/.test(e.type)).map(e=>`<circle class="tc-shot${tcIsGoal(e)?' goal':''}" cx="${sx(e.x)}" cy="${sy(e.y)}" r="${(.7+tcXg(e)*4).toFixed(1)}"><title>${esc(e.min+"' "+e.who+' · '+e.type+' · xG '+tcXg(e))}</title></circle>`).join('');
  if(TP.pos)layers+=nodes.map(n=>{const a=n.p.athlete||{};return`<g class="tc-node${TP.side==='a'?' away':''}"><title>${esc((a.displayName||'')+' · '+((n.p.position||{}).abbreviation||''))}</title><circle cx="${sx(n.x)}" cy="${sy(n.y)}" r="3"/><text class="n" x="${sx(n.x)}" y="${(+sy(n.y)+1).toFixed(1)}">${esc(n.p.jersey||'')}</text><text x="${sx(n.x)}" y="${(+sy(n.y)+6.2).toFixed(1)}">${esc(cut(a.lastName||lastNames(a.displayName||''),11))}</text></g>`}).join('');
  const btn=(k,v,l)=>`<button class="${String(TP[k])===String(v)?'on':''}" data-tp="${k}" data-v="${v}">${esc(l)}</button>`;
  const tog=(k,l,tag)=>`<label class="chip tc-tog"><input type="checkbox" data-tpl="${k}" ${TP[k]?'checked':''}> ${l} <em>${tag}</em></label>`;
  return `<div class="blk-h">Pitch analysis <span>${esc(team.name)} · attacking left to right · ${esc(tcShapeName(TP.phase,R&&R.formation))}</span></div>
    <div class="tc-ctl"><div class="seg">${btn('phase','in','In possession')}${btn('phase','out','Out of possession')}</div><div class="seg">${btn('side','h',cut(T.H.name,16))}${btn('side','a',cut(T.A.name,16))}</div><div class="seg">${btn('half',1,'1st half')}${btn('half',2,'2nd half')}</div></div>
    <div class="chips" style="margin:8px 0">${tog('pos','Average positions','model')}${tog('pass','Passing network','model')}${tog('trap','Pressing traps','real fouls')}${tog('heat','Action heatmap','real events')}</div>
    <div class="tc-pitchwrap"><svg class="tc-pitch" viewBox="-2 -2 109 72" role="img" aria-label="Tactical pitch for ${esc(team.name)}"><rect class="tc-grass" x="-2" y="-2" width="109" height="72"/>${tcPitchLines}${layers}</svg></div>
    ${nodes.length?'':'<div class="faint">The line-up has not been published, so positions cannot be drawn.</div>'}
    <div class="faint" style="font-size:12px;margin-top:6px">Circles sized by xG are real shot locations. Traps ring the three busiest zones where this team committed fouls in the attacking half. Positions and passing links are <b>modelled from the formation</b>: the free feed has no tracking or passing data.</div>`}
/* momentum areas + cumulative xG lines, 0-95 minutes */
function tcFlow(d){
  const T=tcTeams(d),ev=tcEvents(d),key=tcKey(d),end=Math.max(90,...ev.map(e=>e.min),...key.map(e=>e.min));
  const W=600,H=230,L=34,R=10,mid=115,x=m=>L+(W-L-R)*m/end;
  const bins=Math.ceil(end/5),ph=Array(bins).fill(0),pa=Array(bins).fill(0);
  ev.forEach(e=>{const w=tcWeight(e.type)+(/Corner|Shot|Goal/i.test(e.type)?0:0);if(!w)return;(e.team===T.H.name?ph:pa)[Math.min(bins-1,Math.floor((e.min-1)/5))]+=w});
  const mx=Math.max(3,...ph,...pa);const bar=(v,i,up)=>v?`<rect class="tc-mbar ${up?'h':'a'}" x="${x(i*5)+1}" y="${up?mid-v/mx*88:mid}" width="${Math.max(2,x(5)-x(0)-2)}" height="${(v/mx*88).toFixed(1)}"><title>Minutes ${i*5+1}-${i*5+5}: pressure ${v}</title></rect>`:'';
  const cum=name=>{let s=0;const pts=[[0,0]];ev.filter(e=>e.team===name&&tcIsShot(e)).sort((a,b)=>a.min-b.min).forEach(e=>{const g=tcXg(e);if(g==null)return;pts.push([e.min,s]);s+=g;pts.push([e.min,s])});pts.push([end,s]);return{pts,s}};
  const ch=cum(T.H.name),ca=cum(T.A.name),gm=Math.max(1,ch.s,ca.s);const path=(c,up)=>c.pts.map(([m,v],i)=>(i?'L':'M')+x(m).toFixed(1)+' '+(up?mid-v/gm*88:mid+v/gm*88).toFixed(1)).join('');
  const marks=key.filter(e=>e.scoring||/red card|substitution/i.test(e.type)).map(e=>{const up=e.teamName===T.H.name,y=up?14:H-26,cx=x(e.min).toFixed(1);
    return `<g><title>${esc(`${e.min}' ${e.teamName}: ${e.type}${e.who?' · '+e.who:''}`)}</title>${e.scoring?`<circle class="tc-g" cx="${cx}" cy="${y}" r="5"/>`:/red/i.test(e.type)?`<rect class="tc-r" x="${cx-3}" y="${y-5}" width="6" height="10"/>`:`<path class="tc-s" d="M${cx} ${y-4}l4 7h-8z"/>`}</g>`}).join('');
  return `<div class="blk-h">Momentum and xG flow <span>xG estimated from shot location: ${esc(T.H.name)} ${ch.s.toFixed(2)} · ${esc(T.A.name)} ${ca.s.toFixed(2)}</span></div>
    <svg class="tc-flow" viewBox="0 0 ${W} ${H}" role="img" aria-label="Momentum and expected goals timeline">${ph.map((v,i)=>bar(v,i,true)).join('')}${pa.map((v,i)=>bar(v,i,false)).join('')}
    <line class="tc-axis" x1="${L}" x2="${W-R}" y1="${mid}" y2="${mid}"/><path class="tc-xg h" d="${path(ch,true)}"/><path class="tc-xg a" d="${path(ca,false)}"/>${marks}
    ${[0,15,30,45,60,75,90].map(m=>`<text x="${x(m)}" y="${H-6}">${m}'</text>`).join('')}<text x="4" y="20">${esc(cut(T.H.abbr||T.H.name,4))}</text><text x="4" y="${H-30}">${esc(cut(T.A.abbr||T.A.name,4))}</text></svg>
    <div class="faint" style="font-size:12px">Bars: shot and corner pressure per 5 minutes. Lines: cumulative xG. ● goal · ▮ red card · ▲ substitution. Home above the axis, away below.</div>`}
function tcReport(d,league,id){
  const T=tcTeams(d),H=T.H,A=T.A,sh=tcStats(d,H.id),sa=tcStats(d,A.id);
  if(T.state==='pre'||sh.possessionPct==null)return'<div class="card empty">Tactics Analysis opens once the match has started and the source publishes statistics.</div>';
  const rf=t=>((d.rosters||[]).find(r=>String((r.team||{}).id)===String(t.id))||{}).formation;
  const ev=tcEvents(d),key=tcKey(d),bh=tcBins(ev.filter(e=>e.team===H.name)),ba=tcBins(ev.filter(e=>e.team===A.name));
  const threat=s=>`${s.totalShots||0} shots, ${s.shotsOnTarget||0} on target, ${s.wonCorners||0} corner${s.wonCorners===1?'':'s'}, ${s.totalCrosses||0} crosses.`;
  const more=sum(bh)>sum(ba)?H:sum(ba)>sum(bh)?A:null,ball=sh.possessionPct>sa.possessionPct?H:A,lead=+H.score>+A.score?H:+A.score>+H.score?A:null;
  const summary=`${T.state==='in'?'So far, ':''}${ball.name} had more of the ball${more?`${more===ball?' and':', but'} ${more.name} created more shot and corner pressure`:', with chances evenly shared'}. ${lead?`${lead.name} ${T.state==='in'?'lead':'won'} ${Math.max(H.score,A.score)}–${Math.min(H.score,A.score)}.`:`It ${T.state==='in'?'is':'finished'} ${H.score}–${A.score}.`}`;
  const col=(t,s,o)=>{const b=tcBuild(s,rf(t)),p=tcPpda(s,o);return`<div class="card pad"><div class="blk-h">${dhLogo(t.logo,t.name,22)} ${esc(t.name)}</div>
    <div class="tc-k">Shape</div><p>${esc(tcShape(rf(t)))}</p><div class="tc-k">Build-up · <b>${esc(b.label)}</b></div><p>${esc(b.text)}</p>
    <div class="tc-k">Pressing · <b>${tcPressLabel(p)}</b></div><p>${p!=null?`Estimated PPDA ${p.toFixed(1)} (opponent passes per tackle, interception or foul, whole pitch; lower means more pressing).`:'Not enough data.'}</p>
    <div class="tc-k">Threat</div><p>${esc(threat(s))}</p></div>`};
  const tp=tcTurning(key,H,A,bh,ba),battle=tcBattle(H,A,sh,sa,rf(H),rf(A)),ck=league+'/'+id,ai=TP.ai[ck];
  TP.cur={league,id,d};
  return `<div class="card pad tc-sum"><div class="blk-h">Automated tactical report ${DERIVED}<span>rule-based · from ESPN match data</span></div><p>${esc(summary)}</p></div>
    <div class="card pad" style="margin-bottom:12px" id="tcpitch">${tcPitch(d)}</div>
    <div class="card pad" style="margin-bottom:12px">${tcFlow(d)}</div>
    <div class="dh-2col tc-cols">${col(H,sh,sa)}${col(A,sa,sh)}</div>
    <div class="dh-2col tc-cols"><div class="card pad"><div class="blk-h">Key tactical battle</div><b>${esc(battle.title)}</b><p class="muted">${esc(battle.text)}</p></div>
    <div class="card pad"><div class="blk-h">Turning points</div>${tp.length?tp.map(x=>`<div class="tc-tp"><span class="mono">${x.m}'</span><div><b>${esc(x.title)}</b><div class="muted">${esc(x.text)}</div></div></div>`).join(''):'<div class="faint">No decisive swings: no goals, red cards or sharp momentum changes.</div>'}</div></div>
    <div class="card pad"><div class="blk-h">AI narrative <span>optional · needs a key on the server</span></div><div id="tcai">${ai?`<p style="white-space:pre-line">${esc(ai.text)}</p><div class="faint" style="font-size:12px">${esc(ai.note)}</div>`:`<button class="btn sm" data-tcai="${esc(ck)}">Write AI narrative</button>`}</div></div>
    <div class="btns" style="margin-top:10px"><button class="btn sm" data-msgcard="tactics" data-ref="${esc(ck)}" data-title="${esc(H.name+' '+H.score+'–'+A.score+' '+A.name)}">Share this analysis in chat</button></div>`}
const tcLoad=(league,id)=>dhAsync([['summary',{sport:'soccer',league,id}]],d=>dhBad(d)?dhErr(d):tcReport(d,league,id),dhSkel(6));
/* basketball, hockey, volleyball: statistical edges from the box score */
function tcOther(sport,d){const T=tcTeams(d);const bx=((d.boxscore||{}).teams||[]);if(bx.length<2)return'<div class="card empty">No team statistics are published for this match yet.</div>';
  const H=T.H,A=T.A,h=tcStats(d,H.id),a=tcStats(d,A.id);const label={};(bx[0].statistics||[]).forEach(s=>label[s.name]=s.label||s.displayName||s.name);
  const edges=Object.keys(h).filter(k=>h[k]!=null&&a[k]!=null&&(h[k]+a[k])>0&&!/streak|last|avg|per game|against/i.test(label[k]||k)).map(k=>({k,h:h[k],a:a[k],d:Math.abs(h[k]-a[k])/((h[k]+a[k])/2)})).sort((x,y)=>y.d-x.d).slice(0,6);
  return `<div class="card pad tc-sum"><div class="blk-h">Match analysis ${DERIVED}<span>${esc(dhSportName(sport))} · rule-based from the box score</span></div><p>${esc(+H.score>+A.score?H.name:+A.score>+H.score?A.name:'Neither side')} ${+H.score===+A.score?'is ahead':'came out ahead'} (${esc(H.score)}–${esc(A.score)}). The biggest statistical gaps are below.</p></div>
    <div class="card dh-stats"><div class="dh-tbl-h">${esc(H.name)} · biggest edges · ${esc(A.name)}</div>${edges.map(e=>`<div class="dh-srow"><span class="mono">${e.h}</span><span class="dh-sl">${esc(label[e.k]||e.k)}</span><span class="mono">${e.a}</span><div class="dh-sbar"><i style="width:${Math.round(e.h/(e.h+e.a)*100)}%"></i><b style="width:${Math.round(e.a/(e.h+e.a)*100)}%"></b></div></div>`).join('')||'<div class="empty">No comparable statistics.</div>'}</div>`}
const _tcDMatch=vDMatch;
vDMatch=function(p){const [sport,league,id,view]=dhParts(p);const lg=dhLeague(sport,league);
  if(sport==='tennis'||!lg||lg.src!=='espn'||!DH_ID.test(id||''))return _tcDMatch(p);
  const bar=`<div class="tabs dh-tabs"><a class="tab${view!=='tactics'?' on':''}" href="${lk('dmatch',sport,league,id)}">Match centre</a><a class="tab${view==='tactics'?' on':''}" href="${lk('dmatch',sport,league,id,'tactics')}">Tactics Analysis</a></div>`;
  if(view!=='tactics')return `<div class="dh" style="padding-bottom:0">${bar}</div>`+_tcDMatch(p);
  return `<div class="dh"><div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,league)}">${esc(lg.name)}</a> › Tactics Analysis</div>${bar}${sport==='soccer'?tcLoad(league,id):dhAsync([['summary',{sport,league,id}]],d=>dhBad(d)?dhErr(d):tcOther(sport,d),dhSkel(5))}</div>`};
/* embedded match page: find the same fixture on ESPN; otherwise summarise what the page itself knows */
function tcOffline(m,why){return `<div class="card pad tc-sum"><div class="blk-h">Tactical summary ${DERIVED}<span>offline fallback</span></div><p>${esc(describeMatch(m))}</p><p>${esc(m.h)}: ${esc(tcShape((coachOf(m.h)||{}).form||''))}</p><p>${esc(m.a)}: ${esc(tcShape((coachOf(m.a)||{}).form||''))}</p><div class="faint" style="font-size:12px">${esc(why)}</div></div>`}
function matchTactics(m){
  const league=LL_COMP[m.comp];
  if(!league||!isFinite(m.ko))return tcOffline(m,'The live source does not cover this competition, so only embedded data is used.');
  const days=uniq([llUtcDay(m.ko),llUtcDay(m.ko-864e5)]);
  return dhAsync(days.map(d=>['scoreboard',{sport:'soccer',league,dates:d}]),(...sbs)=>{
    const hit=llFindEvent(m,sbs.filter(x=>!dhBad(x)).flatMap(x=>x.events||[]));
    return hit&&hit.state!=='pre'?tcLoad(league,hit.e.id):tcOffline(m,hit?'The match has not started: live analysis appears after kick-off.':'This fixture could not be loaded from the live source.')},dhSkel(5));
}
const tcRedraw=()=>{const box=document.getElementById('tcpitch');if(box&&TP.cur)box.innerHTML=tcPitch(TP.cur.d)};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tp]');if(b){TP[b.dataset.tp]=b.dataset.tp==='half'?+b.dataset.v:b.dataset.v;tcRedraw();return}
  const ai=e.target.closest&&e.target.closest('[data-tcai]');if(!ai)return;const ck=ai.dataset.tcai,[league,id]=ck.split('/');const box=document.getElementById('tcai');box.innerHTML=dhSkel(2);
  const done=(text,note)=>{TP.ai[ck]={text,note};const x=document.getElementById('tcai');if(x)x.innerHTML=`<p style="white-space:pre-line">${esc(text)}</p><div class="faint" style="font-size:12px">${esc(note)}</div>`};
  fetch('/api/aireport?'+new URLSearchParams({sport:'soccer',league,id}),{headers:{Accept:'application/json'}}).then(async r=>{const j=await r.json().catch(()=>({}));
    if(r.ok&&j.text)done(j.text,'AI-written from the match statistics by '+(j.model||'a language model')+'. It can be wrong: check it against the data above.');
    else done('No AI narrative: '+(j.error||'the service is unavailable')+'.','The rule-based report above is complete without it.')}).catch(()=>done('No AI narrative: the server could not be reached.','The rule-based report above works without it.'))});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.tpl){TP[t.dataset.tpl]=t.checked;tcRedraw()}});
