// Air Drums: the camera follows your arms and feet, and the kit plays where your sticks land.
const $ = id => document.getElementById(id), say = t => { if($('status').textContent!==t) $('status').textContent = t; };
const video=$('cam'), canvas=$('stage'), g=canvas.getContext('2d'), music=$('music');
$('home').onclick = () => location.href = 'index.html#home';

// ---------- The sounds, made once so they play the instant you hit ----------
let ctx, master; const sounds={};
async function makeSound(seconds, build){
  const off=new OfflineAudioContext(1,Math.ceil(44100*seconds),44100);
  const noise=off.createBuffer(1,off.length,44100); noise.getChannelData(0).forEach((_,i,d)=>d[i]=Math.random()*2-1);
  const env=(level,time,at=0)=>{ const n=off.createGain(); n.gain.setValueAtTime(level,at); n.gain.exponentialRampToValueAtTime(.001,at+time); n.connect(off.destination); return n; };
  const tone=(type,f0,f1,level,time,bend=time)=>{ const o=off.createOscillator(); o.type=type; o.frequency.setValueAtTime(f0,0); o.frequency.exponentialRampToValueAtTime(f1,bend); o.connect(env(level,time)); o.start(); };
  const hiss=(type,freq,level,time,q=.7)=>{ const s=off.createBufferSource(), f=off.createBiquadFilter(); s.buffer=noise; f.type=type; f.frequency.value=freq; f.Q.value=q; s.connect(f).connect(env(level,time)); s.start(); };
  const metal=(base,level,time,cut)=>{ const f=off.createBiquadFilter(); f.type='highpass'; f.frequency.value=cut; f.connect(env(level,time)); for(const r of [2,3,4.16,5.43,6.79,8.21]){ const o=off.createOscillator(); o.type='square'; o.frequency.value=base*r; o.connect(f); o.start(); } };
  build({tone,hiss,metal});
  return off.startRendering();
}
const RECIPES={
  kick:[.6,({tone,hiss})=>{ tone('sine',150,45,1,.5,.12); hiss('lowpass',2500,.25,.02); }],
  snare:[.4,({tone,hiss})=>{ tone('triangle',230,170,.6,.14); hiss('highpass',1200,.7,.25); hiss('bandpass',4500,.4,.16); }],
  hat:[.18,({metal,hiss})=>{ metal(40,.22,.09,7000); hiss('highpass',8000,.35,.07); }],
  open:[.9,({metal,hiss})=>{ metal(40,.2,.8,7000); hiss('highpass',8000,.3,.6); }],
  pedal:[.12,({hiss})=>{ hiss('bandpass',6000,.5,.05,1.5); }],
  tom1:[.5,({tone,hiss})=>{ tone('sine',260,160,.9,.4,.2); hiss('bandpass',1500,.15,.05); }],
  tom2:[.55,({tone,hiss})=>{ tone('sine',200,120,.9,.45,.22); hiss('bandpass',1200,.15,.05); }],
  floor:[.7,({tone,hiss})=>{ tone('sine',135,80,1,.6,.25); hiss('bandpass',900,.15,.06); }],
  crash:[2.2,({metal,hiss})=>{ metal(55,.14,1.4,4000); hiss('highpass',4500,.5,2); }],
  ride:[1.6,({metal,tone,hiss})=>{ metal(90,.07,1.4,3500); tone('sine',820,810,.18,.7); hiss('highpass',9000,.12,.9); }],
};
const ready=Promise.all(Object.entries(RECIPES).map(async([k,[s,b]])=>sounds[k]=await makeSound(s,b)));
function audio(){
  if(!ctx){ ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}); master=ctx.createDynamicsCompressor(); master.threshold.value=-8; const v=ctx.createGain(); master.connect(v).connect(ctx.destination); ctx.vol=v; v.gain.value=$('vol').value/85; }
  ctx.resume();
}
addEventListener('pointerdown',audio);
const hits=window.drumHits=[];
function play(name, power=.8){
  audio(); hits.push(name); if(hits.length>50) hits.shift();
  const pad=kit.find(p=>p.sound===name || (name==='open'&&p.id==='hat') || (name==='pedal'&&p.id==='hat'));
  if(pad) pad.flash=performance.now();
  if(!sounds[name]) return;
  const s=ctx.createBufferSource(), v=ctx.createGain(); s.buffer=sounds[name]; v.gain.value=.25+.75*Math.min(1,power); s.connect(v).connect(master); s.start();
}

