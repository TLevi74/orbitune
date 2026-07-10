const G=3200;
const SOFTEN=24;
const SUN_BASE_MASS=5200;
const SUN_BASE_RADIUS=15;
const MIN_ORBIT=55;
const MAX_ORBIT=230;
const MAX_SUNS=9;
const MAX_PLANETS=110;
const BASE_FREQ=220;
const SCALE=[0,2,4,7,9,12,14,16,19,21,24,26];
const REDUCED_MOTION=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let canvas,ctx;
let width=window.innerWidth;
let height=window.innerHeight;
let DPR=Math.min(window.devicePixelRatio||1,2);
let time=0;
let lastTime=0;
let frameCount=0;

let suns=[];
let planets=[];
let particles=[];
let stars=[];
let nebulae=[];
let sunIdCounter=0;

let gridEnabled=true;
let trailsEnabled=true;
let muted=false;
let masterVolume=0.7;

let audioCtx=null;
let masterGain=null;
let noiseBuffer=null;

let hintEl,readoutEl,surpriseBtn,gridBtn,trailBtn,muteBtn,clearBtn,volumeSlider;
const activePointers=new Map();

function clamp(v,a,b){
  return Math.max(a,Math.min(b,v));
}

function panFor(x){
  return clamp((x/width)*2-1,-1,1);
}

function frequencyForY(y){
  const t=1-clamp(y/height,0,1);
  const idx=Math.min(SCALE.length-1,Math.floor(t*SCALE.length));
  const semitone=SCALE[idx];
  return BASE_FREQ*Math.pow(2,semitone/12);
}

function volumeToGain(v){
  return Math.pow(v,1.6)*0.9;
}

function ensureAudio(){
  if(audioCtx)return;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  audioCtx=new AC();
  masterGain=audioCtx.createGain();
  masterGain.gain.value=muted?0:volumeToGain(masterVolume);
  masterGain.connect(audioCtx.destination);
  buildNoiseBuffer();
}

function resumeAudio(){
  if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume();
}

function buildNoiseBuffer(){
  const len=Math.floor(audioCtx.sampleRate*0.3);
  noiseBuffer=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
  const data=noiseBuffer.getChannelData(0);
  for(let i=0;i<len;i++){
    data[i]=(Math.random()*2-1)*Math.pow(1-i/len,2);
  }
}

function playTone(freq,pan,velocity){
  if(!audioCtx||muted)return;
  const now=audioCtx.currentTime;
  const osc=audioCtx.createOscillator();
  osc.type="sine";
  osc.frequency.value=freq;
  const osc2=audioCtx.createOscillator();
  osc2.type="triangle";
  osc2.frequency.value=freq*2.005;
  const g=audioCtx.createGain();
  g.gain.setValueAtTime(0.0001,now);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0008,velocity),now+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001,now+1.05);
  const g2=audioCtx.createGain();
  g2.gain.value=0.22;
  const filter=audioCtx.createBiquadFilter();
  filter.type="lowpass";
  filter.frequency.value=3600;
  const hasPanner=typeof audioCtx.createStereoPanner==="function";
  const panNode=hasPanner?audioCtx.createStereoPanner():null;
  if(panNode)panNode.pan.value=pan;
  osc.connect(g);
  osc2.connect(g2);
  g2.connect(g);
  g.connect(filter);
  if(panNode){
    filter.connect(panNode);
    panNode.connect(masterGain);
  }else{
    filter.connect(masterGain);
  }
  osc.start(now);
  osc2.start(now);
  osc.stop(now+1.1);
  osc2.stop(now+1.1);
}

function playPop(pan,velocity){
  if(!audioCtx||muted||!noiseBuffer)return;
  const now=audioCtx.currentTime;
  const src=audioCtx.createBufferSource();
  src.buffer=noiseBuffer;
  const bp=audioCtx.createBiquadFilter();
  bp.type="bandpass";
  bp.frequency.value=400+Math.random()*1200;
  bp.Q.value=1.2;
  const g=audioCtx.createGain();
  g.gain.setValueAtTime(velocity*0.5,now);
  g.gain.exponentialRampToValueAtTime(0.0001,now+0.3);
  const hasPanner=typeof audioCtx.createStereoPanner==="function";
  const panNode=hasPanner?audioCtx.createStereoPanner():null;
  if(panNode)panNode.pan.value=clamp(pan,-1,1);
  src.connect(bp);
  bp.connect(g);
  if(panNode){
    g.connect(panNode);
    panNode.connect(masterGain);
  }else{
    g.connect(masterGain);
  }
  src.start(now);
  src.stop(now+0.32);
}

