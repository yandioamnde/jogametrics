/* =====================================================================
   AI Video Lab (#videolab) — a scouting report from a whole clip.
   1. Main: skills per sport (lib/rubrics.mjs), shown as the five-axis radar used on player
      pages, plus scout notes (role, strengths, actions seen). Either an AI rating, which sends
      sampled still frames to the server's model when the user asks, or a scorecard the user
      fills in while watching.
   2. Optional, folded away: in-browser motion numbers (work rate, bursts, a timed sprint).
      They also pick the busiest moments for the AI frames. The video file never leaves the device.
   ===================================================================== */
const VL={src:'sample',sample:'sprint',file:null,url:'',busy:false,progress:0,result:null,t0:null,t1:null,dist:20,
  sport:'',tab:'ai',player:'',consent:false,card:{},rating:null,status:null,asking:false,rbusy:'',rerr:''};
const VL_MAX_S=180,VL_AI_FRAMES=20;
const VL_SAMPLES={sprint:'Sample: sprint drill',rondo:'Sample: rondo',jog:'Sample: recovery jog'};
const VL_W=160,VL_H=90;
const VL_RUBRICS=/*@VL_RUBRICS@*/{};
/* synthetic clips drawn on canvas, so the flow can be tried without a file */
function vlDrawSample(ctx,kind,t){ctx.fillStyle='#1d3b28';ctx.fillRect(0,0,VL_W,VL_H);const dot=(x,y,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill()};
  if(kind==='sprint'){const c=t%4,p=c<2?(c/2)**1.6:1-(c-2)/2*.35;dot(12+p*136,45+Math.sin(t*14)*2,'#fff')}
  else if(kind==='rondo'){for(let i=0;i<5;i++){const a=i*1.26+t*.5;dot(80+Math.cos(a)*34,45+Math.sin(a)*26,'#fff')}const k=Math.floor(t*2.2),f=(t*2.2)%1,A=k*2%5,B=(k*2+2)%5,pt=i=>{const a=i*1.26+t*.5;return[80+Math.cos(a)*34,45+Math.sin(a)*26]};const[a,b]=[pt(A),pt(B)];dot(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,'#ffd43b')}
  else{dot(20+(t*11)%120,45+Math.sin(t*6),'#fff')}}
function vlGray(ctx){const d=ctx.getImageData(0,0,VL_W,VL_H).data,g=new Uint8Array(VL_W*VL_H);for(let i=0;i<g.length;i++)g[i]=(d[i*4]*3+d[i*4+1]*6+d[i*4+2])/10;return g}
function vlDiff(a,b){let n=0,sx=0,sy=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>24){n++;sx+=i%VL_W;sy+=i/VL_W|0}return{m:n/a.length,x:n?sx/n:null,y:n?sy/n:null}}
function vlMetrics(frames,step){const m=frames.map(f=>f.m),mean=avg(m),sd=Math.sqrt(avg(m,v=>(v-mean)**2)),active=m.filter(v=>v>Math.max(.002,mean*.35)).length/m.length;
  const th=mean+sd*.8,bursts=[];m.forEach((v,i)=>{if(v>th&&v>.003){const l=bursts[bursts.length-1];if(l&&i-l[1]<=1)l[1]=i;else bursts.push([i,i])}});
  const rises=m.slice(1).map((v,i)=>Math.max(0,v-m[i]));const cells=new Set(frames.filter(f=>f.x!=null).map(f=>Math.floor(f.x/VL_W*8)+':'+Math.floor(f.y/VL_H*5)));
  const dur=frames.length*step;const peak=Math.max(...m);
  const r={intensity:Math.round(clamp(Math.sqrt(mean)*420,0,100)),accel:Math.round(clamp(Math.sqrt(avg(rises)||0)*620,0,100)),workRate:Math.round(active*100),tempo:Math.round(bursts.length/Math.max(dur,1)*60),coverage:Math.round(cells.size/40*100),
    cadence:Math.round(m.slice(1,-1).filter((v,i)=>v>m[i]&&v>=m[i+2]&&v>mean).length/Math.max(dur,1)*10)/10,camera:peak>.45||m.filter(v=>v>.25).length/m.length>.3,series:m,bursts,duration:Math.round(dur*10)/10};
  r.score=Math.round(clamp(r.intensity*.3+r.accel*.2+r.workRate*.25+Math.min(100,r.tempo*2.5)*.1+r.coverage*.15,0,100));return r}