// ---------- The kit. x and y are in shoulder widths from the middle of your shoulders, y going up ----------
const KIT=[
  ['crash','Crash',-1.2,.2,.46,'crash'], ['hat','Hi-hat',-1.3,-.7,.4,'hat'], ['snare','Snare',-.55,-1.2,.42,'snare'],
  ['tom1','High tom',-.4,-.5,.35,'tom1'], ['tom2','Mid tom',.4,-.5,.35,'tom2'], ['floor','Floor tom',.75,-1.3,.45,'floor'], ['ride','Ride',1.27,-.5,.46,'ride'],
  ['kick','Kick: right knee',0,-2.1,.45,'kick'],
];
const kit=KIT.map(([id,name,x,y,r,sound])=>({id,name,x,y,r,sound,flash:0}));
let fit=null, locked=false;          // where your shoulders are and how wide they are, in camera pixels
const frameSize=()=>video.videoWidth?[video.videoWidth,video.videoHeight]:[1280,960];
const defaultFit=()=>{ const [w,h]=frameSize(), u=Math.min(w/4.4,h/4.6); return {x:w/2,y:h*.18,u}; };
// however close you sit, the whole kit is kept on the screen
function inside(f){
  const [w,h]=frameSize(), u=Math.min(f.u,w/3.6,h/2.6);
  return {u, x:Math.max(u*1.75,Math.min(w-u*1.8,f.x)), y:Math.max(u*.6,Math.min(h-u*1.65,f.y))};
}
function padAt(p){
  const f=inside(fit||defaultFit()), u=f.u*$('size').value/100;
  let y=f.y-(p.y+$('lift').value/100)*u;
  if(p.id==='kick') y=Math.min(y,frameSize()[1]-p.r*u*1.5);
  return {x:f.x+p.x*u, y, rx:p.r*u, ry:p.r*u*(p.id==='kick'?.8:.34)};
}

// ---------- Following your body ----------
let landmarker, live=false, lastTime=-1, body=null, still=null, away=0;
const state={L:{},R:{},footL:{},footR:{}};
let tapeColor=null, picking=false;
const small=document.createElement('canvas'), sg=small.getContext('2d',{willReadFrequently:true});
function hsv(r,gr,b){ const mx=Math.max(r,gr,b), d=mx-Math.min(r,gr,b); let h=0; if(d){ h=mx===r?((gr-b)/d)%6:mx===gr?(b-r)/d+2:(r-gr)/d+4; h=(h*60+360)%360; } return [h,mx?d/mx:0,mx/255]; }
// if you put coloured tape on your sticks, find that colour near each hand
function findTip(pixels,k,wrist,reach){
  let sx=0,sy=0,n=0; const W=small.width, H=small.height, cx=wrist.x*k, cy=wrist.y*k, r=reach*k;
  for(let y=Math.max(0,cy-r|0);y<Math.min(H,cy+r);y+=2) for(let x=Math.max(0,cx-r|0);x<Math.min(W,cx+r);x+=2){
    const i=((W-1-x)+y*W)*4, [h,s,v]=hsv(pixels[i],pixels[i+1],pixels[i+2]);      // the small picture is not mirrored
    if(s>.45 && v>.3 && Math.abs(((h-tapeColor+540)%360)-180)<14){ sx+=x; sy+=y; n++; }
  }
  return n>=3?{x:sx/n/k,y:sy/n/k}:null;
}

