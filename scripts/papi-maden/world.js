import * as T from 'three'
import {V,pi,group,obj,ball,box,rod,ring,cache,mat,surface,papi,star,add} from './art.js'
import {rng,clamp} from './course.js'
const geo=(key,fn)=>cache('mine:'+key,fn)
const unit=geo('box',()=>new T.BoxGeometry()),gemgeo=geo('gem',()=>new T.CylinderGeometry(.37,.48,1.1,5,1)),rockgeo=geo('rock',()=>new T.DodecahedronGeometry(1,0)),oct=geo('oct',()=>new T.OctahedronGeometry(1,0))
const M=(color,metal=0,rough=.65,em=0)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:rough,emissive:color,emissiveIntensity:em})
const gems=new Map()
const crystal=c=>{if(!gems.has(c))gems.set(c,M(c,.22,.21,.48));return gems.get(c)}
const wood=M(0x86502e,0,.9),woodLight=M(0x9b633a,0,.85),iron=M(0x9d9eaf,.82,.32),darkIron=M(0x514458,.72,.42),gold=M(0xffbe31,.35,.28,.25)
const markerTextures={}
function marker(s,color){const k=s+color;if(!markerTextures[k])markerTextures[k]=surface(128,128,(c,w,h)=>{c.fillStyle='#241b3a';c.fillRect(0,0,w,h);c.strokeStyle=color;c.lineWidth=10;c.strokeRect(6,6,w-12,h-12);c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold 80px Arial';c.fillText(s,64,67)});return new T.MeshBasicMaterial({map:markerTextures[k]})}
export function cart(p,rival=false){
 const root=group(p),base=group(root,0,.1,0),wheels=[]
 box(base,wood,0,.45,0,1.52,.27,1.83,.09)
 for(let s of [-1,1]){
  for(let j=0;j<3;j++){box(base,j%2?woodLight:wood,s*.7,.65+j*.16,0,.13,.155,1.83,.018);box(base,j%2?wood:woodLight,0,.65+j*.16,s*.83,1.38,.155,.15,.016)}
  for(let z of [-.81,.81])box(base,darkIron,s*.71,.81,z,.15,.67,.17,.025)
  for(let z of [-.59,.59]){
   const w=group(base,s*.76,.22,z);wheels.push(w)
   rod(w,darkIron,0,0,0,.30,.30,.15,22).rotation.z=pi/2
   rod(w,iron,s*.075,0,0,.23,.23,.055,18).rotation.z=pi/2
   rod(w,gold,s*.115,0,0,.105,.105,.05,12).rotation.z=pi/2
   for(let a=0;a<4;a++)box(w,darkIron,s*.11,0,0,.04,.4,.05).rotation.x=a*pi/4
  }
  for(let z of [-.73,.73])for(let y of [.62,1])ball(base,iron,s*.79,y,z,.065)
  box(base,iron,s*.72,1.12,0,.21,.13,1.87,.045)
  box(base,iron,0,1.12,s*.85,1.51,.13,.16,.045)
 }
 const badge=obj(base,oct,crystal(rival?0x53ffc1:0xc661fa),0,.86,.93,.23,.3,.085)
 let bird
 if(!rival){bird=papi(base);bird.root.position.set(0,.67,0);bird.root.rotation.y=pi;bird.root.scale.setScalar(.87)}
 else{
  const mole=group(base,0,.94,0);base.userData.mole=mole;mole.rotation.y=pi
  ball(mole,0x8b533d,0,.45,0,.54,.56,.43,24)
  ball(mole,0xb07c52,0,.99,0,.53,.47,.46,26)
  ball(mole,0xe8b28a,0,.82,.35,.30,.23,.22)
  ball(mole,0x361b31,0,.88,.53,.14,.09,.096)
  for(let s of [-1,1]){
   ball(mole,0x81503e,s*.47,1.16,0,.15,.16,.12)
   ball(mole,0xffebd2,s*.19,1.02,.39,.12,.13,.07)
   ball(mole,0x251c30,s*.19,1.01,.45,.068,.083,.04)
   ball(mole,0x935f42,s*.46,.41,.10,.18,.31,.23)
  }
  let h=obj(mole,geo('mHelmet',()=>new T.SphereGeometry(1,22,12,0,pi*2,0,pi*.58)),M(0xe5a62e,.1,.40),0,1.23,0,.56,.34,.49)
  rod(mole,0xf7b540,0,1.24,0,.57,.57,.075).scale.z=.85
  ball(mole,mat(0xfff3a1,-1),0,1.33,.48,.105,.095,.055)
 }
 return {root,base,wheels,bird,badge}
}
function cluster(p,c,x,y,z,scale,rand){
 let g=group(p,x,y,z)
 for(let i=0;i<4;i++){
  const h=(.6+rand()*1.6)*scale,k=(.22+rand()*.24)*scale
  let a=obj(g,gemgeo,crystal(c),(rand()-.5)*scale,h*.44,(rand()-.5)*scale,k,h,k);a.rotation.z=(rand()-.5)*.75;a.rotation.x=(rand()-.5)*.65
  let tip=obj(g,oct,crystal(c),a.position.x,a.position.y+h*.48,a.position.z,k*.68,h*.32,k*.68);tip.rotation.copy(a.rotation)
 }
 return g
}
function instanced(parent,material,array){
 if(!array.length)return
 let m=new T.InstancedMesh(unit,material,array.length),dummy=new T.Object3D()
 array.forEach(([x,y,z,sx,sy,sz,rx=0,ry=0,rz=0],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(sx,sy,sz);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)})
 m.instanceMatrix.needsUpdate=true;parent.add(m)
}
function between(a,b,w,h){
 let v=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5)
 return [mid.x,mid.y,mid.z,w,h,v.length()+.07,Math.atan2(v.y,Math.hypot(v.x,v.z)),Math.atan2(-v.x,-v.z)]
}
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(1.35,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,6.25,130)
 const hemi=new T.HemisphereLight(0xe3cfff,0x916340,2.6);scene.add(hemi)
 const sunlight=new T.DirectionalLight(0xffd5a1,2.15);sunlight.position.set(-4,8,5);scene.add(sunlight)
 const edge=new T.DirectionalLight(0xb68aff,1.65);edge.position.set(6,4,-5);scene.add(edge)
 const lamp=new T.PointLight(0xffda91,25,15,1.5),rim=new T.PointLight(0xb85cff,20,16,1.6);scene.add(lamp,rim)
 let land=group(scene),tracks=[],course,actor=cart(scene),enemy=cart(scene,true),objects=[],chunks=[],particles=[],dustCloud,flashShield=group(scene)
 const shield=ball(flashShield,new T.MeshBasicMaterial({color:0x72f0ff,transparent:true,opacity:.16,wireframe:true}),0,0,0,1.1,1.45,1.1,14);flashShield.visible=false
 const sparks=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffbc54,size:.095,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}));scene.add(sparks)
 const sp=new Float32Array(90*3);sparks.geometry.setAttribute('position',new T.BufferAttribute(sp,3));for(let i=0;i<90;i++)particles.push({t:0,x:0,y:0,z:0,vx:0,vy:0,vz:0})
 function removeWorld(){land.removeFromParent();land.traverse(o=>{if(o.isInstancedMesh)o.dispose()});land=group(scene);objects=[];chunks=[]}
 function event(o){
  const g=group(land,course.x(o.d,o.l),course.height(o.d),-o.d);const t=o.type
  if(t==='gem'){
   obj(g,oct,crystal(course.biome.crystal),0,.82,0,.25,.44,.25)
   obj(g,oct,crystal(0xf7d3ff),0,.82,0,.16,.34,.16).rotation.y=.58
  }else if(t==='rock'){
   let rock=obj(g,rockgeo, M(course.biome.rock,.03,.8),0,.75,0,.87,.85,.73);rock.rotation.set(.5,.8,.1)
   obj(g,rockgeo,M(course.biome.dark,0,.75),-.43,.35,.21,.44,.38,.43)
  }else if(t==='gap'){
   for(let s of [-1,1])box(g,0xffb93f,s*.6,.32,0,.14,.64,.13)
   box(g,marker('!', '#ffd77b'),0,.60,.65,.61,.48,.11)
  }else if(t==='beam'){
   for(let s of [-1,1])box(g,wood,s*.81,1.09,0,.20,2.10,.30)
   box(g,woodLight,0,1.57,0,1.9,.32,.34,.045);box(g,darkIron,0,1.65,.2,1.65,.09,.1)
  }else if(t==='slush'||t==='fog'||t==='reverse'){
   let c=t==='slush'?0xd753fd:t==='fog'?0xb8b4e8:0xfe587d
   ball(g,M(c,.12,.26,.30),0,.17,0,.88,.19,1.05)
   for(let i=0;i<5;i++)ball(g,crystal(c),Math.sin(i*2)*.47,.30+i*.05,Math.cos(i*2)*.66,.12)
   box(g,marker(t==='reverse'?'⇄':'!', '#ffc1ff'),0,.74,0,.6,.6,.1)
  }else if(t==='bat'){
   ball(g,0x3e2156,0,1.43,0,.30,.36,.25)
   for(let s of [-1,1]){const wing=obj(g,oct,mat(0x804a9e),s*.45,1.5,0,.62,.18,.35);wing.rotation.z=s*.28;ball(g,0x1f142c,s*.15,1.55,.22,.06)}
  }else{
   const palette={quiz:[0xffa72a,'?','#fff1a3'],magnet:[0x45c95d,'U','#d6ffb5'],turbo:[0x33a8ff,'⚡','#cdf9ff'],heart:[0xf85d76,'♥','#ffe0e7'],double:[0xad68fb,'×2','#f1d6ff'],shield:[0x27d9e1,'⬡','#dcfff9']}
   const [color,label,fg]=palette[t]
   box(g,M(color,.27,.28,.65),0,1.02,0,.74,.74,.74,.105)
   for(let side=0;side<4;side++){let a=group(g,0,1.02,0);a.rotation.y=side*pi/2;obj(a,unit,marker(label,fg),0,0,.379,.62,.62,.018)}
   let halo=ring(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.75}),0,.17,0,.61,.045);halo.rotation.x=-pi/2
  }
  objects.push({g,o,type:t,bob:0})
 }
 function setup(c){
  course=c;removeWorld();const B=c.biome;scene.background=new T.Color(B.bg);scene.fog=new T.FogExp2(B.bg,.025)
  const floor=M(B.dark,.05,.78),wall=M(B.rock,0,.92),rock2=M(new T.Color(B.rock).multiplyScalar(.63),.05,.95),water=M(B.water,.42,.24,.42)
  const r=rng(c.seed^0xd4a7),gap=(d,l)=>c.events.some(o=>o.type==='gap'&&o.l===l&&Math.abs(o.d-d)<1.7)
  for(let start=-18;start<c.len+95;start+=18){
   const g=group(land,0,0,0);chunks.push({g,start});const rails=[],ties=[],braces=[]
   for(let d=start;d<start+18;d+=1.5){
    for(let l of [-1,0,1]){
     const x=c.x(d,l),y=c.height(d),x2=c.x(d+1.5,l),y2=c.height(d+1.5),ry=Math.atan2(-(x2-x),1.5)
     if(!gap(d,l)){ties.push([x,y+.045,-d,1.46,.13,.32,0,ry]);braces.push([x,y-.15,-d,.86,.25,1.56,0,ry])}
     for(let s of [-1,1])if(!gap(d+.65,l))rails.push(between(V(x+s*.51,y+.17,-d),V(x2+s*.51,y2+.17,-d-1.5),.105,.13))
    }
   }
   for(const fork of c.forks){
    const begin=fork.d-11
    for(let j=0;j<6;j++){
     const d=begin+j*.9,dd=d+.9;if(d<start||d>=start+18)continue
     for(let l of [-1,0]){
      const a=c.x(d,l)+(c.x(d,l+1)-c.x(d,l))*j/6,b=c.x(dd,l)+(c.x(dd,l+1)-c.x(dd,l))*(j+1)/6
      for(let side of [-.51,.51])rails.push(between(V(a+side,c.height(d)+.18,-d),V(b+side,c.height(dd)+.18,-dd),.105,.13))
      ties.push([a,c.height(d)+.06,-d,1.5,.1,.28,0,Math.atan2(-(b-a),.9)])
     }
    }
   }
   instanced(g,iron,rails);instanced(g,wood,ties);instanced(g,darkIron,braces)
   for(let d=start+2;d<start+18;d+=5.8){
    let x=c.center(d),y=c.height(d)
    // Cave floor, sculpted rough sidewalls, roof, and glowing crystal beds.
    obj(g,rockgeo,floor,x,y-2.05,-d,13.8,1.2,4.2).rotation.y=r()*pi
    for(let side of [-1,1]){
     const w=c.x(d,side)+side*(4.5+r()*1.8)
     let rock=obj(g,rockgeo,r()<.55?wall:rock2,w+side*2.5,y+1.7,-d,3.5+r()*3,4.2+r()*1.5,3.9);rock.rotation.set(r()*.7,r()*pi,r()*.9)
     let high=obj(g,rockgeo,rock2,w+side*1.8,y+6.3,-d-1.1,4.5,2.7,4.8);high.rotation.y=r()*pi
     obj(g,rockgeo,wall,w+side*.9,y-.6,-d+1.5,2.2,1.6,2.7).rotation.y=r()*pi
     cluster(g,r()<.82?B.crystal:B.accent,w,y-.6,-d+1.7,1.3+r(),r)
     if(r()<.55){const a=group(g,w,y+2.8,-d);box(a,darkIron,0,.20,0,.44,.15,.44,.045);box(a,M(B.lamp,.1,.34,.95),0,0,0,.33,.39,.33,.07);box(a,darkIron,0,-.23,0,.42,.11,.42,.04)}
     // Turquoise pools / lava visible beneath the elevated tracks.
     if(r()<.40)obj(g,geo('water',()=>new T.PlaneGeometry(1,1)),water,x+side*6.5,y-1.13,-d,8,9,1).rotation.x=-pi/2
    }
    if(Math.floor((d+18)/6)%3===0){
     const w=Math.max(6.2,Math.abs(c.x(d,1)-c.x(d,-1))*.5+3.6)
     for(let s of [-1,1]){
      let x2=x+s*w;box(g,woodLight,x2,y+3.2,-d,.34,7.6,.42,.04)
      const brace=box(g,wood,x+s*(w-.8),y+6.4,-d,1.95,.28,.32);brace.rotation.z=s*.65
     }
     box(g,woodLight,x,y+7.1,-d,w*2.15,.40,.47,.07)
     let a=group(g,x+Math.sin(d)*2,y+6.6,-d);box(a,M(B.lamp,.1,.35,.93),0,0,0,.42,.62,.43,.08);box(a,darkIron,0,.32,0,.55,.15,.52,.06)
    }
   }
  }
  c.events.forEach(event)
  const fin=group(land,c.center(c.len),c.height(c.len),-c.len)
  for(let s of [-1,1])box(fin,woodLight,s*5,2.4,0,.42,5,.42,.05)
  const flag=surface(512,96,(ctx,w,h)=>{for(let y=0;y<3;y++)for(let x=0;x<16;x++){ctx.fillStyle=(x+y)%2?'#281b39':'#fff1d9';ctx.fillRect(x*32,y*32,32,32)}ctx.fillStyle='#5d2779';ctx.fillRect(160,10,192,76);ctx.fillStyle='#ffeaa1';ctx.textAlign='center';ctx.font='bold 42px Arial';ctx.fillText('FİNİŞ',256,64)})
  obj(fin,unit,new T.MeshBasicMaterial({map:flag}),0,4.26,0,10.1,1.3,.13)
  enemy.root.visible=false
 }
 let camX=null,lastD=0
 function draw(s,t,dt){
  if(!course||!s)return
  const d=s.d,y=course.height(d),x=course.x(d,s.lane),cx=course.center(d),jump=s.air>0?Math.sin(pi*s.air/.78)*1.35:0
  let slope=(course.height(d+1)-course.height(d-1))*.5
  let yaw=Math.atan2(-(course.x(d+1,s.lane)-course.x(d-1,s.lane)),2)
  actor.root.position.set(x,y+.18+Math.max(0,jump),-d);actor.root.rotation.set(-slope,yaw,-(s.target-s.lane)*.23)
  actor.base.position.y=.10+.025*Math.sin(d*17)+.04*Math.sin(t*14)
  actor.bird.root.scale.y=s.tuck>0?.62:.87
  actor.bird.animate(t,{lean:s.target-s.lane,fast:clamp(s.speed/23,0,1),jump:Math.max(0,jump),tuck:s.tuck>0?1:0,emotion:s.mode==='quiz'?'quiz':s.mode==='win'?'win':'ski',hurt:s.hitFlash||0})
  actor.wheels.forEach(w=>w.rotation.x=d*3.5)
  let desired=x
  if(camX===null||Math.abs(d-lastD)>16)camX=desired
  camX+=(desired-camX)*Math.min(1,dt*6)
  camX=clamp(camX,x-.32,x+.32)
  const camDist=9.2
  camera.position.set(camX,y+5.45+Math.max(0,jump)*.24,-d+camDist)
  camera.lookAt(x+clamp(course.center(d+9)-x,-1.55,1.55),y+.6,-d-9)
  camera.fov+=( (s.turbo>0?69:62)-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix()
  lamp.position.set(x-1,y+3.1,-d-3.0);rim.position.set(x+4,y+2.6,-d-7)
  for(const c of chunks)c.g.visible=c.start<d+66&&c.start+18>d-17
  for(const {g,o,type} of objects){
   g.visible=!o.used&&o.d>d-.85&&o.d<d+75;if(!g.visible)continue
   let spin=type==='gem'||['quiz','magnet','turbo','heart','double','shield'].includes(type)
   if(spin){g.rotation.y=t*.8+o.d;g.position.y=course.height(o.d)+.11*Math.sin(t*4+o.d)}
   if(type==='rock'){g.children[0].rotation.x=t*.48+o.d;g.children[0].rotation.z=Math.sin(t*.72+o.d)*.15}
   if(type==='bat'){g.position.y=course.height(o.d)+.20*Math.sin(t*8+o.d);g.rotation.z=.13*Math.sin(t*6)}
  }
  if(s.rival){
    const a=s.rival,rd=a.d,rx=course.x(rd,a.lane);enemy.root.visible=rd>d-12&&rd<d+55;enemy.root.position.set(rx,course.height(rd)+.18,-rd);enemy.root.rotation.y=Math.atan2(-(course.x(rd+1,a.lane)-course.x(rd-1,a.lane)),2);enemy.base.rotation.z=.035*Math.sin(t*5);enemy.wheels.forEach(w=>w.rotation.x=rd*3.5)
    const f=a.fall||0,side=a.side||1,u=Math.min(1,f/.76),bounce=Math.max(0,4.4*f-6*f*f)+Math.max(0,1.8*(f-.74)-5*(f-.74)**2)
    enemy.root.position.x+=side*2.7*(1-Math.exp(-3*f))
    enemy.root.position.y+=bounce+u*.42
    enemy.root.rotation.y+=side*u*1.2
    enemy.base.rotation.z-=side*(u*1.58+.18*Math.sin(f*21)*u*Math.exp(-2*f))
    enemy.base.rotation.x=.42*Math.sin(pi*u)
    const mole=enemy.base.userData.mole
    mole.position.y=.94+.67*Math.sin(pi*u)
    mole.rotation.z=side*.32*Math.sin(pi*u)
    enemy.root.scale.setScalar(1-clamp((f-1.16)/.35,0,1))
  }else enemy.root.visible=false
  flashShield.visible=s.shield>0;flashShield.position.copy(actor.root.position);flashShield.position.y+=1.45
  if(dt&&s.mode==='run'){
   for(let i=0;i<particles.length;i++){
    let p=particles[i]
    p.t-=dt
    if(p.t<0&&Math.random()<.13){
     p.t=.13+Math.random()*.24;p.x=x+(Math.random()<.5?-1:1)*.68;p.y=y+.32;p.z=-d+.64;p.vx=(Math.random()-.5)*3;p.vy=1+Math.random()*2;p.vz=3+Math.random()*3
    }
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=9*dt
    sp[i*3]=p.t>0?p.x:0;sp[i*3+1]=p.t>0?p.y:-1000;sp[i*3+2]=p.t>0?p.z:0
   }sparks.geometry.attributes.position.needsUpdate=true;sparks.geometry.computeBoundingSphere()
  }
  lastD=d;renderer.render(scene,camera)
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 return {setup,draw,resize,actor,scene,renderer,camera}
}
