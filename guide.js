// Guided tour: a card with an arrow that points at the real button. The button stays live, so people can set it up as they go.
(()=>{
const file=location.pathname.split('/').pop()||'index.html';
const tool={'index.html':'viewer','studio.html':'studio','stage.html':'stage','drums.html':'drums'}[file]; if(!tool) return;
// [target, title, text, "do it now" line]. No target = a card in the middle.
const T={
viewer:{name:'3D Reality',steps:[
 [null,'Welcome to 3D Reality','A 3D room that follows your head. This quick tour points at each button. Do each step as we go. You need a front camera and light on your face.'],
 ['#start','1. Turn on head tracking','Tap this orange button, then choose Allow when the browser asks for the camera.','Try it now: tap it.'],
 ['#center','2. Recenter','Look straight at the screen and tap Recenter. That sets where "ahead" is. Then turn your head and the room turns with you.','Try it now: look ahead and tap it.'],
 ['#gain','3. Turn sensitivity','If the room turns too little or too much when you move your head, slide this.','Try it now: drag the slider.'],
 ['#zoom','4. Lean zoom','Lean toward the screen to zoom in, lean back to zoom out. This sets how strong it is.','Try it now: drag the slider and lean.'],
 ['#openlib','5. Add your own things','Opens the library. Pick a shape, upload your own 3D file (.glb, .stl, .obj) or search online for a chair, plant and more.','Try it now: tap it, then close it again.'],
 ['#full','6. Full screen','Best for the full effect.','Try it now: tap it.'],
 ['#toggle','7. Hide the menus','Tap here any time to hide or show all the menus.','You are ready. Tap "How to" in the menu to see this tour again.']]},
 studio:{name:'Sound Studio',steps:[
 [null,'Welcome to Sound Studio','Place speakers and subwoofers around you and hear them stay in place as you turn your head. Put on earbuds or headphones first. This tour points at each part. Do each step as we go.'],
 ['#demo','1. Pick some music','Play the demo song, or add songs from your device just below it. A singer appears for Hood.','Try it now: tap it.'],
 ['#track','2. Turn on head tracking','Tap it and choose Allow for the camera.','Try it now: tap it.'],
 ['#center','3. Recenter','Look straight ahead and tap Recenter. Now the sound stays put as you turn.','Try it now: look ahead and tap it.'],
 ['#place','4. Choose a place','Pick a room and where you sit, for example front row. Each one sounds different.','Try it now: pick a place.'],
 ['#stage','5. Move the speakers','Drag any speaker or sub in the picture to a new spot and hear it change.','Try it now: drag a speaker.'],
 ['#mixer','6. Shape the sound','Bass, mid, treble, sub, room echo and hall size. Tap – on any panel to make it small.','You are ready. Tap "How to" to see this tour again.']]},
 stage:{name:'Live Stage',steps:[
 [null,'Welcome to Live Stage','A real 3D hall with the speakers on stage and the audience in front. Put on earbuds or headphones. This tour points at each button. Do each step as we go.'],
 ['#venue','1. Choose a place','Concert hall, wedding hall, dance hall, theatre, garden, recording studio and more.','Try it now: pick one.'],
 ['#play','2. Play music','Press Play. The next buttons give you the Hood demo song or the guitar demo, or you can upload your own.','Try it now: tap Play.'],
 ['#track','3. Turn on head tracking','Tap it and choose Allow for the camera, then look ahead and tap Recenter. Turn your head to look around the hall.','Try it now: tap it.'],
 ['#center','4. Recenter','Look straight ahead and tap this any time you want to reset "ahead".','Try it now: tap it.'],
 ['#walk','5. Walk around','Use these arrows to walk through the hall. Go to the front row or the back and listen to the difference.','Try it now: tap an arrow.'],
 ['#add','6. Add to the room','Add more speakers, subs, a wedge or a keyboard. Tap any speaker in the hall to raise, lower, turn or remove it.','Try it now: add something.'],
 ['#piano','7. Play the keyboard','Opens a keyboard you can play on screen, with your computer keys or with a USB keyboard plugged into the tablet.','Try it now: tap it.']]},
 drums:{name:'Air Drums',steps:[
 [null,'Welcome to Air Drums','Play a full drum kit in the air with two pencils or sticks. Put the tablet on the floor or a stand, leaning back so the camera sees your body and your knees, with good light. This tour points at each button.'],
 ['#start','1. Start the camera','Tap it and choose Allow. The drum kit appears on top of you and follows you, so you do not need a special spot.','Try it now: tap it.'],
 ['#lock','2. Lock the kit','Hold still for a moment, or just start playing, and the kit locks with two beeps. You can also tap this to lock or unlock it.','Try it now: tap it.'],
 ['#bottom','3. How to hit','Hold the sticks flat in front of you and roll: toms. Closer and lower: snare and floor tom. Raise a hand: crash. Far left: hi-hat. Far right: ride. Lift your knee or right foot for the kick.','Quick flick down to hit, then lift up. The area around each drum counts.'],
 ['#sens','4. Sensitivity','Missing hits? Slide it up. Too many hits? Slide it down.','Try it now: drag the slider.'],
 ['#teach','5. Teach my positions','Seven short steps where you show where each drum is, and it remembers.','Try it now: tap it.'],
 ['#tape','6. Coloured tips','Put bright tape on your sticks and tap the tape on the screen, and it follows the tips.',''],
 ['#song','7. Play along','Drum along with the Hood song or your own music.','Try it now: tap it.'],
 ['#hide','8. Hide the menus','For a clear picture while you play. A "Show menus" button brings them back.','You are ready. Tap "How to" to see this tour again.']]}
}[tool];

const css=document.createElement('style'); css.textContent=`
#gd{position:fixed;inset:0;z-index:100;display:none;font:15px/1.45 Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f3ece3;pointer-events:none}
#gd .m{position:fixed;background:rgba(8,5,3,.68);pointer-events:auto}
#gd .ring{position:fixed;border:3px solid #f6c07c;border-radius:14px;box-shadow:0 0 0 4px rgba(246,192,124,.25),0 0 30px rgba(246,192,124,.7);pointer-events:none;transition:all .25s}
#gd .ar{position:fixed;font-size:44px;line-height:1;color:#f6c07c;text-shadow:0 2px 10px #000;pointer-events:none;animation:gdb .8s ease-in-out infinite alternate}
@keyframes gdb{to{transform:translate(var(--bx,0),var(--by,0))}}
#gd .tip{position:fixed;width:min(340px,calc(100vw - 20px));background:#211a15;border:1px solid #8a5f3c;border-radius:16px;padding:16px 18px;box-shadow:0 16px 50px #000;pointer-events:auto}
#gd small{color:#e8a558;font-weight:600;letter-spacing:.06em;text-transform:uppercase;font-size:11px} #gd h2{padding:0;border:0;background:none;text-transform:none;letter-spacing:0;margin:3px 0 6px;font-size:19px;font-weight:600}
#gd p{margin:0 0 8px;color:#e6dccf;font-size:15px} #gd .do{color:#f6c07c;font-weight:600;font-size:14px;margin:0 0 10px}
#gd .b{display:flex;gap:8px;align-items:center;margin-top:4px} #gd button{font:600 15px Inter,sans-serif;min-height:44px;padding:8px 16px;border-radius:12px;border:1px solid #5b432f;background:#2a211a;color:#f3ece3;cursor:pointer}
#gd button.go{background:linear-gradient(180deg,#f6c07c,#e8a558);color:#2a1a0c;border-color:transparent;border-radius:999px;padding:8px 24px;margin-left:auto}
#gd button.x{background:none;border:0;color:#a8977f;padding:8px 6px} #gd button:disabled{visibility:hidden}
#howto{font:500 14px Inter,-apple-system,sans-serif;color:#f6c07c;background:#2a211a;border:1px solid #5b432f;border-radius:10px;padding:10px 13px;min-height:44px;cursor:pointer}`;
document.head.append(css);
const box=document.createElement('div'); box.id='gd';
box.innerHTML='<div class="m"></div><div class="m"></div><div class="m"></div><div class="m"></div><div class="ring"></div><div class="ar"></div><div class="tip" role="dialog" aria-live="polite"><small></small><h2></h2><p></p><p class="do"></p><div class="b"><button class="back">Back</button><button class="x">Skip tour</button><button class="go">Next</button></div></div>';
document.body.append(box);
const q=s=>box.querySelector(s), masks=[...box.querySelectorAll('.m')], ring=q('.ring'), ar=q('.ar'), tip=q('.tip');
let i=0, on=false, key='guide:'+tool;

function reveal(){ // make sure menus that can be hidden or folded are showing
  document.querySelector('#show')?.offsetParent && document.querySelector('#show').click();
  document.querySelectorAll('main>section.min h2 button').forEach(b=>b.click());
  const p=document.getElementById('panel'); if(p?.classList.contains('mini')) document.getElementById('min')?.click();
}
function place(){
  if(!on) return;
  const [sel,title,text,doit]=T.steps[i], el=sel&&document.querySelector(sel), W=innerWidth, H=innerHeight;
  let r=el&&el.getBoundingClientRect(); if(r&&(r.width<4||r.height<4||r.bottom<0||r.top>H||r.right<0||r.left>W)) r=null;
  q('small').textContent=T.name+' · '+(i+1)+' of '+T.steps.length; q('h2').textContent=title; q('p').textContent=text; const d=q('.do'); d.textContent=doit||''; d.style.display=doit?'':'none';
  q('.back').disabled=i===0; q('.go').textContent=i===T.steps.length-1?'Finish':(i===0?'Start tour':'Next');
  const th=tip.offsetHeight, tw=tip.offsetWidth;
  if(!r){ // nothing to point at: card in the middle, everything dimmed
    masks[0].style.cssText='left:0;top:0;width:100%;height:100%'; for(const m of masks.slice(1)) m.style.cssText='display:none';
    ring.style.display='none'; ar.style.display='none'; tip.style.left=(W-tw)/2+'px'; tip.style.top=Math.max(10,(H-th)/2)+'px'; return; }
  const pad=6, x1=Math.max(0,r.left-pad), y1=Math.max(0,r.top-pad), x2=Math.min(W,r.right+pad), y2=Math.min(H,r.bottom+pad);
  masks[0].style.cssText=`display:block;left:0;top:0;width:100%;height:${y1}px`; masks[1].style.cssText=`display:block;left:0;top:${y2}px;width:100%;height:${H-y2}px`;
  masks[2].style.cssText=`display:block;left:0;top:${y1}px;width:${x1}px;height:${y2-y1}px`; masks[3].style.cssText=`display:block;left:${x2}px;top:${y1}px;width:${W-x2}px;height:${y2-y1}px`;
  Object.assign(ring.style,{display:'block',left:x1+'px',top:y1+'px',width:x2-x1+'px',height:y2-y1+'px'});
  const cx=Math.max(10,Math.min(W-tw-10,(x1+x2)/2-tw/2)), below=H-y2, above=y1; let ty, arrow='';
  if(below>=th+64){ ty=y2+54; arrow='▲'; } else if(above>=th+64){ ty=y1-th-54; arrow='▼'; }
  else { ty=above>below?Math.max(10,y1-th-12):Math.min(H-th-10,y2+12); } // big target: card beside it, still pointing with the ring
  tip.style.left=cx+'px'; tip.style.top=Math.max(10,Math.min(H-th-10,ty))+'px';
  ar.style.display=arrow?'block':'none';
  if(arrow){ ar.textContent=arrow; ar.style.left=Math.max(6,Math.min(W-50,(x1+x2)/2-22))+'px'; ar.style.top=(arrow==='▲'?y2+4:y1-50)+'px'; ar.style.setProperty('--by',arrow==='▲'?'8px':'-8px'); }
}
const tick=()=>{ if(on){ place(); requestAnimationFrame(tick); } };
function show(n){ i=n; const el=T.steps[i][0]&&document.querySelector(T.steps[i][0]); el?.scrollIntoView?.({block:'nearest',inline:'nearest'}); place(); }
function close(){ on=false; box.style.display='none'; try{ localStorage.setItem(key,'1'); }catch{} }
function open(){ reveal(); on=true; box.style.display='block'; show(0); requestAnimationFrame(tick); }
q('.go').onclick=()=>{ if(i<T.steps.length-1) show(i+1); else close(); };
q('.back').onclick=()=>{ if(i>0) show(i-1); }; q('.x').onclick=close;
addEventListener('keydown',e=>{ if(on&&e.key==='Escape') close(); });

addEventListener('DOMContentLoaded',()=>{
  let btn=document.getElementById('help');
  if(btn){ btn.textContent='How to'; btn.onclick=open; }
  else{ btn=Object.assign(document.createElement('button'),{id:'howto',textContent:'? How to'}); btn.onclick=open;
    document.getElementById('home')?.insertAdjacentElement('afterend',btn)||document.getElementById('tohome').insertAdjacentElement('afterend',btn); }
  let seen=false; try{ seen=localStorage.getItem(key); }catch{}
  if(seen) return;
  const choose=document.getElementById('choose');
  if(!choose) return setTimeout(open,800);
  new MutationObserver(()=>{ if(choose.style.display==='none') setTimeout(open,700); }).observe(choose,{attributes:true,attributeFilter:['style']});
});
})();