async function vlAnalyze(){if(VL.busy)return;const canvas=document.createElement('canvas');canvas.width=VL_W;canvas.height=VL_H;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  VL.busy=true;VL.result=null;VL.progress=0;render();const frames=[];let prev=null,step=.2;
  const tick=(i,n)=>{VL.progress=Math.round(i/n*100);const bar=document.querySelector('#vlbar i');if(bar){bar.style.width=VL.progress+'%';document.getElementById('vlpct').textContent=VL.progress+'%'}};
  try{
    if(VL.src==='sample'){const n=60;step=.2;for(let i=0;i<=n;i++){vlDrawSample(ctx,VL.sample,i*step);const g=vlGray(ctx);if(prev)frames.push(vlDiff(prev,g));prev=g;tick(i,n);if(i%6===0)await new Promise(r=>setTimeout(r,16))}}
    else{const v=document.createElement('video');v.muted=true;v.preload='auto';v.src=VL.url;await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=()=>rej(new Error('This video format cannot be read by the browser.'));setTimeout(()=>rej(new Error('The video took too long to load.')),15000)});
      /* some recordings (browser-made WebM) report no duration until seeked past the end */
      if(!isFinite(v.duration))await new Promise(res=>{const done=()=>{if(isFinite(v.duration))res()};v.ondurationchange=done;v.onseeked=done;setTimeout(res,4000);v.currentTime=1e7});
      const whole=isFinite(v.duration)?v.duration:0,dur=Math.min(whole,VL_MAX_S);if(dur<2)throw new Error('Use a clip of at least 2 seconds.');if(whole>VL_MAX_S)toast('Only the first 3 minutes are analysed');const n=Math.min(450,Math.floor(dur/.2));step=dur/n;
      for(let i=0;i<=n;i++){await new Promise((res,rej)=>{const to=setTimeout(()=>rej(new Error('Seeking the video failed.')),8000);v.onseeked=()=>{clearTimeout(to);res()};v.currentTime=Math.min(dur-.01,i*step+.001)});ctx.drawImage(v,0,0,VL_W,VL_H);const g=vlGray(ctx);if(prev)frames.push(vlDiff(prev,g));prev=g;tick(i,n)}}
    VL.result=Object.assign(vlMetrics(frames,step),{source:VL.src==='sample'?'sample':'upload',step});
  }catch(e){toast(e.message||'Analysis failed')}
  VL.busy=false;render()}
const vlSpeed=()=>{if(VL.src!=='upload'||VL.t0==null||VL.t1==null||!(VL.dist>0))return null;const dt=VL.t1-VL.t0;if(dt<=0)return{err:'The finish must be after the start.'};const k=VL.dist/dt*3.6;return k<3||k>38?{err:`${k.toFixed(1)} km/h is not plausible. Check the distance and the two marks.`}:{kmh:Math.round(k*10)/10}};
function vlChart(r){const W=600,H=140,mx=Math.max(.01,...r.series),x=i=>i/(r.series.length-1||1)*W,y=v=>H-6-v/mx*(H-16);
  return `<svg class="vl-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Motion over time">${r.bursts.map(([a,b])=>`<rect class="vl-burst" x="${x(a).toFixed(1)}" y="0" width="${Math.max(4,x(b)-x(a)).toFixed(1)}" height="${H}"/>`).join('')}<path class="vl-area" d="M0 ${H} ${r.series.map((v,i)=>'L'+x(i).toFixed(1)+' '+y(v).toFixed(1)).join(' ')} L${W} ${H}Z"/></svg><div class="faint" style="font-size:12px">Motion per frame over ${r.duration}s. Shaded bands are detected bursts.</div>`}
