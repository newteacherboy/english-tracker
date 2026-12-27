const white=0xfffeef
const {sin,cos}=Math
import * as T from 'three'
import {group,box,ball,rod,mat,surface,shade,pi,obj,ring,V} from './bird'
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,190)
export const rend=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(rend.domElement)
scene.fog=new T.FogExp2(0xffd4b2,.014)
scene.add(new T.HemisphereLight(0xfff7fa,0xadbbff,1.65))
const sun=new T.DirectionalLight(0xffe0ab,2.15)
sun.position.set(-13,21,-9);scene.add(sun,sun.target)
rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:70})
sun.shadow.normalBias=.035;sun.shadow.bias=-.0003
sun.target.position.z=-8
let fill=new T.DirectionalLight(0xe9f7ff,1);fill.position.set(5,7,7);scene.add(fill)
const sky=new T.Mesh(new T.SphereGeometry(145,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v);float t=smoothstep(-.02,.48,d.y);vec3 c=mix(vec3(1.,.57,.29),vec3(.045,.52,1.),t);c=mix(c,vec3(.019,.19,.73),smoothstep(.4,.92,d.y));float r=distance(d,normalize(vec3(-.21,.23,-1.)));c+=vec3(1.,.64,.29)*(.21/(r+.045)+smoothstep(.084,.08,r));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}))
scene.add(sky)
const navy=0x192947,cream=0xffedd0,lit=mat(0xfffbce,-1),cyan=mat(0x53fcff,-1),red=0xe83833
export function batch(g){
 g.updateMatrixWorld(true)
 let sets=new Map(),inv=g.matrixWorld.clone().invert()
 g.traverse(m=>{if(!m.isMesh||m.material.transparent)return
 let key=m.geometry.id+'_'+m.material.id
 if(!sets.has(key))sets.set(key,[])
 sets.get(key).push(m)})
 for(let list of sets.values()){
 let a=list[0],o=new T.InstancedMesh(a.geometry,a.material,list.length)
 list.forEach((m,i)=>{o.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));m.removeFromParent()})
 o.receiveShadow=true;o.castShadow=!a.material.isMeshBasicMaterial;g.add(o)}
 return g
}
const maps=new Map()
export function label(g,str,x,y,z,w,h,bg='#103065',col='#fff'){
 let k=[str,bg,col,w/h].join('|')
 if(!maps.has(k))maps.set(k,new T.MeshBasicMaterial({map:surface(512,Math.round(512*h/w),(c,W,H)=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.font='900 '+Math.round(H*.68)+'px Arial';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(str,W/2,H*.535,W*.94)})}))
 let m=new T.Mesh(new T.PlaneGeometry(w,h),maps.get(k));m.position.set(x,y,z);g.add(m);return m
}
const roadTex=surface(512,512,(c,w,h)=>{
 c.fillStyle='#525974';c.fillRect(0,0,w,h)
 for(let i=0;i<37000;i++){c.fillStyle=i%2?'#d3e2ff1a':'#14203824';c.fillRect(Math.random()*w,Math.random()*h,2,2)}
 for(let x of [72,225,379]){c.fillStyle='#23345230';c.fillRect(x,0,10,h);c.fillRect(x+52,0,10,h)}
})
roadTex.wrapT=T.RepeatWrapping;roadTex.repeat.y=4
const pavement=new T.MeshStandardMaterial({map:roadTex,roughness:.74})
const facades=[]
for(let i=0;i<5;i++){
 const map=surface(256,512,(c,W,H)=>{
 c.fillStyle=['#4273a2','#576597','#557e95','#51578b','#3889ad'][i];c.fillRect(0,0,W,H)
 for(let j=0;j<16;j++)for(let k=0;k<6;k++){
 c.fillStyle=Math.random()<.17?'#ffdb93':['#163762','#275786','#488cc0','#377daa'][Math.floor(Math.random()*4)]
 c.fillRect(4+42*k,j*32+3,37,24);c.fillStyle='#acdeef65';c.fillRect(4+42*k,j*32+3,37,3)
 }
 let gr=c.createLinearGradient(0,0,120,512);gr.addColorStop(0,'#ffceb370');gr.addColorStop(1,'#18307722');c.fillStyle=gr;c.fillRect(0,0,W,H)
 })
 facades.push(new T.MeshLambertMaterial({map}))
}
function palm(g,x,z,h){
 rod(g,0x90523d,x,h/2,z,.09,.22,h,9).rotation.z=.055
 for(let i=0;i<9;i++){
 let a=group(g,x-.055*h,h,z);a.rotation.y=i*2.4
 let leaf=ball(a,[0x17a281,0x088967,0x65c851][i%3],0,.25,1,.39,.116,1.2,9);leaf.rotation.x=-.24
 ball(a,[0x0d9476,0x067453,0x50bc57][i%3],0,.21,2.25,.24,.08,.76,8).rotation.x=.54
 a.rotation.x=(i%4)*.16-.23
 }}
