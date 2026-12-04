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
/* returns [{x,y,p}] with x 0-100 attacking to the right, y 0 = left touchline.
   Who plays where comes from the formation rows (goalkeeper first, each ordered left to right):
   the feed's position codes alone would send a double pivot listed as LM/RM out to the wings. */
function tcLayout(r,phase){
  const rows=dhLineRows(r);const all=rows.flat();if(!all.length)return[];
  const code=p=>(p.position||{}).abbreviation||'';
  const gk=all.find(p=>tcRole(code(p))==='GK')||all[0];
  const lines=rows.map(row=>row.filter(p=>p!==gk)).filter(row=>row.length);
  /* lat: 0 left, 1 right. A pair sits centrally, four or more use the full width */
  const P=lines.flatMap((row,line)=>row.map((p,i)=>({p,line,lat:row.length===1?.5:.5+(i/(row.length-1)-.5)*(row.length===2?.4:row.length===3?.8:1)})));
  const def=P.filter(q=>q.line===0),rest=P.filter(q=>q.line>0);
  const off=q=>Math.abs(q.lat-.5);
  const push=q=>{q.lat=q.lat<.5?-.1:1.1;return q};
  const place=(list,x,lo,hi)=>list.sort((a,b)=>a.lat-b.lat||b.line-a.line).map((q,i)=>({p:q.p,x,y:list.length===1?(lo+hi)/2:lo+i*(hi-lo)/(list.length-1)}));
  if(phase==='in'){
    /* 3-2-5: wing-backs push on from a back five, one full-back from a back four */
    const up=def.length>=5?[def[0],def[def.length-1]]:def.length===4?[def[0]]:[];
    const back=def.filter(q=>!up.includes(q));
    const front=rest.slice().sort((a,b)=>b.line-a.line||off(b)-off(a)||b.lat-a.lat).slice(0,Math.max(0,5-up.length));
    const mid=rest.filter(q=>!front.includes(q));
    /* a five across the front is staggered (wingers, then inside forwards, then the striker higher) so shirts and names stay readable */
    const line=place([...up.map(push),...front],82,8,90);if(line.length>=4)line.forEach((n,i)=>{const edge=Math.min(i,line.length-1-i);n.x=edge===0?74:edge===1?83:91});
    return[{p:gk,x:7,y:50},...place(back,27,20,80),...place(mid,50,34,66),...line]}
  /* out of possession: 5-4-1 from a back three or five, otherwise 4-4-2 */
  const wide=def.length===3&&rest.filter(q=>q.line===1).length>=4?(m=>[m[0],m[m.length-1]])(rest.filter(q=>q.line===1)):[];
  const back=[...def,...wide.map(push)],others=rest.filter(q=>!back.includes(q));
  const order=others.slice().sort((a,b)=>b.line-a.line||off(a)-off(b));
  const front=order.slice(0,1);
  if(back.length<5&&order.length>1){const pair=others.filter(q=>q.line===order[0].line).length===2;front.push(pair?order[1]:order.find(q=>q.line<order[0].line)||order[1])}
  const mid=others.filter(q=>!front.includes(q));
  return[{p:gk,x:6,y:50},...place(back,22,12,88),...place(mid,39,14,86),...place(front,55,38,62)]}
const tcShapeName=(phase,f)=>phase==='in'?'3-2-5 build-up':/^[35]/.test(String(f||''))?'5-4-1 block':'4-4-2 mid-block';
function tcGrid(ev,cols=6,rows=4){const g=Array.from({length:cols*rows},()=>0);ev.filter(e=>e.has).forEach(e=>{g[Math.min(rows-1,Math.floor(e.y/100*rows))*cols+Math.min(cols-1,Math.floor(e.x/100*cols))]++});return g}
const tcPitchLines=`<g class="tc-lines"><rect x="0" y="0" width="105" height="68"/><line x1="52.5" y1="0" x2="52.5" y2="68"/><circle cx="52.5" cy="34" r="9.15"/><rect x="0" y="13.84" width="16.5" height="40.32"/><rect x="88.5" y="13.84" width="16.5" height="40.32"/><rect x="0" y="24.84" width="5.5" height="18.32"/><rect x="99.5" y="24.84" width="5.5" height="18.32"/></g>`;
/* shirt labels: add an initial when two starters share a surname */
function tcLabels(list){const last=p=>{const a=p.athlete||{};return a.lastName||lastNames(a.displayName||'')};
  const seen={};list.forEach(p=>seen[last(p)]=(seen[last(p)]||0)+1);
  return p=>{const a=p.athlete||{},n=last(p);return cut(seen[n]>1&&a.displayName?a.displayName[0]+'. '+n:n,13)}}
