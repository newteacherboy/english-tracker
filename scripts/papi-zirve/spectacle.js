import * as T from 'three'
import {add,group,ball,box,rod,ring,shade,star,mat,pi,clamp,mix,cache,surface,obj} from './art.js'
const sin=Math.sin,cos=Math.cos
const brown=0x88472a,cocoa=0x5d2c1d,toffee=0xd79154,cream=0xffdfad,black=0x23152a,white=0xfffffb,orange=0xff7115,sea=0x0088ce
function eye(a,x,y,z){
 let e=ball(a,black,x,y,z,.098,.129,.082,14)
 ball(e,mat(white,-1),-.21,.31,.88,.28,.258,.31,8)
 return e
}
function makeBear(){
 let root=new T.Group(),body=group(root,0,1.33,0),head=group(body,0,.919,.115),legs=[],arms=[]
 ball(body,brown,0,0,0,.936,1.012,.783)
 ball(body,toffee,0,-.102,.342,.756,.802,.506)
 ball(head,brown,0,0,0,1.023,.907,.903,28)
 for(let i of [-1,1]){
   ball(head,brown,i*.764,.605,-.084,.344,.351,.258)
   ball(head,0xe6946a,i*.764,.605,.08,.221,.22,.114)
   eye(head,i*.392,.051,.807)
   ball(head,cocoa,i*.406,.231,.784,.171,.046,.059).rotation.z=i*.31
   let arm=group(body,i*.83,.36,.04);arms.push(arm)
   ball(arm,brown,0,-.39,0,.286,.621,.303,14)
   ball(arm,cocoa,0,-.822,.115,.311,.354,.33,14)
   ball(arm,0xe59a61,0,-.879,.38,.167,.166,.09,12)
   for(let j=-1;j<=1;j++)ball(arm,cream,j*.106,-.701,.383,.043,.05,.047,8)
   let leg=group(root,i*.426,.72,0);legs.push(leg)
   ball(leg,brown,0,-.126,0,.316,.444,.345,16)
   ball(leg,cocoa,0,-.502,.151,.374,.276,.48,14)
 }
 ball(head,cream,0,-.237,.788,.57,.434,.331)
 ball(head,black,0,-.333,1.063,.231,.168,.081,18)
 ball(head,0xfc747c,0,-.409,1.137,.123,.06,.026,12)
 ball(head,black,0,-.096,1.081,.234,.137,.136)
 ball(head,0xdacbc2,-.065,-.046,1.206,.044,.027,.018,9)
 for(let j=0;j<2;j++){let a=ring(body,j?0x03c3eb:sea,0,.542-j*.129,.014,.754,.146);a.rotation.x=pi*.5}
 box(body,sea,-.338,.1,.825,.323,.741,.143,.066).rotation.z=-.22
 ball(body,0x49dbfd,-.4,.47,.796,.24,.218,.218)
 star(body,mat(0xffd949,-1),.136).position.set(-.407,.47,1.006)
 const animate=(t,urgency)=>{
 let a=t*(11+3*urgency)
 body.position.y=1.41+Math.abs(sin(a))*.175
 body.rotation.set(.159+.065*sin(a*2),.14*sin(a),.073*cos(a))
 head.rotation.set(-.139+.074*cos(a*2),-.083*sin(a),.067*cos(a))
 for(let i=0;i<2;i++){
  let s=i*2-1,phase=sin(a)*s
  legs[i].rotation.x=phase*.854
  legs[i].position.y=.708+.139*Math.max(0,phase)
  arms[i].rotation.x=-1.102+phase*.82;arms[i].rotation.z=s*(.334+.133*cos(a))
 }
 }
 return {root,animate}
}
function makeFox(scene){
 const root=group(scene),base=group(root),body=group(base,0,.721,0),head=group(body,0,.784,.037)
 const nav=0x173466,aqua=0x10e0a9
 let tail=group(body,0,-.112,-.25)
 ball(tail,orange,0,.102,-.428,.258,.238,.558,16)
 ball(tail,white,0,.096,-.861,.199,.198,.289,16)
 ball(body,orange,0,.055,0,.5,.567,.454)
 ball(body,cream,0,.045,.203,.377,.436,.316)
 ball(head,orange,0,0,0,.652,.564,.521)
 for(let s of [-1,1]){
  let ear=group(head,s*.432,.45,0);ear.rotation.z=-.32*s
  rod(ear,orange,0,.058,0,.027,.251,.568,8)
  rod(ear,nav,0,.236,0,.01,.114,.243,8)
  rod(ear,0xffbc78,0,.01,.11,.006,.144,.32,6)
  ball(head,cream,.276*s,-.174,.204,.365,.25,.286)
  eye(head,s*.236,.002,.456)
  ball(body,orange,.524*s,-.054,.01,.138,.364,.185,14).rotation.z=.76*s
  ball(body,nav,.751*s,-.242,.03,.143,.173,.181,12)
  box(base,nav,s*.226,.199,.059,.245,.23,.454,.066)
  box(base,aqua,s*.226,.057,0,.189,.115,2.23,.045)
  box(base,white,s*.226,.115,-.882,.192,.019,.104)
  ball(base,aqua,s*.226,.101,1.111,.105,.053,.207,12).rotation.x=-.488
 }
 ball(head,black,0,-.153,.526,.122,.087,.079)
 ring(body,0x00bc89,0,.398,0,.462,.098).rotation.x=pi/2
 let band=rod(head,nav,0,.188,0,.609,.656,.102,34);band.scale.z=.84
 box(head,nav,0,.226,.434,.866,.226,.201,.1)
 box(head,0x32bcfa,0,.226,.473,.768,.154,.184,.077)
 let stars=group(root,0,2.012,0)
 for(let j=0;j<3;j++){let a=j*pi*2/3;star(stars,mat(0xffcd1b,-1),.153).position.set(.52*cos(a),.08*sin(a),.52*sin(a))}
 let dust=group(root)
 for(let j=0;j<20;j++)ball(dust,white,sin(j*4)*.69,.01,cos(j*4)*.55,.093+j*.008,.159,.119,7)
 root.visible=false
 function animate(s,t){
 let f=s.fox,a=f.clock,fall=f.state==='tumble',u=fall?clamp(a/.86):0,dir=f.side
 let d=s.d+f.lead,l=s.l
 let incoming=l.items.find(o=>['tree','log','rock','roller','bar','ramp'].includes(o.type)&&Math.abs(o.d-d)<6&&Math.abs(o.x-f.x)<2)
 let jump=incoming&&!fall?Math.sin(pi*(d-incoming.d+6)/12)*(incoming.type==='tree'?3.04:1.57):0
 root.visible=true;root.position.set(l.c(d)+f.x,l.h(d)+.079,-d);root.rotation.y=pi-Math.atan((l.c(d+1)-l.c(d-1))*.5)
 let scale=(fall?1:clamp(a*2.25,0,1))*(fall?clamp((1.55-a)/.332):f.state==='overtake'?clamp((32-f.lead)*.28):1)
 root.scale.setScalar(.885*Math.max(.001,scale))
 base.position.y=fall?.645*sin(u*pi)+u*.498:jump
 base.rotation.set(.137+sin(t*5)*.054+u*1.37,fall?u*dir*4.1:0,fall?u*dir*2.9:sin(t*3.7)*.117)
 head.rotation.y=dir*(.15+1.85*clamp(1-Math.abs(a-1.61)*.698))
 head.rotation.z=sin(t*4.4)*.087
 tail.rotation.x=.43+sin(t*8)*.095;tail.rotation.y=.47+.28*sin(t*5)
 stars.visible=fall&&a>.24;stars.rotation.y=t*5.17
 dust.visible=fall&&a<1.16
 dust.scale.setScalar(.39+u*1.16)
 dust.children.forEach((o,i)=>{o.position.y=.16+Math.abs(sin(i+a*6))*(1.2-u)})
 }
 return {root,animate}
}
export function pursuers(scene){
 const bear=makeBear(),fox=makeFox(scene),mini=new T.Scene(),ortho=new T.OrthographicCamera(-2.35,2.35,2.35,-2.35,.01,22)
 ortho.position.set(0,0,7)
 add(new T.HemisphereLight(0xffffff,0xa7d5ff,1.99),mini)
 add(new T.DirectionalLight(0xfff1e3,2.6),mini,-3,4,6)
 const disk=obj(mini,new T.CircleGeometry(2.15,48),mat(0x153665,-1),0,0,-2.2)
 const rim=ring(mini,mat(0xdbfaff,-1),0,0,-2.1,2.143,.094)
 let sh=shade(scene,3.48,2.36),foxy=shade(scene,2.45,1.9)
 function hide(){sh.visible=foxy.visible=bear.root.visible=fox.root.visible=false}
 function actors(s,front,t,ready){
  hide()
  if(s.l.bear&&!ready){
   let b=bear.root
   bear.animate(t,1-s.bearGap);b.visible=true
   if(front){
    scene.add(b)
    let d=s.d-3.59-s.bearGap*1.4
    let x=s.l.c(s.d)+s.x+1.2+.11*sin(t*4.85)
    b.position.set(x,s.l.h(d),-d);b.rotation.set(0,pi+.097,0)
    b.scale.setScalar(1.108)
    sh.visible=true;sh.position.set(x,b.position.y+.066,-d);sh.rotation.x=-pi*.5-.15
   }else{
    mini.add(b);b.position.set(0,-1.442,0);b.scale.setScalar(.827+.098*(1-s.bearGap));b.rotation.set(0,0,0)
   }
  }
  if(!front&&s.fox&&s.fox.state!=='gone'){
   fox.animate(s,t);foxy.position.copy(fox.root.position);foxy.rotation.x=-pi/2-.154;foxy.visible=true
  }
 }
 function mirror(renderer,w,h,s,front,ready){
  if(!s.l.bear||front||ready)return
  let size=w*.164,y=h*.745
  rim.material.color.set(s.bearGap<.31?0xff5b52:0xffdb70)
  renderer.clearDepth();renderer.setViewport(w*.022,y,size,size)
  renderer.render(mini,ortho);renderer.setViewport(0,0,w,h)
 }
 return {actors,mirror,hide}
}
export function token(p,type){
 const a=group(p)
 if(type==='roller'){
  ball(a,0xe4f6ff,0,0,0,.844,.843,.87,16)
  for(let j=0;j<10;j++){let t=j*1.87;ball(a,0xffffff,.568*cos(t),.51*sin(t),.454*cos(j*3),.26,.32,.32,8)}
  let band=ring(a,0xee4344,0,0,0,.831,.052);band.rotation.y=pi/2
  return a
 }
 const bad=type==='slush'||type==='slick'
 const colors={guard:'#0c8cef',double:'#08aa76',boost:'#0c9bdb',slush:'#a530d4',slick:'#6930d8',heart:'#ec294b'}
 let face=cache('effect-'+type,()=>{
  let m=surface(192,192,(c,w,h)=>{
   let g=c.createLinearGradient(0,0,0,192)
   g.addColorStop(0,colors[type]);g.addColorStop(1,bad?'#351477':'#093863')
   c.fillStyle=g;c.beginPath();c.arc(96,96,94,0,pi*2);c.fill()
   c.strokeStyle=bad?'#ffa5f5':'#ceffff';c.lineWidth=7;c.beginPath();c.arc(96,96,88,0,pi*2);c.stroke()
   c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
   if(type==='double'){c.font='900 86px Nunito, sans-serif';c.fillText('×2',96,100)}
   else if(type==='guard'){let shape=new Path2D('M96 33L151 51Q154 128 96 157Q38 128 41 51Z');c.fill(shape);c.strokeStyle='#2888c8';c.lineWidth=11;c.stroke(new Path2D('M66 91L89 111L125 73'))}
   else if(type==='heart'){c.fill(new Path2D('M96 149Q10 90 51 55Q74 38 96 66Q119 38 142 55Q182 90 96 149'))}
   else if(type==='boost'){c.fill(new Path2D('M104 30L48 105L88 105L75 164L147 78L108 78L123 30Z'))}
   else if(type==='slush'){c.fill(new Path2D('M96 140L42 88L150 88ZM96 89L42 38L150 38Z'));c.fillStyle='#ffb9ff';c.fillRect(40,39,112,9);c.fillRect(40,144,112,9)}
   else{c.lineWidth=13;c.lineCap='round';c.strokeStyle='#fff';c.stroke(new Path2D('M70 42C2 87 137 92 56 144M131 42C51 87 189 92 115 144'))}
  })
  return new T.MeshBasicMaterial({map:m,transparent:true,depthWrite:false})
 })
 obj(a,cache('pickup-panel',()=>new T.PlaneGeometry(1.31,1.31)),face,0,0,.129)
 let body=rod(a,bad?0x502084:0x0887a8,0,0,0,.614,.615,.211,24);body.rotation.x=pi/2
 ring(a,mat(bad?0xff88e4:0x77fdf4,-1),0,0,.079,.636,.043)
 return a
}
