import * as T from 'three'
import {ball,box,rod,mat,group,ring,obj,pi,shade} from './bird'
import {batch,label} from './city'
export const cast=[
 ['Papi',0,0x03c8ba,0xe92235,'Kristalin koruyucusu'],
 ['Misket',1500,0xf19831,0x1d61eb,'Sokakların çevik kedisi'],
 ['Ponçik',2800,0xffb7de,0x9137d8,'Baharın pembe tavşanı'],
 ['Kuzey',4500,0xf7f4ed,0x1298e5,'Buzulların kutup ayısı'],
 ['Kıvılcım',6800,0xf05b24,0x183360,'Kanyonların kızıl tilkisi'],
 ['Bambu',9500,0xf6f6ed,0x11a766,'Ormanın meraklı pandası'],
 ['Alev',13500,0x804de8,0xff8a16,'Lav köprüsünün ejderhası']
]
const ink=0x122043,cream=0xfff3df
export function costumes(bird,hero){
 const {head,body,crest,wings,beakGroup}=bird
 const parts=[]
 hero.traverse(o=>{if(o.isMesh)parts.push([o,o.material,o.material.color.getHex()])})
 let faces=cast.map(([,price,c],i)=>{
 let g=group(head)
 if(!i)return g
 for(let s of [-1,1]){
 if(i===1||i===4){
 let ear=group(g,.38*s,.43,-.02);ear.rotation.z=-s*.28
 rod(ear,i===4?ink:c,0,.06,0,.02,.26,i===4?.6:.45,4).rotation.y=pi/4
 rod(ear,0xffada6,0,.04,0,.01,.145,.34,4).position.z=.092
 if(i===1)for(let j=0;j<3;j++)box(g,ink,s*.486,-.19-.054*j,.46,.29,.014,.014).rotation.z=s*(.2-j*.19)
 if(i===4)ball(g,cream,s*.403,-.23,.41,.2,.095,.15).rotation.z=s*.35
 }else if(i===2){
 let e=group(g,s*.26,.59,0);e.rotation.z=-s*.23
 ball(e,c,0,.15,0,.142,.403,.14);ball(e,0xf873a7,0,.16,.083,.087,.316,.071)
 }else if(i===3||i===5){
 ball(g,i===5?ink:c,s*.41,.421,0,.216,.231,.169)
 ball(g,i===5?0x3c4057:0xfdbba5,s*.41,.435,.109,.139,.139,.095)
 if(i===5)ball(g,ink,s*.231,-.056,.538,.25,.293,.082).rotation.z=s*.24
 }else{
 rod(g,0xffc040,s*.38,.59,-.014,.01,.146,.5).rotation.z=-s*.41
 for(let j=0;j<3;j++)rod(g,0xff8c35,0,.55-.11*j,-.2*j,.01,.1,.31).rotation.x=-j*.34
 }
 ball(g,i===6?0xe3bdff:cream,s*.087,-.244,.626,.14,.103,.115)
 }
 ball(g,ink,0,-.303,.634,.087,.086,.043)
 ball(g,0xff6479,0,-.346,.665,.055,.029,.024)
 ball(g,i===2?0xf06b87:ink,0,-.179,.733,.077,.056,.056)
 return g})
 const tails=cast.map(([,price,c],i)=>{
 const g=group(body,0,.26,-.39)
 if(!i)return g
 if(i===1||i===4){
 const curve=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(-.3,.06,-.34),new T.Vector3(-.56,.23,-.55),new T.Vector3(-.65,.53,-.54)])
 obj(g,new T.TubeGeometry(curve,14,i===4?.147:.072,8,false),c,0,0,0)
 ball(g,i===4?cream:ink,-.64,.54,-.54,i===4?.145:.075,i===4?.18:.092,i===4?.145:.075)
 }else if(i===6){
 ball(g,c,0,.06,-.32,.16,.15,.56).rotation.x=.14
 for(let k=0;k<4;k++)rod(g,0xffb32a,0,.22,-.22*k,.008,.102,.29)
 }else ball(g,i===5?ink:cream,0,.04,-.19,i===2?.233:.154)
 return g
 })
 const originalTail=body.children.filter(o=>o.isMesh&&o.position.z===-.461)
 return i=>{
 let [,price,c,accent]=cast[i]
 faces.forEach((g,j)=>g.visible=i===j);tails.forEach((g,j)=>g.visible=i===j);originalTail.forEach(o=>o.visible=!i);crest.forEach(o=>o.visible=!i);beakGroup.visible=!i
 for(let [o,m,hex] of parts){
 o.material=!i?m:[0x03c8ba,0x01a5b3,0x009fae,0x03b6bb].includes(hex)?mat(c):[0x73edcf,0x88f5d9].includes(hex)?mat(i===6?0xbd91ff:cream):hex===0xf52e42?mat(accent):m
 }
 wings.forEach(w=>w.children.forEach((v,j)=>{if(i)v.material=mat(i===5?ink:j%2?accent:c)}))
 bird.outfit([c,accent])
 }
}
export const gifts={
 turbo:['Turbo',0xffaa00,'»'],shield:['Kalkan',0x04e8ff,'S'],magnet:['Mıknatıs',0xfc3468,'M'],double:['Çifte altın',0xffae12,'×2'],
 slow:['Ağır çekim',0x6263ff,'T'],cache:['Altın kesesi',0xffbd15,'+20'],heart:['İkinci şans',0xf33364,'♥'],smoke:['Kaçış',0x0aba85,'»']
}
export const small=['low','logs','cones','ice','barrels','tire','box'],tall=['high','pipe','laser','sign'],walls=['bus','lorry','rock','cargo']
export function extras(target){
 for(let [id,[name,c,txt]] of Object.entries(gifts)){
 const g=new T.Group(),str='#'+c.toString(16).padStart(6,'0')
 rod(g,c,0,0,0,.57,.57,.25,8).rotation.x=pi/2
 ring(g,mat(c,-1),0,0,.15,.54,.064);ring(g,mat(cream,-1),0,0,.168,.47,.026)
 if(id==='turbo'){
 const bolt=new T.Shape()
 bolt.moveTo(.19,.44);bolt.lineTo(-.3,-.06);bolt.lineTo(-.05,-.06);bolt.lineTo(-.18,-.43);bolt.lineTo(.31,.086);bolt.lineTo(.04,.086);bolt.closePath()
 obj(g,new T.ShapeGeometry(bolt),mat(0xfffeef,-1),0,0,.177)
 ring(g,mat(0xfff782,-1),0,0,.14,.66,.033)
 }else label(g,txt,0,0,.18,.72,.58,str,'#10203a')
 target[id]=batch(g)
 }
 for(let k of [...small,...tall,...walls]){
 if(target[k])continue
 const g=new T.Group(),orange=0xff6911,cyan=mat(0x00faff,-1)
 const B=(c,x,y,z,w,h,d)=>box(g,c,x,y,z,w,h,d)
 if(tall.includes(k)){
 for(let s of [-1,1])B(ink,1.31*s,1.62,0,.21,3.24,.48)
 if(k==='pipe')rod(g,0xdaa51e,0,2.44,0,.49,.49,2.95).rotation.z=pi/2
 if(k==='sign'){B(ink,0,2.61,0,2.91,1.41,.31);label(g,'KAY',0,2.82,.17,1.72,.64,'#122043')}
 if(k==='laser')for(let i=0;i<4;i++)B(mat(0xff1949,-1),0,1.95+i*.32,0,2.64,.11,.14)
 for(let s of [-1,1])B(cyan,s*.235,2.26,.56,.63,.15,.09).rotation.z=s*.64
 }else if(walls.includes(k)){
 if(k==='rock')for(let s of [-1,0,1])obj(g,new T.DodecahedronGeometry(1),0x63516c,s*.7,1.16,0,.72,s?1.16:1.68,1.32)
 else{
 B(k==='lorry'?orange:0xcf3534,0,1.56,0,2.8,2.99,3.75)
 for(let i=-2;i<=2;i++)B(0xff9662,i*.54,1.66,1.91,.083,2.7,.095)
 if(k==='lorry')for(let s of [-1,1]){B(ink,s, .35,0,.56,.75,4.2);B(cream,s,.66,2,.42,.22,.08)}
 }
 label(g,'×',0,1.53,2.03,1.09,1.09,'#ca253b')
 }else{
 if(k==='logs')for(let i=0;i<2;i++)rod(g,0x955022,0,.29+i*.55,0,.29,.29,2.7,10).rotation.z=pi/2
 if(k==='ice')for(let i=-2;i<3;i++)rod(g,0x4dc8fa,i*.52,.55,0,.04,.39,1.22,5)
 if(k==='box'){B(0xad5f26,0,.54,0,2.63,1.09,.89);for(let s of [-1,1])B(0xfab251,s*.62,.56,.45,1.56,.14,.1).rotation.z=s*.62}
 if(k==='cones')for(let i=-1;i<2;i++){B(ink,i,.058,0,.79,.13,.8);rod(g,orange,i,.61,0,.052,.34,1);rod(g,cream,i,.62,0,.136,.226,.29)}
 if(k==='barrels')for(let j=-1;j<2;j++){rod(g,0xcd3538,j,.54,0,.44,.44,1.07);for(let i of [.21,.88])rod(g,cream,j,i,0,.45,.45,.084)}
 if(k==='tire')for(let j of [-1,0,1])ring(g,ink,j,.54,0,.37,.154)
 for(let s of [-1,1])B(cyan,s*.175,.72,.63,.51,.12,.05).rotation.z=-s*.65
 }
 shade(g,4,2.2);target[k]=batch(g)
 }
}
