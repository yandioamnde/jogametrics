/* =====================================================================
   Injury & Health (#health): front/back body map, injury log, workload and
   acute:chronic ratio, risk level, prevention protocols with daily check-off.
   Training guidance, not medical advice.
   ===================================================================== */
const HL={view:'front',zone:'hamstring'};
const HL_ZONES={hamstring:'Hamstring',quad:'Quad',knee:'Knee / ACL',groin:'Groin',calf:'Calf',ankle:'Ankle',foot:'Foot',lowerback:'Lower back',shoulder:'Shoulder'};
const HL_SEV=['Minor','Moderate','Severe'],HL_ST=['Active','Recovering','Recovered'];
const hlE=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const HL_MAP={front:{shoulder:hlE(56,92,19,14)+hlE(144,92,19,14),groin:hlE(100,193,24,17),quad:hlE(78,243,18,37)+hlE(122,243,18,37),knee:hlE(78,299,14,16)+hlE(122,299,14,16),ankle:hlE(76,383,11,11)+hlE(124,383,11,11),foot:hlE(70,406,18,9)+hlE(130,406,18,9)},
  back:{shoulder:hlE(56,92,19,14)+hlE(144,92,19,14),lowerback:hlE(100,160,30,26),hamstring:hlE(78,246,18,40)+hlE(122,246,18,40),calf:hlE(78,340,14,30)+hlE(122,340,14,30),ankle:hlE(76,383,11,11)+hlE(124,383,11,11),foot:hlE(72,406,15,9)+hlE(128,406,15,9)}};
const HL_SIL=`<g class="hl-sil">${hlE(100,38,22,26)}<path d="M62 74q38-14 76 0l16 30 8 74-15 4-15-68-6 52 6 40-6 90-6 74v28h-20l-2-62-2-90-2 90-2 62H77v-28l-6-74-6-90 6-40-6-52-15 68-15-4 8-74z"/></g>`;
/* map free-text injury names (embedded Transfermarkt records) to a zone */
const hlZoneOf=s=>{const t=String(s).toLowerCase();return/hamstring/.test(t)?'hamstring':/knee|cruciate|menisc|ligament/.test(t)?'knee':/groin|adductor|hip|pubal/.test(t)?'groin':/calf|shin|achilles/.test(t)?'calf':/ankle/.test(t)?'ankle':/foot|toe|metatars/.test(t)?'foot':/back|lumbar|spine/.test(t)?'lowerback':/shoulder|collarbone|clavicle/.test(t)?'shoulder':/thigh|quad|muscle/.test(t)?'quad':''};
function hlBody(view,state,sel,interactive){return `<svg class="in-body" viewBox="0 0 200 420" role="group" aria-label="${view} body map">${HL_SIL}${Object.entries(HL_MAP[view]).map(([z,shape])=>`<g class="in-z ${state[z]||''}${interactive&&sel===z?' on':''}" ${interactive?`data-zone="${z}" role="button" tabindex="0"`:''} aria-label="${HL_ZONES[z]}"><title>${HL_ZONES[z]}${state[z]?' · '+state[z]:''}</title>${shape}</g>`).join('')}</svg>`}
const hlState=list=>{const s={};list.forEach(i=>{if(i.status!=='Recovered')s[i.zone]='active';else if(!s[i.zone])s[i.zone]='past'});return s};
const hlInjuries=o=>storageAdapter.list('injuries').filter(i=>i.owner===o).sort((a,b)=>String(b.date).localeCompare(a.date));
const hlSessions=o=>storageAdapter.list('sessions').filter(i=>i.owner===o).sort((a,b)=>String(b.date).localeCompare(a.date));
/* four rolling 7-day windows ending today (so a half-finished calendar week is not read as a drop); load = minutes x effort */
function hlWeeks(owner){const today=Date.parse(iso(Date.now()));const w=[0,0,0,0];hlSessions(owner).forEach(s=>{const ago=Math.round((today-Date.parse(s.date))/DAY);if(ago>=0&&ago<28)w[3-Math.floor(ago/7)]+=s.minutes*s.rpe});
  return w.map((load,i)=>({k:iso(today-(3-i)*7*DAY),load}))}
