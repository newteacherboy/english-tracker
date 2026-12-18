import * as T from 'three';
// Original Diji-Medu Papi silhouette: mint belly, purple crest, rounded wings.
// Rigid, independently animated face and limbs; shared geometry.
const sphere=new T.SphereGeometry(1,32,24);
const irisSphere=new T.SphereGeometry(1,24,18);
const ringGeo=new T.TorusGeometry(1,.11,12,44);
const starShape=new T.Shape();for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?.48:1,x=Math.cos(a)*r,y=Math.sin(a)*r;i===0?starShape.moveTo(x,y):starShape.lineTo(x,y)}starShape.closePath();
const starGeo=new T.ExtrudeGeometry(starShape,{depth:.16,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:2,steps:1});
const starMat=new T.MeshBasicMaterial({color:0xffdf72});
const finish=(color,roughness=.39,metalness=0)=>new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.28,clearcoatRoughness:.34});
function ball(parent,material,x,y,z,sx,sy,sz,geo=sphere){let m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=false;parent.add(m);return m}
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function curve(parent,points,material,r=.025){let g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,7,false),m=new T.Mesh(g,material);parent.add(m);return m}
export function makeCutePapi(rival=false){
 const palette=rival?{body:0x9966dd,face:0xe7dcff,wing:0x9364dc,crest:0xed83b8,tip:0xffbbe0,iris:0x8a5bc3,blush:0xf3a4c5,cape:0x9c418f,gem:0xffa9d6}:{body:0x12bdb0,face:0xc5ffdf,wing:0x36bdbd,crest:0x8955e7,tip:0xc69bff,iris:0x4264a2,blush:0xf29f9d,cape:0x6553b9,gem:0x6cfff3};
 const m={body:finish(palette.body),face:finish(palette.face,.53),wing:finish(palette.wing),crest:finish(palette.crest),tip:finish(palette.tip),iris:finish(palette.iris,.24),black:finish(0x182241,.18),white:finish(0xfffcf7,.25),glint:new T.MeshBasicMaterial({color:0xffffff}),blush:finish(palette.blush,.64),beak:finish(0xffc061,.36),lower:finish(0xe99342,.47),mouth:finish(0x672850,.65),cape:finish(palette.cape,.63),gold:finish(0xf4c773,.33,.48),gem:new T.MeshPhysicalMaterial({color:palette.gem,roughness:.23,metalness:.15,emissive:palette.gem,emissiveIntensity:.2,clearcoat:1})};
 const model=new T.Group(),rig=group(model), head=group(rig,0,1.30,.04);
 // Round pear/body and big baby head, short feet.
 ball(rig,m.body,0,.69,0,.65,.66,.53);
 ball(rig,m.face,0,.65,.38,.47,.49,.23);
 ball(head,m.body,0,.34,0,.78,.70,.66);
 // Broad soft facial mask, with no abrupt edges or scary beak.
 ball(head,m.face,0,.28,.435,.68,.405,.218);
 const cheeks=[];for(let side of [-1,1]) cheeks.push(ball(head,m.blush,side*.49,.12,.57,.13,.075,.043));
 const eyes=[],lids=[],brows=[],expressions=[];
 for(let side of [-1,1]){
  const eye=group(head,side*.28,.40,.64);eye.rotation.y=side*.12;
  // oversized luminous, layered eyes
  ball(eye,m.white,0,0,0,.235,.27,.105);
  ball(eye,m.iris,-side*.012,-.005,.088,.164,.193,.061,irisSphere);
  ball(eye,m.black,-side*.012,-.004,.137,.111,.148,.036,irisSphere);
  ball(eye,m.glint,-.058,.078,.165,.057,.06,.015,irisSphere);
  ball(eye,m.glint,.052,-.063,.159,.023,.025,.011,irisSphere);
  eyes.push(eye);
  const lid=group(head,side*.28,.39,.735);lid.rotation.y=side*.12;
  curve(lid,[[-.20,.025,0],[-.10,-.033,.022],[0,-.055,.028],[.10,-.033,.022],[.20,.025,0]],m.black,.025);lid.visible=false;lids.push(lid);
  const brow=group(head,side*.28,.72,.55);curve(brow,[[-.145,0,0],[0,.048,.035],[.145,0,0]],m.crest,.035);brows.push(brow);
 }
 // Small smiling beak, opened for surprise and celebration.
 const mouth=group(head,0,.075,.685);
 ball(mouth,m.mouth,0,-.027,.015,.135,.09,.062);
 const jaw=group(mouth,0,-.026,0);ball(jaw,m.lower,0,-.027,.02,.145,.062,.108);
 ball(mouth,m.beak,0,.035,.04,.175,.09,.15);
 // Crest: short fan of rounded violet plumes, leaning back.
 const crest=group(head,0,.91,-.17);
 for(let [x,y,z,sx,sy,sz,rot] of [[-.20,.05,-.02,.15,.25,.13,.48],[0,.12,.01,.16,.33,.15,.05],[.20,.05,-.02,.15,.25,.13,-.48]]){
  const f=ball(crest,m.crest,x,y,z,sx,sy,sz);f.rotation.z=rot;f.rotation.x=-.18;
 }
 // Cuddly wings, little plush toes, and a tiny fantasy cape.
 const wings=[],feet=[];
 for(let side of [-1,1]){
  const wing=group(rig,side*.54,.90,.01);
  ball(wing,m.wing,side*.11,-.16,0,.25,.42,.24).rotation.z=side*.18;
  ball(wing,m.body,side*.13,-.09,.13,.20,.22,.09);
  ball(wing,m.crest,side*.12,-.36,-.01,.17,.14,.17);
  wings.push(wing);
  const foot=group(rig,side*.29,.18,.16);
  ball(foot,m.beak,0,-.045,.08,.24,.15,.30);
  for(let j=-1;j<=1;j++)ball(foot,m.beak,j*.113,-.056,.25,.081,.088,.115);
  feet.push(foot);
 }
 const tail=group(rig,0,.57,-.44);for(let i=-1;i<=1;i++){let f=ball(tail,m.crest,i*.13,0,-.08,.13,.31,.14);f.rotation.x=-.75;f.rotation.z=i*.34}
 const cape=group(rig,0,.94,-.36);ball(cape,m.cape,0,-.15,-.05,.52,.52,.13);
 // Rounded chest brooch, slim gold collar and tiny shoulder-stones.
 const collar=ball(rig,m.cape,0,1.08,.36,.37,.11,.18);
 const brooch=group(rig,0,1.05,.565);ball(brooch,m.gold,0,0,0,.15,.15,.065);ball(brooch,m.gem,0,0,.049,.105,.105,.05);
 const shield=group(model,0,1.06,0);let bubble=new T.Mesh(new T.SphereGeometry(1.0,32,24),new T.MeshPhysicalMaterial({color:0x9ae9ff,roughness:.15,metalness:.05,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,emissive:0x429cff,emissiveIntensity:.4}));bubble.scale.set(1.02,1.36,1.02);shield.add(bubble);const shell=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xa9edff,transparent:true,opacity:.65}));shell.rotation.x=Math.PI/2;shell.scale.set(1.05,1.05,.3);shield.add(shell);shield.visible=false;
 const starOrbit=group(model,0,2.53,.12);let stars=[];for(let i=0;i<3;i++){let star=new T.Mesh(starGeo,starMat);star.scale.setScalar(.11);starOrbit.add(star);stars.push(star)}starOrbit.visible=false;
 model.scale.setScalar(.92);
 return {model,rig,head,eyes,lids,brows,jaw,wings,feet,crest,tail,cape,shield,cheeks,palette,starOrbit,stars};
}
// Every action starts from neutral so multiple quick turns never leave a distorted pose.
export function posePapi(p,t,offset=0,mode='idle',progress=0){
 const u=Math.max(0,Math.min(1,progress));let beat=t*3+offset,blink=((t+offset*1.3)%3.8)<.11;
 p.rig.scale.set(1,1+.018*Math.sin(beat),1);p.rig.position.set(0,.018*Math.sin(beat),0);p.rig.rotation.set(0,0,0);
 p.head.rotation.set(.018*Math.sin(beat),.045*Math.sin(t*1.7+offset),.035*Math.sin(t*2+offset));
 p.crest.rotation.z=.045*Math.sin(beat);p.tail.rotation.y=.09*Math.sin(beat);
 p.jaw.position.y=-.026;p.jaw.rotation.x=0;p.shield.visible=false;p.shield.scale.setScalar(1);p.starOrbit.visible=false;
 p.wings.forEach((w,i)=>{w.rotation.set(0,0,(i===0?-1:1)*(.065+.045*Math.sin(beat)))});
 p.feet.forEach(f=>f.rotation.x=0);
 p.brows.forEach(b=>{b.position.y=.72;b.rotation.z=0});
 let squeezed=blink;
 if(mode==='hit'){
  // anticipation -> impact squash -> gentle backwards hop -> springy recovery
  let recoil=Math.sin(Math.PI*u)*Math.exp(-.7*u),squash=Math.max(0,1-u*4);
  p.rig.scale.set(1+.13*squash,1-.16*squash,1+.1*squash);
  p.rig.position.y=.15*Math.sin(Math.PI*u);
  p.rig.rotation.x=-.13*recoil;p.head.rotation.x=-.13*recoil;p.head.rotation.z=.095*recoil;
  p.jaw.position.y=-.026-.045*recoil;
  p.wings.forEach((w,i)=>w.rotation.z=(i===0?-1:1)*(.13+.85*recoil));
  p.brows.forEach((b,i)=>{b.position.y=.72+.06*recoil;b.rotation.z=(i===0?1:-1)*.23*recoil});
  squeezed=u<.48;
  p.starOrbit.visible=true;p.stars.forEach((star,i)=>{let a=u*4+i*Math.PI*2/3;star.position.set(Math.cos(a)*.70,.06+Math.sin(a*2)*.11,Math.sin(a)*.33);star.rotation.z=-a;star.scale.setScalar(.095+.035*Math.sin(Math.PI*u));});

 }else if(mode==='attack'){
  let lift=Math.sin(Math.PI*u);
  p.rig.scale.set(1-.045*lift,1+.08*lift,1-.045*lift);p.head.rotation.x=.10*lift;
  p.wings.forEach((w,i)=>w.rotation.z=(i===0?-1:1)*(.1+.8*lift));
  p.jaw.position.y=-.026-.035*lift;p.crest.rotation.z=.12*lift;
 }else if(mode==='guard'){
  p.shield.visible=true;p.shield.scale.setScalar(.88+.15*Math.sin(Math.PI*u));p.head.rotation.x=.08;
  p.wings.forEach((w,i)=>w.rotation.z=(i===0?-1:1)*.5);squeezed=u<.4;
 }else if(mode==='happy'){
  let hop=Math.sin(Math.PI*u);p.rig.position.y=.12*hop; p.head.rotation.z=.13*hop;
  p.wings.forEach((w,i)=>w.rotation.z=(i===0?-1:1)*(.1+.85*hop));p.jaw.position.y=-.07;squeezed=u>.22&&u<.68;
 }
 p.eyes.forEach((e,i)=>{e.visible=!squeezed;p.lids[i].visible=squeezed});
}
