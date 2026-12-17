import {token} from './spectacle.js'
import * as T from 'three'
import {pi,V,clamp,mix,cache,add,obj,group,mat,ball,box,rod,ring,shade,star,surface} from './art.js'
import {random,pickups,rollerX} from '../../supabase/functions/papi-zirve/engine.js'
export {random,layout,worlds} from '../../supabase/functions/papi-zirve/engine.js'
const white=0xf8fcff,blue=0x154777,wood=0x9c5227,flagRed=0xfb2038,ice=0x69deff
function drift(k){
 return cache('fir'+k,()=>{
 let g=new T.CylinderGeometry(.034,1,1,14,2,true),pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
 let x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),f=Math.cos(Math.atan2(z,x)*7+k*.3)
 let a=1+f*.08+(y>-.45?.15:0)
 pos.setXYZ(i,x*a,y+f*(.5-y)*.092,z*a)
 }
 g.computeVertexNormals();return g})
}
function tree(p,x,y,z,size=1,variant=0){
 let t=group(p,x,y,z);t.scale.setScalar(size)
 rod(t,0x7d4936,0,.67,0,.095,.178,1.44,7)
 for(let j=0;j<4;j++){
 let s=1.18-j*.193,b=.987+j*.644
 let a=obj(t,drift(j),j%2?0x047069:0x085057,0,b,0,s,1.49-j*.078,s)
 a.rotation.y=j*.52
 let q=obj(t,drift(j),j%2?0xeaf8ff:0xfdfaff,0,b+.16,0,s*.96,1.29-j*.065,s*.96);q.rotation.y=a.rotation.y
 }
 if(variant){for(let j=0;j<3;j++)for(let i=0;i<5;i++){
 let a=i*1.257+j*.38,s=1-.193*j
 ball(t,white,.72*s*Math.sin(a),.64+.64*j,.72*s*Math.cos(a),.47*s,.21*s,.42*s,7)
 }}
 return t
}
function rock(p,x,y,z,s){
 let g=group(p,x,y,z);g.scale.setScalar(s)
 const geom=cache('rock',()=>new T.DodecahedronGeometry(1,0))
 let a=obj(g,geom,0x52627e,0,.374,0,1.03,.94,.88);a.rotation.set(.06,.46,.11)
 let b=obj(g,geom,white,0,.89,0,1.026,.516,.93);b.rotation.copy(a.rotation)
 ball(g,0xeaf4ff,-.15,.13,.07,1.22,.28,1.13,9)
 return g
}
function log(p,x,y,z){
 let a=group(p,x,y,z)
 rod(a,0x80442d,0,.48,0,.419,.484,3.82,11).rotation.z=pi/2
 for(let s of [-1,1]){
 rod(a,0xe7a264,s*1.917,.48,0,.367,.367,.03).rotation.z=pi/2
 rod(a,0x99583a,s*1.936,.48,0,.166,.166,.03).rotation.z=pi/2
 rod(a,wood,s*.99,.811,0,.111,.17,.75,7).rotation.z=-s*.62
 }
 ball(a,white,0,.883,0,1.81,.14,.36,12)
 a.rotation.y=-.08;return a
}
function chalet(p,x,y,z,s,r){
 let a=group(p,x,y,z);a.rotation.y=r;a.scale.setScalar(s)
 box(a,0x995030,0,1.51,0,5,3.68,4.52)
 box(a,0x553434,0,1.67,0,5.21,.15,4.75)
 box(a,0xca7433,0,3.45,0,2.2,2.2,4.5).rotation.z=pi/4
 for(let sign of [-1,1]){
 let k=box(a,0x692c29,sign*1.5,3.95,0,3.76,.28,5.48);k.rotation.z=-sign*.562
 let top=box(a,white,sign*1.54,4.22,0,3.793,.361,5.49);top.rotation.z=k.rotation.z
 for(let j of [1,2.61]){
 for(let u of [0,1]){
 let windows=group(a,u?sign*2.511:sign*1.47,j,u?1:2.274);windows.rotation.y=u?sign*pi/2:0
 box(windows,0x5b3029,0,0,0,1.08,1.19,.114)
 box(windows,0xffd356,0,0,.069,.896,.97,.055)
 box(windows,wood,0,0,.11,.068,1.05,.044);box(windows,wood,0,0,.11,.916,.064,.044)
 box(windows,white,0,-.544,.106,1.17,.087,.23)
 }}
 }
 box(a,wood,1.364,4.62,-.79,.584,1.93,.585);box(a,white,1.364,5.57,-.79,.74,.24,.74)
 box(a,0x602d28,0,.8,2.315,1.04,1.98,.15)
 box(a,0xffcc72,0,1.246,2.415,.59,.56,.108)
 return a
}
function iceArch(p,x,y,z,s=1){
 let a=group(p,x,y,z);a.scale.setScalar(s)
 for(let i=0;i<11;i++){
 let t=i*pi/10,g=group(a,6.72*Math.cos(t),7.85*Math.sin(t),0)
 g.rotation.z=t+pi/2;g.rotation.x=.21*Math.sin(7*i)
 rod(g,i%2?0x48c5ee:ice,0,0,0,1.36,1.6,3.58,6).rotation.z=pi/2
 rod(g,0xbefaff,0,.171,.941,.32,.47,3.21,5).rotation.z=pi/2
 if(i>1&&i<9)rod(g,0x83dbff,0,.584,0,.539,.018,2.525,5)
 }
 return a
}
function racingGate(p,d,color){
 let a=group(p,0,0,0)
 for(let k of [-1,1]){
 box(a,color,k*5.83,2.71,0,.55,5.586,.61)
 box(a,white,k*5.83,2.184,0,.58,.256,.65)
 box(a,white,k*5.83,2.587,0,.58,.17,.65)
 }
 box(a,color,0,5.535,0,12.25,1.073,.616)
 box(a,white,0,6.116,0,12.42,.17,.705)
 for(let j=0;j<2;j++)for(let i=0;i<28;i++)box(a,(i+j)%2?white:0x15244b,(i-13.5)*.421,5.337+j*.421,.337,.422,.425,.043)
 return a
}
function pane(p,x,y,z,n,i){
 let m=cache('face'+n,()=>{
 let tex=surface(160,160,c=>{let g=c.createLinearGradient(0,0,0,160);g.addColorStop(0,'#ffcb1c');g.addColorStop(1,'#ff7400');c.fillStyle=g;c.fillRect(0,0,160,160);c.lineWidth=5;c.strokeStyle='#fffca1';c.strokeRect(3,3,154,154);c.fillStyle='#fff';c.textAlign='center';c.font='bold 141px sans-serif';c.shadowColor='#e66900';c.shadowOffsetY=4;c.fillText(n,80,131)})
 return new T.MeshBasicMaterial({map:tex})
 })
 let q=obj(p,cache('pane',()=>new T.PlaneGeometry(1,1)),m,x,y,z,1.067,1.067);q.rotation.y=i*pi/2
}
function cube(p){
 let a=group(p)
 box(a,mat(0xffdf4e,-1),0,0,0,1.19,1.19,1.19,.101)
 for(let i=0;i<4;i++)pane(a,.599*Math.sin(i*pi/2),0,.599*Math.cos(i*pi/2),'?',i)
 return a
}
export function halo(p,color,r=2){
 let g=cache('glowt',()=>surface(96,96,c=>{let a=c.createRadialGradient(48,48,0,48,48,48);a.addColorStop(0,'#fff');a.addColorStop(.42,'#ffffff66');a.addColorStop(1,'#ffffff00');c.fillStyle=a;c.fillRect(0,0,96,96)}))
 let s=add(new T.Sprite(cache('glowm'+color,()=>new T.SpriteMaterial({color,map:g,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))),p)
 s.scale.set(r,r,r);return s
}
function money(p){
 let a=group(p);let k=rod(a,mat(0xff990a,56),0,0,0,.389,.389,.112,24);k.rotation.x=pi/2
 ring(a,mat(0xffe65d,-1),0,0,.059,.34,.047)
 star(a,mat(0xfff7af,-1),.242).position.z=.068
 return a
}
function barrier(p){
 for(let s of [-1,1])box(p,blue,s*2.17,1.41,0,.18,2.947,.24)
 box(p,flagRed,0,2.32,0,4.594,1,.264)
 for(let j=-3;j<=3;j++)box(p,white,j*.61,2.32,.142,.21,1.07,.035).rotation.z=-.36
}
function jumpPad(p){
 let a=group(p)
 box(a,0x1b9ae5,0,.431,2.38,3.37,.42,5.02).rotation.x=.246
 for(let s of [-1,1]){
 box(a,0x1461b9,s*1.62,.39,2.38,.21,.68,5.02).rotation.x=.246
 box(a,0xffcb30,s*1.62,.77,2.38,.206,.083,5.02).rotation.x=.246
 for(let j=0;j<3;j++){let o=group(a,s*.506,1.067-j*.293,1.05+j*1.146);o.rotation.x=.246;box(o,white,0,0,0,1.29,.05,.26).rotation.y=-s*.58}
 }
 return a
}
function slope(p,l,shadeMap){
 const verts=[],uv=[],col=[],ind=[],xs=[-45,-23,-13,-9,-7.4,-6.25,-5.99,-5.85,-5.33,-4.02,-1.61,0,1.61,4.02,5.33,5.85,5.99,6.25,7.4,9,13,23,45],K=xs.length
 let b=0,night=l.world===3
 for(let d=-25;d<l.len+164;d+=1.6){
 for(let j=0;j<K;j++){
 let x=xs[j],u=Math.abs(x),edge=u>6.1,lip=clamp((u-6.15)/.81)
 let y=l.h(d)+lip*(.32+.17*Math.sin(d*.43+x))+Math.max(0,u-8)*(.13+.22*Math.sin(d*.063+x*.13))
 verts.push(l.c(d)+x,y,-d);uv.push(x/7,d/7)
 let color=new T.Color(u>5.92&&u<6.1?0x6fb8e2:edge?0xcde7ff:(u<5.33?0xfcfdff:0xe3f0ff))
 if(l.world===1&&u<5.3)color.set(0x98e5ff)
 let f=.965+.025*Math.cos(d*.3+x*.4)+.012*Math.sin(d*.1+x*3)
 if(u>4&&Math.sin(d*.22+x*.323)>.39)f-=.074
 color.multiplyScalar(f);col.push(color.r,color.g,color.b)
 let k=b*K+j
 if(b>0&&j>0)ind.push(k-K-1,k-K,k,k-K-1,k,k-1)
 } b++
 }
 let g=new T.BufferGeometry()
 for(let [k,v,size] of [['position',verts,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,size))
 g.setIndex(ind);g.computeVertexNormals()
 let tex=cache('powder',()=>{
 let r=random(1988),t=surface(512,512,c=>{c.fillStyle='#fff';c.fillRect(0,0,512,512)
 for(let i=0;i<46000;i++){let val=Math.round(208+r()*45);c.fillStyle='rgba('+val+','+(val+10)+',255,.265)';c.fillRect(r()*512,r()*512,1+r()*1.8,1+r()*4)}
 for(let i=0;i<610;i++){c.fillStyle='rgba(132,167,206,'+r()*.1+')';c.fillRect(512*r(),512*r(),1.4,140*r())}
 });t.wrapS=t.wrapT=T.RepeatWrapping;return t})
 let groundMat=new T.MeshLambertMaterial({map:tex,vertexColors:true})
 groundMat.onBeforeCompile=sh=>{
  sh.uniforms.aoTex={value:shadeMap}
  sh.uniforms.lengthD={value:l.len+200}
  sh.fragmentShader='uniform sampler2D aoTex; uniform float lengthD;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float shadow=texture2D(aoTex,clamp(vec2(.5+vMapUv.x*7./44.,1.-(vMapUv.y*7.+25.)/lengthD),0.,1.)).r;
   diffuseColor.rgb*=mix(vec3(.25,.44,.73),vec3(1.),shadow);
  `)
 }
 obj(p,g,groundMat,0,0,0)
 g.userData.m=groundMat
 return g
}
// Collapse repeated pieces into instanced meshes by geometry and material.
function pack(source,p){
 source.updateMatrixWorld()
 const by=new Map()
 source.traverse(o=>{if(!o.isMesh)return;let sh=o.material.transparent
 let key=o.geometry.id+':'+(sh?o.material.id:0)
 if(!by.has(key))by.set(key,[]);by.get(key).push(o)})
 by.forEach(batch=>{
 let a=batch[0],sh=a.material.transparent
 let m=new T.InstancedMesh(a.geometry,sh?a.material:cache('inst',()=>new T.MeshLambertMaterial({color:0xffffff})),batch.length)
 batch.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);if(!sh)m.setColorAt(i,o.material.color)})
 m.computeBoundingSphere();p.add(m)
 })
 source.clear()
}
function gondola(p){
 let a=group(p)
 box(a,0xd91930,0,0,0,2.19,1.81,1.61,.261);box(a,0x163458,0,.168,0,2.231,.931,1.642,.14)
 for(let s of [-1,1]){
 box(a,0x208cc2,s*.508,.15,.828,.863,.73,.04,.015);box(a,0xdd1924,s*.92,.2,0,.088,1.353,1.69)
 }
 box(a,0x162e48,0,1.312,0,.14,.88,.14)
 box(a,0xeafaff,0,.883,0,2.308,.146,1.776,.071)
 return a
}
export function mountain(scene,l){
 let all=group(scene),detail=group(all),tmp=new T.Group(),r=random(l.n*6012),planes=[],painter
 let shadeMap=surface(384,4096,(q,w,h)=>{
  painter=q;q.fillStyle='white';q.fillRect(0,0,w,h);q.scale(w/44,h/(l.len+200));q.translate(22,25);q.fillStyle='#000'
 })
 shadeMap.colorSpace=T.NoColorSpace
 function drop(x,d,size,kind='tree'){
  let q=painter
  q.save();q.translate(x,d);q.scale(size,size);q.rotate(-.32)
  q.fillStyle='#000';q.globalAlpha=.23
  if(kind==='tree'){
   q.beginPath();q.moveTo(-.42,0);q.lineTo(.35,0)
   for(let j=0;j<3;j++){let y=1.29-j*.29;q.lineTo(.41+j*1.47,y*.5);q.lineTo(.78+j*1.47,y);q.lineTo(2.58+j*1.47,.318)}
   q.lineTo(6,0)
   for(let j=2;j>=0;j--){let y=1.29-j*.29;q.lineTo(2.58+j*1.47,-.318);q.lineTo(.78+j*1.47,-y);q.lineTo(.41+j*1.47,-y*.55)}
   q.fill()
  }
  q.globalAlpha=.34
  for(let j=0;j<3;j++){q.beginPath();q.ellipse(.62,0,(kind==='log'?2.64:1.47)-j*.245,(kind==='log'?.65:1.21)-j*.17,0,0,pi*2);q.fill()}
  q.restore()
 }
 let gen=slope(all,l,shadeMap)
 const pos=(o,d,x,y=0)=>{o.position.set(l.c(d)+x,l.h(d)+y,-d);return o}
 for(let start=-15;start<l.len+120;start+=82){
 let dst=group(detail)
 for(let d=start;d<start+81.99;d+=4.1){
  const n=Math.round((d+15)/4.1)
  for(let side of [-1,1]){
   let x=side*(7.52+r()*4.46),y=l.h(d),cx=l.c(d)
   if(r()>.26){
    let size=.73+r()*(l.world===1?.58:1.14)
    if(l.world===2&&r()<.67)rock(tmp,cx+x,y,-d,size*1.72)
    else tree(tmp,cx+x,y-.16,-d,size,n%2===0)
    drop(x,d,size)
   }else if(r()>.62)rock(tmp,cx+x,y,-d,1+r()*1.31)
   if(n%2===0)tree(tmp,cx+side*(14+r()*7),y,-d,1.42+r()*1.16)
   if(n%4===0){
    let a=group(tmp,cx+side*5.96,y,-d)
    rod(a,0x183963,0,1,0,.043,.048,2.37,7)
    rod(a,flagRed,0,1.991,0,.058,.058,.42,7)
    let penn=cache('penn',()=>{let b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute([0,2.166,0,.918,1.86,0,0,1.58,0],3));b.setIndex([0,2,1,1,2,0]);b.computeVertexNormals();return b})
    obj(a,penn,l.world===3?0xffd934:flagRed,0,0,0).rotation.y=side>0?0:pi
   }
   if(Math.sin(d/24+side)>.44||d<28||d>l.len-26){
    let x=side*6.38,u=pos(group(tmp),d,x)
    box(u,wood,0,.636,0,.19,1.51,.19)
    box(u,white,0,1.398,0,.241,.17,.24)
    let dx=l.c(d+4.1)-cx,dy=l.h(d+4.1)-y
    for(let k=0;k<3;k++){
     let bar=box(u,k===2?white:0xbb6d38,dx*.5,.352+.53*Math.min(1,k)+.094*(k===2)+dy*.5,-2.05,.15,k===2?.062:.154,Math.sqrt(4.1**2+dx**2+dy**2)+.08)
     bar.quaternion.setFromUnitVectors(V(0,0,1),V(dx,dy,-4.1).normalize())
    }
   }
   if(n%14===(side>0?10:3))chalet(tmp,cx+side*12.34,y+.17,-d,1.08+r()*.41,-side*.729)
   if(l.world===3&&n%2===0){
    box(tmp,blue,cx+side*6.74,y+1.714,-d,.1,3.6,.1)
    ball(tmp,0xffca42,cx+side*6.74,y+3.518,-d,.321,.47,.32,7)
    pos(halo(all,0xffc86b,3.9),d,side*6.74,3.55)
   }
  }
 }
 if(l.world===2||l.world===4||l.step===4||l.step===8)for(let k=0;k<(l.world===2?4:1);k++)pos(iceArch(tmp,0,0,0),start+60-k*14,0)
 pack(tmp,dst);planes.push({dst,start})
 }
 let dyn=[],cables=[]
 for(let d=38;d<l.len+22;d+=119){
  let a=pos(group(all),d,0,6.65)
  box(a,0x28344e,0,1.86,0,69,.059,.074).rotation.z=.076
  a.rotation.y=.23
  let cabin=gondola(a)
  cables.push({a,cabin,d})
 }
 for(let it of l.items){
  let {d,x,type}=it,a=pos(group(tmp),d,x)
  if(type==='tree')tree(a,0,-.06,0,1.16,1)
  if(type==='rock')rock(a,0,0,0,1)
  if(type==='log')log(a,0,0,0)
  if(type==='bar')barrier(a)
  if(type==='ramp')jumpPad(a)
  if(type==='check'||type==='end')racingGate(a,d,type==='end'?0xf2273b:0x0487cf)
  if(pickups.includes(type)||type==='roller'){
   let g=pos(group(all),d,x,.052)
   it.node=g;it.model=token(g,type);it.model.position.y=type==='roller'?.848:1.19
   let shadow=shade(g,1.95,1.65,0,.058,0,.57);shadow.rotation.x=-pi/2-.162
   if(type!=='roller'){
    let e=halo(g,['slush','slick'].includes(type)?0xb64bff:0x2be6ed,2.54);e.position.set(0,1.18,-.19)
   }
   dyn.push(it)
  }
  if(['coin','bonus'].includes(type)){
   let g=pos(group(all),d,x,(type==='coin'?.91+it.v:1.32))
   it.node=g;it.model=type==='coin'?money(g):cube(g)
   if(type==='bonus'){
    halo(g,0xffab13,3.3)
    let z=ring(g,mat(0xffb517,-1),0,-1.22,0,.83,.071);z.rotation.x=pi*.5
    ring(g,mat(0xfffc9e,-1),0,-1.19,0,.84,.031).rotation.x=pi*.5
   }
   dyn.push(it)
  }
  if(['tree','rock','log'].includes(type))drop(x,d,type==='tree'?1.08:.9,type)
  if(['tree','rock','log','bar','bonus','coin'].includes(type)){
   let k=type==='coin'?1.02:type==='log'?5:3.43
   shade(a,k,k*.75,0,.075,0,type==='coin'?.22:.46).rotation.x=-pi/2-.147
  }
 }
 pack(tmp,detail)
 let tunnel=group(all),sub=new T.Group()
 let td=l.items.find(it=>it.type==='bonus').d+8
 for(let i=0;i<10;i++){
  let d=td+3.48*i
  let arch=pos(iceArch(sub,0,0,0,1.203),d,0,-.37)
  arch.rotation.y=-Math.atan((l.c(d+2)-l.c(d-2))/4)
 }
 pack(sub,tunnel);tunnel.visible=false
 function draw(s,t,reverse=false){
  for(let {dst,start} of planes)dst.visible=start-123<s.d&&start+112>s.d
  for(let {a,cabin,d} of cables){a.visible=d-s.d<105&&d>s.d-10;cabin.position.x=9*Math.sin(t*.23+d);cabin.position.y=cabin.position.x*.076;cabin.rotation.z=.06*Math.sin(t*2)}
  for(let it of dyn){
   let dd=it.d-s.d,show=dd<66&&dd>-.96&&!it.used&&!reverse
   let k=it.node;k.visible=show;if(!show)continue
   let m=it.model
   if(it.type==='roller'){
    k.position.x=l.c(it.d)+rollerX(it,s.elapsed)
    m.rotation.z=-rollerX(it,s.elapsed)*1.11
    continue
   }
   if(pickups.includes(it.type)){
    m.position.y=1.17+.114*Math.sin(t*3.7+it.d*.1)
    m.rotation.x=-.103;m.rotation.y=.167*Math.sin(t*3.42+it.d)
    continue
   }
   m.rotation.y=it.type==='bonus'?t*1.6:Math.sin(t*3+it.d*.061)*1.05
   m.position.y=.111*Math.sin(t*3.7+it.d*.1)
   k.scale.setScalar(clamp((66-dd)/13,.01,1)*clamp((dd+1)/2.12,.01,1))
   if(it.type==='coin'&&s.mag>0&&dd<12){
    let u=clamp(1-dd/12);m.position.x=(l.c(s.d)+s.x-k.position.x)*u;m.position.y+=(s.y-it.v)*u
   }else m.position.x=0
  }
  tunnel.visible=!!s.tunnel&&s.d<s.tunnel+42
  
 }
 return {all,draw,dispose(){scene.remove(all);gen.userData.m.dispose();shadeMap.dispose();gen.dispose();all.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}}
}