function hlRisk(owner){const w=hlWeeks(owner),inj=hlInjuries(owner),why=[];let score=0;
  const full=w.filter(x=>x.load>0).length;const chronic=avg(w,x=>x.load);const ratio=full===4&&chronic?w[3].load/chronic:null;
  if(ratio!=null){if(ratio>1.5){score+=3;why.push(`workload spike (ratio ${ratio.toFixed(2)})`)}else if(ratio>1.3){score+=2;why.push(`load rising fast (ratio ${ratio.toFixed(2)})`)}else if(ratio<.8){score+=1;why.push(`load well below your average (ratio ${ratio.toFixed(2)})`)}}
  const active=inj.filter(i=>i.status!=='Recovered');if(active.some(i=>i.severity==='Severe'&&i.status==='Active')){score+=3;why.push('an active severe injury')}else if(active.length){score+=active.some(i=>i.status==='Active')?2:1;why.push(`${active.length} injury still healing`)}
  const recent=inj.filter(i=>i.status==='Recovered'&&Date.parse(i.date)>Date.now()-180*DAY);if(recent.length){score+=1;why.push('an injury in the last six months')}
  return{level:score>=3?'High':score>=2?'Elevated':'Low',score,ratio,weeks:w,full,why}}
const hlRiskHtml=r=>`<div class="in-ratio ${r.level.toLowerCase()}"><b>${r.level==='High'?'High Risk':r.level}</b><div><b>Injury risk score</b><div class="muted">${r.why.length?'Because of '+esc(r.why.join(', '))+'.':'No warning signs in what you have logged.'}${r.ratio==null?' Log sessions in each of the last four weeks to include the workload ratio.':''}</div></div></div>`;
function hlBars(r){const mx=Math.max(1,...r.weeks.map(w=>w.load));return `<svg class="hl-bars" viewBox="0 0 400 150" role="img" aria-label="Four-week workload">${r.weeks.map((w,i)=>{const h=w.load/mx*104;return `<g><title>7 days to ${w.k}: load ${w.load}</title><rect class="${i===3?'now':''}" x="${20+i*96}" y="${122-h}" width="66" height="${Math.max(2,h)}" rx="4"/><text x="${53+i*96}" y="${116-h}">${w.load}</text><text x="${53+i*96}" y="140">${w.k.slice(5)}</text></g>`}).join('')}</svg>`}
const HL_MOD={warmup:['FIFA 11+ style warm-up',['Running drills with hip rotations, 8 min','Strength and balance: plank, side plank, 3 sets','Faster running with cuts and landings, 2 min']],
  hamstring:['Hamstring protection',['Nordic hamstring curls 3×5','Single-leg Romanian deadlift 3×8','Strides at 70–80%, 4×40 m']],quad:['Quad strength',['Reverse Nordics 3×6','Split squats 3×8']],knee:['Knee and ACL control',['Jump and stick landings 3×6','Single-leg squat to box 3×8','Lateral hops with knee over toes 2×8']],
  groin:['Groin: Copenhagen adductors',['Copenhagen adductor plank 2×8 each side','Side-lying hip abduction 2×12']],calf:['Calf and Achilles',['Bent and straight-knee calf raises 3×15','Low pogo hops 3×20']],ankle:['Ankle proprioception',['Single-leg balance, eyes closed, 3×30 s','Band eversion 3×15','Four-direction hop and hold 2×5']],
  foot:['Foot strength',['Short-foot holds 3×20 s','Toe yoga 2×10']],lowerback:['Back and trunk',['Dead bug 3×8','Bird dog 3×8','Hip hinge practice 2×10']],shoulder:['Shoulder stability',['Band external rotation 3×15','Scapular push-ups 3×10']]};
