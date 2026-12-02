/* =====================================================================
   AI Video Lab (#videolab) — frame analysis in the browser with <video> + <canvas>.
   What it measures: how much of the picture moves (frame differencing), bursts,
   rhythm and how much of the frame the movement covers. Optionally, an average
   sprint speed from two moments the user marks over a distance they measured.
   What it cannot do: identify the player, count passes or shots, or measure speed
   from pixels alone. Videos never leave the device.
   ===================================================================== */
const VL={src:'sample',sample:'sprint',file:null,url:'',busy:false,progress:0,result:null,t0:null,t1:null,dist:20};
const VL_SAMPLES={sprint:'Sample: sprint drill',rondo:'Sample: rondo',jog:'Sample: recovery jog'};
const VL_W=160,VL_H=90;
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
      const dur=Math.min(isFinite(v.duration)?v.duration:0,30);if(dur<2)throw new Error('Use a clip of at least 2 seconds.');const n=Math.min(150,Math.floor(dur/.2));step=dur/n;
      for(let i=0;i<=n;i++){await new Promise((res,rej)=>{const to=setTimeout(()=>rej(new Error('Seeking the video failed.')),8000);v.onseeked=()=>{clearTimeout(to);res()};v.currentTime=Math.min(dur-.01,i*step+.001)});ctx.drawImage(v,0,0,VL_W,VL_H);const g=vlGray(ctx);if(prev)frames.push(vlDiff(prev,g));prev=g;tick(i,n)}}
    VL.result=Object.assign(vlMetrics(frames,step),{source:VL.src==='sample'?'sample':'upload'});
  }catch(e){toast(e.message||'Analysis failed')}
  VL.busy=false;render()}
const vlSpeed=()=>{if(VL.src!=='upload'||VL.t0==null||VL.t1==null||!(VL.dist>0))return null;const dt=VL.t1-VL.t0;if(dt<=0)return{err:'The finish must be after the start.'};const k=VL.dist/dt*3.6;return k<3||k>38?{err:`${k.toFixed(1)} km/h is not plausible. Check the distance and the two marks.`}:{kmh:Math.round(k*10)/10}};
function vlChart(r){const W=600,H=140,mx=Math.max(.01,...r.series),x=i=>i/(r.series.length-1||1)*W,y=v=>H-6-v/mx*(H-16);
  return `<svg class="vl-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Motion over time">${r.bursts.map(([a,b])=>`<rect class="vl-burst" x="${x(a).toFixed(1)}" y="0" width="${Math.max(4,x(b)-x(a)).toFixed(1)}" height="${H}"/>`).join('')}<path class="vl-area" d="M0 ${H} ${r.series.map((v,i)=>'L'+x(i).toFixed(1)+' '+y(v).toFixed(1)).join(' ')} L${W} ${H}Z"/></svg><div class="faint" style="font-size:12px">Motion per frame over ${r.duration}s. Shaded bands are detected bursts.</div>`}
function vlReport(r){const sp=vlSpeed();const kpi=(v,l)=>`<div class="card dh-kpi"><b class="mono">${v}</b><span>${l}</span></div>`;
  return `<div class="card pad" style="margin-top:12px"><div class="blk-h">AI scouting report ${r.source==='sample'?DEMO:DERIVED}<span>${r.source==='sample'?'synthetic sample clip':'your clip'}</span></div>
    ${r.camera?'<div class="note">A large part of the picture changed at once. A moving camera inflates these numbers: film from a fixed position.</div>':''}
    <div class="dh-kpis">${kpi(r.score,'Overall video score (0–100)')}${kpi(sp&&sp.kmh?sp.kmh+' km/h':'not timed','Sprint speed (timed)')}${kpi(r.accel,'Agility / acceleration index')}${kpi(r.workRate+'%','Work rate (time moving)')}${kpi(r.tempo+'/min','Action tempo (bursts)')}${kpi(r.intensity,'Motion intensity')}${kpi(r.coverage+'%','Frame coverage')}${kpi(r.cadence+'/s','Movement rhythm')}</div>
    ${vlChart(r)}
    <p class="faint" style="font-size:12px">The indices compare movement within the picture and depend on camera distance and angle, so compare clips filmed the same way. Passes and shots are not detected. "Video-checked" means a clip was analysed on your device; it does not verify identity, age or ability.</p>
    <div class="btns"><button class="btn pri" data-vl="apply">${r.source==='sample'?'Apply to Profile (sample: no badge, no boost)':'Apply to Profile & Boost Scout Visibility'}</button></div></div>`}