function hand(s, pts, side, now, pixels, k){
  const [e,w,pinky,index]=side==='L'?[13,15,17,19]:[14,16,18,20];
  if(pts[w].v<.4||pts[e].v<.4){ s.tip=null; s.swing=null; return; }
  const wr=pts[w], el=pts[e], mid={x:(pts[pinky].x+pts[index].x)/2,y:(pts[pinky].y+pts[index].y)/2};
  const norm=(x,y)=>{ const l=Math.hypot(x,y)||1; return [x/l,y/l]; };
  const arm=norm(wr.x-el.x,wr.y-el.y), grip=norm(mid.x-wr.x,mid.y-wr.y), dir=norm(arm[0]*.65+grip[0]*.35,arm[1]*.65+grip[1]*.35);
  const len=inside(fit).u*$('stick').value/12;
  let tip={x:wr.x+dir[0]*len,y:wr.y+dir[1]*len};
  if(tapeColor!==null && pixels) tip=findTip(pixels,k,wr,Math.max(len*1.8,body.u))||tip;
  if(s.tip) tip={x:s.tip.x+(tip.x-s.tip.x)*.75,y:s.tip.y+(tip.y-s.tip.y)*.75};
  const dt=Math.max(.012,(now-(s.t||now))/1000), vy=s.tip?(tip.y-s.tip.y)/dt/body.u:0;   // shoulder widths a second, down is positive
  const fast=3.2-$('sens').value*.3;
  if(!s.swing && vy>fast && now-(s.hit||0)>90) s.swing={peak:vy,from:s.tip};
  else if(s.swing){
    s.swing.peak=Math.max(s.swing.peak,vy);
    if(vy<s.swing.peak*.35){ strike(s.swing.from,tip,s.swing.peak); s.swing=null; s.hit=now; }  // the stick has stopped: that is the hit
  }
  s.wrist=wr; s.tip=tip; s.t=now;
}
// play the drum where the stroke ended; if it went right through, the lowest one it crossed
function strike(from,to,speed){
  const pads=kit.filter(p=>p.id!=='kick').map(p=>({p,...padAt(p)}));
  const inside=(a,x,y)=>((x-a.x)/(a.rx*1.15))**2+((y-a.y)/(a.ry*2))**2<=1;
  let hit=pads.filter(a=>inside(a,to.x,to.y)).sort((a,b)=>Math.hypot(a.x-to.x,a.y-to.y)-Math.hypot(b.x-to.x,b.y-to.y))[0];
  if(!hit) hit=pads.filter(a=>from.y<a.y&&to.y>a.y&&Math.abs(from.x+(to.x-from.x)*(a.y-from.y)/(to.y-from.y)-a.x)<a.rx*1.1).sort((a,b)=>b.y-a.y)[0];
  if(hit) play(hit.p.id==='hat' && state.footL.up ? 'open' : hit.p.sound, speed/9);
}
// a knee (or a foot) going up and coming down again is one kick
function foot(s, pts, side, now){
  const [knee,toe]=side==='L'?[25,31]:[26,32];
  if(pts[knee].v<.3||!pts[knee].near){ s.up=false; s.floor=null; return; }
  const dt=Math.min(.2,(now-(s.t||now))/1000); s.t=now;
  const lift=(name,y)=>{ s.floor||={}; s.floor[name]=Math.max(y,(s.floor[name]??y)-body.u*.06*dt); return (s.floor[name]-y)/body.u; };
  let up=lift('knee',pts[knee].y); if(pts[toe].v>.6&&pts[toe].near) up=Math.max(up,lift('toe',pts[toe].y));
  const need=.145-$('sens').value*.015;
  if(!s.up && up>need){ s.up=true; s.peak=up; }
  else if(s.up){
    s.peak=Math.max(s.peak,up);
    if(up<s.peak*.45){ s.up=false; if(now-(s.hit||0)>110){ s.hit=now; play(side==='R'?'kick':'pedal',.4+s.peak*3); } }
  }
}

// ---------- The kit follows you, then locks ----------
function chime(){ const t=ctx.currentTime; [880,1320].forEach((f,i)=>{ const o=ctx.createOscillator(), v=ctx.createGain(); o.frequency.value=f; v.gain.setValueAtTime(.3,t+i*.14); v.gain.exponentialRampToValueAtTime(.001,t+i*.14+.25); o.connect(v).connect(ctx.destination); o.start(t+i*.14); o.stop(t+i*.14+.3); }); }
function setLock(on){
  locked=on; away=0; still=null; $('lock').textContent=on?'Unlock kit':'Lock kit here';
  if(on){ document.body.classList.add('clean'); chime(); } else document.body.classList.remove('clean');
}
function place(now){
  const t={x:body.x,y:body.y,u:body.u};
  if(locked){
    // if you get up and move somewhere else, the kit comes with you again
    const moved=Math.hypot(t.x-fit.x,t.y-fit.y)>fit.u*.9 || Math.abs(t.u/fit.u-1)>.4;
    if(!moved) away=0; else if(!(away||=now)) away=now; else if(now-away>2500) setLock(false);
    return;
  }
  fit=fit?{x:fit.x+(t.x-fit.x)*.3,y:fit.y+(t.y-fit.y)*.3,u:fit.u+(t.u-fit.u)*.15}:t;
  if(!still || Math.hypot(t.x-still.x,t.y-still.y)>t.u*.18 || Math.abs(t.u/still.u-1)>.14) still={...t,since:now};
  else if(now-still.since>3500) setLock(true);
}
// your first hit after settling down locks the kit where it is
const settled=now=>!locked && still && now-still.since>700;