function vlReport(r){const sp=vlSpeed();const kpi=(v,l)=>`<div class="card dh-kpi"><b class="mono">${v}</b><span>${l}</span></div>`;
  return `<div class="card pad" style="margin-top:12px"><div class="blk-h">Movement report ${r.source==='sample'?DEMO:DERIVED}<span>${r.source==='sample'?'synthetic sample clip':'your clip'}</span></div>
    ${r.camera?'<div class="note">A large part of the picture changed at once. A moving camera inflates these numbers: film from a fixed position.</div>':''}
    <div class="dh-kpis">${kpi(r.score,'Overall video score (0–100)')}${kpi(sp&&sp.kmh?sp.kmh+' km/h':'not timed','Sprint speed (timed)')}${kpi(r.accel,'Agility / acceleration index')}${kpi(r.workRate+'%','Work rate (time moving)')}${kpi(r.tempo+'/min','Action tempo (bursts)')}${kpi(r.intensity,'Motion intensity')}${kpi(r.coverage+'%','Frame coverage')}${kpi(r.cadence+'/s','Movement rhythm')}</div>
    ${vlChart(r)}
    <p class="faint" style="font-size:12px">The indices compare movement within the picture and depend on camera distance and angle, so compare clips filmed the same way. These numbers do not detect passes, dribbles or shots: use the skill radar above for those. "Video-checked" means a clip was analysed on your device; it does not verify identity, age or ability.</p>
    <div class="btns"><button class="btn pri" data-vl="apply">${r.source==='sample'?'Apply to Profile (sample: no badge, no boost)':'Apply to Profile & Boost Scout Visibility'}</button></div></div>`}
/* ---------- skill rating for the whole clip ---------- */
const vlSport=()=>{if(!VL_RUBRICS[VL.sport]){const me=scById('me');VL.sport=VL_RUBRICS[me&&me.sport]?me.sport:'soccer'}return VL.sport};
const vlBand=s=>s>=85?'Professional':s>=70?'Strong':s>=50?'Solid':s>=30?'Developing':'Early';
/* moments to look at: spread over the whole clip, plus the busiest bursts of movement */
function vlTimes(r){const dur=r.duration,even=Array.from({length:12},(_,i)=>(i+.5)*dur/12);
  const bursts=r.bursts.map(([a,b])=>({t:((a+b)/2+1)*r.step,w:Math.max(...r.series.slice(a,b+1))})).sort((x,y)=>y.w-x.w);
  const gap=Math.min(.4,dur/(VL_AI_FRAMES*3)),out=[...even];for(const b of bursts){if(out.length>=VL_AI_FRAMES)break;if(out.every(t=>Math.abs(t-b.t)>gap))out.push(b.t)}
  for(let i=0;out.length<VL_AI_FRAMES&&i<80;i++){const t=((i*.618)%1)*dur;if(out.every(x=>Math.abs(x-t)>gap))out.push(t)}
  return out.map(t=>Math.max(0,Math.min(dur-.05,t))).sort((a,b)=>a-b)}
async function vlFrames(url,times){const v=document.createElement('video');v.muted=true;v.preload='auto';v.src=url;
  await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(new Error('The video could not be read.'));setTimeout(()=>rej(new Error('The video took too long to load.')),15000)});
  const w=Math.min(640,v.videoWidth||640),h=Math.max(2,Math.round(w*((v.videoHeight||360)/(v.videoWidth||640))));const c=document.createElement('canvas');c.width=w;c.height=Math.min(h,1138);const ctx=c.getContext('2d');const out=[];
  for(const t of times){await new Promise((res,rej)=>{const to=setTimeout(()=>rej(new Error('Seeking the video failed.')),8000);v.onseeked=()=>{clearTimeout(to);res()};v.currentTime=t+.001});
    ctx.drawImage(v,0,0,c.width,c.height);let image=c.toDataURL('image/jpeg',.62);if(image.length>105000)image=c.toDataURL('image/jpeg',.4);if(image.length<=105000)out.push({t:Math.round(t*10)/10,image})}
  return out}
function vlKeep(r){const row=Object.assign({id:jmId('rt'),owner:'me',ts:Date.now()},r);storageAdapter.put('ratings',row);
  storageAdapter.list('ratings').filter(x=>x.owner==='me').sort((a,b)=>b.ts-a.ts).slice(20).forEach(x=>storageAdapter.remove('ratings',x.id));VL.rating=row}