function createSun(x,y){
  const hue=Math.floor(Math.random()*360);
  return{
    id:sunIdCounter++,
    x,y,
    mass:SUN_BASE_MASS,
    radius:SUN_BASE_RADIUS,
    hue,
    pulse:Math.random()*Math.PI*2,
    spinDir:Math.random()<0.5?1:-1,
    freq:frequencyForY(y),
    waveLife:0,
    waveMaxLife:0.7
  };
}

function triggerSunWave(sun){
  if(!sun)return;
  sun.waveLife=sun.waveMaxLife;
}

function createPlanetOrbiting(sun,radiusOverride){
  if(!sun)return;
  const orbitRadius=radiusOverride||(MIN_ORBIT+Math.random()*(MAX_ORBIT-MIN_ORBIT));
  const angle=Math.random()*Math.PI*2;
  const dir=sun.spinDir;
  const x=sun.x+Math.cos(angle)*orbitRadius;
  const y=sun.y+Math.sin(angle)*orbitRadius;
  const speed=Math.sqrt((G*sun.mass)/orbitRadius);
  const vx=-Math.sin(angle)*speed*dir;
  const vy=Math.cos(angle)*speed*dir;
  planets.push({
    x,y,vx,vy,
    radius:2.5+Math.random()*3,
    hue:(sun.hue+(Math.random()*40-20)+360)%360,
    lastDominantId:sun.id,
    lastAngle:angle,
    cumAngle:0
  });
  if(planets.length>MAX_PLANETS)planets.shift();
}

function removeSun(sun){
  const idx=suns.indexOf(sun);
  if(idx===-1)return;
  suns.splice(idx,1);
  spawnExplosion(sun.x,sun.y,sun.hue,30);
  playPop(panFor(sun.x),0.9);
}

function findSunAt(x,y){
  for(let i=suns.length-1;i>=0;i--){
    const s=suns[i];
    if(Math.hypot(x-s.x,y-s.y)<=s.radius*1.8)return s;
  }
  return null;
}

function spawnExplosion(x,y,hue,count){
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2;
    const sp=40+Math.random()*220;
    particles.push({
      type:"spark",
      x,y,
      vx:Math.cos(a)*sp,
      vy:Math.sin(a)*sp,
      hue:(hue+Math.random()*30-15+360)%360,
      life:0.5+Math.random()*0.4,
      maxLife:0.9,
      radius:1+Math.random()*2.2
    });
  }
}

function spawnRing(x,y,hue){
  particles.push({
    type:"ring",
    x,y,hue,
    life:0.4,
    maxLife:0.4,
    radius:4
  });
}

function buildStars(){
  stars=[];
  const count=Math.floor((width*height)/9000);
  for(let i=0;i<count;i++){
    stars.push({
      x:Math.random()*width,
      y:Math.random()*height,
      r:Math.random()*1.3+0.3,
      phase:Math.random()*Math.PI*2,
      speed:0.5+Math.random()*1.5
    });
  }
}

function buildNebulae(){
  nebulae=[];
  const count=4;
  for(let i=0;i<count;i++){
    nebulae.push({
      x:Math.random()*width,
      y:Math.random()*height,
      r:Math.min(width,height)*(0.25+Math.random()*0.25),
      hue:Math.random()*360,
      driftX:(Math.random()-0.5)*40,
      driftY:(Math.random()-0.5)*40
    });
  }
}

function resize(){
  width=window.innerWidth;
  height=window.innerHeight;
  canvas.width=Math.floor(width*DPR);
  canvas.height=Math.floor(height*DPR);
  canvas.style.width=width+"px";
  canvas.style.height=height+"px";
  ctx.setTransform(DPR,0,0,DPR,0,0);
  buildStars();
}

