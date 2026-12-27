import * as T from 'three'
import {group,box,rod,ball,mat,shade,pi,ring,obj,surface} from './bird'
import {batch,scene,label} from './city'
// Each cell is a 40 m section, aligned to the existing world chunks.
const layouts=[
 'ORMMRO','BWWWBB','OFNNOF','SDDSSR','IIIRRI','BFWWFB','RNNRRS','FDDDFB','RMMXXR','BFRRFB',
 'INNNII','FFBBNF','XXRMMX','RRMWWR','FWWBFF','LLNNLL','DDRMRD','BIRRIB','WWWWWW','XXMXXM'
]
const section=(n,d)=>layouts[n][((Math.floor((d+20)/40)%6)+6)%6]
export const onRail=(n,d)=>'RMN'.includes(section(n,d))
const metal=0x152945,ivory=0xe8f2f5,amber=mat(0xffbd2a,-1),white=mat(0xeaffff,-1),blue=mat(0x32efff,-1)
const accents={M:0x65f3ff,N:0xffba2c,D:0xffc568,L:0xff5022,X:0xc560ff,I:0x91fffb,W:0x46ffff}
const walls={M:0x243654,N:0x442e32,D:0xc28550,L:0x39233b,X:0x17193b,I:0x4985bf,W:0x046c90}
const cache={},layers=[]
let active=-1
const seaMap=surface(512,256,(c,w,h)=>{
 let bg=c.createLinearGradient(0,0,0,h)
 bg.addColorStop(0,'#00d5dc');bg.addColorStop(.4,'#0876ab');bg.addColorStop(1,'#022450');c.fillStyle=bg;c.fillRect(0,0,w,h)
 for(let i=0;i<22;i++){let x=i*26;c.fillStyle='#88feff0d';c.beginPath();c.moveTo(x,0);c.lineTo(x+8,0);c.lineTo(x+45,225);c.lineTo(x+26,225);c.fill()}
 for(let i=0;i<450;i++){c.fillStyle='#acffff60';c.beginPath();c.arc(Math.random()*w,Math.random()*h,Math.random()*1.8,0,pi*2);c.fill()}
})
const ocean=new T.MeshBasicMaterial({map:seaMap}),rock=new T.DodecahedronGeometry(1)
function build(k){
 const g=new T.Group(),b=(...args)=>box(g,...args)
 const rail='RMN'.includes(k),tube=walls[k],glow=mat(accents[k]||0xffca55,-1)
 if(rail){
 b(0x4a4a62,0,.021,0,10.55,.025,40)
 for(let j=-19;j<20;j+=2)b(0x302536,0,.044,j,10.27,.025,.34)
 for(let l of [-3.1,0,3.1])for(let s of [-1,1]){
 b(0x172236,l+s*.95,.068,0,.21,.055,40)
 b(0xc1d0de,l+s*.95,.102,0,.126,.014,40)}
 for(let s of [-1,1]){
 b(0xffb021,s*5.07,.08,0,.2,.051,40)
 b(metal,s*5.12,1.77,-14,.1,3.55,.15)
 b(metal,s*5.12,3.22,-14,.51,1.41,.42)
 for(let j=0;j<3;j++)ball(g,[mat(0x31ffad,-1),amber,mat(0xff3342,-1)][j],s*5.12,2.82+j*.41,-13.77,.157,.157,.09)
 }
 }
 if(k==='B'||k==='F'||k==='S'){
 for(let j=-19;j<20;j+=2)b(k==='S'?0xf2ab59:k==='B'?0x754737:0x444a28,0,.025,j,10.1,.01,.066)
 for(let s of [-1,1])for(let z=-18;z<20;z+=6){
 b(0xffe1ae,s*4.67,.029,z,.25,.03,1.2).rotation.y=-s*.45
 }
 }
 if(!tube)return batch(g)
 const water=k==='W',stone='LNID'.includes(k)
 b(water?0x075071:tube,0,7.89,0,11.6,.22,40)
 if(!rail){
 b(water?0x086984:k==='X'?0x323261:0x42445a,0,.031,0,10.4,.02,40)
 for(let z=-18;z<20;z+=4){
 b(0x203657,0,.044,z,10.38,.004,.055)
 for(let s of [-1,1])b(glow,1.55*s,.051,z,.057,.011,1.85)
 }}
 for(let s of [-1,1]){
 b(water?ocean:tube,s*5.34,3.95,0,.21,8,40)
 b(metal,s*5.08,.34,0,.49,.62,40)
 b(glow,s*4.82,.55,0,.045,.115,40)
 b(glow,s*2.38,7.66,0,.137,.09,40)
 if(!water)b(0x152644,s*4.42,6.95,0,2.77,.37,40).rotation.z=-s*.78
 for(let z=-17.5;z<20;z+=5){
 if(water){
 for(let u=0;u<3;u++){
 let h=1.7+u*1.39+.45*Math.cos(z+u*4+s),Z=z+Math.sin(u*3.8)*1.48,col=[0xffbc2c,0x4cffe1,0xff627d][u]
 ball(g,col,s*5.03,h,Z,.12,.22,.49,10)
 rod(g,col,s*5.03,h,Z-.524,.01,.263,.39,3).rotation.x=pi/2
 ball(g,metal,s*4.908,h+.05,Z+.26,.03,.047,.055,8)
 for(let r=0;r<3;r++)ball(g,white,s*5.01,h+.11+r*.2,Z+.59+r*.08,.038+r*.01,undefined,undefined,7)
 }
 for(let r=0;r<5;r++)ball(g,r%2?0xf65194:0x16d0aa,s*4.96,.85,z+r*.3,.15,.33+r*.083,.17,9).rotation.x=.29*Math.cos(r)
 }else if(stone){
 for(let u=0;u<4;u++)obj(g,rock,tube,s*5.42,u*1.87+.84,z,.77,1.67,3.21)
 b(glow,s*4.51,2.84,z,.135,1.24,.24)
 }else{
 b(metal,s*5.13,3.31,z,.3,6.5,.32)
 b(glow,s*4.95,3.83,z,.09,3.54,.104)
 for(let j=0;j<2;j++)b(glow,s*5.11,1.65,z+j*.58,.108,.292,.92).rotation.x=-.5
 }
 b(white,s*1.66,7.57,z,1,.095,.34)
 }
 }
 for(let z=-20;z<20;z+=10){
 if(water||k==='X'){
 ring(g,metal,0,2.24,z,5.51,.211)
 ring(g,glow,0,2.24,z+.042,5.322,.074)
 }else{
 b(metal,0,7.56,z,8.61,.34,.39)
 for(let s of [-1,1])b(glow,3.99*s,6.64,z,.13,2.64,.17).rotation.z=s*.79
 }
 }
 return batch(g)
}
export function environment(level,dist){
 if(level!==active){
 active=level
 for(let layer of layers)layer.removeFromParent()
 layers.length=0
 for(let i=0;i<6;i++){
 let k=section(level,i*40)
 let lib=cache[k]??=[]
 let index=layouts[level].slice(0,i).split(k).length-1
 if(!lib[index])lib.push(index?lib[0].clone():build(k))
 layers.push(lib[index]);scene.add(lib[index])
 }
 }
 layers.forEach((b,i)=>{b.position.z=((dist-i*40+2080)%240)-160;b.visible=b.position.z<33&&b.position.z> -126})
}
export function trains(templates){
 for(let [id,tint] of [['express',0xf5443b],['metro',0x0ab7df]]){
 const g=new T.Group(),b=(...p)=>box(g,...p)
 b(ivory,0,1.69,0,2.74,3.13,10,.29)
 b(tint,0,1.56,0,2.78,2.73,10.09,.23)
 b(metal,0,2.03,0,2.796,1.46,10.14,.21)
 b(0x345479,0,1.96,5.084,2.22,.83,.043,.02)
 b(0x15203c,0,.411,5.05,2.34,.41,.19)
 b(0x728391,0,3.26,0,1.83,.23,6)
 label(g,id==='metro'?'M • 07':'RUSH • 01',0,2.59,5.11,1.8,.32,'#152945','#ffd342')
 for(let s of [-1,1]){
 b(white,s*.891,.986,5.081,.567,.209,.06)
 b(amber,s*1.209,1.01,5.08,.061,.37,.053)
 for(let j=-4;j<=4;j+=2){
 b(ivory,s*1.41,1.93,j,.036,1.73,.126)
 rod(g,metal,1.26*s,.273,j,.292,.292,.26).rotation.z=pi/2
 }
 for(let j=0;j<4;j++)b(white,s*1.403,2.09,-3+j*2,.01,.077,1.32)
 }
 shade(g,3.8,11);templates[id]=batch(g)
 }
}