function hlProtocol(owner){const r=hlRisk(owner),zones=uniq(hlInjuries(owner).map(i=>i.zone));const mods=['warmup',...zones.filter(z=>HL_MOD[z])];if(!zones.length)mods.push('hamstring','groin','ankle');return{r,mods}}
const hlDone=()=>{const id='c'+iso(Date.now());return storageAdapter.get('checks',id)||{id,owner:'me',done:[]}};
function vHealth(){
  if(jmRole()!=='player')return scPage('health','Injury & Health','Health records belong to the player.','<div class="card empty"><button class="btn pri" data-role="player">Switch to Player</button></div>');
  const inj=hlInjuries('me'),ses=hlSessions('me'),{r,mods}=hlProtocol('me'),done=hlDone().done,state=hlState(inj),z=HL.zone;
  if(!HL_MAP[HL.view][z])HL.zone=Object.keys(HL_MAP[HL.view])[0];
  const here=inj.filter(i=>i.zone===HL.zone);const total=sum(mods,m=>HL_MOD[m][1].length);
  return scPage('health','Injury & Health','Log injuries and load, watch your risk level and complete today\'s prevention work. Stored only in this browser.',
  `<div class="note">Training guidance, not medical advice. The acute:chronic workload ratio is a rough monitoring signal and its ability to predict injury is disputed. Pain, swelling or any head knock need a qualified clinician.</div>
  ${hlRiskHtml(r)}
  <div class="dh-2col in-cols"><div class="card pad"><div class="blk-h">Anatomical body map <div class="seg"><button class="${HL.view==='front'?'on':''}" data-hl="view" data-v="front">Front</button><button class="${HL.view==='back'?'on':''}" data-hl="view" data-v="back">Back</button></div></div>
      ${hlBody(HL.view,state,HL.zone,true)}<div class="chips" style="justify-content:center"><span class="sk-leg s-act">Active or recovering</span><span class="sk-leg s-past">Past</span></div>
      <h3>${HL_ZONES[HL.zone]}</h3>${here.map(i=>`<div class="bm-li hl-rec"><span class="mono">${esc(i.date)}</span><span style="flex:1"><b>${esc(i.severity)}</b> ${i.demo?DEMO:''}<br><span class="muted">${esc(i.notes)}</span></span><select data-hlst="${esc(i.id)}">${HL_ST.map(s=>`<option ${i.status===s?'selected':''}>${s}</option>`).join('')}</select><button class="btn sm" data-hl="delinj" data-id="${esc(i.id)}">✕</button></div>`).join('')||'<div class="faint">Nothing logged for this area.</div>'}
      <form data-hl-form="injury" class="sc-filters" style="padding:0;margin-top:10px"><label>Date <input type="date" name="date" required></label><label>Severity <select name="severity">${HL_SEV.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Status <select name="status">${HL_ST.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Notes <input name="notes" maxlength="120"></label><button class="btn sm pri" type="submit">Log injury</button></form></div>
    <div><div class="card pad"><div class="blk-h">Workload and fatigue <span>load = minutes × effort</span></div>${hlBars(r)}<div class="muted" style="font-size:13px">Acute:chronic ratio: <b class="mono">${r.ratio==null?'needs 4 weeks':r.ratio.toFixed(2)}</b></div>
      <form data-hl-form="session" class="sc-filters" style="padding:0;margin-top:10px"><label>Date <input type="date" name="date" required value="${iso(Date.now())}"></label><label>Type <select name="type"><option>Training</option><option>Match</option></select></label><label>Minutes <input type="number" name="minutes" min="1" max="400" required></label><label>RPE 1–10 <input type="number" name="rpe" min="1" max="10" required></label><button class="btn sm pri" type="submit">Log session</button></form>
      <div class="hl-ses">${ses.slice(0,6).map(s=>`<div class="bm-li"><span class="mono">${esc(s.date)}</span><span style="flex:1">${esc(s.type)} · ${s.minutes} min · RPE ${s.rpe} ${s.demo?DEMO:''}</span><button class="btn sm" data-hl="delses" data-id="${esc(s.id)}">✕</button></div>`).join('')}</div></div>
    <div class="card pad" style="margin-top:12px"><div class="blk-h">Today's prevention protocol <span>${done.length}/${total} done</span></div>
      ${r.level==='High'?'<div class="note">Risk is high: skip jumps and maximal sprints today and keep the work light and pain-free.</div>':''}
      ${mods.map(m=>`<div class="tc-k">${HL_MOD[m][0]}</div>${HL_MOD[m][1].filter(x=>!(r.level==='High'&&/hop|jump|stride|cuts/i.test(x))).map(x=>`<label class="chk hl-chk"><input type="checkbox" data-hlchk="${esc(m+':'+x)}" ${done.includes(m+':'+x)?'checked':''}> ${x}</label>`).join('')}`).join('')}</div></div></div>
  <div class="btns"><button class="btn sm" data-hl="cleardemo">Remove demo health records</button></div>`)}