export const blocks=[]
for(let j=0;j<6;j++){
 let g=group(scene);blocks.push(g)
 box(g,pavement,0,-.13,0,11,.26,40)
 for(let s of [-1,1]){
 box(g,0xc1b6ba,7*s,.04,0,3,.34,40)
 box(g,0xffc549,5.16*s,.012,0,.12,.02,40)
 for(let k=0;k<10;k++){
 let z=k*4-18
 box(g,cream,s*1.55,.013,z,.105,.025,2.15)
 box(g,k%2?cream:red,s*5.54,.12,z,.25,.265,4)
 }
 for(let k=0;k<3;k++){
 let z=k*13-13,b=(j*7+k*3+(s+1))%5,H=10+b*4+j%3*3
 box(g,facades[b],s*15,H/2+2,z,10,H,11)
 box(g,facades[(b+2)%5],s*25,H*.79,z+6,9,H*1.58,10)
 box(g,cream,s*15,H+2,z,10.3,.47,11.3)
 for(let t=5;t<H;t+=5)box(g,b%2?0x91bdd9:cream,s*15,t,z,10.15,.19,11.09)
 box(g,navy,s*14,2,z,10,4,11.8)
 box(g,[0xed5863,0x05bdaa,0xfda734][k],s*9,3.6,z,1.5,.38,11.6)
 for(let u=0;u<4;u++){box(g,lit,s*8.96,1.87,z-4.4+u*2.9,.1,2.38,2.65)}
 if(j!==3)palm(g,s*7.9,z,5+k%2)
 rod(g,navy,s*6.35,2.75,z+4,.065,.11,5.5)
 box(g,navy,s*5.58,5.5,z+4,1.7,.14,.18)
 box(g,lit,s*5,5.4,z+4,.86,.1,.28)
 box(g,[0xff405a,0x01cfd0,0xffbc17][k],s*6.99,3.9,z+4,1.1,1.94,.08)
 for(let i=-1;i<2;i++)box(g,cream,s*6.99,3.92+i*.4,z+4.05,.75,.16,.04).rotation.z=.35
 }
 if(j===3){
 box(g,navy,5.75*s,3.7,0,.45,7.4,40)
 box(g,cyan,5.48*s,1.1,0,.08,.17,40)
 box(g,0x3d5273,0,7.2,0,12,.6,40)
 for(let i=-18;i<20;i+=4){
 box(g,lit,3*s,6.8,i,1.6,.13,2.8)
 box(g,0x6983ae,5.43*s,3.55,i,.23,7.1,.37)
 }}
 if(j===1||j===5){
 box(g,red,s*5.93,7,0,1,14,1)
 box(g,red,0,11,0,12,1,1)
 box(g,cream,s*5.93,8.1,0,.23,.25,31).rotation.x=.32*s
 }
 }
 if(j===3||j===1){box(g,navy,0,5.85,19,11.5,1.45,.3);label(g,j===3?'M   /   METRO':'P A P I    •    C I T Y',0,5.85,19.17,6.3,1.15,'#145288')}
 batch(g)
}
export function vehicle(bus=false,color=0xf43c45){
 let g=new T.Group(),w=2.56,h=bus?2.65:1.64,d=bus?8:4.5
 box(g,color,0,h/2+.11,0,w,h-.22,d,.19)
 box(g,navy,0,h*.7,0,w+.035,h*.43,d+.04,.12)
 box(g,0x245277,0,h*.69,d/2+.025,2.18,h*.3,.025)
 box(g,cream,0,h-.085,0,w+.025,.2,d,.08)
 for(let s of [-1,1]){
 for(let k of [-1,1]){
 rod(g,0x17203b,s*1.22,.42,k*d*.32,.42,.42,.28).rotation.z=pi/2
 rod(g,0xa3bbd3,s*1.37,.42,k*d*.32,.21,.21,.04).rotation.z=pi/2
 box(g,lit,s*.87,.65,k*(d/2+.03),.49,.22,.06,.04)}
 box(g,cream,s*1.29,.91,0,.03,.12,d-.1)
 if(bus)for(let i=0;i<7;i++)box(g,navy,s*1.31,1.89,i-3,.07,1,.1)
 }
 box(g,navy,0,.42,d/2+.04,1.08,.23,.05)
 if(bus)label(g,'08   EXPRESS',0,2.28,4.06,1.75,.35,'#0e1b38','#ffdb39')
 shade(g,4,d+2)
 return batch(g)
}
export function obstacle(type){
 let g=new T.Group()
 if(type==='low'||type==='high'){
 let y=type==='low'?.76:2.34
 for(let s of [-1,1]){
 box(g,navy,s*1.27,y/2,0,.18,y,.28)
 box(g,navy,s*1.27,.11,0,.41,.22,.76)
 ball(g,lit,s*1.27,y+.47,0,.13)}
 box(g,red,0,y,0,2.86,.78,.35,.06)
 for(let i=-3;i<=3;i++)box(g,cream,.38*i,y,.18,.18,.78,.02).rotation.z=-.35
 box(g,navy,0,y,.24,.99,.98,.11,.045)
 for(let s of [-1,1])box(g,lit,s*.18,y,.31,.49,.135,.04).rotation.z=(type==='low'?-1:1)*s*.71
 shade(g,4,1.7)
 }else if(type==='ramp'){
 let v=vehicle(true,0x069ec7);v.position.z=-4;g.add(v)
 let a=group(g,0,1.325,3.5);a.rotation.x=Math.atan(2.65/7)
 box(a,navy,0,-.09,0,2.64,.18,7.49)
 for(let s of [-1,1]){box(a,0xffb721,s*1.31,0,0,.1,.15,7.49)
 for(let i=0;i<5;i++)box(a,cyan,s*.39,.017,i*1.46-2.9,.93,.04,.24).rotation.y=-s*.52}
 return g
 }else if(type==='coin'){
 rod(g,mat(0xffaa04,55),0,0,0,.36,.36,.1,24).rotation.x=pi/2
 ring(g,mat(0xffea67,-1),0,0,.055,.29,.036)
 box(g,lit,0,0,.065,.18,.18,.02).rotation.z=pi/4
 }else{
 let c=type==='shield'?0x00ebff:0xff3882
 ring(g,mat(c,-1),0,0,0,.52,.05)
 obj(g,new T.OctahedronGeometry(.4),c,0,0,0)
 }
 return batch(g)
}

