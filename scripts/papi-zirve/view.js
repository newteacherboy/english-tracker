import {pursuers} from './spectacle.js'
import * as T from 'three'
import {pi,V,clamp,mix,cache,add,obj,group,mat,ball,box,rod,ring,shade,star,surface,lights,papi,choice} from './art.js'
import {mountain,halo,random} from './course.js'
const $=id=>document.getElementById(id),sin=Math.sin,cos=Math.cos
const skyTones=['none','saturate(.82) hue-rotate(-10deg) brightness(1.06)','saturate(.92) brightness(.81)','hue-rotate(32deg) saturate(1.2) brightness(.45)','saturate(.62) brightness(.82)']
const colors=[0xe0eeff,0xb6e4ff,0x9ad8fa,0x303879,0xc5d5ec]
export function view(){
 const web=$('gl'),fx=$('fx'),ctx=fx.getContext('2d'),canvas=$('game')
 let renderer=new T.WebGLRenderer({canvas:web,antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.autoClear=false;renderer.setClearColor(0,0);renderer.sortObjects=true
 let scene=new T.Scene,cam=new T.PerspectiveCamera(65,.5,.09,175),overlay=new T.Scene,ortho=new T.OrthographicCamera(-3,3,6,-6,.01,55)
 let skilight=lights(scene),fill=lights(overlay),hero=papi(overlay),rig=hero.root,shadow=shade(scene,2.88,3.01,0,0,0,.65),support=group(overlay),effects=group(scene)
 const actors=pursuers(scene)
 let gshadow=shade(support,2.53,1.69,0,0,0,.51);gshadow.rotation.x=-1.218
 let bank=group(support);ball(bank,0xf8fdff,-.51,-.244,0,2.45,.276,1.08);ball(bank,0xedfaff,-1.01,-.178,-.31,1.67,.229,.86);let podium=group(support),quizArt=group(overlay),faces=[],gate=group(overlay)
 rod(podium,0x824731,0,-.225,0,1.4,1.43,.408,36)
 rod(podium,0xc57b41,0,-.129,0,1.44,1.449,.071,36)
 rod(podium,0xeaffff,0,-.044,0,1.454,1.433,.141,36)
 for(let i=0;i<20;i++)ball(podium,0xf5ffff,1.34*sin(i*.314),-.032,1.34*cos(i*.314),.247,.083,.241,10)
 let iceCirc=group(scene),aura=halo(iceCirc,0x38d9ff,3.24)
 let bubble=ball(iceCirc,new T.MeshPhongMaterial({color:0x70edff,transparent:true,opacity:.18,depthWrite:false,shininess:30}),0,0,0,1.48)
 ring(iceCirc,mat(0x99ffff,-1),0,0,0,1.45,.025)
 // Bonus gate, visible behind the selectable objects
 let door=[]
 for(let side of [-1,1]){
  let a=group(gate,side*2.33,0,0);door.push(a)
  for(let i=0;i<5;i++){
   let x=-side*(.23+.461*i)
   box(a,i%2?0x85402b:0x9f522f,x,-.42,0,.459,3.5+.1*i,.125,.032)
  }
  for(let y of [-1,.72])box(a,0x4d362c,-side*1.14,y,.077,2.26,.19,.112)
  box(a,0x59698a,0,0,0,.43,3.5,.537,.06);box(a,0xe6ffff,0,1.77,0,.452,.206,.593,.076)
 }
 let lock=group(gate,0,.752,.23)
 ring(lock,mat(0xffc537,45),0,.28,0,.23,.06)
 box(lock,0xffaf19,0,0,0,.697,.523,.183,.089)
 ball(lock,0x4a281e,0,.026,.102,.073)
 let dust=group(scene),snowballs=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85}),192)
 snowballs.frustumCulled=false;dust.add(snowballs)
 let part=[],helper=new T.Object3D()
 let trackGeo=new T.BufferGeometry(),ribbon=new Float32Array(96*4*3),indices=[]
 for(let i=0;i<95;i++)for(let k of [0,2]){let a=i*4+k;indices.push(a,a+1,a+4,a+4,a+1,a+5)}
 trackGeo.setAttribute('position',new T.BufferAttribute(ribbon,3));trackGeo.setIndex(indices)
 const marks=obj(scene,trackGeo,new T.MeshBasicMaterial({color:0x6ba0d6,transparent:true,opacity:.48,side:T.DoubleSide,depthWrite:false}),0,0,0);marks.frustumCulled=false
 let path=[]
 let slide=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshLambertMaterial({color:0xf1f7ff,flatShading:false}),96)
 slide.frustumCulled=false;scene.add(slide)
 let W=0,H=0,ar=.5,R=1,cap=1.75,curr=null,world=null,t=0,lastD=-10,snap=false,span=0,camturn=0,sky=$('sky'),qAge=0,qSelect=0
 const rng=random(3898)
 const snow=Array.from({length:190},()=>[rng(),rng(),.35+rng(),rng()*pi*2])
 let sparks=[]
 function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight;ar=W/H;R=Math.min(devicePixelRatio||1,cap,1050/W,1900/H)
 renderer.setPixelRatio(R);renderer.setSize(W,H,false)
 fx.width=Math.round(W*R);fx.height=Math.round(H*R);ctx.setTransform(R,0,0,R,0,0)
 cam.aspect=ar;cam.updateProjectionMatrix()
 span=6/ar;ortho.left=-3;ortho.right=3;ortho.top=span/2;ortho.bottom=-span/2;ortho.position.set(0,0,13);ortho.updateProjectionMatrix()
 }
 resize();new ResizeObserver(resize).observe(canvas)
 function level(l){
 if(curr!==l){
 if(world)world.dispose()
 curr=l;world=mountain(scene,l)
 scene.fog=new T.Fog(colors[l.world],35,l.world===4?70:109)
 skilight.ambient.color.set([0xfffaff,0xe7f6ff,0x9edfff,0x99aaff,0xc3dbff][l.world])
 skilight.sun.color.set([0xffebce,0xfff5e2,0xa2d5ff,0x79a5f7,0xfff2ed][l.world])
 skilight.sun.intensity=l.world===3?.92:1.85
 skilight.ambient.intensity=l.world===3?.89:1.48
 skilight.edge.intensity=l.world===3?1.4:1.89
 }
 sky.style.filter=skyTones[l.world]
 part=[];path=[];sparks=[];lastD=-20;camturn=0;snap=true
 }
 let models={}
 function quiz(q){
 quizArt.clear();faces=[];qAge=0;qSelect=0
 q.ids.forEach((name,j)=>{
 if(!models[name]){
 let a=group(quizArt),under=group(a,0,-.793,0)
 let m=choice(a,name)
 halo(a,0x80faff,1.87).position.z=-.62
 let circ=ring(under,mat(0x7cf7ff,-1),0,0,0,.648,.038);circ.rotation.x=pi/2
 rod(under,new T.MeshBasicMaterial({color:0x4ca5ff,transparent:true,opacity:.64}),0,0,0,.632,.632,.03,30)
 under.rotation.x=.36;models[name]={a,m,under}
 }
 let entry=models[name];quizArt.add(entry.a);faces.push(entry)
 })
 }
 function flash(what){
 let color=what==='hit'?'#fb2544':what==='protect'?'#44efff':'#ffde76'
 $('flash').animate([{boxShadow:'inset 0 0 18cqw 4cqw '+color,opacity:.91},{boxShadow:'inset 0 0 1cqw 1cqw '+color,opacity:0}],{duration:530})
 }
 function burst(what){
 let win=what==='win',good=what==='right'
 const palette=win?['#ff4664','#ffd544','#67fff7','#fff','#7d45ff','#41bfff']:what==='hit'?['#fff','#ff3544','#fac9c5']:['#fffce2','#ffce42','#fff293']
 const num=win?158:good?38:12
 for(let i=0;i<num;i++){
 let r=Math.random(),a=Math.random()*pi*2
 sparks.push({x:win?Math.random():good?.5:Math.random()>.5?.685:.315,y:win?-Math.random()*.8:good?.353:.658,vx:win?(Math.random()-.5)*.306:cos(a)*(.17+r*.49),vy:win?.15+r*.24:sin(a)*r*.38-.25,life:win?3.82:good?.96:.423,win,age:0,r:3+Math.random()*5,c:palette[i%palette.length],a})
 }
 }
 function weather(s,mode,dt){
 let skiing=mode==='run',boss=skiing&&s?.l.boss,storm=skiing&&s?.l.world===4
 ctx.clearRect(0,0,W,H)
 if(boss&&s.gap<.55){
  let danger=clamp(1-s.gap/.55)
  let v=ctx.createRadialGradient(W*.5,H*.4,W*.34,W*.5,H*.4,H*.63)
  v.addColorStop(0,'#edfaff00');v.addColorStop(.79,'rgba(225,244,255,'+danger*.31+')');v.addColorStop(1,'rgba(221,241,255,'+danger+')')
  ctx.fillStyle=v;ctx.fillRect(0,0,W,H)
 }
 if(skiing&&s.trail){
  for(let i=0;i<18;i++){
   let u=(t*1.86+snow[i][0])%1
   let x=W*(.5+(i%2?1:-1)*(.081+.08*u)-s.turn*u*.332),y=H*(.795+.24*u-s.y*.041)
   ctx.save();ctx.translate(x,y);ctx.rotate(t*3+i);ctx.fillStyle='#ffd737';ctx.globalAlpha=1-u
   ctx.beginPath();for(let i=0;i<8;i++){let a=i*pi/4,r=i%2?1.6:6;ctx.lineTo(r*cos(a),r*sin(a))}ctx.fill();ctx.restore()
  }
 }
 if(skiing&&s.slick>0){ctx.fillStyle="rgba(93,60,247,.083)";ctx.fillRect(0,0,W,H)}
 if(skiing&&(s.turbo>0||s.glide>.64)){
 ctx.save();ctx.lineWidth=1.6
 for(let i=0;i<26;i++){
 let q=snow[i],a=q[0]*6.283,d=(q[1]+t*1.31)%1
 let x=cos(a)*W,y=sin(a)*H
 ctx.strokeStyle='rgba(255,255,255,'+(.25+d*.42)+')'
 ctx.beginPath();ctx.moveTo(W*.5+x*(.39+d*.32),H*.456+y*(.38+d*.32));ctx.lineTo(W*.5+x*(.481+d*.32),H*.456+y*(.471+d*.32));ctx.stroke()
 }ctx.restore()
 }
 let shade=mode==='quiz'?.37:mode==='win'||mode==='fail'?.17:0
 if(shade){let g=ctx.createLinearGradient(0,0,0,H*.32);g.addColorStop(0,'rgba(4,29,67,'+shade+')');g.addColorStop(1,'rgba(4,29,67,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H*.32)}
 for(let i=0;i<(storm?180:boss?131:mode==='map'?58:48);i++){
 let [a,b,c,d]=snow[i],x=(a+.1*sin(t*.45+d)+2+t*(storm?.23:.017)*c)%1*W,y=(b+t*(skiing?.174:.047)*c)%1*H
 ctx.fillStyle='rgba(255,255,255,'+(.24+.46*c)+')';ctx.beginPath();ctx.arc(x,y,c*(W/300),0,2*pi);ctx.fill()
 }
 ctx.save()
 for(let o of sparks){
 o.age+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=dt*(o.win?.19:.816)
 ctx.save();ctx.translate(o.x*W,o.y*H);ctx.rotate(o.a+o.age*6);ctx.fillStyle=o.c;ctx.globalAlpha=clamp(2-2*o.age/o.life)
 let v=o.r*W/380;if(o.win)ctx.fillRect(-v*.5,-v,v*sin(10*o.age+o.a),1.78*v)
 else{ctx.beginPath();for(let i=0;i<8;i++){let a=i*pi/4,d=i%2?v*.25:v;ctx.lineTo(d*cos(a),d*sin(a))}ctx.fill()}
 ctx.restore()
 }
 ctx.restore();sparks=sparks.filter(o=>o.age<o.life&&o.y<1.1)
 }
 function trail(s,x,y,dt,moving){
 if(s.d!==lastD&&moving){
 let count=s.y<.05?Math.min(18,Math.ceil(dt*64*(s.land>0?10:4)+Math.abs(s.turn)*4)):0
 for(let i=0;i<count;i++){
 let a=Math.random()>.5?1:-1
 part.push({x:x+a*.268,y:y+.08,z:-s.d+.758,vx:a*(1+Math.random()*2.85)-s.turn*3,vy:Math.random()*(s.land?5.48:2.65)+.68,vz:Math.random()*1.95,r:Math.random()*.065+.014,age:0})
 }
 if(s.d-lastD>.13){
  lastD=s.d
  path.push([x,y+.046,-s.d,s.y<.053]);if(path.length>96)path.shift()
  let i=0
  for(let [px,py,pz,draw] of path)for(let off of [-.257,-.191,.191,.257]){
    ribbon[i++]=px+off;ribbon[i++]=py-(draw?0:1.7);ribbon[i++]=pz
  }
  trackGeo.attributes.position.needsUpdate=true;trackGeo.setDrawRange(0,Math.max(0,path.length-1)*12)
 }
 }
 snowballs.material.color.set(s.trail?0xffc135:0xffffff);part=part.filter(it=>it.age<.54).slice(-192);snowballs.count=part.length
 let j=0
 for(let a of part){
 a.vy-=dt*10.91;a.y+=dt*a.vy;a.x+=dt*a.vx;a.z+=dt*a.vz;a.age+=dt
 helper.position.set(a.x,a.y,a.z);helper.scale.setScalar(a.r*clamp(1-a.age*1.84));helper.updateMatrix();snowballs.setMatrixAt(j++,helper.matrix)
 }
 snowballs.instanceMatrix.needsUpdate=true
 }
 function ski(s,mode,dt){
 let {l,d}=s,y=l.h(d),x=l.c(d)+s.x,jump=s.y
 let vy=(l.h(d+.33)-l.h(d-.33))/.66,yaw=Math.atan((l.c(d+1)-l.c(d-1))*.5)
 if(rig.parent!==scene)scene.add(rig)
 let rstart=mode==='ready'?clamp((s.count-.15)/1.29):0
 let intro=rstart*rstart*(3-2*rstart)
 let chase=mode==='run'&&(l.boss||l.bear)?clamp((2.54-s.elapsed)/.34)*clamp((s.elapsed-.05)/.32):0
 let front=chase>.34
 world.draw(s,t,front);actors.actors(s,front,t,mode==='ready')
 let fast=clamp(s.speed/18)
 rig.position.set(x,y+jump+.061+sin(intro*pi)*.243,-d)
 rig.rotation.order='YXZ'
 const facing=pi-yaw-s.turn*.44+intro*(pi+.25)
 rig.rotation.set(Math.atan(vy)*cos(facing)+s.land*.32+(s.air?-s.vy*.034:s.y>0?-.229:0),facing,Math.atan(vy)*sin(facing)+s.turn*.048,'YXZ')
 rig.visible=!(s.inv>0&&s.hits>0&&s.shield<=0&&Math.sin(t*20)>.41)
 hero.animate(t,{lean:-s.turn,fast,jump:s.air?jump:0,glide:s.glide,tuck:clamp(s.tuck*5),emotion:intro>.7?'wave':'ski',hurt:s.hurt})
 shadow.position.set(x+.13,y+.077,-d+.15);shadow.rotation.x=-pi/2+Math.atan(vy)
 shadow.scale.set(2.48+jump*.32,2.72+jump*.28,1)
 iceCirc.position.set(x,y+jump+1.16,-d);iceCirc.visible=s.shield>0&&(!s.tunnel||s.d>s.tunnel+40)
 iceCirc.rotation.y=sin(t*2)*.2
 trail(s,x,y,dt,mode==='run')
 slide.visible=l.boss
 if(slide.visible){
  for(let i=0;i<96;i++){
   let [f,g,u,w]=snow[i],dist=3.89+9*s.gap
   let rad=1.43+u*1.92,ofs=sin(w+t*1.86)*1.16
   helper.position.set(l.c(d)+(f-.5)*29+ofs,y-1.3+g*(4.64+3*s.gap)+Math.cos(w+t*3.11)*.61,-d+dist+g*5+u+ofs)
   helper.scale.set(rad,rad*(.91+sin(w+t*.42)*.22),rad*.94);helper.rotation.set(t*.39,w,t*.49);helper.updateMatrix();slide.setMatrixAt(i,helper.matrix)
  }
  slide.instanceMatrix.needsUpdate=true;helper.rotation.set(0,0,0)
 }
 let angle=Math.atan((l.c(d+15)-l.c(d-2))/17)
 let fov=66.5+clamp((s.speed-10)/12)*6.2+(s.air?2:0)-intro*5.3
 cam.fov=mix(cam.fov,fov,snap?1:1-Math.exp(-dt*4));cam.updateProjectionMatrix()
 camturn=mix(camturn,s.turn,snap?1:1-Math.exp(-dt*6))
 let dist=5.75+Math.max(0,s.speed-12)*.045-1.16*intro
 let sh=s.shake*.22+(l.boss&&s.gap<.44?.036:0),offsetX=sin(t*87)*sh
 let pitch=.325+.012*cos(d*.043)+.021*s.glide-.125*intro
 let follow=angle-camturn*.044
 cam.position.set(x-s.x*.149-Math.sin(follow)*dist+offsetX,y+4.56+jump*.567+cos(t*65)*sh-1.71*intro,-d+cos(follow)*dist)
 cam.rotation.set(-pitch,-follow-s.x*.008,-.042*camturn,'YXZ')
 if(front){
 if(l.bear){
  cam.position.set(x-.47,y+2.02,-d-4.86);cam.lookAt(x+.41,y+1.99,-d)
 }else{
  cam.position.set(x+.48,y+2.25,-d-4.84);cam.lookAt(x,y+1.52,-d);cam.rotateZ(sin(55*t)*.012)
 }
 }
 shadow.visible=true;snap=false
 renderer.render(scene,cam)
 actors.mirror(renderer,W,H,s,front,mode==='ready')
 }
 function layoutOverlay(mode,s,dt){
 let promo=mode==="promo",onmap=mode==='map',q=mode==='quiz',win=mode==='win',lose=mode==='fail',ro=win||lose
 if(rig.parent!==overlay)overlay.add(rig);rig.visible=true
 let size=onmap?Math.min(.768,span*.06):q?Math.min(1.79,span*.118):Math.min(1.615,span*.122)
 let bx=onmap?-1.863:0,by=span*(.5-(onmap?.864:q?.874:.683))
 if(ro){size=span*.071;by=span*.118;}if(onmap)by=Math.max(by,-span*.5+1.44)
 if(promo){size=Math.min(1.68,span*.132);bx=0;by=span*.101}
 support.position.set(bx,by,.05);support.scale.setScalar(size);podium.visible=ro;bank.visible=onmap||promo
 podium.rotation.x=.14
 rig.position.set(bx,by+(win?.187*Math.abs(sin(t*5.1)):0),.1)
 rig.rotation.set(onmap?.12:.129,(onmap?.49:q?-.2:.189)+.15*sin(t*1.682),win?.076*sin(t*6):0,'YXZ')
 rig.scale.setScalar(size)
 hero.animate(t,{emotion:onmap||promo?'wave':mode})
 quizArt.visible=q;gate.visible=q&&s.quest.power==='tunnel'
 if(q){
 qAge+=dt
 let sel=s.quest.selected!==null
 if(sel)qSelect+=dt
 gate.position.set(0,span*.16,-2.41);gate.scale.setScalar(1.31)
 let ok=sel&&s.quest.selected===s.quest.answer
 lock.visible=!ok
 door.forEach((o,i)=>o.rotation.y=(i*2-1)*(ok?-1.29*clamp(qSelect*2.65):0))
 faces.forEach(({a,m},i)=>{
 let id=s.quest.ids[i],yes=id===s.quest.answer
 let size=clamp(qAge*5.9-i*.42)*Math.min(1.04,span*.097)*(sel?(yes?1.16:.73):1)
 a.position.set((i-1)*1.94,span*.142+.055*sin(3*t+i),1.65)
 a.rotation.y=.23*sin(t*2+i)
 a.scale.setScalar(.001+size)
 })
 }
 renderer.render(overlay,ortho)
 }
 function render(mode,s,dt){
 t+=dt;renderer.clear()
 let riding=mode==='run'||mode==='ready'
 if(riding){rig.scale.setScalar(1);ski(s,mode,dt)}
 else{
 actors.hide()
 if(mode!=='map'&&mode!=='promo'){
 shadow.visible=false;slide.visible=false;iceCirc.visible=false;dust.visible=false
 if(rig.parent===scene)overlay.add(rig)
 world.draw(s,t)
 let l=s.l, d=mode==='win'?l.len-11:s.d
 cam.position.set(l.c(d),l.h(d)+2.72,-d+3.28)
 cam.rotation.set(-.226,-Math.atan((l.c(d+13)-l.c(d))/13),0,'YXZ')
 renderer.render(scene,cam);dust.visible=true;renderer.clearDepth()
 }
 layoutOverlay(mode,s,dt)
 }
 weather(s,mode,dt)
 }
 return {clear(){sparks=[]},level,quiz,flash,burst,render,outfit:hero.outfit,stats:()=>[renderer.info.render.calls,renderer.info.render.triangles],lower(){if(cap>.92&&R>.96){cap=R*.84;resize()}},dispose:()=>renderer.dispose()}
}