function step(dt){
  for(let i=planets.length-1;i>=0;i--){
    const p=planets[i];
    let ax=0,ay=0,dominant=null,domForce=-1,removed=false;
    for(let j=0;j<suns.length;j++){
      const s=suns[j];
      const dx=s.x-p.x,dy=s.y-p.y;
      const distSq=dx*dx+dy*dy+SOFTEN*SOFTEN;
      const dist=Math.sqrt(distSq);
      const mergeDist=s.radius+p.radius;
      if(dist<mergeDist){
        spawnExplosion(p.x,p.y,s.hue,12);
        playPop(panFor(p.x),0.4);
        s.mass+=60;
        s.radius=SUN_BASE_RADIUS+Math.sqrt(s.mass-SUN_BASE_MASS)*0.12;
        planets.splice(i,1);
        removed=true;
        break;
      }
      const force=(G*s.mass)/distSq;
      ax+=force*dx/dist;
      ay+=force*dy/dist;
      if(force>domForce){
        domForce=force;
        dominant=s;
      }
    }
    if(removed)continue;
    p.vx+=ax*dt;
    p.vy+=ay*dt;
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    if(dominant){
      const angle=Math.atan2(p.y-dominant.y,p.x-dominant.x);
      if(p.lastDominantId!==dominant.id){
        p.lastDominantId=dominant.id;
        p.lastAngle=angle;
        p.cumAngle=0;
      }else{
        let delta=angle-p.lastAngle;
        if(delta>Math.PI)delta-=Math.PI*2;
        if(delta<-Math.PI)delta+=Math.PI*2;
        p.cumAngle+=delta;
        p.lastAngle=angle;
        if(Math.abs(p.cumAngle)>=Math.PI*2){
          p.cumAngle-=Math.sign(p.cumAngle)*Math.PI*2;
          const speedNorm=clamp(Math.hypot(p.vx,p.vy)/420,0,1);
          playTone(dominant.freq*(1+p.radius*0.01),panFor(p.x),0.12+0.26*speedNorm);
          triggerSunWave(dominant);
          spawnRing(p.x,p.y,dominant.hue);
        }
      }
    }
    const margin=Math.max(width,height)*1.6;
    if(p.x<-margin||p.x>width+margin||p.y<-margin||p.y>height+margin){
      planets.splice(i,1);
    }
  }
  for(const s of suns){
    s.pulse+=dt*1.6;
    if(s.waveLife>0){
      s.waveLife=Math.max(0,s.waveLife-dt);
    }
  }
  for(let i=particles.length-1;i>=0;i--){
    const pt=particles[i];
    pt.x+=pt.vx*dt;
    pt.y+=pt.vy*dt;
    pt.vx*=0.96;
    pt.vy*=0.96;
    pt.life-=dt;
    if(pt.type==="ring")pt.radius+=dt*160;
    if(pt.life<=0)particles.splice(i,1);
  }
  const driftScale=REDUCED_MOTION?0.3:1;
  for(const n of nebulae){
    n.x+=n.driftX*0.02*driftScale;
    n.y+=n.driftY*0.02*driftScale;
    if(n.x<-n.r)n.x=width+n.r;
    if(n.x>width+n.r)n.x=-n.r;
    if(n.y<-n.r)n.y=height+n.r;
    if(n.y>height+n.r)n.y=-n.r;
  }
  time+=dt;
}

function drawGrid(){
  const cols=34,rows=20;
  const cellW=width/(cols-1),cellH=height/(rows-1);
  const pts=[];
  for(let r=0;r<rows;r++){
    const row=[];
    for(let c=0;c<cols;c++){
      const px=c*cellW,py=r*cellH;
      let dxSum=0,dySum=0;
      for(const s of suns){
        const dx=px-s.x,dy=py-s.y;
        const dist=Math.hypot(dx,dy)+1;
        const strength=Math.min((s.mass*0.35)/dist,42);
        dxSum-=(dx/dist)*strength;
        dySum-=(dy/dist)*strength;
      }
      row.push([px+dxSum,py+dySum]);
    }
    pts.push(row);
  }
  ctx.strokeStyle="rgba(140,175,255,0.16)";
  ctx.lineWidth=1;
  for(let r=0;r<rows;r++){
    ctx.beginPath();
    for(let c=0;c<cols;c++){
      const pt=pts[r][c];
      if(c===0)ctx.moveTo(pt[0],pt[1]);
      else ctx.lineTo(pt[0],pt[1]);
    }
    ctx.stroke();
  }
  for(let c=0;c<cols;c++){
    ctx.beginPath();
    for(let r=0;r<rows;r++){
      const pt=pts[r][c];
      if(r===0)ctx.moveTo(pt[0],pt[1]);
      else ctx.lineTo(pt[0],pt[1]);
    }
    ctx.stroke();
  }
}