// name, horizon, sky, road, landscape, accent
export const routes=[
 ['Sahil Ekspresi',0xffd4b2,0x35adff,0x515874,0xffb226,0x11cecf],
 ['Mercan Adaları',0xffdf9b,0x00a7ff,0xba7950,0x00bbe2,0xff5167],
 ['Sedir Geçidi',0xffedbc,0x419ddd,0x735443,0x5d9841,0x105952],
 ['Firavun Yolu',0xffca72,0x4eafff,0xc98e57,0xffbc49,0x086483],
 ['Buzul Vadisi',0xf2fbff,0x5b9acc,0x728db6,0xc6eeff,0x259cdd],
 ['Sakura Bahçesi',0xffdbda,0x988dea,0x866779,0xff90bb,0xd32745],
 ['Kızıl Kanyon',0xffc679,0x417abc,0xa35336,0xbb4c2d,0x408358],
 ['Masal Şatosu',0xffe7cb,0x619dea,0x6c7184,0xafa1ae,0x7945c9],
 ['Neon Limanı',0x574d96,0x100d3b,0x292644,0x241d5c,0x0cffff],
 ['Rüzgâr Ovası',0xffebba,0x39a3e2,0x8b6c54,0x92b94b,0xf73632],
 ['Kristal Mağara',0x5364a1,0x15183e,0x413b70,0x332565,0x69efff],
 ['Bambu Ormanı',0xcdf996,0x32acc0,0x6c7650,0x295f42,0xb1d843],
 ['Ay Üssü',0x29264e,0x05091c,0x57596b,0x817d9a,0x06eaff],
 ['Liman Vinçleri',0xffaf67,0x7a74ac,0x526277,0x106b93,0xffad18],
 ['Mantar Krallığı',0xffc6d8,0x865dda,0x89658e,0x688046,0xef274a],
 ['Lav Köprüsü',0xff7138,0x361434,0x423541,0xf34908,0xffba32],
 ['Antik Agora',0xffecbc,0x1aabe3,0xb89c80,0xfde2bf,0x0e8298],
 ['Balon Vadisi',0xffcf9d,0x876dc5,0x836384,0xe0a66f,0xff427b],
 ['Atlantis Tüneli',0x1b9db2,0x004d77,0x245f89,0x147e89,0x57ffe2],
 ['Güneş Halkası',0x943d82,0x170d43,0x342653,0x5f3198,0xffbe21]
]
const original=blocks.slice(),standard=sky.material.fragmentShader