/* read-only health tab on professional player pages, from real Transfermarkt injury records */
function hlProBlock(p){const rows=(p.d.inj||[]).slice(0,40);const now=iso(Date.now());
  const list=rows.map(r=>({zone:hlZoneOf(r[1]),status:r[3]&&r[3]>=now&&r[2]<=now?'Active':'Recovered',name:r[1],from:r[2],to:r[3],days:r[4],season:r[0]})).filter(x=>x.zone);const state=hlState(list);
  return `<div class="dh-2col in-cols"><div class="card pad"><div class="blk-h">Injury history map <span>Transfermarkt records</span></div><div class="hl-two">${hlBody('front',state,'',false)}${hlBody('back',state,'',false)}</div></div>
    <div class="card dh-table-card"><div class="dh-tbl-h">Recorded injuries</div><div class="dh-scroll"><table class="dh-tbl"><thead><tr><th class="l">Season</th><th class="l">Injury</th><th>From</th><th>Days</th></tr></thead><tbody>${rows.slice(0,15).map(r=>`<tr><td class="l mono">${esc(r[0])}</td><td class="l">${esc(r[1])}</td><td class="mono">${esc(r[2])}</td><td class="mono">${esc(r[4]||'–')}</td></tr>`).join('')||'<tr><td colspan="4" class="faint">No injuries recorded.</td></tr>'}</tbody></table></div></div></div>`}
const hlPick=t=>{const z=t&&t.closest&&t.closest('[data-zone]');if(z&&HL_ZONES[z.dataset.zone]){HL.zone=z.dataset.zone;render();return true}return false};
document.addEventListener('click',e=>{if(hlPick(e.target))return;const b=e.target.closest&&e.target.closest('[data-hl]');if(!b)return;const a=b.dataset.hl;
  if(a==='view'){HL.view=b.dataset.v;render()}else if(a==='delinj'){storageAdapter.remove('injuries',b.dataset.id);render()}else if(a==='delses'){storageAdapter.remove('sessions',b.dataset.id);render()}
  else if(a==='cleardemo'){['injuries','sessions'].forEach(c=>storageAdapter.list(c).filter(x=>x.demo).forEach(x=>storageAdapter.remove(c,x.id)));render();toast('Demo health records removed')}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&hlPick(e.target))e.preventDefault()});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;
  if(t.dataset.hlst){const i=storageAdapter.get('injuries',t.dataset.hlst);if(i&&HL_ST.includes(t.value)){i.status=t.value;storageAdapter.put('injuries',i);render()}}
  else if(t.dataset.hlchk){const c=hlDone();c.done=t.checked?uniq([...c.done,t.dataset.hlchk]):c.done.filter(x=>x!==t.dataset.hlchk);storageAdapter.put('checks',c);render()}});
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('[data-hl-form]');if(!f)return;e.preventDefault();const d=Object.fromEntries(new FormData(f));
  if(d.date>iso(Date.now())){toast('The date cannot be in the future');return}
  if(f.dataset.hlForm==='injury')storageAdapter.put('injuries',{id:jmId('i'),owner:'me',zone:HL.zone,date:scStr(d.date,10),severity:HL_SEV.includes(d.severity)?d.severity:'Minor',status:HL_ST.includes(d.status)?d.status:'Active',notes:scStr(d.notes,120)});
  else{const minutes=+d.minutes,rpe=+d.rpe;if(!(minutes>=1&&minutes<=400&&rpe>=1&&rpe<=10))return;storageAdapter.put('sessions',{id:jmId('s'),owner:'me',date:scStr(d.date,10),type:d.type==='Match'?'Match':'Training',minutes,rpe})}
  render()});