export function cargoModels(templates){
 for(let id of ['cart','fan','reef','slag','arch','duct','fence','iceberg']){
 let g=new T.Group()
 const B=(...p)=>box(g,...p),steel=0x354465,stone=new T.DodecahedronGeometry(1)
 if(id==='cart'){
 for(let s of [-1,1])for(let j of [-1,1]){
 rod(g,metal,s, .34,j*.72,.325,.325,.18).rotation.z=Math.PI/2
 rod(g,0x90a9b6,s*1.12,.34,j*.72,.155,.155,.057).rotation.z=Math.PI/2}
 B(0x6b4d3f,0,1.13,0,2.49,1.46,2.27)
 for(let y of [.53,1.64,1.88])B(steel,0,y,0,2.62,.16,2.36)
 for(let s of [-1,1])B(0xf3b537,s*.79,1,1.18,.21,1.26,.09)
 for(let j=-2;j<=2;j++)obj(g,stone,j%2?0x354365:0x181f39,.436*j,1.98,.16*Math.sin(j),.51,.6+.26*Math.cos(j*3),.89)
 }
 if(id==='reef'||id==='iceberg'||id==='slag'){
 const hot=id==='slag',reef=id==='reef'
 for(let i=-2;i<=2;i++){
 let h=1.32+.39*Math.cos(i*2)
 let c=hot?0x622838:reef?0xec5073:0x90deff
 if(reef){
 rod(g,0xe35248,i*.482,h,0,.107,.18,h*2)
 for(let s of [-1,1]){
 const a=group(g,i*.48,h*1.31+s*.23,0)
 rod(a,c,s*.21,0,0,.082,.126,.54).rotation.z=s*1.03
 ball(a,0xffb970,s*.44,-.12,0,.104)
 }
 ball(g,0xff9e78,i*.482,h*2,0,.167)
 }else{
 obj(g,stone,c,i*.48,h*.7,0,.486,h*1.2,.761).rotation.z=-i*.1
 rod(g,hot?amber:white,i*.46,h*.84,.578,.016,.086,h*1.05).rotation.z=-i*.09
 }
 }
 }
 if(id==='fan'){
 B(steel,0,1.39,0,2.65,2.75,1.32)
 ring(g,blue,0,1.43,.741,1.14,.088)
 for(let j=0;j<6;j++){let blade=group(g,0,1.43,.76);blade.rotation.z=Math.PI*j/3;box(blade,0x839db1,0,.68,0,.416,.81,.081,.039).rotation.z=-.24}
 ball(g,amber,0,1.43,.883,.26)
 }
 if(id==='arch'||id==='duct'){
 for(let s of [-1,1])B(id==='arch'?0xdfb56f:metal,s*1.36,1.65,0,.27,3.31,.51)
 if(id==='arch'){
 B(0xca9059,0,2.89,0,2.97,1.45,.84)
 for(let j=-3;j<4;j++)rod(g,0xffcf6e,.409*j,2.16,0,.182,.01,.446,4)
 }else{
 for(let i=0;i<3;i++)rod(g,i===1?0xff6027:steel,0,2.26+.6*i,0,.32,.32,2.93).rotation.z=pi/2
 for(let s of [-1,1])B(amber,s*1,2.84,.332,.14,1.84,.043)
 }
 }
 if(id==='fence'){
 for(let j=-3;j<=3;j++)B(0x885532,j*.4,.56,0,.35,1.11,.13)
 for(let y of [.23,.86])B(0xe4b879,0,y,.11,2.88,.14,.15)
 }
 if(['arch','duct','fence'].includes(id)){
 let low=id==='fence',y=low?.76:2.69
 B(metal,0,y,.47,1.03,.87,.08)
 for(let s of [-1,1])B(white,.192*s,y,.53,.52,.132,.034).rotation.z=(low?-1:1)*s*.62
 }else label(g,'×',0,1.31,id==='cart'?1.26:1.01,.82,.82,'#d33142')
 shade(g,3.2,2.68)
 templates[id]=batch(g)
 }
}
