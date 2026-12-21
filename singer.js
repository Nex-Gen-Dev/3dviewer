// A cartoon singer built from shapes, and the one song he sings.
import voice from './hood-voice.js';
export const SONG = 'hood.m4a';
export const isHisSong = audio => /\/hood\.m4a$/.test(audio.src);
const mouth = Uint8Array.from(atob(voice), c => c.charCodeAt(0));
export const mouthAt = audio => audio.paused || !isHisSong(audio) ? 0 : (mouth[Math.floor(audio.currentTime*30)]||0)/255;

export function buildSinger(THREE){
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const M=(color,roughness=.6,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
  const skin=M(0xeeb08c,.55), lip=M(0xb9635a,.45), beard=M(0x6a3218,.85), beard2=M(0x7d3d1f,.85), hair=M(0x2a1a12,.8), velvet=M(0x0c0c10,.95),
    white=M(0xf7f5ef,.7), cloth=M(0xfdfcf7,.85,{side:THREE.DoubleSide}), black=M(0x17171b,.75), shoe=M(0x0b0b0c,.22), stripe=M(0x15151a,.8),
    gold=M(0xd8b36a,.25,{metalness:1}), eyeW=M(0xffffff,.2), iris=M(0x4d7f9e,.2), pupil=M(0x0a0a0c,.1), dark=M(0x35100d,.9), tooth=M(0xfffaf0,.3), chrome=M(0xb8bcc4,.3,{metalness:1});
  const add=(to,geo,mat,x=0,y=0,z=0)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; to.add(m); return m; };
  const ball=(to,r,mat,x,y,z,sx=1,sy=1,sz=1)=>{ const m=add(to,new THREE.SphereGeometry(r,28,20),mat,x,y,z); m.scale.set(sx,sy,sz); return m; };
  const limb=(to,a,b,r1,r2,mat)=>{ const d=b.clone().sub(a), g=new THREE.Group(); g.position.copy(a); g.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize()); to.add(g);
    add(g,new THREE.CylinderGeometry(r2,r1,d.length(),20,1,true),mat,0,d.length()/2,0); ball(g,r1,mat,0,0,0); ball(g,r2,mat,0,d.length(),0); return g; };
  const curve=(to,pts,r,mat,seg=40)=>add(to,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),seg,r,8),mat);
  const lathe=(to,pts,mat,depth=.72)=>{ const m=add(to,new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),40),mat); m.scale.z=depth; return m; };

  const root=new THREE.Group(), body=new THREE.Group(); root.add(body);
  // legs and shoes
  for(const s of [-1,1]){
    limb(root,V(s*.11,.09,0),V(s*.1,.88,0),.065,.095,black);
    ball(root,.085,shoe,s*.12,.055,.05,.95,.65,1.7);
  }
  // hips, shirt and shoulders
  lathe(body,[[0,.82],[.19,.84],[.2,.96],[.19,1.02]],black);
  lathe(body,[[.19,1],[.215,1.1],[.235,1.3],[.23,1.4],[.17,1.48],[.07,1.51],[0,1.52]],white);
  // the white four-cornered garment with its stripes and fringes
  for(const face of [1,-1]){
    const g=new THREE.PlaneGeometry(.44,.68,16,20), p=g.attributes.position;
    for(let i=0;i<p.count;i++){ const x=p.getX(i), y=p.getY(i)+1.12;
      const chest=y>1.02?.17+.012*Math.sin((y-1.02)*5):.17; p.setXYZ(i,x*(y>1.38?1-(y-1.38)*2.2:1),y,face*(chest*(1-(x/.34)**2)+.022-(y>1.38?(y-1.38)*.9:0))); }
    g.computeVertexNormals(); add(body,g,cloth);
    for(const [y,h] of [[.83,.028],[.875,.012],[.9,.012]]){
      const pts=[]; for(let i=0;i<=10;i++){ const x=-.215+i*.043; pts.push([x,y,face*(.17*(1-(x/.34)**2)+.027)]); }
      const t=curve(body,pts,h/2,stripe,30); t.scale.z=1;
    }
  }
  const fringes=[];
  for(const s of [-1,1]) for(const face of [1,-1]){
    const g=new THREE.Group(); g.position.set(s*.205,.8,face*.12); body.add(g); fringes.push(g);
    ball(g,.011,white,0,-.012,0);
    for(let k=0;k<4;k++) curve(g,[[0,0,0],[s*.006*k,-.11,face*.008],[s*(.01+.008*k),-.24-.012*k,face*.004*k]],.0028,white,16);
  }
  // collar and buttons
  for(const s of [-1,1]){ const c=add(body,new THREE.ConeGeometry(.045,.11,3),white,s*.055,1.47,.135); c.rotation.set(Math.PI-.35,0,s*.7); c.scale.z=.25; }
  for(const y of [1.4,1.32,1.24]) ball(body,.008,chrome,0,y,.198+(1.4-y)*.02);
  add(body,new THREE.CylinderGeometry(.062,.07,.1,24),skin,0,1.52,0);

  // ---- head ----
  const head=new THREE.Group(); head.position.set(0,1.55,0); body.add(head);
  ball(head,.168,skin,0,.165,0,1,1.1,.98);
  for(const s of [-1,1]){ ball(head,.045,skin,s*.17,.145,-.005,.55,1.15,.8); ball(head,.02,M(0xd88c72,.6),s*.183,.145,.008,.5,1.1,.7); }
  ball(head,.055,skin,s0(1),.11,.115,1,.8,.6); ball(head,.055,skin,s0(-1),.11,.115,1,.8,.6);
  function s0(s){ return s*.078; }
  // short hair, the black skullcap, and the curled side locks
  const cap=(r,from,mat,tilt)=>{ const m=add(head,new THREE.SphereGeometry(r,40,20,0,Math.PI*2,0,from),mat,0,.165,0); m.scale.set(1,1.1,.98); m.rotation.x=tilt; return m; };
  cap(.171,1.22,hair,-.42); cap(.177,.82,velvet,-.3);
  for(const s of [-1,1]){
    ball(head,.05,hair,s*.148,.215,-.02,.45,1.5,1.5);
    const pts=[]; for(let i=0;i<=80;i++){ const k=i/80, a=k*Math.PI*9; pts.push([s*(.172+.012*k)+Math.cos(a)*.015,.215-.2*k,.035+Math.sin(a)*.015]); }
    curve(head,pts,.008,hair,160);
  }
  // eyes, lids and brows
  const lids=[], brows=[];
  for(const s of [-1,1]){
    const e=new THREE.Group(); e.position.set(s*.062,.188,.126); head.add(e);
    ball(e,.037,eyeW,0,0,0,1,1,.85); ball(e,.019,iris,0,0,.0275,1,1,.4); ball(e,.0095,pupil,0,0,.0345,1,1,.4); ball(e,.0045,eyeW,.007,.008,.038);
    const lid=add(e,new THREE.SphereGeometry(.0398,24,12,0,Math.PI*2,0,Math.PI/2),skin); lid.scale.z=.9; lid.rotation.x=-.12; lids.push(lid);
    const b=new THREE.Group(); b.position.set(s*.066,.244,.152); head.add(b); brows.push(b);
    curve(b,[[-s*.04,-.004,.004],[0,.01,.006],[s*.043,-.008,-.018]],.0075,hair,16);
  }
  // nose
  curve(head,[[0,.2,.152],[0,.165,.175],[0,.132,.19]],.017,skin,14);
  ball(head,.03,skin,0,.125,.176,1.05,.85,.95); for(const s of [-1,1]) ball(head,.018,skin,s*.026,.118,.163);
  // thin gold glasses
  for(const s of [-1,1]){
    const pts=[]; for(let i=0;i<=40;i++){ const a=i/40*Math.PI*2, c=Math.cos(a), q=Math.sin(a); pts.push([s*.066+Math.sign(c)*Math.abs(c)**.65*.052,.182+Math.sign(q)*Math.abs(q)**.7*(q>0?.034:.043),.188-Math.abs(c)*c*s*.012]); }
    curve(head,pts,.0032,gold,60);
    curve(head,[[s*.116,.196,.17],[s*.168,.19,.09],[s*.18,.175,0]],.0032,gold,20);
  }
  curve(head,[[-.018,.205,.19],[0,.214,.196],[.018,.205,.19]],.0028,gold,10);
  curve(head,[[-.11,.217,.18],[0,.22,.196],[.11,.217,.18]],.0026,gold,20);
  // a short full beard: hundreds of small curls laid over the chin and cheeks. The lower ones move with the jaw.
  const jaw=new THREE.Group(); jaw.position.set(0,.075,.04); head.add(jaw);
  const curl=new THREE.IcosahedronGeometry(1,1), spots={head:[],jaw:[]};
  let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<2600;i++){
    const u=(rnd()*2-1)*1.95, y=-.035+rnd()*.205, w=Math.abs(u)/1.95;
    const top=.082+.085*w*w*w;                    // cheek line rises to the sideburns
    if(y>top) continue;
    const t=Math.max(0,(.09-y)/.125), r=(y>.09 ? .168*Math.sqrt(1-((y-.165)/.19)**2) : .157*Math.sqrt(Math.max(.12,1-t*t*.85)));
    const x=Math.sin(u)*r*1.02, z=Math.cos(u)*r*.97+(y<.09?.012:0);
    if(Math.abs(x)<.047 && y>.043 && y<.098 && z>.09) continue;   // leave the mouth open
    (y<.05 ? spots.jaw : spots.head).push([x,y,z,.0125+rnd()*.008+(y<.03?.004:0),rnd()<.5]);
  }
  for(const [to,list,oy,oz] of [[head,spots.head,0,0],[jaw,spots.jaw,.075,.04]]) for(const [mat,half] of [[beard,true],[beard2,false]]){
    const pick=list.filter(p=>p[4]===half), im=new THREE.InstancedMesh(curl,mat,pick.length), o=new THREE.Object3D();
    pick.forEach(([x,y,z,r],i)=>{ o.position.set(x,y-oy,z-oz); o.scale.setScalar(r); o.rotation.set(x*90,y*70,z*50); o.updateMatrix(); im.setMatrixAt(i,o.matrix); });
    im.castShadow=true; to.add(im);
  }
  for(const s of [-1,1]) curve(head,[[s*.003,.097,.183],[s*.036,.092,.178],[s*.068,.068,.158]],.0135,beard,18);
  const lower=curve(jaw,[[-.04,-.006,.124],[0,-.016,.136],[.04,-.006,.124]],.01,lip,16);
  // mouth
  const hole=ball(head,.04,dark,0,.062,.138,1,.2,.45);
  const teeth=add(head,new THREE.BoxGeometry(.048,.012,.01),tooth,0,.076,.154);
  const upper=curve(head,[[-.042,.074,.152],[0,.081,.165],[.042,.074,.152]],.0065,lip,16);

  // ---- arms: one hand holds the microphone, the other one talks ----
  const hand=(to,mat)=>{ const h=new THREE.Group(); to.add(h); ball(h,.043,mat,0,0,0,1,1.1,.6);
    for(let i=0;i<4;i++) limb(h,V(-.027+i*.018,.028,0),V(-.034+i*.023,.082-(i===3?.014:0),.008),.0095,.008,mat);
    limb(h,V(.032,-.012,0),V(.07,.032,.012),.012,.009,mat); return h; };
  const arm=s=>{ const a=new THREE.Group(); a.position.set(s*.215,1.38,0); body.add(a);
    ball(a,.075,white,0,0,0);
    limb(a,V(0,0,0),V(s*.09,-.25,.02),.068,.052,white);
    const fore=new THREE.Group(); fore.position.set(s*.09,-.25,.02); a.add(fore); return {a,fore}; };
  const right=arm(-1), left=arm(1);
  // right hand (your left) holds the mic near his mouth
  limb(right.fore,V(0,0,0),V(.155,.14,.19),.052,.036,white);
  ball(right.fore,.04,skin,.175,.155,.21,1,1,.9);
  const mic=new THREE.Group(); mic.position.set(.19,.17,.215); mic.rotation.set(-.35,0,-.55); right.fore.add(mic);
  add(mic,new THREE.CylinderGeometry(.022,.017,.15,20),black,0,.02,0); ball(mic,.036,chrome,0,.115,0); add(mic,new THREE.TorusGeometry(.036,.005,8,24),black,0,.115,0).rotation.x=Math.PI/2;
  for(let i=0;i<4;i++) curve(mic,[[.022,-.02+i*.022,.012],[0,-.02+i*.022,.031],[-.024,-.02+i*.022,.008]],.0095,skin,10);
  limb(left.fore,V(0,0,0),V(.08,.06,.23),.052,.035,white);
  const open=hand(left.fore,skin); open.position.set(.095,.085,.275); open.rotation.set(.25,-.15,-.35);

  let m=0;
  return { group:root, animate(t,level){
    const s=t/1000, on=level>.02;
    m+=(level-m)*(level>m?.7:.45);
    jaw.position.y=.075-m*.042; hole.scale.y=.12+m*.95; hole.position.y=.066-m*.02; teeth.visible=m>.12;
    lower.visible=true; upper.position.y=m*.004;
    const blink=(s%3.7)<.13; for(const l of lids) l.rotation.x=blink?1.2:-.12-m*.3;
    for(const b of brows) b.position.y=.244+m*.016;
    const beat=Math.sin(s*Math.PI*1.9);
    body.position.y=on?Math.abs(beat)*.014:0; body.rotation.z=Math.sin(s*1.9)*.025; body.rotation.y=Math.sin(s*.7)*.12;
    head.rotation.set(-.04-m*.09+beat*.02,Math.sin(s*1.3)*.13,Math.sin(s*1.1)*.07);
    left.a.rotation.set(-.15-Math.max(0,Math.sin(s*.9))*.55-m*.2,0,.12+Math.sin(s*1.7)*.16);
    left.fore.rotation.set(-m*.3,Math.sin(s*1.2)*.25,0);
    right.a.rotation.x=-m*.03;
  }};
}
