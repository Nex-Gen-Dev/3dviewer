// Step-by-step guide for each tool. Opens by itself the first time, and again from the "How to" button.
(()=>{
const file=location.pathname.split('/').pop()||'index.html';
const tool={'index.html':'viewer','studio.html':'studio','stage.html':'stage','drums.html':'drums'}[file]; if(!tool) return;
const G={
viewer:{title:'3D Reality',steps:[
 ['Before you start','This puts you inside a 3D room that follows your head. You need a front camera (a tablet or laptop is perfect) and a quiet minute.',['Sit about an arm\'s length from the screen','Put light on your face, not behind you','Close other apps or tabs that use the camera']],
 ['1. Turn on head tracking','Tap the orange "Start head tracking" button in the menu. Your browser asks about the camera: choose Allow.',['If you pressed Block by mistake, tap the lock icon next to the web address and allow the camera, then reload','"Camera could not start" means another app is using it. Close it and tap again']],
 ['2. Look around','Look straight at the screen and tap Recenter so that "ahead" is where you are now. Then turn your head: the room turns with you. Lean in to zoom in, lean back to zoom out.',['Too slow or too fast? Change "Turn sensitivity"','Want bigger zoom when you lean? Change "Lean zoom"']],
 ['3. Your camera picture','A small picture of you shows the camera can see you. Drag it where you like. Double-tap it to make it bigger or smaller.',['If it says it cannot see your face, add light or move closer']],
 ['4. Add your own things','Tap "Objects / Upload". Pick a built-in shape, upload your own 3D file (.glb, .stl or .obj), or type something like "chair" in the search and press Enter.',['Tap an object to select it, drag it to move it','Your files stay on your device']],
 ['5. No camera? No problem','You can still use it: drag on empty space to look around. "Hide / show menus" gives you the full view, and Full screen is best.',['You can open this guide again any time with the "How to" button']]]},
 studio:{title:'Sound Studio',steps:[
 ['Before you start','Sound Studio lets you place speakers and subwoofers around you, then hear them move as you turn your head. It works best with earbuds or headphones, wired or Bluetooth.',['Put your earbuds on first','Sit facing the screen with light on your face','Turn the tablet volume to about half']],
 ['1. Pick music','Press "Play the demo tune", or choose "Add songs from this device" to use your own music. You can also paste a direct link to an audio file that starts with https://.',['The song named Hood makes a little singer appear in the studio','Use the controls at the bottom to pause, skip and change the volume']],
 ['2. Turn on head tracking','Tap "Start head tracking" at the top and choose Allow for the camera. Look straight ahead and tap Recenter. Now when you turn, the sound stays in place around you, as real speakers would.',['Your camera picture can be dragged anywhere','If the camera will not start, close other apps that use it']],
 ['3. Choose a place','Under "Place" choose a room and where you sit, for example front row or back row. Each one changes how the sound reaches you.',['Tap "Top view" to see the room from above']],
 ['4. Move the speakers','Drag any speaker or subwoofer in the picture to a new spot. Change the speaker type, the angle between them, the subwoofer and the number of subs.',['Hear it change right away','Save your favourite set-up with a name in "Save as preset"']],
 ['5. Shape the sound','The Mixer on the right has Bass, Mid, Treble, Sub, Room echo and Hall size. Tap – on any panel to make it small.',['Come back to this guide any time with the Guide button']]]},
 stage:{title:'Live Stage',steps:[
 ['Before you start','Live Stage puts you in a real 3D hall with speakers on the stage and the audience in front. Put on earbuds or headphones for the full effect.',['Earbuds in, volume about half','Face the screen, with light on your face','Works best in Chrome']],
 ['1. Choose a place','Use the dropdown at the top: concert hall, wedding hall, dance hall, theatre, garden, recording studio and more. The speakers appear on the stage.',[]],
 ['2. Play music','At the bottom press "Play", or choose the Hood demo song or the Guitar demo. "Upload your own music" lets you use a file from your device, and you can paste a direct .mp3 link too.',['With Hood a singer comes out on the stage']],
 ['3. Turn on head tracking','Tap "Start head tracking", choose Allow, look straight ahead and tap Recenter. Turn your head to look around the hall and hear the speakers stay where they are.',['Too little turning? Raise "Head turn"','Can\'t see your face? Add light or come closer']],
 ['4. Walk around','Lean or use the four arrow buttons to walk through the hall. Walk to the front row or to the back and listen to the difference. "Walk strength" sets how far a lean takes you.',[]],
 ['5. Move the speakers','Tap a speaker to select it. Raise it, lower it, turn it, change its channel (left or right) or remove it. Use "Add to the room" for more speakers, subs or a keyboard.',['"Reset layout" puts everything back','Your layout is remembered for each hall']],
 ['6. Play the keyboard','Tap "Play keyboard". Play the keys on screen, use your computer keys, or tap "Connect my USB keyboard" and plug a keyboard into the tablet with a USB cable. You can change the sound: piano, organ, synth or strings.',['Octave buttons move the notes higher or lower']]]},
 drums:{title:'Air Drums',steps:[
 ['Before you start','Play a full drum kit in the air with two pencils or sticks. The camera watches your hands and feet, and the sounds play when you hit.',['Take two pencils, pens or real sticks','Put the tablet on the floor or a stand a little way from you, leaning back so the camera sees your body and knees','Good light on you, and wear a plain top if you can','Turn the volume up a little']],
 ['1. Turn on the camera','Tap "Start camera" and choose Allow. You will see yourself with the drum kit on top. The kit follows you, so you do not have to stand in an exact spot.',['If you see "I can\'t see you", sit or stand so your face shows','To test the sounds first, just tap the drums on the screen']],
 ['2. Hold still to lock','Hold still for a moment, or just start playing. The kit locks in place and you hear two beeps. You can also tap "Lock kit here". If you walk away it unlocks and follows you again.',[]],
 ['3. Hit the drums','Move your hands where you want the sound. Hold the sticks flat out in front of you and roll: that is a tom. Bring them closer and lower: the snare and floor tom. Raise a hand up: the crash. Far to the left: the hi-hat. Far to the right: the ride.',['Hit with a quick flick down','You do not have to hit the circle. The area around it counts','Lift your hand back up before the next hit']],
 ['4. Use your feet','Show your knees to the camera. Lift your right foot or knee for the kick drum. Your left foot works the hi-hat pedal.',['Tilt the tablet so your knees are in the picture']],
 ['5. Make it yours','"Teach my positions" shows 7 short steps: you place your hand for each drum and it remembers. Use the sliders for Sensitivity, Stick length, Kit size and Kit height. "Track coloured tips" follows bright tape on your sticks: tap the tape on the screen.',['Hits missing? Raise Sensitivity','Too many hits? Lower it']],
 ['6. Play along','Press "Play along: Hood" or choose your own music and drum with it. "Hide menus" gives you a clear picture.',['Open this guide again any time with the "How to" button']]]}
}[tool];

const css=document.createElement('style'); css.textContent=`
#gd{position:fixed;inset:0;z-index:100;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(10,7,5,.72);font:15px/1.5 Inter,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f3ece3}
#gd .c{width:min(560px,100%);max-height:100%;overflow:auto;background:#211a15;border:1px solid #5b432f;border-radius:18px;padding:22px 24px;box-shadow:0 20px 60px #000,0 0 40px rgba(232,165,88,.15)}
#gd small{color:#e8a558;font-weight:600;letter-spacing:.06em;text-transform:uppercase;font-size:12px} #gd h2{margin:4px 0 10px;font-size:23px;font-weight:600}
#gd p{margin:0 0 12px;color:#e6dccf;font-size:16px} #gd ul{margin:0 0 14px;padding:12px 14px 12px 32px;background:#171310;border:1px solid #4a3728;border-radius:12px;color:#c9bba9} #gd li{margin:4px 0}
#gd .d{display:flex;gap:6px;margin:0 0 16px} #gd .d i{flex:1;height:5px;border-radius:3px;background:#4a3728} #gd .d i.on{background:#e8a558}
#gd .b{display:flex;gap:8px;justify-content:space-between} #gd button{font:600 15px Inter,sans-serif;min-height:46px;padding:10px 18px;border-radius:12px;border:1px solid #5b432f;background:#2a211a;color:#f3ece3;cursor:pointer}
#gd button.go{background:linear-gradient(180deg,#f6c07c,#e8a558);color:#2a1a0c;border-color:transparent;border-radius:999px;padding:10px 26px;margin-left:auto}
#gd button:disabled{visibility:hidden} #gd .x{background:none;border:0;color:#8d7d6b;min-height:46px}
#howto{font:500 14px Inter,-apple-system,sans-serif;color:#f6c07c;background:#2a211a;border:1px solid #5b432f;border-radius:10px;padding:10px 13px;min-height:44px;cursor:pointer}`;
document.head.append(css);
const box=document.createElement('div'); box.id='gd'; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label',G.title+' guide');
box.innerHTML='<div class="c"><small></small><h2></h2><div class="d"></div><p></p><ul></ul><div class="b"><button class="back">Back</button><button class="x">Skip</button><button class="go">Next</button></div></div>';
document.body.append(box);
const q=s=>box.querySelector(s); let i=0, key='guide:'+tool;
function draw(){
  const [h,p,list]=G.steps[i];
  q('small').textContent=G.title+' · step '+(i+1)+' of '+G.steps.length; q('h2').textContent=h; q('p').textContent=p;
  q('ul').replaceChildren(...list.map(t=>Object.assign(document.createElement('li'),{textContent:t}))); q('ul').style.display=list.length?'':'none';
  q('.d').replaceChildren(...G.steps.map((_,k)=>Object.assign(document.createElement('i'),{className:k<=i?'on':''})));
  q('.back').disabled=i===0; q('.go').textContent=i===G.steps.length-1?'Got it':'Next'; q('.go').focus();
}
function close(){ box.style.display='none'; try{ localStorage.setItem(key,'1'); }catch{} }
function open(){ i=0; draw(); box.style.display='flex'; }
q('.go').onclick=()=>{ if(i<G.steps.length-1){ i++; draw(); } else close(); };
q('.back').onclick=()=>{ if(i>0){ i--; draw(); } }; q('.x').onclick=close;
addEventListener('keydown',e=>{ if(box.style.display==='flex'){ if(e.key==='Escape') close(); else if(e.key==='ArrowRight') q('.go').click(); else if(e.key==='ArrowLeft') q('.back').click(); } });

addEventListener('DOMContentLoaded',()=>{
  let btn=document.getElementById('help');
  if(btn){ btn.onclick=open; btn.textContent=''; btn.append('How to'); }   // Sound Studio already has a Guide button
  else{ btn=Object.assign(document.createElement('button'),{id:'howto',textContent:'? How to'}); btn.onclick=open;
    const anchor=document.getElementById('home')||document.getElementById('tohome'); anchor.insertAdjacentElement('afterend',btn); }
  let seen=false; try{ seen=localStorage.getItem(key); }catch{}
  if(seen) return;
  const choose=document.getElementById('choose');
  const go=()=>setTimeout(open,700);
  if(!choose) return go();
  // the 3D viewer lives behind the home cards: show it when the viewer opens
  new MutationObserver(()=>{ if(choose.style.display==='none'){ go(); } }).observe(choose,{attributes:true,attributeFilter:['style']});
});
})();