function vlAskStatus(){if(VL.asking||VL.status)return;VL.asking=true;acApi('videostatus').then(s=>{VL.status=s}).catch(e=>{VL.status={configured:false,adult:true,error:e.message}}).finally(()=>{VL.asking=false;if(parseRoute().r==='videolab')render()})}
async function vlRateAI(){if(VL.rbusy||VL.busy)return;
  if(VL.player.trim().length<3){VL.rerr='Describe which athlete to rate, for example "blue shirt, number 10".';render();return}
  if(!VL.consent){VL.rerr='Tick the box to allow frames to be sent to the AI service.';render();return}
  VL.rerr='';const url=VL.url,sport=vlSport();VL.src='upload';
  try{if(!VL.result||VL.result.source!=='upload')await vlAnalyze();if(!VL.result||VL.url!==url)return;
    VL.rbusy='Picking frames from across the clip…';render();const frames=await vlFrames(url,vlTimes(VL.result));if(frames.length<4)throw new Error('Not enough usable frames in this clip.');
    VL.rbusy='The AI is watching '+frames.length+' frames. This can take a minute…';render();
    const r=await acApi('ratevideo',{sport,player:VL.player.trim(),consent:true,duration:VL.result.duration,frames});
    vlKeep(Object.assign({method:'ai',player:VL.player.trim()},r))}
  catch(e){VL.rerr=e.message||'The rating failed.'}
  VL.rbusy='';render()}
function vlCardRating(){const sport=vlSport(),skills=VL_RUBRICS[sport].map(([key,label])=>{const c=VL.card[sport+'.'+key]||{};return{key,label,observed:!!c.seen,score:c.seen?c.score:null}});
  const seen=skills.filter(s=>s.observed);return{sport,method:'self',skills,overall:seen.length?Math.round(seen.reduce((a,s)=>a+s.score,0)/seen.length):null}}
/* the five axes on every player page; each skill in lib/rubrics.mjs belongs to one */
const VL_AXES=[['ATT','Attacking'],['CRE','Creativity'],['DEF','Defending'],['TAC','Tactical'],['TEC','Technical']];
function vlAxes(r){const axisOf=Object.fromEntries((VL_RUBRICS[r.sport]||[]).map(s=>[s[0],s[3]]));
  return VL_AXES.map(([c,l])=>{const v=(r.skills||[]).filter(s=>s.observed&&axisOf[s.key]===c).map(s=>+s.score);return[c,l,v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null]})}
function vlRadar(r){const ax=vlAxes(r),miss=ax.filter(a=>a[2]==null);
  if(miss.length===ax.length)return'';
  return `<div class="vl-radar">${radar(ax.map(([c,l,v])=>[c,l,v==null?0:v]))}${miss.length?`<div class="faint" style="font-size:12px;text-align:center">Not seen in this clip: ${miss.map(a=>esc(a[1])).join(', ')}</div>`:''}</div>`}
function vlScout(r){const acts=(r.actions||[]).filter(a=>a.seen>0);
  if(!r.role&&!(r.strengths||[]).length&&!(r.improve||[]).length&&!acts.length)return'';
  const li=a=>a.map(x=>`<li>${esc(x)}</li>`).join('');
  return `<div class="vl-scout"><div class="blk-h">Scout notes <span>from the frames only</span></div>
    ${r.role?`<p><b>Likely role:</b> ${esc(r.role)}</p>`:''}
    <div class="vl-scout-cols">${(r.strengths||[]).length?`<div><b>Strengths</b><ul>${li(r.strengths)}</ul></div>`:''}${(r.improve||[]).length?`<div><b>To work on</b><ul>${li(r.improve)}</ul></div>`:''}</div>
    ${acts.length?`<table class="vl-acts"><thead><tr><th>Action</th><th>Seen</th><th>Succeeded</th></tr></thead><tbody>${acts.map(a=>`<tr><td>${esc(a.label)}</td><td class="mono">${+a.seen}</td><td class="mono">${+a.successful}</td></tr>`).join('')}</tbody></table>
      <div class="faint" style="font-size:12px">Counted in ${+r.frames||0} still frames, not a full match record. "Succeeded" counts only outcomes the frames show.</div>`:''}</div>`}