function follow(now){
  if(video.paused && !document.hidden) video.play().catch(()=>{});
  if(video.currentTime===lastTime) return; lastTime=video.currentTime;
  const r=landmarker.detectForVideo(video,now), l=r.landmarks[0];
  if(!l){ body=null; still=null; say('I can’t see you. Sit where your face shows.'); return; }
  const [vw,vh]=frameSize();
  const pts=l.map(p=>({x:(1-p.x)*vw,y:p.y*vh,v:p.visibility??1,near:p.x>-.05&&p.x<1.05&&p.y>-.05&&p.y<1.08}));
  const gap=(a,b)=>Math.hypot(pts[a].x-pts[b].x,pts[a].y-pts[b].y);
  const shoulders=pts[11].v>.4&&pts[12].v>.4, face=Math.max(gap(7,8)*2.3,gap(2,5)*5.5);
  const u=Math.max(shoulders?gap(11,12):0,face,30);
  body={pts,u,x:shoulders?(pts[11].x+pts[12].x)/2:pts[0].x, y:shoulders?(pts[11].y+pts[12].y)/2:pts[0].y+u*.75};
  place(now);
  const knees=pts[26].v>.3&&pts[26].near;
  say(locked ? (knees?'Locked. Hit the drums.':'Locked. Tilt the tablet so your knees show for the kick.') : (knees?'Following you. Hit a drum or hold still to lock.':'Following you. I can’t see your knees yet.'));
  let pixels=null, k=1;
  if(tapeColor!==null){ small.width=320; small.height=Math.round(320*vh/vw); sg.drawImage(video,0,0,small.width,small.height); pixels=sg.getImageData(0,0,small.width,small.height).data; k=320/vw; }
  const before=hits.length, last=hits.at(-1);
  hand(state.L,pts,'L',now,pixels,k); hand(state.R,pts,'R',now,pixels,k); foot(state.footL,pts,'L',now); foot(state.footR,pts,'R',now);
  if((hits.length>before||hits.at(-1)!==last) && settled(now)) setLock(true);
}
$('lock').onclick = () => { if(!live||!body) return say('Start the camera first.'); setLock(!locked); };