const hills=new T.DodecahedronGeometry(1,0),ice=new T.OctahedronGeometry(1)
const grain=surface(256,256,(ctx,w,h)=>{
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h)
 for(let j=0;j<15000;j++){ctx.fillStyle=j%2?'#744d8422':'#08152914';ctx.fillRect(Math.random()*256,Math.random()*256,1.4,1.4)}
})
grain.wrapT=T.RepeatWrapping;grain.repeat.y=4
const paths=new Map()
let active=0
export function mapLevel(n){
 if(active===n)return
 if(active)for(let b of blocks){b.traverse(v=>{if(v.isInstancedMesh)v.dispose()});b.removeFromParent()}
 else for(let b of original)b.removeFromParent()
 active=n
 const [,fog,az,r,c,a]=routes[n],glow=mat(a,-1),night=[8,10,12,15,18,19].includes(n)
 scene.fog.color.set(fog);scene.fog.density=night?.021:.014
 sky.material.fragmentShader=n?standard.replace('vec3(1.,.57,.29)','vec3('+new T.Color(fog).toArray().join(',')+')').replace('vec3(.045,.52,1.)','vec3('+new T.Color(az).toArray().join(',')+')').replace('vec3(.019,.19,.73)','vec3('+new T.Color(az).toArray().join(',')+')').replace('.21/(r+',night?'0.0/(r+':'.085/(r+'):standard
 sky.material.needsUpdate=true
 blocks.length=0
 if(!n){blocks.push(...original);scene.add(...blocks);return}
 if(!paths.has(r))paths.set(r,new T.MeshLambertMaterial({color:r,map:grain}))
 const floor=paths.get(r),soil=mat(c),post=0x45304b
 let g=new T.Group()
 box(g,floor,0,-.23,0,11,.46,40)
 for(let s of [-1,1]){
 box(g,night?glow:cream,5.14*s,.025,0,.13,.035,40)
 box(g,night?0x222443:post,5.55*s,.05,0,.35,.38,40)
 for(let i=0;i<10;i++){
 let z=i*4-18
 box(g,night?glow:cream,s*1.55,.014,z,.075,.021,1.64)
 box(g,i%2?cream:a,5.56*s,.23,z,.36,.1,4)
 if([1,13,15,19].includes(n))box(g,cream,5.57*s,.6,z,.13,1.14,.13)
 if([1,5,9,11,14].includes(n))box(g,post,0,.005,z,10.6,.012,.049)
 }
 if([1,13,15,19].includes(n))box(g,a,5.57*s,1.06,0,.15,.15,40)
 if(n!==19)box(g,n===15?mat(0xff4b0a,-1):[5,7,16].includes(n)?0x6aa347:soil,27*s,-1.7,0,43,2,40)
 for(let i=0;i<4;i++){
 const z=-15+i*10,x=s*(8+i%2*3),h=5+((i+2)*(n+4)+(s+1))%7
 function B(col,y,w,H,d,X=x,Z=z){return box(g,col,X,y,Z,w,H,d)}
 function R(col,y,t,b,H,X=x,Z=z,k=12){return rod(g,col,X,y,Z,t,b,H,k)}
 function S(col,y,w,H,d,X=x,Z=z){return ball(g,col,X,y,Z,w,H,d,10)}
 function rock(col,y,w,H,d,X=x,Z=z){return obj(g,hills,col,X,y,Z,w,H,d)}
 if(![8,10,12,13,15,18,19].includes(n))rock(n===1?0x36986c:n===4?cream:c,0,9,h*1.2,8,s*(23+i),z)
 switch(n){
 case 1:
 rock(0xfcd68a,-.65,3.4,1.15,3.2);palm(g,x,z,h*.74)
 B(white,.07,3,.18,4,s*16);R(white,2,.04,.06,4,s*16);R(i%2?a:cream,2,.02,1.1,3,s*16,z,3);break
 case 2:
 for(let j=0;j<3;j++){let X=x+s*j*3,Z=z+j*2,H=h-j
 R(post,H*.3,.13,.35,H*.77,X,Z)
 for(let k=0;k<3;k++)R([0x164c34,0x19734c,0x45a14b][k],H*(.47+k*.18),0,2.2-k*.35,H*.48,X,Z,8)}
 rock(0x74867d,.3,1.25,1.18,1.8,s*6.9,z-3);break
 case 3:
 R(0xf0ae47,h*.61,.06,h*1.19,h*1.4,s*19,z,4).rotation.y=pi/4
 B(0xf6c65d,3,1,7,1);B(a,5.9,1.1,.45,1.1);R(0xffe576,7,0,.77,1.1,x,z,4).rotation.y=pi/4
 for(let l=0;l<4;l++)B(a,1+l,.68,.12,1.04);break
 case 4:
 R(0x70b9dc,h*.52,0,5,h*1.5,x*1.74,z,7);R(white,h*1.04,0,2,h*.55,x*1.74,z,7)
 obj(g,ice,a,x,1,z,2,h*.66,2).rotation.z=s*.22
 obj(g,ice,white,x,1,z+2,1,h*.41,1);break
 case 5:
 R(post,1.98,.21,.42,5)
 for(let j=0;j<6;j++)rock(j%2?c:0xffbddb,4.6+sin(j*2),1.79,1.8,1.8,x+cos(j)*1.9,z+sin(j)*1.8)
 B(a,3, .38,6.2,.38,s*6,z-3);B(0x382440,6.1,6.3,.32,.62,s*3.15,z-3);B(a,5.5,6.1,.19,.24,s*3,z-3)
 S(lit,4.73,.31,.46,.31,s*4.8,z-3);break
 case 6:
 for(let k=0;k<5;k++)R(k%2?0xe58045:c,h*(.1+.2*k),3.8-k*.44,4.2-k*.44,h*.21,14*s,z,7)
 R(a,1.38,.16,.27,3,s*7);for(let u of [-1,1]){B(a,1.08,.88,.31,.27,s*7+u*.31);R(a,1.46,.16,.16,.9,s*7+u*.65)}break
 case 7:
 B(c,2.4,2,6,10,s*10);R(0xd7c7b6,3.3,2,2.4,7.6);R(a,8.85,0,2.6,4, x,z,8)
 B(navy,5,.57,1.77,4.1);B(0xfb3855,10.7,1.58,.84,.08,x+s*.7)
 for(let k=-2;k<3;k++)B(c,5.8,2,.9,1,s*10,z+k*2);break
 case 8:
 B(c,h,6,2*h,8,x+s*2);B(facades[i],h*1.44,8,h*3,9,s*18)
 for(let k=0;k<h;k++)B(k%3?glow:mat(0xff2995,-1),k*1.75,6.12,.14,8.08,x+s*2)
 B(mat(0xff468f,-1),4,1,4,1,s*6.6);break
 case 9:
 R(cream,3.5,.93,1.5,8);R(a,8,0,1.48,1.94)
 for(let j=0;j<4;j++){let blade=group(g,x,6,z+1.57);blade.rotation.z=j*pi/2+i*.73;box(blade,white,0,1.65,0,.58,3.5,.14)}
 S(a,6,.45,.45,.34,x,z+1.67)
 for(let k=0;k<6;k++)S(0xffcc28,.11,.41,.55,.49,6.7*s,z+k*1.41);break
 case 10:
 rock(c,7,5,10,6,x+s*2);rock(c,12,10,3.6,7,s*4)
 for(let k=0;k<4;k++)obj(g,ice,k%2?glow:0xac65ff,x,1.4,z+k-2,.82,h*(.62-.08*k),.72).rotation.z=s*(k-1)*.18
 R(a,8.8,1,0,3,s*3);break
 case 11:
 for(let k=0;k<7;k++){let X=x+s*(k%3),Z=z+k-3
 R(k%2?a:0x548d2c,h/2,.146,.24,h+1,X,Z)
 for(let l=0;l<4;l++)R(c,l*2,.256,.25,.115,X,Z)
 S(0x3a9a40,h*.68,1.55,.28,.61,X,Z).rotation.z=k%2?.61:-.71}
 break
 case 12:
 rock(0x6c6486,-.9,4,2,3,x,z-3)
 S(0xd2d7f9,.3,3,h*.39,3,x+s*2);R(0x213b67,1.39,3.06,3.1,.67,x+s*2)
 R(cream,3,.11,.21,7);B(0x17398e,5,3.4,2,.14).rotation.x=-.4;S(glow,6.4,.2,.2,.2)
 S(mat(0x489eff,-1),15,4,4,4,s*22);break
 case 13:
 B(a,5,.74,11,.7);B(a,10,7,.55,.74,x-s*2)
 B(navy,8.4,.06,3,.08,x-2*s);B(i%2?red:0x0eb5c6,6.3,2,1.8,2,x-2*s)
 for(let k=0;k<3;k++)B([0x0074b9,red,0xff9707][(i+k)%3],.6+2.63*k,6,2.55,7,s*16)
 break
 case 14:
 for(let k=0;k<2;k++){let X=x+k*s*3,H=h*(k?.33:.6),Z=z+k*3
 R(cream,H*.44,.5,.83,H,X,Z);S(k?0xad61ea:a,H,2.8,1.8,2.8,X,Z)
 for(let l=0;l<7;l++)S(white,H+.91,.4,.41,.4,X+2.11*cos(l),Z+2.11*sin(l))}
 break
 case 15:
 R(0x302337,h*.51,1.6,5.8,h*1.18,s*15,z,8);R(glow,h*1.09,1.53,1.72,.31,s*15)
 for(let j=0;j<4;j++){rock(0x332238,0,1.23,j+.83,1.31,x,z+j*1.7);S(glow,2+j*1.6,.16,.36,.16,x+cos(j),z+j*1.7)}
 break
 case 16:
 for(let u of [-2.5,2.5]){
 R(cream,3.54,.46,.64,7.3,x,z+u);B(c,7.11,1.68,.57,1.68,x,z+u);B(c,.12,1.86,.81,1.86,x,z+u)}
 B(c,7.74,2,.71,10);B(a,7.6,2.04,.21,10)
 R(cream,9.1,0,3,2.14,x,z,4);break
 case 17:
 R(c,h*.26,.78,1.96,h*.67);R(0xa9715b,h*.62,0,1.29,1.21)
 S(i%2?0xffb119:a,h+4,2.65,3.24,2.65)
 for(let k=0;k<5;k++)S(k%2?cream:0x3d7fdd,h+4,1,3.1,1,x+1.71*cos(k*1.257),z+1.71*sin(k*1.257))
 B(post,h+.5,1.21,1,1.21);break
 case 18:
 for(let j=0;j<4;j++){
 let Y=1.5+j*1.21,X=x+sin(j),Z=z+j
 S([0xffb81c,0xff5f6b,0x73edbf,0xf99955][j],Y,1,.56,.46,X,Z)
 R(0xffad14,Y,.51,0,1,X+1.06,Z,3).rotation.z=-pi/2
 S(navy,Y+.09,.11,.11,.11,X-.44,Z+.4);S(glow,Y+.72,.12,.12,.12,X-.95,Z)}
 R(0x27ab83,1,.3,.83,4,s*7,z+3);break
 case 19:
 obj(g,ice,a,x,h*.65,z,1.45,3,1.45);rock(c,-2,4,2,4)
 S(mat(0xff8c42,-1),h*1.7,4,4,4,s*22);ring(g,glow,s*22,h*1.7,z,6,.18).rotation.x=1.25
 break
 }
 }
 }
 if(n===18||n===19)for(let z=-18;z<20;z+=n===19?10:5)ring(g,glow,0,1,z,6.26,.14)
 if(night)for(let i=0;i<40;i++)ball(g,lit,sin(i*7)*22,7+cos(i*.59)*9,i-20,.046,.046,.046,6)
 batch(g)
 for(let i=0;i<6;i++){let clone=i===0?g:g.clone();blocks.push(clone);scene.add(clone)}
}