function tcPitch(d){
  const T=tcTeams(d),team=TP.side==='h'?T.H:T.A,key=tcKey(d),sx=x=>(x*1.05).toFixed(1),sy=y=>(y*.68).toFixed(1);
  const raw=(d.rosters||[]).find(r=>String((r.team||{}).id)===String(team.id)&&(r.roster||[]).some(x=>x.starter));
  const ev=tcEvents(d).filter(e=>e.team===team.name&&(TP.half===1?e.period===1:e.period>=2));
  const R=raw&&tcEleven(raw,key,team.id,team.name,TP.half);const nodes=R?tcLayout(R,TP.phase):[];
  let heat='',layers='';
  if(TP.heat){const g=tcGrid(ev),mx=Math.max(1,...g);heat=g.map((v,i)=>v?`<ellipse class="tc-heat" cx="${(i%6)*17.5+8.75}" cy="${Math.floor(i/6)*17+8.5}" rx="11" ry="10" style="opacity:${(.15+.7*v/mx).toFixed(2)}"/>`:'').join('')}
  if(TP.trap){const g=tcGrid(ev.filter(e=>/Foul/i.test(e.type)&&e.x>45));g.map((v,i)=>({v,i})).filter(c=>c.v).sort((a,b)=>b.v-a.v).slice(0,3).forEach(c=>{const x=(c.i%6)*17.5,y=Math.floor(c.i/6)*17;layers+=`<g class="tc-trapg"><title>${c.v} foul${c.v===1?'':'s'} committed here</title><rect class="tc-trap" x="${x+.6}" y="${y+.6}" width="16.3" height="15.8" rx=".8"/><rect class="tc-trapt" x="${x+1.6}" y="${y+1.6}" width="11" height="3.8" rx=".6"/><text class="tc-trapn" x="${x+7.1}" y="${y+4.4}">${c.v} foul${c.v===1?'':'s'}</text></g>`})}
  if(TP.pass&&nodes.length){const seen=new Set(),links=[];nodes.forEach((a,i)=>nodes.map((b,j)=>({j,d:Math.hypot((a.x-b.x)*1.05,(a.y-b.y)*.68)})).filter(o=>o.j!==i).sort((x,y)=>x.d-y.d).slice(0,3).forEach(o=>{const k=Math.min(i,o.j)+'-'+Math.max(i,o.j);if(!seen.has(k)){seen.add(k);links.push({i,j:o.j,a,b:nodes[o.j],d:o.d})}}));
    const s=tcStats(d,team.id),vol=clamp((s.totalPasses||350)/450,.5,1.5),mid=n=>/^(CM|DM|CB|AM)$/.test(tcRole((n.p.position||{}).abbreviation))?1.35:1;
    layers+=links.map(l=>{const w=clamp(14/l.d*vol*mid(l.a)*mid(l.b),.25,1.8);return`<line class="tc-pass" data-a="${l.i}" data-b="${l.j}" x1="${sx(l.a.x)}" y1="${sy(l.a.y)}" x2="${sx(l.b.x)}" y2="${sy(l.b.y)}" style="stroke-width:${w.toFixed(2)};opacity:${clamp(.22+w*.4,.25,.85).toFixed(2)}"/>`}).join('')}
  layers+=ev.filter(e=>tcIsShot(e)&&e.has&&!/Penalty/.test(e.type)).map(e=>`<circle class="tc-shot${tcIsGoal(e)?' goal':''}" cx="${sx(e.x)}" cy="${sy(e.y)}" r="${(.8+tcXg(e)*4).toFixed(1)}"><title>${esc(e.min+"' "+e.who+' · '+e.type+' · xG '+tcXg(e))}</title></circle>`).join('');
  const label=tcLabels(nodes.map(n=>n.p));
  if(TP.pos)layers+=nodes.map((n,i)=>{const a=n.p.athlete||{};return`<g class="tc-node" data-n="${i}" tabindex="0" aria-label="${esc(a.displayName||'')}" transform="translate(${sx(n.x)} ${sy(n.y)})"><title>${esc((a.displayName||'')+' · '+((n.p.position||{}).abbreviation||''))}</title><circle class="tc-halo" r="3.6"/><circle class="tc-dot" r="2.55"/><text class="n" y=".95">${esc(n.p.jersey||'')}</text><text class="nm" y="6">${esc(label(n.p))}</text></g>`}).join('');
  const btn=(k,v,l)=>`<button class="${String(TP[k])===String(v)?'on':''}" data-tp="${k}" data-v="${v}" aria-pressed="${String(TP[k])===String(v)}">${esc(l)}</button>`;
  const tog=(k,l,tag)=>`<label class="tc-layer ly-${k}"><input type="checkbox" data-tpl="${k}" ${TP[k]?'checked':''}><i aria-hidden="true"></i><span>${l}<em>${tag}</em></span></label>`;
  const stripes=[0,2,4,6].map(i=>`<rect class="tc-stripe" x="${i*15}" y="0" width="15" height="68"/>`).join('');
  return `<div class="blk-h">Pitch analysis <span>${esc(team.name)} · ${esc(tcShapeName(TP.phase,R&&R.formation))}</span></div>
    <div class="tc-ctl"><div class="seg">${btn('side','h',cut(T.H.name,16))}${btn('side','a',cut(T.A.name,16))}</div><div class="seg">${btn('phase','in','In possession')}${btn('phase','out','Out of possession')}</div><div class="seg">${btn('half',1,'1st half')}${btn('half',2,'2nd half')}</div></div>
    <div class="tc-layers">${tog('pos','Average positions','model')}${tog('pass','Passing network','model')}${tog('trap','Pressing traps','real fouls')}${tog('heat','Action heatmap','real events')}</div>
    <div class="tc-pitchwrap"><svg class="tc-pitch ${TP.side==='a'?'away':'home'}" viewBox="-2 -2 109 76" role="group" aria-label="Tactical pitch for ${esc(team.name)}">
      <defs><filter id="tcblur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.6"/></filter><clipPath id="tcclip"><rect width="105" height="68"/></clipPath></defs>
      <rect class="tc-grass" x="-2" y="-2" width="109" height="76"/>${stripes}<g clip-path="url(#tcclip)"><g filter="url(#tcblur)">${heat}</g></g>${tcPitchLines}${layers}
      <g class="tc-dir"><text x="40" y="72.4">Attacking</text><line x1="54" y1="71.4" x2="68" y2="71.4"/><path d="M68 70l3 1.4-3 1.4z"/></g></svg></div>
    ${nodes.length?'':'<div class="faint">The line-up has not been published, so positions cannot be drawn.</div>'}
    <div class="tc-legend"><span><i class="shot"></i>Shot, sized by xG</span><span><i class="goal"></i>Goal</span><span><i class="trap"></i>Busiest foul zones</span></div>
    <div class="faint" style="font-size:12px;margin-top:6px">Shots and fouls are real locations. Positions and passing links are <b>modelled from the formation</b>: the free feed has no tracking or passing data. Point at a player to trace their links.</div>`}