function vlRatingCard(r){const ai=r.method==='ai';
  return `<div class="card pad vl-rating"><div class="blk-h">${esc(SPORTS[r.sport])} scouting report <span>${ai?`AI estimate from ${+r.frames||0} frames`:'your own scorecard, not AI'}</span></div>
    ${ai&&r.subjectFound===false?'<div class="note">The AI could not find the athlete you described. Try a clearer description or a clip where they are easier to see.</div>':''}
    <div class="vl-over"><b class="mono">${r.overall==null?'–':+r.overall}</b><div><strong>${r.overall==null?'Nothing rated':vlBand(r.overall)}</strong><span class="faint">${esc(ai?'Average of the skills the frames showed':'Average of the skills you marked as seen')}${r.player?' · '+esc(r.player):''}</span></div></div>
    ${vlRadar(r)}
    ${ai?vlScout(r):''}
    ${r.skills.map(s=>`<div class="vl-skill${s.observed?'':' off'}"><div class="vl-skill-top"><span>${esc(s.label)}</span><b class="mono">${s.observed?+s.score:'not seen'}</b></div><div class="vl-bar" aria-hidden="true"><i style="width:${s.observed?+s.score:0}%"></i></div>
      ${ai&&s.observed?`<div class="vl-why">${esc(s.evidence)} <span class="chip">${esc(s.confidence)} confidence</span></div>${s.tip?`<div class="vl-tip">To improve: ${esc(s.tip)}</div>`:''}`:''}</div>`).join('')}
    ${r.summary?`<p class="muted">${esc(r.summary)}</p>`:''}
    <p class="faint" style="font-size:12px">${ai?'An AI reading still frames can be wrong and cannot see ball speed or what happened between frames. Treat it as a second opinion, not a verdict.':'These numbers are your own judgement.'} Ratings are saved with your private data and do not change scout ranking.</p></div>`}
function vlAiPanel(){const u=acUser();
  if(!u)return '<p class="muted">AI rating needs an account aged 18 or over. <a href="#signin">Sign in</a>, or use the scorecard.</p>';
  if(!u.adult)return '<p class="muted">AI rating is for accounts aged 18 or over. You can use the scorecard.</p>';
  vlAskStatus();if(!VL.status)return '<p class="muted" role="status">Checking the AI service…</p>';
  if(!VL.status.configured)return `<div class="note"><b>AI rating is switched off on this server.</b> The site owner needs to add an AI key (Google or Anthropic). ${VL.status.error?esc(VL.status.error):'The scorecard works without it.'}</div>`;
  if(!VL.url)return '<p class="muted">Pick a video file above. A match or training clip where the athlete is clearly visible works best.</p>';
  return `<div class="ac-form flat"><label>Which athlete should be rated?<input data-vlr="player" maxlength="160" value="${esc(VL.player)}" placeholder="blue shirt, number 10"></label>
    <label class="chk"><input type="checkbox" data-vlr="consent" ${VL.consent?'checked':''}> Send up to ${VL_AI_FRAMES} still frames from this clip and my description to ${VL.status.provider==='google'?"Google's Gemini AI to rate it. Google may use what is sent to improve its products, and people there may review it.":"Anthropic's AI to rate it."} Everyone clearly visible has agreed to this.</label>
    ${VL.rerr?`<div class="ac-err" role="alert">${esc(VL.rerr)}</div>`:''}
    <button class="btn pri" data-vl="rate" ${VL.rbusy||VL.busy?'disabled':''}>${VL.rbusy?'Rating…':'Write a scouting report with AI'}</button>
    <div class="faint" role="status" style="font-size:12px">${esc(VL.rbusy||`Up to ${VL.status.perDay} ratings a day.`)}</div></div>`}
function vlScorecard(){const sport=vlSport();
  return `<p class="muted">Watch the clip, mark each skill you saw and score it. This is your judgement, not an AI's.</p>
    ${VL_RUBRICS[sport].map(([key,label,look])=>{const k=sport+'.'+key,c=VL.card[k]||{seen:false,score:60};return`<div class="vl-row"><label class="chk"><input type="checkbox" data-vlr="seen" data-k="${k}" ${c.seen?'checked':''}> <span><b>${esc(label)}</b><span class="faint">${esc(look)}</span></span></label><input type="range" min="0" max="100" value="${c.score}" data-vlr="score" data-k="${k}" aria-label="${esc(label)} score" ${c.seen?'':'disabled'}><output class="mono">${c.seen?c.score:'–'}</output></div>`}).join('')}
    <div class="btns"><button class="btn pri" data-vl="savecard">Save scorecard</button></div>`}
