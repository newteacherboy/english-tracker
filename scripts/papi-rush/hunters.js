import * as T from 'three'
import {group,ball,rod,ring,box,obj,mat,line,V,pi,shade,clamp} from './bird'
const {sin,cos}=Math
const black=0x121931,bone=0xfff6d7,gold=0xffbb21,red=0xff2837
// Name, coat, trim, capture, flight height
export const hunt=[
 ['Gözcü',0x2eeaff,0x176bff,'beam',1.9],
 ['Kıskaç',0xff3929,0xffaa31,'bubble',.68],
 ['Bozkurt',0x536688,0xc4ddff,'roots',1],
 ['Kutsal Böcek',0x009395,gold,'sand',1.5],
 ['Buz Mamutu',0x7ab5fb,0xa6faff,'ice',1.1],
 ['Ay Tilkisi',0xffeadb,0xff4472,'petals',.92],
 ['Akrep',0x602843,0xff7d23,'sand',.68],
 ['Kara Şövalye',0x364270,0xc083ff,'cage',1.06],
 ['Neon Motor',0x31307c,0x00ffdf,'grid',.78],
 ['Kraliçe Arı',0xffbd1a,0xff8c15,'honey',1.65],
 ['Kristal Yarasa',0x7631af,0xbf85ff,'ice',1.84],
 ['Bengal Kaplanı',0xff7d1a,0x87e534,'roots',1],
 ['Uçan Daire',0x8291c7,0x7aff84,'beam',2.1],
 ['Liman Korsanı',0x16659b,0xf9b532,'anchor',.96],
 ['Dev Mantar',0xef2457,0xff8ed7,'spores',.95],
 ['Lav Ejderi',0xb72435,0xff8517,'fire',1.58],
 ['Minotor',0x975039,0xf8c565,'cage',1.12],
 ['Fırtına Baykuşu',0x8a563f,0xffd790,'wind',1.8],
 ['Kraken',0x852ed3,0x27e7fb,'bubble',1.48],
 ['Anka',0xff5722,0xffdb38,'fire',1.92]
]
const crystal=new T.OctahedronGeometry(1)
export function createHunter(n){
 const [,c,a,kind,alt]=hunt[n],root=new T.Group(),g=group(root),glow=mat(a,-1)
 const motions=[]
 function joint(p,x,y,z,axis,base,swing,rate,offset=0){
 const j=group(p,x,y,z);motions.push(t=>j.rotation[axis]=base+swing*sin(t*rate+offset));return j
 }
 const orb=(x,y,z,w,h,d,color=c)=>ball(g,color,x,y,z,w,h,d,16)
 const spike=(x,y,z,r,h,color,angle=0)=>{let m=rod(g,color,x,y,z,.012,r,h,10);m.rotation.z=angle;return m}
 const duo=fn=>{for(let s of [-1,1])fn(s)}
 function eyes(y,z,spacing=.245,r=.176,brow=true){
 duo(s=>{
 orb(s*spacing,y,z,r,r*1.14,.104,bone)
 orb(s*(spacing-.024),y-.009,z+.077,r*.57,r*.76,.075,black)
 orb(s*(spacing-.024)-.025,y+.038,z+.144,.031,.031,.015,0xffffff)
 if(brow)box(g,black,s*spacing,y+r*.89,z+.119,r*2.24,.067,.07,.026).rotation.z=s*.31
 })}
 function paws(){
 duo(s=>{for(let j of [-1,1]){
 let leg=joint(g,s*.34,-.25,j*.37,'x',0,.82,14,j*s<0?pi:0)
 ball(leg,c,0,-.2,0,.178,.315,.158)
 ball(leg,black,0,-.5,.05,.17,.138,.218)
 }})}
 function wings(bat=false){
 duo(s=>{
 let w=joint(g,s*.36,.13,-.09,'z',s*.21,s*.67,bat?12:n===9?29:8)
 for(let i=0;i<4;i++){
 let feather=ball(w,bat?i%2?0x301c60:c:n===9?0xddfaff:i%2?a:c,s*(.46-i*.035),.18-i*.154,0,.62-.064*i,.156,.106,13)
 feather.rotation.z=s*(.45-i*.27)
 }
 if(bat)rod(w,a,s*1.01,.46,0,.01,.105,.34).rotation.z=-s*.72
 })}
 if([2,5,11].includes(n)){
 orb(0,-.08,-.24,.55,.52,.82);paws()
 orb(0,.165,.34,.65,.566,.51)
 duo(s=>{
 if(n===11){
 orb(.471*s,.593,.32,.184,.178,.09,black)
 for(let j=0;j<3;j++)spike(s*(.58-.032*j),.26-j*.16,.61,.07,.31,black,s*1.55)
 }else{
 spike(.412*s,.678,.29,.24,.56,c,-.23*s)
 spike(.412*s,.688,.454,.12,.32,n===5?a:black,-.23*s)
 }
 orb(.14*s,.006,.797,.211,.154,.142,bone)
 if(n===5)orb(.46*s,.083,.696,.13,.048,.055,a)
 })
 if(n===11)for(let j of [-1,0,1])spike(.152*j,.573,.706,.063,.28,black,pi)
 orb(0,.077,.925,.114,.085,.063,black);eyes(.243,.784)
 for(let k=n===5?-2:0;k<=(n===5?2:0);k++){
 let tail=joint(g,0,-.08,-.66,'z',k*.55,.18,5)
 ball(tail,c,0,.56,-.26,.174,.625,.234);ball(tail,bone,0,1.08,-.27,.13,.225,.16)
 }
 }else if(n===1||n===6){
 orb(0,0,0,.69,.407,.51)
 duo(s=>{
 for(let j=-1;j<=1;j++){
 const leg=joint(g,.43*s,-.05,j*.27,'x',0,.67,18,j*2+s)
 rod(leg,c,s*.23,-.14,0,.088,.052,.62).rotation.z=-s*.92
 rod(leg,c,s*.48,-.39,0,.077,.018,.45).rotation.z=s*.25
 }
 const claw=joint(g,.51*s,.045,.07,'z',s*.23,.22,8,s)
 ball(claw,c,.36*s,.09,.24,.29,.24,.23)
 for(let j of [-1,1])ball(claw,j>0?c:a,s*(.35+j*.12),.296,.25,.109,.239,.142).rotation.z=-j*s*.42
 })
 eyes(.32,.303)
 if(n===6){
 for(let i=0;i<=9;i++)orb(.49*sin(i*.35),.15+i*.124,-.5+i*.073,.14,.16,.141,i%2?c:a)
 spike(-.08,1.21,.28,.136,.41,glow,2.87)
 }
 }else if(n===3||n===9||n===10||n===15||n===17||n===19){
 orb(0,-.08,-.11,.453,.54,.62);orb(0,.18,.31,.509,.472,.438)
 wings(n===10||n===15)
 if(n===9){for(let i=0;i<3;i++)orb(0,-.22,.046-i*.205,.458,.41,.089,black)
 duo(s=>{rod(g,black,.182*s,.67,.23,.012,.031,.355).rotation.z=-s*.41;orb(.26*s,.836,.24,.06,.068,.06,black)})}
 if(n===10||n===15)duo(s=>spike(.366*s,.619,.227,.186,.55,a,-s*.36))
 if(n===3){spike(0,.604,.32,.118,.7,gold);duo(s=>orb(.35*s,-.121,.12,.153,.438,.39,gold))}
 if(n===17||n===19){
 spike(0,.003,.81,.129,.255,gold,pi)
 duo(s=>{orb(.231*s,.257,.69,.241,.245,.093,n===17?bone:a)
 spike(.35*s,.56,.26,.147,.427,c,-.6*s)})
 }
 if(n===19)for(let i=-2;i<=2;i++)spike(.131*i,.688,.24,.123,.72-.12*Math.abs(i),i%2?c:glow,-.229*i)
 if(n===15){orb(0,.002,.704,.32,.134,.228,a);duo(s=>{orb(.128*s,.072,.89,.047,.029,.044,black);spike(.19*s,-.092,.825,.046,.166,bone,pi)})}
 eyes(.256,n===17||n===19?.765:.686,.213,n===17?.184:.14)
 }else if(n===4||n===16){
 paws();orb(0,-.04,-.168,.605,.62,.743);orb(0,.248,.28,.585,.53,.524)
 duo(s=>{
 orb(.617*s,.194,.049,.251,.37,.17,n===4?0x4488c7:c)
 line(g,bone,[V(.32*s,n===4?-.052:.56,.52),V(.69*s,n===4?-.196:.64,.76),V(.8*s,n===4?.148:1.075,.8)],.085)
 })
 if(n===4){let trunk=joint(g,0,.084,.737,'z',0,.231,5)
 line(trunk,c,[V(0,0,0),V(0,-.57,.084),V(0,-.608,.394)],.128)}
 else{orb(0,.036,.738,.31,.183,.225,0xe29876);ring(g,gold,0,-.09,.957,.115,.027)}
 eyes(.339,.713)
 }else if(n===7||n===13){
 orb(0,-.225,0,.49,.565,.386);paws()
 if(n===7){
 orb(0,.46,0,.536,.578,.513);box(g,black,0,.47,.414,1,.317,.222,.1)
 for(let i=-2;i<=2;i++)box(g,0xb2b6cc,i*.12,.174,.478,.045,.26,.071)
 duo(s=>{box(g,glow,s*.21,.459,.544,.285,.071,.042).rotation.z=.225*s;orb(s*.557,0,.023,.241,.26,.313)})
 orb(0,1.001,-.132,.13,.348,.264,a)
 rod(g,bone,-.739,.428,.31,.023,.094,1.43)
 box(g,gold,-.739,-.082,.31,.396,.071,.12)
 rod(g,c,.568,-.146,.392,.39,.39,.146,7).rotation.x=pi/2
 }else{
 orb(0,.332,0,.554,.511,.468,0xda895c)
 box(g,black,0,.706,0,1.49,.134,.834,.061)
 box(g,black,0,.874,0,.963,.341,.61,.095);orb(0,.88,.32,.125,.112,.038,bone)
 eyes(.39,.406);orb(.204,.39,.535,.221,.215,.078,black)
 orb(0,.109,.304,.438,.289,.234,0x613234)
 ring(g,gold,-.57,.072,.023,.118,.028);ring(g,0xc8deee,.657,-.157,.12,.172,.042)
 }
 }else if(n===8){
 for(let s of [-1,1]){
 rod(g,black,0,-.32,s*.564,.418,.418,.303).rotation.z=pi/2
 ring(g,glow,.162,-.32,s*.564,.274,.032).rotation.y=pi/2
 box(g,c,s*.386,.137,.287,.435,.297,.739,.081)
 }
 box(g,c,0,.047,0,.744,.523,1.361,.134)
 box(g,glow,0,.158,.692,.51,.149,.078)
 orb(0,.685,-.095,.458,.447,.444);box(g,black,0,.682,.21,.821,.251,.252,.095)
 box(g,glow,0,.683,.339,.664,.069,.045)
 }else if(n===12){
 orb(0,.16,0,.555,.55,.55,0x9aeada)
 rod(g,c,0,0,0,.61,1.016,.33,32);rod(g,black,0,-.232,0,1,.57,.195,32)
 ring(g,glow,0,-.168,0,.98,.042).rotation.x=pi/2
 eyes(.338,.42,.18,.123)
 }else if(n===14){
 orb(0,-.201,0,.532,.712,.46,bone)
 orb(0,.532,0,1,.621,.91)
 for(let i=0;i<9;i++)orb(.82*cos(i*2.4),.731+.137*sin(i),.75*sin(i*2.4),.133,.129,.128,bone)
 duo(s=>orb(.31*s,-.762,.051,.234,.145,.294,c));eyes(-.093,.398)
 }else if(n===18){
 orb(0,.244,0,.705,.714,.62);eyes(.195,.559)
 for(let j=0;j<8;j++){
 let angle=j*pi/4,arm=joint(g,.326*cos(angle),-.14,.326*sin(angle),'z',0,.44,6,j)
 line(arm,c,[V(0,0,0),V(.248*cos(angle),-.501,.248*sin(angle)),V(.625*cos(angle),-.422,.625*sin(angle))],.116)
 ball(arm,a,.625*cos(angle),-.42,.625*sin(angle),.109)
 }
 ring(g,a,0,-.052,.569,.101,.039)
 }
 g.traverse(o=>{if(o.isMesh)o.castShadow=true})
 const ground=shade(root,2.54,1.72,0,-alt+.041,0,.6)
 return {root,alt,update(t,run){
 motions.forEach(fn=>fn(t))
 ground.visible=run&&alt<1.4
 g.position.y=(alt>1.4?.13*sin(t*5):run?.11*Math.abs(sin(t*13)):.04*sin(t*3))
 g.rotation.z=sin(t*5+n)*.064
 g.rotation.y=n===8?.61:0
 }}
}

