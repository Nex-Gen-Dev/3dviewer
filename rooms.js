// Rooms built in 3D: a raised stage in front of you and the audience around you.
export function buildRoom(THREE, kind){
  const g=new THREE.Group();
  const M=(color,roughness=.7,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
  const tex=(w,h,paint,rx=1,ry=1)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; paint(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rx,ry); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };
  let seed=3; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const planks=(base,rx,ry)=>tex(512,512,(c,w,h)=>{ for(let x=0;x<w;x+=32) for(let y=-rnd()*200;y<h;y+=200){ const l=.82+rnd()*.3; c.fillStyle=`rgb(${base.map(v=>v*l|0)})`; c.fillRect(x,y,32,200);
    c.strokeStyle='rgba(0,0,0,.14)'; for(let k=0;k<5;k++){ const gx=x+3+rnd()*26; c.beginPath(); c.moveTo(gx,y); c.bezierCurveTo(gx+5,y+60,gx-5,y+140,gx,y+200); c.stroke(); }
    c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(x,y,32,1.5); c.fillRect(x,y,1.5,200); } },rx,ry);
  const noise=(base,spread,rx,ry)=>tex(256,256,(c)=>{ c.fillStyle=`rgb(${base})`; c.fillRect(0,0,256,256); for(let i=0;i<5000;i++){ c.fillStyle=rnd()<.5?`rgba(0,0,0,${spread})`:`rgba(255,255,255,${spread*.6})`; c.fillRect(rnd()*256,rnd()*256,2,2); } },rx,ry);
  const add=(geo,mat,x=0,y=0,z=0,o={})=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); if(o.ry) m.rotation.y=o.ry; if(o.rx) m.rotation.x=o.rx; m.castShadow=o.cast!==false; m.receiveShadow=true; g.add(m); return m; };
  const box=(w,h,d,mat,x,y,z,o)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,o);
  const cyl=(a,b,h,mat,x,y,z,o)=>add(new THREE.CylinderGeometry(a,b,h,24),mat,x,y,z,o);
  const many=(geo,mat,list)=>{ const im=new THREE.InstancedMesh(geo,mat,list.length), o=new THREE.Object3D(); list.forEach(([x,y,z,ry=0,s=1],i)=>{ o.position.set(x,y,z); o.rotation.set(0,ry,0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i,o.matrix); }); im.receiveShadow=true; g.add(im); return im; };
  const glow=(color,x,y,z,r=.07)=>add(new THREE.SphereGeometry(r,10,8),new THREE.MeshBasicMaterial({color}),x,y,z,{cast:false});
  const lamp=(color,power,x,y,z,dist=14)=>{ const l=new THREE.PointLight(color,power,dist,1.6); l.position.set(x,y,z); g.add(l); };
  // a curtain is a sheet with folds
  const drape=(color,w,h,x,y,z,ry=0)=>{ const geo=new THREE.PlaneGeometry(w,h,Math.round(w*24),1), p=geo.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,Math.sin(p.getX(i)*11)*.09+Math.sin(p.getX(i)*4.3)*.04); geo.computeVertexNormals(); return add(geo,M(color,.9,{side:THREE.DoubleSide}),x,y,z,{ry,cast:false}); };
  const floor=(map,rough=.5,w=30,d=34)=>add(new THREE.PlaneGeometry(w,d),M(0xffffff,rough,{map}),0,0,1,{rx:-Math.PI/2,cast:false});
  const walls=(mat,h=9,w=22,back=-11.5,front=13)=>{ box(w,h,.3,mat,0,h/2,back,{cast:false}); box(w,h,.3,mat,0,h/2,front,{cast:false}); for(const s of [-1,1]) box(.3,h,front-back,mat,s*w/2,h/2,(front+back)/2,{cast:false}); add(new THREE.PlaneGeometry(w,front-back),M(0x2a2019,.95),0,h,(front+back)/2,{rx:Math.PI/2,cast:false}); };

  // ---- the stage ----
  const R={group:g, stage:{y:0.9, front:-4, back:-11, half:7}, sky:0x120d0a, singer:[0,-5], ambient:1, seat:1.3};
  const stage=(map,skirt,half=7,height=.9,front=-4,back=-11)=>{ R.stage={y:height,front,back,half};
    const d=front-back; box(half*2,height-.04,d,M(skirt,.7),0,(height-.04)/2,(front+back)/2);
    box(half*2+.1,.04,d+.1,M(0xffffff,.35,{map}),0,height-.02,(front+back)/2);
    box(half*2+.14,.05,.06,M(0xc9a15a,.3,{metalness:.9}),0,height-.04,front+.07);
    for(let x=-half+.5;x<half;x+=1) glow(0xffe2b0,x,.09,front+.04,.035);
    // steps up, at both sides
    for(const s of [-1,1]) for(let i=0;i<4;i++) box(1.2,height*(4-i)/5,.28,M(skirt,.6),s*(half-.9),height*(4-i)/10,front+.14+i*.28);
  };
  const truss=(y,z,half,colors)=>{ const metal=M(0x55585e,.4,{metalness:.9}); for(const dy of [0,.3]) box(half*2,.05,.05,metal,0,y+dy,z); for(let x=-half;x<=half;x+=.5) box(.03,.42,.03,metal,x,y+.15,z,{ry:0}).rotation.z=(x*2%2?1:-1)*.6;
    let i=0; for(let x=-half+.8;x<half;x+=1.6){ const c=colors[i++%colors.length]; cyl(.11,.14,.22,M(0x101012,.5),x,y-.16,z,{rx:.5}); glow(c,x,y-.28,z+.07,.085); } };
  const chairs=(seatColor,frameColor,rows,opt={})=>{ const list=[]; for(const z of rows) for(let x=-(opt.half||6.6);x<=(opt.half||6.6)+.01;x+=.66){ if(Math.abs(x)<(opt.aisle??1.1)) continue; list.push([x,0,z]); }
    const at=(dy,dz)=>list.map(([x,y,z])=>[x,y+dy,z+dz]);
    many(new THREE.BoxGeometry(.52,.1,.48),M(seatColor,.85),at(.46,0));
    many(new THREE.BoxGeometry(.52,.55,.09),M(seatColor,.85),at(.8,.25));
    many(new THREE.BoxGeometry(.56,.06,.5),M(frameColor,.5),at(.38,0));
    for(const s of [-1,1]) many(new THREE.BoxGeometry(.05,.62,.48),M(frameColor,.5),at(.31,0).map(([x,y,z])=>[x+s*.29,y,z])); };
  const tables=(spots)=>{ const at=(y,dx=0,dz=0)=>spots.map(([x,z])=>[x+dx,y,z+dz]);
    many(new THREE.CylinderGeometry(.75,.92,.76,32,1,true),M(0xf4efe6,.8,{side:THREE.DoubleSide}),at(.38));
    many(new THREE.CylinderGeometry(.76,.76,.03,32),M(0xfaf6ee,.7),at(.765));
    many(new THREE.CylinderGeometry(.06,.09,.3,12),M(0xc9a15a,.3,{metalness:.9}),at(.93));
    many(new THREE.IcosahedronGeometry(.17,1),M(0xf3d9d5,.9),at(1.18)); many(new THREE.IcosahedronGeometry(.1,1),M(0x5f7a45,.9),at(1.1,.12,.04));
    for(let a=0;a<6;a++){ const c=Math.cos(a*1.047), s=Math.sin(a*1.047);
      many(new THREE.CylinderGeometry(.13,.13,.012,20),M(0xffffff,.2),at(.79,c*.52,s*.52));
      many(new THREE.BoxGeometry(.4,.07,.4),M(0xd9c08a,.5,{metalness:.5}),at(.46,c*1.15,s*1.15));
      many(new THREE.BoxGeometry(.4,.55,.04),M(0xd9c08a,.5,{metalness:.5}),spots.map(([x,z])=>[x+c*1.35,.76,z+s*1.35,Math.PI/2-a*1.047])); }
    for(const [x,z] of spots) glow(0xffc46b,x-.2,.86,z+.15,.025);
  };
  const chandelier=(x,y,z)=>{ const gold=M(0xc9a15a,.3,{metalness:1}); cyl(.015,.015,2,gold,x,y+1.2,z); for(const [r,dy] of [[.7,0],[.42,.3]]){ add(new THREE.TorusGeometry(r,.02,8,40),gold,x,y+dy,z,{rx:Math.PI/2}); for(let i=0;i<r*18;i++){ const a=i/(r*18|0)*6.283; glow(0xfff0cc,x+Math.cos(a)*r,y+dy+.08,z+Math.sin(a)*r,.035); add(new THREE.OctahedronGeometry(.045),M(0xffffff,.05,{metalness:.6}),x+Math.cos(a)*r,y+dy-.12,z+Math.sin(a)*r,{cast:false}).scale.y=2; } } lamp(0xffdca8,14,x,y-.3,z,12); };

  if(kind==='Concert hall'||kind==='Grand music hall'){
    const grand=kind==='Grand music hall';
    const wood=planks(grand?[120,62,38]:[176,118,70],5,6); floor(noise(grand?'60,20,24':'74,42,30',.15,10,10),.9);
    walls(M(0xffffff,.6,{map:planks(grand?[150,110,80]:[150,92,52],8,2)}),10);
    stage(wood,0x3a2014);
    const ivory=M(grand?0xe8dcc4:0x8a5a34,.55), gold=M(0xc9a15a,.3,{metalness:.9});
    for(let x=-8;x<=8;x+=1.6){ box(.45,7,.2,ivory,x,4.4,-11.25); box(.6,.2,.3,gold,x,7.9,-11.2); }
    if(grand) for(let i=-18;i<=18;i++) cyl(.09,.09,2.4+Math.cos(i*.35)*1.1,M(0xd5d8de,.25,{metalness:1}),i*.21,5.2+Math.cos(i*.35)*.55,-11.1);
    else for(let i=0;i<9;i++) box(12,.18,.35,ivory,0,3+i*.55,-11.2);
    for(const s of [-1,1]){ drape(0x6e1420,1.6,8,s*7.8,4,-4.6); for(const y of [3.4,6]){ box(1.3,.5,13,ivory,s*10.2,y,4); box(.08,.1,13,gold,s*9.55,y+.3,4); for(let z=-2;z<11;z+=2.6) glow(0xffdca0,s*10.75,y+1.1,z,.11); } }
    drape(0x6e1420,15.6,1.3,0,8.4,-4.4);
    chairs(0x8c1c28,0x3a2014,[-2.2,-1.1,0,2.4,3.5,3.3,4.5,5.7,6.9,8.1]);
    chandelier(-4,7.2,0); chandelier(4,7.2,0); truss(6.6,-4.6,6,[0xffe4bd,0xffd29a]); R.ambient=1.1;
  } else if(kind==='Theatre'){
    floor(noise('46,16,20',.15,10,10),.95); walls(M(0x2a0d12,.9),9);
    stage(planks([92,60,40],5,4),0x17090b,6.4);
    drape(0x9b1323,15,8,0,4,-10.9); for(const s of [-1,1]){ drape(0x84101e,2.6,7.4,s*6.1,4.4,-4.3); box(.6,8,.5,M(0xc9a15a,.3,{metalness:.9}),s*7.6,4,-4.2); drape(0x7a0f1c,2.2,7,s*7,4.2,-7.5,s*1.2); }
    drape(0x9b1323,15,1.5,0,7.5,-4.2); box(15.8,.4,.5,M(0xc9a15a,.3,{metalness:.9}),0,8.35,-4.2);
    chairs(0x6d1220,0x141012,[-2.2,-1.1,0,2.4,3.5,3.3,4.5,5.7,6.9,8.1]); truss(6.4,-5,5.5,[0xfff2d8,0x9fc4ff,0xff9f8a]); lamp(0xffe3bd,30,0,5.5,-4.5,12); R.sky=0x070405; R.ambient=.7;
  } else if(kind==='Wedding hall'){
    floor(noise('196,182,160',.07,12,14),.35); walls(M(0xe9dfcc,.8),7.5);
    stage(planks([206,172,128],5,3),0xe8e0d0,6,.6);
    for(let x=-7.5;x<=7.5;x+=2.5) drape(0xf6f1e8,1.5,6.4,x,3.7,-11.1);
    for(const s of [-1,1]){ for(let z=-2;z<11;z+=3.2){ drape(0xf6f1e8,1.6,6,s*10.7,3.5,z,s*Math.PI/2); glow(0xffd9a0,s*10.6,3,z+1.6,.1); }
      for(let i=0;i<14;i++){ const a=i*.9; add(new THREE.IcosahedronGeometry(.2+rnd()*.12,1),M(rnd()<.5?0xf6e3e0:0x6c8a52,.9),s*(5.6+Math.cos(a)*.3),.7+i*.14,-4.5+Math.sin(a)*.3); } }
    tables([[-4.3,-1.5],[4.3,-1.5],[-6.8,1.6],[6.8,1.6],[-3,3.6],[3,3.6],[-5.8,6.4],[5.8,6.4],[0,7.4]]);
    chandelier(-3.2,5.2,-1); chandelier(3.2,5.2,-1); chandelier(0,5.2,-7); chandelier(0,5.4,4); R.sky=0x2a2118; R.ambient=1.25;
  } else if(kind==='Dance hall'){
    floor(noise('30,28,36',.1,12,14),.4); walls(M(0x1b1830,.85),8);
    stage(planks([50,42,56],4,3),0x120f1e,6.5,.8);
    // a lit dance floor in front of the stage
    const cols=[0x7b2cff,0x1e90ff,0xff2e93,0x14c8a8,0xffb020];
    for(let i=-4;i<4;i++) for(let j=0;j<6;j++){ const c=cols[(i*3+j*7+40)%5]; box(.94,.03,.94,M(c,.2,{emissive:c,emissiveIntensity:.22}),i+.5,.015,-3+j,{cast:false}); }
    box(2.6,1,.8,M(0x101014,.4),0,1.3,-8.4); box(2.4,.03,.06,M(0,.4,{emissive:0x39d0ff,emissiveIntensity:1.5}),0,1.6,-7.98);
    for(const s of [-1,1]){ for(let y=1.5;y<6.5;y+=1.2) box(.1,.08,7,M(0,.4,{emissive:y%2.4<1.2?0xff2e93:0x1e90ff,emissiveIntensity:1.4}),s*10.8,y,0,{cast:false}); tables([[s*6.6,.5],[s*6.6,5]]); }
    truss(5.6,-4.4,6.5,cols); truss(6,-9,6.5,cols); lamp(0x8a4bff,28,-4,4,-5); lamp(0xff3d9a,28,4,4,-5); lamp(0x2aa8ff,18,0,4,2); R.sky=0x07060f; R.ambient=1.15;
  } else if(kind==='Garden wedding'){
    floor(noise('78,112,52',.18,40,40),.95,70,70); R.sky=0x8fb6dc; R.outside=true;
    stage(planks([188,150,108],4,3),0xb89a74,5,.45,-4,-9);
    const white=M(0xfbf8f2,.6);
    for(const x of [-1.7,1.7]) for(const z of [-6.2,-7.8]) cyl(.07,.07,3,white,x,1.95,z);
    box(3.7,.06,1.9,M(0xf7f3ea,.8),0,3.48,-7);
    for(let i=0;i<70;i++){ const x=(rnd()*2-1)*1.9; add(new THREE.IcosahedronGeometry(.08+rnd()*.08,1),M([0xffffff,0xf4c8cf,0x6c8a52][i%3],.9),x,3.4+rnd()*.15,-6.1+rnd()*.15); }
    chairs(0xf4f1ea,0xe6e1d6,[-2.2,-1.1,0,2.4,3.5,3.3,4.5,5.7],{half:4.7,aisle:.9});
    box(1.3,.02,10,M(0xf8f5ee,.9),0,.011,1,{cast:false});
    const leaf=M(0x3f6b33,.95), trunk=M(0x5a3d28,.9);
    for(let i=0;i<34;i++){ const a=i/34*6.283, r=13+rnd()*6, x=Math.cos(a)*r, z=Math.sin(a)*r-1; cyl(.18,.25,2.4,trunk,x,1.2,z); for(let k=0;k<4;k++) add(new THREE.IcosahedronGeometry(1+rnd()*.8,1),leaf,x+rnd()-.5,2.8+k*.55,z+rnd()-.5,{cast:false}); }
    for(const s of [-1,1]){ cyl(.05,.06,3.4,trunk,s*5.2,1.7,-3.8); for(let i=0;i<=12;i++){ const t=i/12; glow(0xfff1c4,s*5.2*(1-t),3.4-Math.sin(t*Math.PI)*.45+t*.5,-3.8-t*2.4,.04); } }
    R.ambient=1.7;
  } else { // recording studio: no raised stage
    floor(planks([140,96,60],4,4),.45,11,11); R.stage={y:0,front:0,back:-5,half:5}; R.singer=[0,-2.4]; R.seat=0;
    walls(M(0x3a2c22,.9),3.6,9,-4.6,4.6);
    const foam=[0x2a211a,0x6b4426,0x4a3424];
    for(let x=-4;x<=4;x+=.8) for(let y=.6;y<3.2;y+=.8){ if(Math.abs(x)<1.7&&y>.9&&y<2.6) continue; box(.7,.7,.12,M(foam[Math.round((x+4)*2+y*3)%3],.95),x,y,-4.4,{cast:false}); }
    for(const s of [-1,1]) for(let z=-3.6;z<4;z+=.9) box(.14,2.2,.55,M(foam[Math.round(z*3+9)%3],.95),s*4.3,1.7,z,{cast:false});
    box(3.2,1.6,.06,M(0x86a8bc,.05,{metalness:.7}),0,1.75,-4.42); box(3.36,.09,.14,M(0x8a5a34,.4),0,2.58,-4.4); box(3.36,.09,.14,M(0x8a5a34,.4),0,.93,-4.4);
    box(3.6,.02,2.6,M(0x6e2a24,.95),0,.012,-2.2,{cast:false});
    box(2.2,.09,.8,M(0x222226,.35),0,.82,1.5); for(const x of [-1,1]) box(.12,.8,.7,M(0x5a3620,.5),x,.4,1.5);
    for(let i=0;i<22;i++){ box(.02,.012,.3,M(0x08080a,.6),-.95+i*.09,.872,1.45); box(.05,.035,.04,M(0xc9c9d0,.4,{metalness:.8}),-.95+i*.09,.89,1.45+(i*37%11-5)*.018); }
    cyl(.012,.012,1.45,M(0x222226,.4,{metalness:.8}),-.55,.72,-2.05); box(.5,.02,.03,M(0x222226,.4),-.38,1.43,-2.05); cyl(.04,.04,.17,M(0xc9c9d0,.3,{metalness:1}),-.16,1.43,-2.05);
    lamp(0xffd9a8,12,-2.5,3,-1.5,9); lamp(0xffd9a8,12,2.5,3,1,9); R.sky=0x14100d; R.ambient=1.1;
  }
  R.floorAt=(x,z)=>(R.stage.y && z<R.stage.front && z>R.stage.back && Math.abs(x)<R.stage.half) ? R.stage.y : 0;
  return R;
}