function vVideoLab(){
  if(jmRole()!=='player')return scPage('videolab','AI Video Lab','Switch to the Player role to analyse your own clips.','<div class="card empty"><button class="btn pri" data-role="player">Switch to Player</button></div>');
  const saved=storageAdapter.list('analyses').filter(a=>a.owner==='me').sort((a,b)=>b.ts-a.ts);const sp=vlSpeed();
  return scPage('videolab','AI Video Lab','Analyse a short training or match clip. Everything runs in your browser; the video is never uploaded.',
  `<div class="card pad"><div class="sc-filters"><div class="seg"><button class="${VL.src==='sample'?'on':''}" data-vl="src" data-v="sample">Sample clips</button><button class="${VL.src==='upload'?'on':''}" data-vl="src" data-v="upload">My video</button></div>
    ${VL.src==='sample'?`<label>Clip <select data-vls="sample">${Object.entries(VL_SAMPLES).map(([k,l])=>`<option value="${k}" ${VL.sample===k?'selected':''}>${l}</option>`).join('')}</select></label>`:`<label>Video file (first 30 s are analysed) <input type="file" accept="video/*" data-vls="file"></label>`}
    <button class="btn pri" data-vl="run" ${VL.busy||(VL.src==='upload'&&!VL.url)?'disabled':''}>${VL.busy?'Analysing…':'Upload & Analyze'}</button></div>
    ${VL.src==='upload'&&VL.url?`<video id="vlvid" class="sc-frame" controls muted src="${esc(VL.url)}"></video>
      <div class="sc-filters" style="padding:0"><label>Measured distance (m) <input type="number" min="5" max="100" data-vls="dist" value="${VL.dist}"></label><button class="btn sm" data-vl="mark0">Mark sprint start${VL.t0!=null?` (${VL.t0.toFixed(2)}s)`:''}</button><button class="btn sm" data-vl="mark1">Mark sprint finish${VL.t1!=null?` (${VL.t1.toFixed(2)}s)`:''}</button><span id="vlsp" class="mono">${sp?sp.err?esc(sp.err):sp.kmh+' km/h average':''}</span></div>
      <div class="faint" style="font-size:12px">Optional timing gate: measure a distance on the pitch, then pause on the frames where you cross each line.</div>`:''}
    ${VL.busy?`<div class="vl-prog"><div id="vlbar" class="sc-meter"><i style="width:${VL.progress}%"></i></div><span id="vlpct" class="mono">${VL.progress}%</span></div>`:''}</div>
    ${VL.result?vlReport(VL.result):''}
    <h2 class="dh-h2">Saved analyses</h2><div class="card dh-list">${saved.map(a=>`<div class="dh-kev" style="grid-template-columns:1fr auto auto"><span>${esc(fmtDate(a.ts))} · ${a.source==='sample'?'sample clip':'uploaded clip'}</span><b class="mono">${a.score}</b><button class="btn sm" data-vl="del" data-id="${esc(a.id)}">Remove</button></div>`).join('')||'<div class="empty">None yet.</div>'}</div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vl]');if(!b)return;const a=b.dataset.vl;
  if(a==='src'){VL.src=b.dataset.v;VL.result=null;render()}
  else if(a==='run')vlAnalyze();
  else if(a==='mark0'||a==='mark1'){const v=document.getElementById('vlvid');if(!v)return;if(v.readyState<1){toast('The video is not loaded yet');return}VL[a==='mark0'?'t0':'t1']=v.currentTime;const sp=vlSpeed(),t=v.currentTime;b.textContent=(a==='mark0'?'Mark sprint start':'Mark sprint finish')+` (${t.toFixed(2)}s)`;document.getElementById('vlsp').textContent=sp?sp.err||sp.kmh+' km/h average':''}
  else if(a==='del'){storageAdapter.remove('analyses',b.dataset.id);render()}
  else if(a==='apply'&&VL.result){const r=VL.result,sp=vlSpeed();storageAdapter.put('analyses',{id:jmId('v'),owner:'me',source:r.source,score:r.score,ts:Date.now(),metrics:{intensity:r.intensity,accel:r.accel,workRate:r.workRate,tempo:r.tempo,coverage:r.coverage,cadence:r.cadence,speed:sp&&sp.kmh||null}});
    const me=scById('me');if(r.source==='upload'){if(sp&&sp.kmh){me.topSpeed=sp.kmh;me.topSpeedSrc='timed'}me.views=(me.views||0)+12;storageAdapter.put('people',me);toast('Video check added: ranking boosted, +12 simulated scout views')}else toast('Saved as a sample: no badge or boost');
    VL.result=null;render()}});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.vls)return;const k=t.dataset.vls;
  if(k==='sample'){VL.sample=t.value;VL.result=null;render()}
  else if(k==='dist'){VL.dist=+t.value;const sp=vlSpeed(),s=document.getElementById('vlsp');if(s)s.textContent=sp?sp.err||sp.kmh+' km/h average':''}
  else if(k==='file'&&t.files[0]){const f=t.files[0];if(!/^video\//.test(f.type)||f.size>200e6){toast('Choose a video file under 200 MB');return}if(VL.url)URL.revokeObjectURL(VL.url);VL.url=URL.createObjectURL(f);VL.t0=VL.t1=null;VL.result=null;render()}});