export function trapSet(scene){
 const main=group(scene),shell=ball(main,new T.MeshPhongMaterial({color:0xffffff,transparent:true,opacity:.25,depthWrite:false,shininess:88}),0,1.32,0,1.39,1.54,1.39,30)
 const bars=[],bits=[],hoops=[],colors=[mat(0xffffff,-1).clone(),mat(0xff6700).clone()]
 for(let i=0;i<10;i++){
 const bar=group(main);bar.rotation.y=2*pi*i/10
 const block=box(bar,colors[1],0,0,1.06,.094,1,.094)
 const ice=obj(bar,crystal,colors[1],0,0,1,.374,1,.34)
 bars.push({bar,block,ice})
 }
 for(let i=0;i<4;i++)hoops.push(ring(main,colors[0],0,0,0,1,.042))
 for(let i=0;i<23;i++)bits.push(obj(main,crystal,colors[i%2],0,0,0))
 return (n,t,hero,grab,rise)=>{
 const [,,accent,kind]=hunt[n]
 main.visible=grab>0
 if(!main.visible)return
 const tint=kind==='bubble'?0x4cfbff:kind==='ice'?0x6ffbff:kind==='roots'?0x66bf36:accent
 colors[0].color.set(tint);colors[1].color.set(tint)
 main.position.copy(hero.position)
 const cage=['anchor','cage','grid'].includes(kind),ice=kind==='ice',bubble=['bubble','spores','honey'].includes(kind)
 shell.visible=bubble;shell.scale.setScalar(1.53*grab);shell.material.color.set(tint)
 for(let [i,{bar,block,ice:icicle}] of bars.entries()){
 bar.visible=ice||cage
 block.visible=cage;icicle.visible=ice
 let h=(ice?1.65+.65*sin(i*9):2.75)*grab
 block.scale.y=h;block.position.y=h*.5;icicle.scale.y=h*.68;icicle.position.y=h*.42
 }
 for(let [i,o] of hoops.entries()){
 o.visible=!bubble&&!ice
 o.rotation.x=pi/2+(cage?0:.139*sin(t*6+i))
 o.rotation.y=cage?0:.21*cos(t*5+i)
 o.position.y=cage?(.1+i*.88)*grab:kind==='roots'?(.19+i*.372)*grab:kind==='fire'?.12+.26*i:((i*.68+t*1.55)%2.72)
 o.scale.setScalar(grab*(cage?1.07:kind==='wind'?.82+i*.21:1.086+.132*sin(t*4+i)))
 }
 for(let [i,o] of bits.entries()){
 let a=i*2.4+t*(kind==='wind'?10:4),f=(t*.9+i/23)%1,r=1.23*grab
 o.position.set(r*sin(a),f*(kind==='fire'?1.66:2.86),r*cos(a))
 o.rotation.set(t,i,t*3)
 o.scale.set(.087,kind==='fire'?.34:kind==='petals'?.153:.088,.071).multiplyScalar(grab)
 }
 }
}