const within=(p,sec,what)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(what+' took too long. Check your internet and try again.')),sec*1000))]);
$('start').onclick = async () => {
  if(video.srcObject) return;
  audio(); $('start').disabled=true; let stream;
  try{
    say('Asking for the camera…');
    stream=await openCamera(960,720); video.srcObject=stream; await within(video.play(),10,'The camera picture');
    say('Loading the body tracker… this can take a moment.');
    const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    landmarker ||= await within((async()=>{
      const {PoseLandmarker,FilesetResolver}=await import(base+'/vision_bundle.mjs'), files=await FilesetResolver.forVisionTasks(base+'/wasm');
      const make=delegate=>PoseLandmarker.createFromOptions(files,{baseOptions:{delegate,modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1});
      return make('GPU').catch(()=>make('CPU'));
    })(),60,'Loading the body tracker');
    live=true; fit=null; setLock(false); navigator.wakeLock?.request('screen').catch(()=>{});
    stream.getVideoTracks()[0].onended=()=>{ live=false; body=null; video.srcObject=null; $('start').disabled=false; say('The camera was turned off. Tap Start camera again.'); };
  }catch(err){
    say('Camera could not start: '+(err.name==='NotAllowedError'?'permission was blocked.':err.message));
    stream?.getTracks().forEach(t=>t.stop()); video.srcObject=null; $('start').disabled=false;
  }
};

// ---------- Drawing ----------
let view={s:1,x:0,y:0};
function drum(p,now){
  const a=padAt(p), glow=Math.max(0,1-(now-p.flash)/220), cymbal=['hat','crash','ride'].includes(p.id);
  g.save(); g.translate(a.x,a.y); g.shadowColor=`rgba(246,192,124,${glow})`; g.shadowBlur=40*glow;
  g.globalAlpha=live?.78:.95;
  const oval=(y,rx,ry,fill,stroke,w=2)=>{ g.beginPath(); g.ellipse(0,y,rx,ry,0,0,7); if(fill){ g.fillStyle=fill; g.fill(); } if(stroke){ g.strokeStyle=stroke; g.lineWidth=w; g.stroke(); } };
  if(cymbal){
    g.strokeStyle='#8d8378'; g.lineWidth=a.rx*.05; g.beginPath(); g.moveTo(0,0); g.lineTo(0,a.rx*.75); g.stroke();
    const gold=g.createLinearGradient(-a.rx,0,a.rx,0); gold.addColorStop(0,'#8a6428'); gold.addColorStop(.4,'#f3d38a'); gold.addColorStop(.6,'#c99a4a'); gold.addColorStop(1,'#7a551f');
    g.rotate(Math.sin(now/45)*glow*.09); oval(0,a.rx,a.ry*.75,gold,'#f6dca0',1.5); oval(0,a.rx*.62,a.ry*.46,null,'rgba(90,60,20,.5)',1); oval(-a.ry*.15,a.rx*.14,a.ry*.22,'#f3d38a');
  } else if(p.id==='kick'){
    oval(0,a.rx,a.ry,'#5a321f','#d8d8dc',a.rx*.07); oval(0,a.rx*.82,a.ry*.82,glow?'#fff0d8':'#efe7d8','#b97a35',2);
    g.fillStyle='#4a2f16'; g.font=`600 ${a.rx*.28}px Inter,sans-serif`; g.textAlign='center'; g.textBaseline='middle'; g.fillText('3D STUDIO',0,0);
  } else {
    const depth=a.rx*(p.id==='floor'?.85:p.id==='snare'?.36:.55), wood=g.createLinearGradient(-a.rx,0,a.rx,0);
    wood.addColorStop(0,'#3b2015'); wood.addColorStop(.35,'#9a5c36'); wood.addColorStop(1,'#43241a');
    g.fillStyle=wood; g.beginPath(); g.ellipse(0,depth,a.rx,a.ry,0,0,Math.PI); g.lineTo(-a.rx,0); g.ellipse(0,0,a.rx,a.ry,0,Math.PI,0,true); g.closePath(); g.fill();
    g.strokeStyle='#cfd0d4'; g.lineWidth=a.rx*.05; for(const x of [-.75,-.25,.25,.75]){ const y=a.ry*Math.sqrt(1-x*x); g.beginPath(); g.moveTo(x*a.rx,y); g.lineTo(x*a.rx,y+depth); g.stroke(); }
    g.beginPath(); g.ellipse(0,depth,a.rx,a.ry,0,0,Math.PI); g.stroke();
    oval(0,a.rx,a.ry,glow?'#fff0d8':'#e9e0cf','#cfd0d4',a.rx*.08);
  }
  g.restore();
  g.fillStyle='#f3ece3'; g.font=`600 ${Math.max(15,a.rx*.2)}px Inter,sans-serif`; g.textAlign='center'; g.shadowColor='#000'; g.shadowBlur=6;
  g.fillText(p.name,a.x,p.id==='kick'?a.y+a.ry+a.rx*.3:a.y-a.ry-8); g.shadowBlur=0;
}
function draw(now){
  if(live){ try{ follow(performance.now()); }catch(err){ console.error(err); live=false; say('Body tracking stopped. Reload the page to try again.'); } }
  const r=Math.min(devicePixelRatio||1,1.5), W=innerWidth, H=innerHeight;
  if(canvas.width!==Math.round(W*r)||canvas.height!==Math.round(H*r)){ canvas.width=W*r; canvas.height=H*r; }
  g.setTransform(r,0,0,r,0,0); g.clearRect(0,0,W,H);
  // the whole camera picture always fits between the two bars, so your feet are never cut off
  const [vw,vh]=frameSize(), clean=document.body.classList.contains('clean'), top=clean?0:$('top').offsetHeight+20, bottom=clean?0:$('bottom').offsetHeight+20;
  const s=Math.min(W/vw,(H-top-bottom)/vh); view={s,x:(W-vw*s)/2,y:top+(H-top-bottom-vh*s)/2};
  g.translate(view.x,view.y); g.scale(s,s);
  if(live){ g.save(); g.translate(vw,0); g.scale(-1,1); g.drawImage(video,0,0,vw,vh); g.restore(); }
  else { const bg=g.createRadialGradient(vw/2,vh*.55,50,vw/2,vh*.55,vw*.6); bg.addColorStop(0,'#3a2a1c'); bg.addColorStop(1,'#171310'); g.fillStyle=bg; g.fillRect(0,0,vw,vh); }
  // kick behind, then the far drums, then the near ones
  [...kit].sort((a,b)=>(a.id==='kick'?-1:b.id==='kick'?1:b.y-a.y)).forEach(p=>drum(p,now));
  if(live && fit && body) for(const h of [state.L,state.R]) if(h.tip){
    g.lineCap='round'; g.strokeStyle='#f6d9a8'; g.lineWidth=inside(fit).u*.05; g.beginPath(); g.moveTo(h.wrist.x,h.wrist.y); g.lineTo(h.tip.x,h.tip.y); g.stroke();
    g.fillStyle='#fff6e6'; g.beginPath(); g.arc(h.tip.x,h.tip.y,inside(fit).u*.07,0,7); g.fill();
  }
  // large writing you can read from your chair
  const big=(text,y,size,color='#f3ece3')=>{ g.font=`600 ${size}px Inter,sans-serif`; size*=Math.min(1,vw*.94/g.measureText(text).width); g.font=`600 ${size}px Inter,sans-serif`; g.textAlign='center'; g.shadowColor='#000'; g.shadowBlur=10; g.fillStyle=color; g.fillText(text,vw/2,y); g.shadowBlur=0; };
  if(!live){ big('1. Put the tablet on the floor, leaning back a little',vh*.84,vh*.04,'#f6c07c'); big('2. Sit about 1.5 metres away, so your face and knees show',vh*.9,vh*.04); big('3. Hold two pencils. The kit follows you and locks on.',vh*.96,vh*.04); }
  else if(!locked) big(body?'Following you…':'Show me your face',vh*.93,vh*.08,'#f6c07c');
  requestAnimationFrame(draw);
}

// ---------- Touch, keys and buttons ----------
canvas.onpointerdown = e => {
  audio(); const x=(e.clientX-view.x)/view.s, y=(e.clientY-view.y)/view.s;
  if(picking){
    const [vw,vh]=frameSize(); small.width=vw; small.height=vh; sg.drawImage(video,0,0,vw,vh);
    const d=sg.getImageData(Math.max(0,vw-x-4|0),Math.max(0,y-4|0),8,8).data; let r=0,gr=0,b=0; for(let i=0;i<d.length;i+=4){ r+=d[i]; gr+=d[i+1]; b+=d[i+2]; }
    const [h,s]=hsv(r/64,gr/64,b/64); picking=false;
    if(s<.45){ $('tape').classList.remove('on'); return say('That colour is too dull. Use bright tape such as green, pink or orange.'); }
    tapeColor=h; return say('Got your colour. I will follow it on both sticks.');
  }
  const p=kit.find(p=>{ const a=padAt(p); return ((x-a.x)/a.rx)**2+((y-a.y)/(a.ry*1.8))**2<=1; });
  if(p) play(p.sound,.8);
};
const KEYS={' ':'kick',b:'kick',s:'snare',h:'hat',o:'open',j:'tom1',k:'tom2',l:'floor',c:'crash',r:'ride'};
addEventListener('keydown',e=>{ const k=KEYS[e.key.toLowerCase()]; if(k && !e.repeat && !/INPUT|BUTTON/.test(e.target.tagName)){ e.preventDefault(); play(k); } });
$('tape').onclick = () => {
  if(tapeColor!==null||picking){ tapeColor=null; picking=false; $('tape').classList.remove('on'); return say('Following your arms only.'); }
  if(!live) return say('Start the camera first.');
  picking=true; $('tape').classList.add('on'); say('Hold up a stick with bright tape on the end, and tap the tape on the screen.');
};
$('vol').oninput = () => { if(ctx) ctx.vol.gain.value=$('vol').value/85; music.volume=Math.min(1,$('vol').value/120); };
const backing = src => { music.src=src; music.volume=.6; music.play().then(()=>$('stop').hidden=false).catch(()=>say('That song could not be played.')); };
$('song').onclick = () => backing('hood.m4a');
$('file').onchange = e => { const f=e.target.files[0]; if(f) backing(URL.createObjectURL(f)); e.target.value=''; };
$('stop').onclick = () => { music.pause(); $('stop').hidden=true; };
$('hide').onclick = () => document.body.classList.add('clean'); $('show').onclick = () => document.body.classList.remove('clean');
requestAnimationFrame(draw);