/* trace one player's links */
function tcTrace(e){const n=e.target&&e.target.closest&&e.target.closest('.tc-node'),svg=document.querySelector('.tc-pitch');if(!svg)return;
  const i=n?n.dataset.n:null;svg.classList.toggle('tracing',!!n);
  svg.querySelectorAll('.tc-pass').forEach(l=>l.classList.toggle('hot',i!=null&&(l.dataset.a===i||l.dataset.b===i)))}
document.addEventListener('mouseover',tcTrace);document.addEventListener('focusin',tcTrace);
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
  return `<div class="card pad tc-sum"><div class="blk-h">Automated tactical report ${DERIVED}<span>rule-based</span></div><p>${esc(summary)}</p></div>
    <div class="card pad" style="margin-bottom:12px" id="tcpitch">${tcPitch(d)}</div>
    <div class="card pad" style="margin-bottom:12px">${tcFlow(d)}</div>
    <div class="dh-2col tc-cols">${col(H,sh,sa)}${col(A,sa,sh)}</div>
    <div class="dh-2col tc-cols"><div class="card pad"><div class="blk-h">Key tactical battle</div><b>${esc(battle.title)}</b><p class="muted">${esc(battle.text)}</p></div>
    <div class="card pad"><div class="blk-h">Turning points</div>${tp.length?tp.map(x=>`<div class="tc-tp"><span class="mono">${x.m}'</span><div><b>${esc(x.title)}</b><div class="muted">${esc(x.text)}</div></div></div>`).join(''):'<div class="faint">No decisive swings: no goals, red cards or sharp momentum changes.</div>'}</div></div>
    ${tcAiCard('soccer',league,id,tcMatchState(d))}
    <div class="btns" style="margin-top:10px"><button class="btn sm" data-msgcard="tactics" data-ref="${esc(ck)}" data-title="${esc(H.name+' '+H.score+'–'+A.score+' '+A.name)}">Share this analysis in chat</button></div>`}
function tcMatchState(d){const st=((((((d&&d.header)||{}).competitions||[])[0]||{}).status||{}).type||{}).state||'';return st==='pre'||st==='in'||st==='post'?st:'post'}
function tcFormatAi(text){
  const lines=String(text||'').split(/\n+/).map(l=>l.trim()).filter(Boolean);
  return lines.map(l=>{
    const m=l.match(/^(\*\*)?([A-Za-z][A-Za-z0-9 &\/-]{2,32}):(\*\*)?\s*(.+)$/);
    if(m)return `<p style="margin:6px 0"><b style="color:var(--link)">${esc(m[2])}:</b> ${esc(m[4].replace(/\*\*/g,''))}</p>`;
    return `<p style="margin:6px 0">${esc(l.replace(/\*\*/g,''))}</p>`;
  }).join('');
}
function tcAiCard(sport,league,id,state){
  const ck=sport+'/'+league+'/'+id;const ai=TP.ai[ck];
  const phase=state==='pre'?'pre-match tactical preview':state==='in'?'live in-play tactical analysis':state==='post'?'post-match tactical breakdown':'AI overview & tactical analysis';
  return `<div class="card pad" style="margin-top:12px;border-left:3px solid var(--btn)"><div class="blk-h">AI Tactical Overview <span>${esc(dhSportName(sport))} · ${esc(phase)}</span></div><div data-tcai-box="${esc(ck)}">${ai
    ?`${tcFormatAi(ai.text)}<div class="btns" style="margin-top:8px;align-items:center"><span class="faint" style="font-size:12px">${esc(ai.note)}</span>${state==='in'?`<button class="btn sm" data-tcai="${esc(ck)}" style="margin-left:auto">Refresh live AI</button>`:''}</div>`
    :`<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between"><span class="muted" style="font-size:13px">Generate a live AI breakdown of formations, build-up, pressing, key tactical battles and turning points from this game's data.</span><button class="btn sm pri" data-tcai="${esc(ck)}">Analyze tactics with AI</button></div>`}</div></div>`;
}
function tcPreSoccer(d,league,id){
  const T=tcTeams(d);const H=T.H,A=T.A;
  const hc=coachOf(H.name),ac=coachOf(A.name);
  const rh=(d.rosters||[]).find(r=>(r.team||{}).id===H.id),ra=(d.rosters||[]).find(r=>(r.team||{}).id===A.id);
  const fh=(rh&&rh.formation)||(hc&&hc.form)||'',fa=(ra&&ra.formation)||(ac&&ac.form)||'';
  return `<div class="card pad tc-sum" style="margin-bottom:12px"><div class="blk-h">Pre-match tactical preview ${DERIVED}<span>Football · formations &amp; expected game plan</span></div>
    <p><b>${esc(H.name)}</b> (${esc(fh||'shape TBD')}${hc?' · '+esc(hc.name):''}) vs <b>${esc(A.name)}</b> (${esc(fa||'shape TBD')}${ac?' · '+esc(ac.name):''}).</p>
    <p class="muted" style="margin-top:6px">${esc(H.name)}: ${esc(tcShape(fh))} ${esc(A.name)}: ${esc(tcShape(fa))}</p></div>
    ${tcAiCard('soccer',league,id,'pre')}`;
}
const tcLoad=(league,id)=>dhAsync([['summary',{sport:'soccer',league,id}]],d=>dhBad(d)?dhErr(d):tcMatchState(d)==='pre'?tcPreSoccer(d,league,id):tcReport(d,league,id),dhSkel(6));
/* basketball, hockey, volleyball, tennis: statistical edges + AI tactical overview */
function tcOther(sport,d,league,id){
  const st=tcMatchState(d);const T=tcTeams(d);const H=T.H,A=T.A;
  const bx=((d.boxscore||{}).teams||[]);
  if(bx.length<2){
    return `<div class="card pad tc-sum"><div class="blk-h">Tactical preview ${DERIVED}<span>${esc(dhSportName(sport))} · ${st==='pre'?'pre-match':'live / summary'}</span></div>
      <p><b>${esc(H.name||'Home')}</b> vs <b>${esc(A.name||'Away')}</b>${st!=='pre'&&(H.score||A.score)?` (${esc(H.score)}–${esc(A.score)})`:''}. Team box-score splits appear as soon as the live feed publishes them.</p></div>
      ${tcAiCard(sport,league,id,st)}`;
  }
  const h=tcStats(d,H.id),a=tcStats(d,A.id);const label={};(bx[0].statistics||[]).forEach(s=>label[s.name]=s.label||s.displayName||s.name);
  const edges=Object.keys(h).filter(k=>h[k]!=null&&a[k]!=null&&(h[k]+a[k])>0&&!/streak|last|avg|per game|against/i.test(label[k]||k)).map(k=>({k,h:h[k],a:a[k],d:Math.abs(h[k]-a[k])/((h[k]+a[k])/2)})).sort((x,y)=>y.d-x.d).slice(0,6);
  const summaryTxt=st==='pre'?`Pre-match tactical comparison: ${H.name} vs ${A.name}. Key statistical edges are below.`:`${+H.score>+A.score?H.name:+A.score>+H.score?A.name:'Neither side'} ${+H.score===+A.score?'is ahead':'came out ahead'} (${H.score}–${A.score}). The biggest tactical and statistical edges are below.`;
  return `<div class="card pad tc-sum"><div class="blk-h">Match analysis ${DERIVED}<span>${esc(dhSportName(sport))} · ${st==='pre'?'pre-match edges':'rule-based from the box score'}</span></div><p>${esc(summaryTxt)}</p></div>
    <div class="card dh-stats" style="margin-top:12px"><div class="dh-tbl-h">${esc(H.name)} · biggest edges · ${esc(A.name)}</div>${edges.map(e=>`<div class="dh-srow"><span class="mono">${e.h}</span><span class="dh-sl">${esc(label[e.k]||e.k)}</span><span class="mono">${e.a}</span><div class="dh-sbar"><i style="width:${Math.round(e.h/(e.h+e.a)*100)}%"></i><b style="width:${Math.round(e.a/(e.h+e.a)*100)}%"></b></div></div>`).join('')||'<div class="empty">No comparable statistics.</div>'}</div>
    ${tcAiCard(sport,league,id,st)}`;
}
const _tcDMatch=vDMatch;
vDMatch=function(p){const [sport,league,id,view]=dhParts(p);const lg=dhLeague(sport,league);
  if(!lg||lg.src!=='espn'||!DH_ID.test(id||''))return _tcDMatch(p);
  const bar=`<div class="tabs dh-tabs"><a class="tab${view!=='tactics'?' on':''}" href="${lk('dmatch',sport,league,id)}">Match centre</a><a class="tab${view==='tactics'?' on':''}" href="${lk('dmatch',sport,league,id,'tactics')}">Tactics &amp; AI Analysis</a></div>`;
  if(view!=='tactics')return `<div class="dh" style="padding-bottom:0">${bar}${tcAiCard(sport,league,id,'')}</div>`+_tcDMatch(p);
  return `<div class="dh"><div class="crumb"><a href="#data">Live Data</a> › <a href="${lk('data',sport,league)}">${esc(lg.name)}</a> › Tactics &amp; AI Analysis</div>${bar}${sport==='soccer'?tcLoad(league,id):dhAsync([['summary',{sport,league,id}]],d=>dhBad(d)?dhErr(d):tcOther(sport,d,league,id),dhSkel(5))}</div>`};
/* embedded match page: find the same fixture on ESPN for live AI & tactics; otherwise rich tactical overview from embedded data */
function tcOffline(m,why){
  const hc=coachOf(m.h),ac=coachOf(m.a);
  const p=m.st==='ft'?pre(m):winProb(m);
  const topOf=team=>{const ps=m.sport==='soccer'?plTeamPlayers(team).slice(0,3):(typeof MS_PLAYERS!=='undefined'?MS_PLAYERS.filter(x=>x.sport===m.sport&&fold(x.team)===fold(team)).slice(0,3):[]);return ps.map(x=>x.n).join(', ')};
  const th=topOf(m.h),ta=topOf(m.a);
  return `<div class="card pad tc-sum"><div class="blk-h">Tactical overview ${DERIVED}<span>${esc(SPORTS[m.sport]||'Match')} · structured analysis</span></div>
    <p><b>Overview:</b> ${esc(describeMatch(m))}</p>
    <p style="margin-top:6px"><b>${esc(m.h)} setup${hc?' ('+esc(hc.name)+')':''}:</b> ${esc(m.sport==='soccer'?tcShape((hc||{}).form||''):'Key players: '+(th||'squad active'))}</p>
    <p style="margin-top:6px"><b>${esc(m.a)} setup${ac?' ('+esc(ac.name)+')':''}:</b> ${esc(m.sport==='soccer'?tcShape((ac||{}).form||''):'Key players: '+(ta||'squad active'))}</p>
    ${th||ta?`<p style="margin-top:6px"><b>Key players to watch:</b> ${esc(m.h)}: ${esc(th||'—')} · ${esc(m.a)}: ${esc(ta||'—')}</p>`:''}
    <p style="margin-top:6px"><b>Model balance:</b> ${esc(m.h)} ${pct(p.h)}${p.d>.001?' · Draw '+pct(p.d):''} · ${esc(m.a)} ${pct(p.a)}.</p>
    <div class="faint" style="font-size:12px;margin-top:8px">${esc(why)}</div></div>`;
}
function matchTactics(m){
  const league=m.sport==='soccer'?LL_COMP[m.comp]:({nba:'nba',nhl:'nhl',atp:'atp',wta:'wta'}[m.comp]||'');
  if(!league||!isFinite(m.ko))return tcOffline(m,'Live AI match feed is not mapped for this fixture; showing structured tactical overview from embedded team & coach data.');
  const days=uniq([llUtcDay(m.ko),llUtcDay(m.ko-864e5)]);
  return dhAsync(days.map(d=>['scoreboard',{sport:m.sport,league,dates:d}]),(...sbs)=>{
    const hit=llFindEvent(m,sbs.filter(x=>!dhBad(x)).flatMap(x=>x.events||[]));
    if(!hit)return tcOffline(m,'Could not match this fixture on the live source right now.');
    if(m.sport==='soccer')return tcLoad(league,hit.e.id);
    return dhAsync([['summary',{sport:m.sport,league,id:hit.e.id}]],d=>dhBad(d)?tcOffline(m,'Live box score unavailable.'):tcOther(m.sport,d,league,hit.e.id),dhSkel(4));
  },dhSkel(5));
}
const tcRedraw=()=>{const box=document.getElementById('tcpitch');if(box&&TP.cur)box.innerHTML=tcPitch(TP.cur.d)};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tp]');if(b){TP[b.dataset.tp]=b.dataset.tp==='half'?+b.dataset.v:b.dataset.v;tcRedraw();return}
  const ai=e.target.closest&&e.target.closest('[data-tcai]');if(!ai)return;const ck=ai.dataset.tcai;const parts=ck.split('/');
  const [sport,league,id]=parts.length===3?parts:['soccer',parts[0],parts[1]];
  const boxes=document.querySelectorAll(`[data-tcai-box="${CSS.escape(ck)}"]`);
  boxes.forEach(x=>x.innerHTML=dhSkel(2));
  const done=(text,note,st)=>{TP.ai[ck]={text,note,st};document.querySelectorAll(`[data-tcai-box="${CSS.escape(ck)}"]`).forEach(x=>{x.innerHTML=`${tcFormatAi(text)}<div class="btns" style="margin-top:8px;align-items:center"><span class="faint" style="font-size:12px">${esc(note)}</span>${st==='in'?`<button class="btn sm" data-tcai="${esc(ck)}" style="margin-left:auto">Refresh live AI</button>`:''}</div>`})};
  fetch('/api/aireport?'+new URLSearchParams({sport,league,id}),{headers:{Accept:'application/json'}}).then(async r=>{const j=await r.json().catch(()=>({}));
    if(r.ok&&j.text)done(j.text,'AI tactical overview by '+(j.model||'language model')+(j.cached?' (cached)':'')+'. Verify against the match data.',j.state);
    else done('AI overview unavailable: '+(j.error||'the service is unavailable')+'.','The structured tactical analysis above remains available without the AI model.','')}).catch(()=>done('AI overview unavailable: the server could not be reached.','The structured tactical analysis above works without it.',''))});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.tpl){TP[t.dataset.tpl]=t.checked;tcRedraw()}});
