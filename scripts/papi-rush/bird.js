import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const pi=Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,f)=>a+(b-a)*f
const geoCache=new Map(),mc=new Map()
export function cache(key,make){if(!geoCache.has(key))geoCache.set(key,make());return geoCache.get(key)}
export function mat(c,s=15){
 if(c?.isMaterial)return c
 let key=c+'_'+s
 if(!mc.has(key))mc.set(key,s<0?new T.MeshBasicMaterial({color:c}):new T.MeshPhongMaterial({color:c,shininess:s,specular:s>30?0x555577:0x151d31}))
 return mc.get(key)
}
export function add(o,p,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
export function group(p,x,y,z){return add(new T.Group(),p,x,y,z)}
export function obj(p,geo,c,x,y,z,a=1,b=1,d=1){let m=add(new T.Mesh(geo,mat(c)),p,x,y,z);m.scale.set(a,b,d);return m}
export function ball(p,c,x,y,z,a,b=a,d=a,k=22){return obj(p,cache('ball'+k,()=>new T.SphereGeometry(1,k,Math.floor(.7*k))),c,x,y,z,a,b,d)}
export function box(p,c,x,y,z,a,b,d,r=0){return r?obj(p,cache([a,b,d,r].join(':'),()=>new RoundedBoxGeometry(a,b,d,2,r)),c,x,y,z):obj(p,cache('box',()=>new T.BoxGeometry),c,x,y,z,a,b,d)}
export function rod(p,c,x,y,z,top,bottom,h,k=16){return obj(p,cache('r'+top+','+bottom+','+k,()=>new T.CylinderGeometry(top,bottom,1,k)),c,x,y,z,1,h,1)}
export function ring(p,c,x,y,z,r,t){return obj(p,cache('o'+r+'/'+t,()=>new T.TorusGeometry(r,t,10,38)),c,x,y,z)}
export function line(p,c,pts,r){return obj(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(k=>V(...k))),Math.max(8,pts.length*3),r,8),c,0,0,0)}
export function surface(w,h,fn){let cn=document.createElement('canvas');cn.width=w;cn.height=h;let ctx=cn.getContext('2d');fn(ctx,w,h);let tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
export function shade(p,a,b,x=0,y=.018,z=0,opacity=.52){
 let t=cache('s',()=>surface(96,96,c=>{let gr=c.createRadialGradient(48,48,0,48,48,48);gr.addColorStop(0,'rgba(13,31,84,1)');gr.addColorStop(.52,'rgba(37,68,143,.65)');gr.addColorStop(1,'rgba(59,92,154,0)');c.fillStyle=gr;c.fillRect(0,0,96,96)}))
 let m=obj(p,cache('plane',()=>new T.PlaneGeometry),cache('s'+opacity,()=>new T.MeshBasicMaterial({map:t,transparent:true,opacity,depthWrite:false})),x,y,z,a,b);m.rotation.x=-pi/2;return m
}
export function lights(p){
 let ambient=add(new T.HemisphereLight(0xfff6f0,0xc0d0ff,1.87),p)
 let sun=add(new T.DirectionalLight(0xffeed2,2.37),p,-8,5,4)
 let edge=add(new T.DirectionalLight(0xfff9f2,3.3),p,6,4,-4)
 return {ambient,sun,edge}
}
const ink=0x111d42,orange=0xff8111,berry=0xee2037,mint=0x88f5d9,sea=0x03c8ba,purp=0x7537e9,yellow=0xffb614
function lens(p){
 const shape=new T.Shape()
 shape.moveTo(-.48,.05);shape.bezierCurveTo(-.48,.2,.48,.2,.48,.05)
 shape.bezierCurveTo(.47,-.10,.41,-.19,.23,-.17);shape.bezierCurveTo(.10,-.16,.09,-.06,0,-.055)
 shape.bezierCurveTo(-.09,-.06,-.10,-.16,-.23,-.17);shape.bezierCurveTo(-.41,-.19,-.47,-.10,-.48,.05)
 let geo=new T.ExtrudeGeometry(shape,{steps:1,depth:.04,bevelThickness:.018,bevelSize:.018,bevelSegments:3,curveSegments:12})
 const a=geo.attributes.position
 for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)-.67*a.getX(i)**2)
 geo.computeVertexNormals()
 obj(p,geo,mat(orange,50),0,0,0,1.06,1.21,1)
 obj(p,geo,mat(ink,40),0,0,.026,.96,.94,1.04)
 let tex=surface(256,128,c=>{
 const g=c.createLinearGradient(0,0,0,105);g.addColorStop(0,'#68faff');g.addColorStop(.34,'#0d99ff');g.addColorStop(.59,'#1751ba');g.addColorStop(1,'#411569');c.fillStyle=g;c.fillRect(0,0,256,128);c.fillStyle='#ffffff88';c.transform(1,0,-.66,1,0,0);c.fillRect(94,0,17,128);c.fillRect(120,0,5,128);c.fillRect(234,0,9,128)
 })
 tex.offset.set(.5,.5);tex.repeat.set(1,2.9)
 obj(p,geo,new T.MeshPhongMaterial({map:tex,shininess:65,specular:0x6688aa}),0,0,.052,.889,.82,1)
}
export function papi(p){
 const root=group(p),hips=group(root,0,.17,0),body=group(hips,0,0,0),head=group(body,0,1.13,0)
 const scarf=mat(0xe92235,17).clone(),skis=mat(0xf31935,38).clone(),boots=mat(orange,45),eyes=[],wings=[],feet=[],crest=[],brows=[]
 ball(body,sea,0,.57,0,.55,.54,.486,36)
 ball(body,mint,0,.51,.205,.448,.406,.32,30)
 ball(head,sea,0,0,0,.635,.618,.58,40)
 ball(head,0x73edcf,0,-.056,.229,.568,.44,.4,36)
 const strap=rod(head,0x18294b,0,.111,0,.627,.647,.161,48);strap.scale.z=.934
 for(let s of [-1,1]){
  let tail=ball(body,s>0?0x6541df:0x048baf,.13*s,.302,-.461,.126,.119,.331);tail.rotation.x=-.24;tail.rotation.y=-s*.22
  const e=group(head,s*.231,-.055,.565);eyes.push(e);e.rotation.y=.34*s
  ball(e,0xfffefd,0,0,0,.196,.225,.095)
  ball(e,0x182048,-s*.026,-.02,.061,.132,.161,.069)
  ball(e,0x080f29,-s*.027,-.008,.085,.118,.134,.056)
  ball(e,mat(0xffffff,-1),-.057*s,.056,.139,.039)
  ball(e,0xe2faff,.012*s,-.068,.14,.015)
  let brow=ball(head,0x3e2185,s*.226,.156,.574,.124,.032,.038);brow.rotation.y=.44*s;brow.rotation.z=-.16*s;brows.push(brow)
  let cheek=ball(head,0xff9478,s*.41,-.225,.435,.078,.036,.031);cheek.rotation.y=s*.69
  
  
  let wing=group(body,.454*s,.742,0);wings.push(wing)
  ball(wing,0x009fae,s*.054,-.16,-.016,.17,.328,.248)
  for(let j=0;j<4;j++){
   let f=ball(wing,[0x7443ed,0x434dda,0x1564c9,0x078cbd][j],s*.07,-.48+j*.05,-.174+j*.093,.096,.295-.019*j,.089,16)
   f.rotation.x=.38-j*.158
   ball(wing,0x03b6bb,s*.147,-.26+j*.011,-.138+j*.088,.08,.169,.087,16).rotation.x=.25-j*.13
  }
  const ski=group(root,s*.284,0,0);feet.push(ski)
  box(ski,ink,0,.043,-.195,.208,.061,2.15,.028)
  box(ski,skis,0,.077,-.195,.21,.049,2.18,.022)
  box(ski,0xffc559,0,.103,-1.02,.21,.009,.068)
  box(ski,0xffffec,0,.105,-1.132,.21,.009,.058)
  box(ski,skis,0,.132,.982,.21,.067,.254,.031).rotation.x=-.43
  ball(ski,skis,0,.206,1.117,.105,.034,.126).rotation.x=-.52
  box(ski,ink,0,.137,.05,.23,.11,.494,.044)
  box(ski,boots,0,.232,.065,.235,.193,.435,.077)
  box(ski,boots,0,.323,-.01,.235,.21,.26,.06)
  box(ski,ink,0,.344,-.01,.245,.048,.272,.015)
  box(ski,0xc1e6ff,s*.127,.344,-.022,.019,.059,.069,.009)
 }
 for(let i=-1;i<=1;i++){
  let k=group(head,i*.115,.509,-.022);crest.push(k)
  let f=ball(k,i==0?0x863eef:0x6235de,0,.219,0,.115,i==0?.383:.29,.081);f.rotation.x=-.13
 }
 const beakGroup=group(head)
 // Beak with a rounded upper hook, mouth and lower jaw
 ball(beakGroup,0x681c36,0,-.258,.682,.149,.118,.131)
 let beak=ball(beakGroup,mat(0xffac19,29),0,-.184,.671,.176,.097,.166)
 beak.rotation.x=.098
 ball(beakGroup,0xff7e08,0,-.324,.689,.13,.066,.12).rotation.x=-.29
 ball(beakGroup,0xff6877,0,-.288,.789,.077,.029,.031)
 const helmet=group(head,0,.24,0)
 let cap=obj(helmet,cache('helmet',()=>new T.SphereGeometry(1,28,18,0,Math.PI*2,0,Math.PI*.61)),mat(0xe78019,56),0,.17,0,.69,.49,.63);
 let brim=rod(helmet,mat(0xf3a227,43),0,.06,.04,.70,.67,.105,32);brim.scale.z=.93;
 let stripe=ring(helmet,mat(0xffbd49,40),0,.27,0,.52,.033);stripe.rotation.x=pi/2;stripe.scale.z=.8;
 let lamp=group(helmet,0,.22,.644);rod(lamp,0x45362e,0,0,0,.2,.2,.22).rotation.x=pi/2;
 ball(lamp,mat(0xffeea6,-1),0,0,.127,.159,.159,.062);
 feet.forEach(f=>f.visible=false);
 for(let i=0;i<2;i++){let m=ring(body,scarf,0,.808+i*.087,0,.526+.022*i,.096);m.rotation.x=pi*.5+.079;m.scale.y=.954}
 ball(body,scarf,.19,.819,-.539,.143,.128,.141)
 const cloth=[]
 for(let j=0;j<2;j++){
  let g=new T.PlaneGeometry(1,1,20,4),m=new T.MeshPhongMaterial({color:scarf.color,side:T.DoubleSide,shininess:6})
  let a=obj(body,g,m,.16,.85,-.549);cloth.push(a)
 }
 function outfit(col){skis.color.set(col[0]);scarf.color.set(col[1]);cloth.forEach(m=>m.material.color.copy(scarf.color))}
 function animate(t,{lean=0,fast=0,jump=0,glide=0,tuck=0,emotion='ski',hurt=0}={}){
  let wave=emotion==='wave',happy=emotion==='win',sad=emotion==='fail',q=emotion==='quiz',beat=Math.sin(t*4.2),up=Math.min(1,jump)
  hips.rotation.z=-lean*.37+Math.sin(t*28)*hurt*.21
  body.rotation.x=.09*fast+.37*tuck+.09*up+(sad?.29:0)
  body.position.y=(.019+.012*fast)*beat-.124*tuck-.1*hurt+(happy?.09*(1+Math.sin(t*9)):0)
  head.rotation.set(.04*beat+(q?-.22:0)-.07*fast,(wave?.16:0)+lean*.18+.076*Math.sin(2.4*t),lean*.113+(wave||q?.082*beat:happy?.09*Math.sin(t*8):0))
  for(let i=0;i<2;i++){
   let s=i*2-1
   wings[i].rotation.z=s*(.17+Math.abs(lean)*.48-s*lean*.22+.052*beat+Math.max(up*.83,glide*(1.34+.167*Math.sin(t*9)))+(happy?1.97+.36*Math.sin(t*9):wave&&i===0?1.85+.42*Math.sin(t*7):q?.4:0))
   wings[i].rotation.x=.085+.32*fast+.12*beat+.41*tuck
   feet[i].rotation.y=s*.048*up+lean*.044
   feet[i].rotation.x=-up*.117-.04*s*lean
   eyes[i].scale.y=clamp((Math.abs((t+.26)%3.4-1.7)-.018)*15,.065,1)
   brows[i].rotation.z=(sad?.48:fast>.7?.36:-.14)*s
  }
  crest.forEach((a,i)=>{a.rotation.z=(1-i)*.55+lean*.08;a.rotation.x=-.13-.11*fast+.063*Math.sin(t*9+i)})
  cloth.forEach((m,j)=>{
   const a=m.geometry.attributes.position
   for(let k=0;k<a.count;k++){
    let u=(k%21)/20,v=(Math.floor(k/21)-2)/4
    let w=(.233-.035*j)*(1-.14*u),pulse=Math.sin(t*(6+fast*8)-u*6+j)*u
    a.setXYZ(k,u*(.54+j*.085+lean*.38)+v*w*.29+.09*pulse, v*w+(.108+j*.025)*pulse-u*(.43-.64*fast+j*.12)+Math.sin(u*4)*.06,-u*(.46+.68*fast-.12*j)+v*w*.33)
   }
   a.needsUpdate=true;m.geometry.computeVertexNormals();m.frustumCulled=false
  })
 }
 let shaderMaterials=new Set()
 root.traverse(m=>{if(m.isMesh&&m.material.isMeshPhongMaterial)shaderMaterials.add(m.material)})
 for(let m of shaderMaterials){
  m.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
   float rim = pow(1. - clamp(dot(normalize(vViewPosition), normal),0.,1.), 2.4);
   outgoingLight += (vec3(.12,.26,.4) + vec3(.69,.37,.14)*max(0.,normal.y))*rim*clamp(normal.y*.7+.58,0.,1.);
   #include <opaque_fragment>`)
  }
 }
 helmet.visible=false;strap.visible=false;return {root,animate,outfit,head,body,wings,hips,crest,beakGroup}
}
export function star(p,c,r=.4){
 let shape=new T.Shape()
 for(let j=0;j<10;j++){let a=pi*.2*j,s=r*(j%2?.53:1);shape[j?'lineTo':'moveTo'](Math.sin(a)*s,Math.cos(a)*s)}
 shape.closePath()
 return obj(p,cache('star'+r,()=>new T.ExtrudeGeometry(shape,{depth:.028,bevelThickness:.019,bevelSize:.016,bevelSegments:2})),c,0,0,0)
}
export function choice(p,name){
 let a=group(p),gold=mat(yellow,45),red=mat(berry,24),w=0xfff8eb
 switch(name){
 case 'key':
  ring(a,gold,0,.32,0,.258,.091)
  box(a,gold,0,-.275,0,.134,.74,.14,.044)
  for(let i=0;i<2;i++)box(a,gold,.1,-.534+.178*i,0,.32-.06*i,.105,.136,.03)
  a.rotation.z=-.59;break
 case 'mitten':
  ball(a,red,0,.092,0,.4,.497,.225)
  box(a,red,0,-.163,0,.705,.49,.38,.148)
  ball(a,red,-.39,0,0,.156,.321,.16).rotation.z=.55
  box(a,w,0,-.408,0,.768,.238,.48,.097)
  for(let j=0;j<3;j++)box(a,w,0,.074,.224,.043,.44,.021,.01).rotation.z=j*1.047
  a.rotation.z=.2;break
 case 'mug':
  rod(a,0x009ea9,0,0,0,.43,.383,.844,32)
  ring(a,0x008fa9,.414,0,0,.253,.077)
  ring(a,w,0,.43,0,.405,.035).rotation.x=pi/2
  rod(a,0x784128,0,.43,0,.381,.38,.023,36)
  star(a,w,.213).position.z=.404;a.rotation.x=.23;break
 case 'snowman':
  ball(a,w,0,-.231,0,.422)
  ball(a,w,0,.287,0,.319)
  ring(a,red,0,.071,0,.28,.066).rotation.x=pi/2
  for(let s of [-1,1])ball(a,ink,s*.106,.335,.284,.046)
  rod(a,orange,0,.254,.385,0,.078,.247).rotation.x=pi*.44
  rod(a,ink,0,.625,0,.206,.22,.223);rod(a,ink,0,.525,0,.321,.324,.048);break
 case 'gift':
  box(a,red,0,-.085,0,.906,.81,.824,.042);box(a,red,0,.24,0,1,.22,.916,.056)
  box(a,gold,0,-.06,0,.175,.871,.94,.024);box(a,gold,0,-.06,0,1.01,.864,.19,.026)
  for(let i of [-1,1])ring(a,gold,.13*i,.477,0,.139,.049);a.rotation.set(.18,.28,-.1);break
 case 'tree':
  rod(a,0x985223,0,-.47,0,.106,.132,.34)
  for(let i=0;i<3;i++)rod(a,i%2?0x009b78:0x048b67,0,-.098+.224*i,0,0,.534-.09*i,.678)
  star(a,gold,.113).position.y=.661;break
 case 'bell':
  ring(a,0xf33944,0,.48,0,.146,.045);ball(a,gold,0,.103,0,.375,.385,.379)
  rod(a,gold,0,-.109,0,.367,.455,.425,36);ring(a,gold,0,-.329,0,.456,.063).rotation.x=pi/2;ball(a,orange,0,-.417,0,.144);a.rotation.z=-.26;break
 case 'carrot':
  for(let i=-1;i<=1;i++)ball(a,0x27aa49,i*.126,.465,0,.092,.268,.094).rotation.z=-.47*i
  rod(a,orange,0,-.17,0,.305,.039,.92,24);ball(a,orange,0,.296,0,.302,.116,.3);a.rotation.z=-.62;break
 case 'star':star(a,gold,.632);break
 case 'hat':
  ball(a,0x5d36db,0,-.035,0,.484,.495,.425)
  rod(a,w,0,-.265,0,.51,.511,.222,40);ball(a,w,0,.481,0,.186);a.rotation.z=.18;break
 }
 return a
}