function render(){
  if(trailsEnabled){
    ctx.fillStyle="rgba(6,9,20,0.16)";
    ctx.fillRect(0,0,width,height);
  }else{
    ctx.fillStyle="#06091a";
    ctx.fillRect(0,0,width,height);
  }

  ctx.globalCompositeOperation="lighter";
  for(const n of nebulae){
    const g=ctx.createRadialGradient(n.x,n.y,0,n.x,n.y,n.r);
    g.addColorStop(0,`hsla(${n.hue},70%,55%,0.05)`);
    g.addColorStop(1,"hsla(0,0%,0%,0)");
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.arc(n.x,n.y,n.r,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalCompositeOperation="source-over";

  const twinkleAmp=REDUCED_MOTION?0.15:0.55;
  for(const st of stars){
    const alpha=0.4+twinkleAmp*Math.max(0,Math.sin(time*st.speed+st.phase));
    ctx.fillStyle=`rgba(230,238,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(st.x,st.y,st.r,0,Math.PI*2);
    ctx.fill();
  }

  if(gridEnabled)drawGrid();

  ctx.globalCompositeOperation="lighter";
  for(const pt of particles){
    const a=clamp(pt.life/pt.maxLife,0,1);
    if(pt.type==="ring"){
      ctx.strokeStyle=`hsla(${pt.hue},85%,70%,${(a*0.8).toFixed(3)})`;
      ctx.lineWidth=1.4;
      ctx.beginPath();
      ctx.arc(pt.x,pt.y,pt.radius,0,Math.PI*2);
      ctx.stroke();
    }else{
      ctx.fillStyle=`hsla(${pt.hue},85%,65%,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x,pt.y,pt.radius,0,Math.PI*2);
      ctx.fill();
    }
  }

  for(const s of suns){
    const waveProgress=s.waveLife>0?1-s.waveLife/s.waveMaxLife:0;
    const waveRadius=s.radius*(1.6+waveProgress*2.4)+waveProgress*18;
    if(s.waveLife>0){
      ctx.strokeStyle=`hsla(${s.hue},95%,78%,${(0.55*(1-waveProgress)).toFixed(3)})`;
      ctx.lineWidth=1.3+waveProgress*2.6;
      ctx.beginPath();
      ctx.arc(s.x,s.y,waveRadius,0,Math.PI*2);
      ctx.stroke();
    }
    const r=s.radius*(1+0.08*Math.sin(s.pulse)+waveProgress*0.16);
    const g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r*3);
    g.addColorStop(0,`hsla(${s.hue},90%,88%,0.9)`);
    g.addColorStop(0.25,`hsla(${s.hue},90%,65%,0.55)`);
    g.addColorStop(1,`hsla(${s.hue},90%,50%,0)`);
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.arc(s.x,s.y,r*3,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle=`hsla(${s.hue},60%,95%,1)`;
    ctx.beginPath();
    ctx.arc(s.x,s.y,r,0,Math.PI*2);
    ctx.fill();
  }

  for(const p of planets){
    ctx.fillStyle=`hsla(${p.hue},85%,72%,0.95)`;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.radius,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalCompositeOperation="source-over";

  if(readoutEl&&frameCount%6===0){
    readoutEl.textContent=`${suns.length} star${suns.length===1?"":"s"} \u00b7 ${planets.length} bod${planets.length===1?"y":"ies"}`;
  }
}

function surprise(){
  const count=3+Math.floor(Math.random()*3);
  for(let i=0;i<count;i++){
    const marginX=width*0.14,marginY=height*0.18;
    const x=marginX+Math.random()*(width-marginX*2);
    const y=marginY+Math.random()*(height-marginY*2);
    const sun=createSun(x,y);
    suns.push(sun);
    if(suns.length>MAX_SUNS)suns.shift();
    const planetCount=1+Math.floor(Math.random()*3);
    for(let k=0;k<planetCount;k++){
      createPlanetOrbiting(sun,MIN_ORBIT+Math.random()*(MAX_ORBIT-MIN_ORBIT));
    }
  }
}

function hideHint(){
  if(hintEl)hintEl.classList.add("hidden");
}

function getPos(e){
  const rect=canvas.getBoundingClientRect();
  return{x:e.clientX-rect.left,y:e.clientY-rect.top};
}

function onPointerDown(e){
  e.preventDefault();
  ensureAudio();
  resumeAudio();
  hideHint();
  const pos=getPos(e);
  const hit=findSunAt(pos.x,pos.y);
  const rec={startX:pos.x,startY:pos.y,x:pos.x,y:pos.y,moved:false,sun:hit,timer:null,removed:false};
  if(hit){
    rec.timer=setTimeout(()=>{
      removeSun(hit);
      rec.removed=true;
    },620);
  }
  activePointers.set(e.pointerId,rec);
  if(canvas.setPointerCapture){
    try{canvas.setPointerCapture(e.pointerId);}catch(err){}
  }
}

function onPointerMove(e){
  const rec=activePointers.get(e.pointerId);
  if(!rec)return;
  const pos=getPos(e);
  const dx=pos.x-rec.startX,dy=pos.y-rec.startY;
  if(!rec.moved&&Math.hypot(dx,dy)>6){
    rec.moved=true;
    if(rec.timer){
      clearTimeout(rec.timer);
      rec.timer=null;
    }
  }
  if(rec.sun&&rec.moved&&!rec.removed){
    rec.sun.x=pos.x;
    rec.sun.y=pos.y;
    rec.sun.freq=frequencyForY(pos.y);
  }
  rec.x=pos.x;
  rec.y=pos.y;
}

function endPointer(e){
  const rec=activePointers.get(e.pointerId);
  if(!rec)return;
  if(rec.timer)clearTimeout(rec.timer);
  if(!rec.moved&&!rec.removed){
    if(rec.sun){
      createPlanetOrbiting(rec.sun);
    }else{
      const sun=createSun(rec.x,rec.y);
      suns.push(sun);
      if(suns.length>MAX_SUNS)suns.shift();
      createPlanetOrbiting(sun);
    }
  }
  activePointers.delete(e.pointerId);
}

function wireUI(){
  surpriseBtn.addEventListener("click",()=>{
    ensureAudio();
    resumeAudio();
    hideHint();
    surprise();
  });
  gridBtn.addEventListener("click",()=>{
    gridEnabled=!gridEnabled;
    gridBtn.classList.toggle("active",gridEnabled);
    gridBtn.setAttribute("aria-pressed",String(gridEnabled));
  });
  trailBtn.addEventListener("click",()=>{
    trailsEnabled=!trailsEnabled;
    trailBtn.classList.toggle("active",trailsEnabled);
    trailBtn.setAttribute("aria-pressed",String(trailsEnabled));
  });
  muteBtn.addEventListener("click",()=>{
    muted=!muted;
    const icon=document.getElementById("muteIcon");
    if(icon)icon.textContent=muted?"\ud83d\udd07":"\ud83d\udd08";
    muteBtn.classList.toggle("active",!muted);
    muteBtn.setAttribute("aria-pressed",String(muted));
    if(masterGain)masterGain.gain.value=muted?0:volumeToGain(masterVolume);
  });
  clearBtn.addEventListener("click",()=>{
    suns.length=0;
    planets.length=0;
    particles.length=0;
  });
  volumeSlider.addEventListener("input",(e)=>{
    masterVolume=e.target.value/100;
    if(masterGain&&!muted)masterGain.gain.value=volumeToGain(masterVolume);
  });
  canvas.addEventListener("pointerdown",onPointerDown);
  canvas.addEventListener("pointermove",onPointerMove);
  canvas.addEventListener("pointerup",endPointer);
  canvas.addEventListener("pointercancel",endPointer);
  canvas.addEventListener("contextmenu",(e)=>e.preventDefault());
  window.addEventListener("resize",resize);
}

function loop(now){
  if(!lastTime)lastTime=now;
  const dt=Math.min((now-lastTime)/1000,0.033);
  lastTime=now;
  frameCount++;
  step(dt);
  render();
  requestAnimationFrame(loop);
}

function init(){
  canvas=document.getElementById("scene");
  ctx=canvas.getContext("2d");
  hintEl=document.getElementById("hint");
  readoutEl=document.getElementById("readout");
  surpriseBtn=document.getElementById("surpriseBtn");
  gridBtn=document.getElementById("gridBtn");
  trailBtn=document.getElementById("trailBtn");
  muteBtn=document.getElementById("muteBtn");
  clearBtn=document.getElementById("clearBtn");
  volumeSlider=document.getElementById("volume");
  resize();
  buildNebulae();
  wireUI();
  requestAnimationFrame(loop);
}

if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",init);
}else{
  init();
}