function vlRatingSection(){const sport=vlSport();
  const saved=storageAdapter.list('ratings').filter(a=>a.owner==='me').sort((a,b)=>b.ts-a.ts);
  return `<div class="card pad" style="margin-top:12px" id="vlrate"><div class="blk-h">Skill radar and scout notes <span>${VL_RUBRICS[sport].map(s=>s[1].toLowerCase()).join(', ')}</span></div>
    <div class="seg" role="group"><button class="${VL.tab==='ai'?'on':''}" data-vl="tab" data-v="ai">AI rating</button><button class="${VL.tab==='card'?'on':''}" data-vl="tab" data-v="card">Scorecard</button></div>
    <div class="vl-panel">${VL.tab==='ai'?vlAiPanel():vlScorecard()}</div></div>
    ${VL.rating?vlRatingCard(VL.rating):''}
    ${saved.length?`<h2 class="dh-h2">Saved skill ratings</h2><div class="card dh-list">${saved.map(a=>`<div class="dh-kev" style="grid-template-columns:1fr auto auto auto"><span>${esc(fmtDate(a.ts))} · ${esc(SPORTS[a.sport]||a.sport)} · ${a.method==='ai'?'AI':'scorecard'}</span><b class="mono">${a.overall==null?'–':+a.overall}</b><button class="btn sm" data-vl="open" data-id="${esc(a.id)}">View</button><button class="btn sm" data-vl="unrate" data-id="${esc(a.id)}">Remove</button></div>`).join('')}</div>`:''}`}
function vVideoLab(){
  if(jmRole()!=='player')return scPage('videolab','AI Video Lab','Switch to the Player role to analyse your own clips.','<div class="card empty"><button class="btn pri" data-role="player">Switch to Player</button></div>');
  const saved=storageAdapter.list('analyses').filter(a=>a.owner==='me').sort((a,b)=>b.ts-a.ts);const sp=vlSpeed();
  return scPage('videolab','AI Video Lab','Turn a match or training clip into a scouting report: a skill radar like the one on every player page, the actions seen and scout notes. AI rating sends still frames, only when you ask; the video file itself is never uploaded.',
  `<div class="card pad"><div class="sc-filters"><label>Sport <select data-vls="sport">${Object.keys(VL_RUBRICS).map(s=>`<option value="${s}" ${vlSport()===s?'selected':''}>${esc(SPORTS[s])}</option>`).join('')}</select></label>
    <label>Video file (the whole clip, up to 3 minutes) <input type="file" accept="video/*" data-vls="file"></label></div>
    ${VL.url?`<video id="vlvid" class="sc-frame" controls muted src="${esc(VL.url)}"></video>`:''}
    ${VL.busy&&VL.rbusy?`<div class="vl-prog"><div id="vlbar" class="sc-meter"><i style="width:${VL.progress}%"></i></div><span id="vlpct" class="mono">${VL.progress}%</span></div>`:''}</div>
    ${vlRatingSection()}
    <details class="card pad vl-more" id="vlmore" style="margin-top:12px"${VL.more?' open':''}><summary><b>Movement data</b> <span class="faint">optional · on-device motion, work rate and a timed sprint</span></summary>
      <div class="sc-filters"><div class="seg"><button class="${VL.src==='sample'?'on':''}" data-vl="src" data-v="sample">Sample clips</button><button class="${VL.src==='upload'?'on':''}" data-vl="src" data-v="upload">My video</button></div>
      ${VL.src==='sample'?`<label>Clip <select data-vls="sample">${Object.entries(VL_SAMPLES).map(([k,l])=>`<option value="${k}" ${VL.sample===k?'selected':''}>${l}</option>`).join('')}</select></label>`:''}
      <button class="btn" data-vl="run" ${VL.busy||(VL.src==='upload'&&!VL.url)?'disabled':''}>${VL.busy?'Analysing…':'Analyse movement'}</button></div>
      ${VL.src==='upload'&&VL.url?`<div class="sc-filters" style="padding:0"><label>Measured distance (m) <input type="number" min="5" max="100" data-vls="dist" value="${VL.dist}"></label><button class="btn sm" data-vl="mark0">Mark sprint start${VL.t0!=null?` (${VL.t0.toFixed(2)}s)`:''}</button><button class="btn sm" data-vl="mark1">Mark sprint finish${VL.t1!=null?` (${VL.t1.toFixed(2)}s)`:''}</button><span id="vlsp" class="mono">${sp?sp.err?esc(sp.err):sp.kmh+' km/h average':''}</span></div>
      <div class="faint" style="font-size:12px">Optional timing gate: measure a distance on the pitch, then pause the video above on the frames where you cross each line.</div>`:''}
      ${VL.busy&&!VL.rbusy?`<div class="vl-prog"><div id="vlbar" class="sc-meter"><i style="width:${VL.progress}%"></i></div><span id="vlpct" class="mono">${VL.progress}%</span></div>`:''}
      ${VL.result?vlReport(VL.result):''}
      <h2 class="dh-h2">Saved movement analyses</h2><div class="card dh-list">${saved.map(a=>`<div class="dh-kev" style="grid-template-columns:1fr auto auto"><span>${esc(fmtDate(a.ts))} · ${a.source==='sample'?'sample clip':'uploaded clip'}</span><b class="mono">${a.score}</b><button class="btn sm" data-vl="del" data-id="${esc(a.id)}">Remove</button></div>`).join('')||'<div class="empty">None yet.</div>'}</div></details>`)}
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='vlmore')VL.more=e.target.open},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vl]');if(!b)return;const a=b.dataset.vl;
  if(a==='src'){VL.src=b.dataset.v;VL.result=null;VL.rating=null;render()}
  else if(a==='tab'){VL.tab=b.dataset.v;render()}
  else if(a==='rate')vlRateAI();
  else if(a==='savecard'){const r=vlCardRating();if(r.overall==null){toast('Mark at least one skill you saw');return}vlKeep(r);render();toast('Scorecard saved')}
  else if(a==='open'){VL.rating=storageAdapter.get('ratings',b.dataset.id);render();const el=document.querySelector('.vl-rating');if(el)el.scrollIntoView({block:'nearest'})}
  else if(a==='unrate'){storageAdapter.remove('ratings',b.dataset.id);if(VL.rating&&VL.rating.id===b.dataset.id)VL.rating=null;render()}
  else if(a==='run')vlAnalyze();
  else if(a==='mark0'||a==='mark1'){const v=document.getElementById('vlvid');if(!v)return;if(v.readyState<1){toast('The video is not loaded yet');return}VL[a==='mark0'?'t0':'t1']=v.currentTime;const sp=vlSpeed(),t=v.currentTime;b.textContent=(a==='mark0'?'Mark sprint start':'Mark sprint finish')+` (${t.toFixed(2)}s)`;document.getElementById('vlsp').textContent=sp?sp.err||sp.kmh+' km/h average':''}
  else if(a==='del'){storageAdapter.remove('analyses',b.dataset.id);render()}
  else if(a==='apply'&&VL.result){const r=VL.result,sp=vlSpeed();storageAdapter.put('analyses',{id:jmId('v'),owner:'me',source:r.source,score:r.score,ts:Date.now(),metrics:{intensity:r.intensity,accel:r.accel,workRate:r.workRate,tempo:r.tempo,coverage:r.coverage,cadence:r.cadence,speed:sp&&sp.kmh||null}});
    const me=scById('me');if(r.source==='upload'){if(sp&&sp.kmh){me.topSpeed=sp.kmh;me.topSpeedSrc='timed'}me.views=(me.views||0)+12;storageAdapter.put('people',me);toast('Video check added: ranking boosted, +12 simulated scout views')}else toast('Saved as a sample: no badge or boost');
    VL.result=null;render()}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.vls)return;const k=t.dataset.vls;
  if(k==='sample'){VL.sample=t.value;VL.result=null;render()}
  else if(k==='sport'){VL.sport=t.value;VL.rating=null;VL.rerr='';render()}
  else if(k==='dist'){VL.dist=+t.value;const sp=vlSpeed(),s=document.getElementById('vlsp');if(s)s.textContent=sp?sp.err||sp.kmh+' km/h average':''}
  else if(k==='file'&&t.files[0]){const f=t.files[0];if(!/^video\//.test(f.type)||f.size>200e6){toast('Choose a video file under 200 MB');return}if(VL.url)URL.revokeObjectURL(VL.url);VL.url=URL.createObjectURL(f);VL.src='upload';VL.t0=VL.t1=null;VL.result=null;VL.rating=null;VL.consent=false;VL.rerr='';render()}});
/* rating inputs keep their values in VL without redrawing the page under the user */
const vlInput=e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.vlr)return;const k=t.dataset.vlr;
  if(k==='player')VL.player=t.value;else if(k==='consent')VL.consent=t.checked;
  else{const c=VL.card[t.dataset.k]||(VL.card[t.dataset.k]={seen:false,score:60});const row=t.closest('.vl-row'),range=row.querySelector('input[type=range]');
    if(k==='seen'){c.seen=t.checked;range.disabled=!t.checked}else c.score=+t.value;row.querySelector('output').textContent=c.seen?c.score:'–'}};
document.addEventListener('input',vlInput);
document.addEventListener('change',vlInput);
window.addEventListener('hashchange',()=>{VL.status=null});
