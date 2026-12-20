import {landmarks} from './places'
import * as T from 'three'
const pi=Math.PI,sin=Math.sin,cos=Math.cos
export function fallback(canvas){
 const c=canvas.getContext('2d'),still=document.createElement('canvas')
 let ctx=c,W,H,dpr=1,last=''
 function oval(x,y,w,h,color,rot=0){ctx.beginPath();ctx.ellipse(x,y,w,h,rot,0,2*pi);ctx.fillStyle=color;ctx.fill()}
 function poly(a,color,edge,line=1){ctx.beginPath();ctx.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);ctx.closePath();ctx.fillStyle=color;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=line;ctx.stroke()}}
 function path(a,color,line=1){ctx.beginPath();ctx.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke()}
 function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 function grad(y,h,...colors){let g=ctx.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function shape(x,y,k,fn){ctx.save();ctx.translate(x,y);ctx.scale(k,k);fn();ctx.restore()}
 function back(world,ride,stage){
 still.width=W;still.height=H;ctx=still.getContext('2d')
 let seed=450+937*(stage-1),r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let [sky,sky2,forest,light,dark,water]=[['#42bdfa','#ffe9a0','#11876e','#9fdf4b','#115458','#15bac9'],['#3eacff','#ffdb8d','#bd6740','#ffca62','#6f3d48','#43c9ca'],['#478ce2','#e4fcff','#6199c8','#e1feff','#244889','#80e8ff'],['#ff7d70','#ffe097','#238973','#a6de66','#244655','#2184d3'],['#5127b4','#ffbbcd','#6158a5','#f481ff','#393177','#8a64d7']][world]
 rect(0,0,W,H,grad(0,.54*H,sky,sky2))
 let u=H/760
 if(stage!==1){
 const dusk=stage%5===0||world===4
 rect(0,0,W,H,grad(0,.53*H,dusk?'#282679':['#fa8b65','#24bdec','#626dea','#128ddf'][stage%4],dusk?'#ff91ab':sky2))
 const sunX=W*(.5+.29*sin(stage)),sunY=H*(.15+.06*cos(stage))
 for(let j=3;j>=0;j--)oval(sunX,sunY,(37+j*16)*u,(37+j*16)*u,j?'#fffac627':'#fffbca')
 if(dusk)for(let j=0;j<70;j++)oval(r()*W,r()*H*.32,2,2,'#fffdeb')
 }
 for(let j=0;j<(stage===1?16:5);j++){let x=r()*W,y=(.07+r()*.23)*H;for(let i=0;i<5;i++)oval(x+i*33*u,y,53*u,(i===2?37:12+r()*12)*u,'#fff8e6bb')}
 for(let j=0;j<19;j++){
 let x=(j-1)*W/16,y=H*(.115+r()*.25),w=H*(.13+r()*.16)
 poly([x-w,H*.52,x,y,x+w,H*.52],j%2?'#80bccd':'#77b1cb');poly([x,y,x-w*.13,H*.4,x+w,H*.52],j%2?'#68a1bf':'#629bbd')
 poly([x,y,x+w*.24,y+(H*.52-y)*.24,x+w*.08,y+(H*.52-y)*.19,x-w*.04,y+(H*.52-y)*.29,x-w*.14,y+(H*.52-y)*.17,x-w*.24,y+(H*.52-y)*.24],'#e9fbff')
 }
 function pine(x,y,k){shape(x,y,k,()=>{
 if(world===3||world===1&&stage%2){path([-6,0,4,-47,0,-82],'#904929',10)
 for(let j=0;j<7;j++){ctx.save();ctx.translate(0,-82);ctx.rotate(j*.88);poly([0,0,17,-20,8,-45,0,-60,-7,-16],j%2?'#18a976':'#8ed942');ctx.restore()}return}
 if(world===4||world===1||stage===3){rect(-4,-50,8,50,'#6a3546');for(let j=-1;j<=1;j++)oval(j*15,-48-(j?0:26),24,32,grad(-95,72,stage===3?'#ffc3e6':light,stage===3?'#fa6387':forest,dark));return}
 rect(-4,-34,8,34,'#61373c')
 for(let j=0;j<3;j++){
 let q=31-j*5,v=-14-j*25
 poly([-q,v,0,v-56,q,v,0,v+6],dark)
 poly([-q,v-5,0,v-56,q,v-5,0,v+1],j===2?light:forest)
 poly([0,v-56,0,v+1,q,v-5],'#08396040')
 }})}
 function cliff(x,y,w,h){
 poly([x-w*.5,y,x+w*.5,y,x+w*.37,y+h*.81,x+w*.11,y+h,x-w*.38,y+h*.8],dark)
 for(let i=0;i<7;i++){let a=x+w*(i/7-.49);poly([a,y,a+w*.146,y,a+w*.09,y+h*(.7+r()*.15),a+w*.03,y+h*.78],i%2?'#324d64':'#486077')}
 oval(x,y,w*.53,w*.085,forest);oval(x,y-w*.025,w*.52,w*.073,light)
 }
  const kind=+landmarks[stage-1], accent=['#315bbb','#e95934','#784ce7','#d13d57','#15a7ba'][world], wall=['#fff1bc','#ffcf83','#eaffff','#fff5dc','#e6ceff'][world]
 let cx=W*(stage===1?.58:.5+.105*sin(stage*2.1)),cy=H*(stage===1?.356:.32+.036*cos(stage))
 const span=Math.min(u,W/420)
 cliff(cx,cy,span*(kind===2?375:220),H*.38)
 if(kind===0){

 for(let i=-2;i<=2;i++)shape(cx+i*23*span,cy-12*span,(1.32-Math.abs(i)*.28)*span,()=>{
 rect(-11,-61,22,66,grad(-60,63,'#fff9d6','#ebba84'))
 rect(3,-61,8,65,'#c08369');rect(-13,-63,26,9,'#ffc36c')
 for(let j=0;j<2;j++)rect(-5,-48+j*19,6,12,'#234278',3)
 poly([-18,-62,0,-101,18,-62],'#3a5bba');poly([-18,-62,0,-101,-3,-62],'#668ef7');path([0,-101,0,-115],'#6e5243',1.4);poly([1,-115,21,-110,1,-104],'#fa3a51')
 })
 }else shape(cx,cy,span,()=>{
 const gold='#ffca50',ink='#253e64',shade='#854255'
 function house(x,y,w,h){
 rect(x-w/2,y-h,w,h,wall);rect(x+w*.21,y-h,w*.29,h,'#78335345')
 poly([x-w*.7,y-h,x,y-h-w*.5,x+w*.7,y-h],accent)
 rect(x-6,y-23,12,23,ink,5)
 }
 if(kind===1){
 for(let a of [-1,1])house(a*65,0,41,32)
 house(0,0,58,94)
 for(let j=0;j<4;j++){ctx.save();ctx.translate(0,-77);ctx.rotate(j*pi/2+.49);path([0,0,0,-82],shade,5);poly([0,-26,18,-40,16,-82,0,-82],wall,shade,2);ctx.restore()}oval(0,-77,10,10,gold)
 }else if(kind===2){
 for(let a of [-1,1]){house(128*a,0,38,89);path([128*a,-80,67*a,-43,0,-33],shade,4)}
 for(let j=-12;j<=12;j++){let x=j*10,y=x*x*.003;path([x,-33-y,x,-10-y],shade,2);rect(x-5,-13-y,11,10,wall)}
 }else if(kind===3){
 for(let j=0;j<6;j++)rect(-27+j*1.6,-18*(j+1),54-j*3.2,19,j%2?wall:'#ec4750')
 rect(-28,-116,56,9,ink);rect(-17,-142,34,26,gold);poly([-26,-142,0,-162,26,-142],accent);oval(0,-129,9,9,'white')
 poly([0,-129,160,-159,160,-99],'#fff9ac65');house(-62,0,52,37)
 }else if(kind===4){
 for(let a of [-1,1,0]){let x=64*a,h=a?73:135;poly([x-h*.78,0,x,-h,x+h*.78,0],'#ffbd52');poly([x+9,0,x,-h,x+h*.78,0],'#ca643c');poly([x-16,-h+21,x,-h,x+16,-h+21],wall)}
 }else if(kind===5){
 poly([-102,-38,94,-38,61,0,-62,0],shade);rect(-98,-40,192,8,gold)
 for(let a of [-1,1,0]){let x=55*a,h=a?105:158;path([x,-35,x,-h],ink,5);poly([x-2,-h+14,x-49,-48,x-2,-56],wall);poly([x+2,-h,x+36,-h+9,x+2,-h+17],accent)}
 for(let j=-3;j<=3;j++)oval(j*19,-18,5,5,gold)
 }else if(kind===6||kind===8){
 for(let j=-3;j<=3;j++) {let x=j*25,h=35+r()*67+(j?0:64),w=kind===6?19:26
 poly([x-w,0,x-w*.55,-h*.67,x,-h,x+w,-h*.58,x+w*.6,0],kind===6?wall:'#62fff4')
 poly([x,0,x,-h,x+w,-h*.58,x+w*.6,0],kind===6?'#c07655':'#6b50ec')
 if(kind===6){poly([x-24,-h*.8,x,-h-9,x+24,-h*.8],accent);rect(x-5,-h*.57,10,15,ink,5)}
 }
 }else if(kind===7){
 for(let i=0;i<4;i++){let y=-i*32,w=68-i*11;rect(-w*.6,y-32,w*1.2,32,wall);for(let a of [-1,0,1])rect(a*w*.32-4,y-20,8,20,shade);poly([-w,y-41,-w*.6,y-38,0,y-61,w*.6,y-38,w,y-41,w*.78,y-27,-w*.78,y-27],accent,gold,3)}
 }else{
 for(let a of [-1,1]){house(a*62,0,39,105);rect(a*62-25,-95,50,10,gold)}
 rect(-92,-94,184,13,accent);rect(-109,-123,218,17,shade);rect(-113,-127,226,6,gold)
 for(let j=0;j<4;j++)oval(0,-53,39-j*8,49-j*10,['#3823ab','#8753ff','#4dedff','#ecffff'][j])
 }
 })
 if(!ride){
 rect(0,H*.49,W,H*.51,grad(H*.49,H*.51,'#67ecdd',water,'#07579a'))
 for(let i=0;i<220;i++)rect(r()*W,H*(.51+r()*.47),2+r()*52*u,1+r()*2*u,'#e3ffff66',2)
 }else rect(0,H*.48,W,H*.52,grad(H*.48,H*.55,'#c3e3ff','#79bfea',sky))
 for(let a of [-1,1]){
 for(let i=0;i<14;i++){
 let x=W/2+a*((stage===1?.16:.215)*W+W*r()*.48),y=H*(.35+r()*.17)
 cliff(x,y,120*u,145*u);pine(x,y,1.02*u)
 }
 }
 if(!ride){
 let x=W*(stage%2?.34:.66),y=.353*H,k=.063*H
 cliff(x,y,k*2.3,H*.23)
 rect(x-k*.36,y,k*.72,H*.204,grad(y,H*.21,'#e9ffff','#62dff9','#bbfffe'))
 for(let i=0;i<18;i++){rect(x+(r()-.5)*k*.67,y,1+r()*3,r()*H*.2,'#ffffffa0');oval(x+(r()-.5)*k,y+H*.20,13*u,r()*13*u,'#e2ffffbc')}
 }
 for(let a of [-1,1]){
 for(let i=0;i<14;i++){
 let x=W/2+a*(W*.4+r()*W*.21),y=H*(.46+r()*.21)
 if(!ride)cliff(x,y,H*.205,H*.19)
 pine(x,y,(1.1+r()*1.54)*u)
 }
 if(!ride)for(let i=0;i<128;i++){
 let x=W/2+a*W*(.34+r()*.28),y=H*(.66+r()*.45),q=(7+r()*52)*u
 oval(x,y,q,q,grad(y-q,2*q,light,forest,dark))
 if(i%4===0)oval(x,y-q,5*u,5*u,i%3?'#ffe352':'#ff6b72')
 }}
 if(!ride){
 for(let j=0;j<9;j++){
 let y=H*(.78+j*.029),w=W*(.245+j*.041)
 poly([W*.5-w,y,W*.5+w,y,W*.5+w+.05*W,y+.034*H,W*.5-w-.05*W,y+.034*H],grad(y,H*.034,'#f5bb69','#b16b3e'),'#7e442e',3)
 for(let a of [-1,1])oval(W*.5+w*.8*a,y+H*.013,u*4,u*2,'#713e33')
 }
 for(let a of [-1,1])shape(W*.5+a*W*.241,H*.797,u,()=>{
 rect(-12,-91,24,95,grad(-90,90,'#b06a35','#774439'),4)
 oval(0,-89,12,5,'#f5ba70');for(let i=0;i<3;i++)rect(-14,-78+5*i,28,4,'#ffdd88',2)
 path([0,-70,42*a,-42,84*a,-32,128*a,-41,184*a,-87],'#e4a053',9)
 })
 }
 ctx=c
 }
 function hero(draw,ride,clock,aim,world){
 let k=Math.min(W/716,H/950),x=W*.5-Math.min(W*.27,H*.35),y=H*.949
 if(ride)shape(x,y-42*k,k,()=>{for(let a of [-1,1]){ctx.save();ctx.scale(a,1);let d=sin(clock*4)*45;poly([0,0,170,-99+d,334,-120+d,245,-27,208,-46,168,18,95,2,36,65],'#a361e0','#673391',7);ctx.restore()}oval(0,16,112,63,'#6535a6');oval(132,-41,49,83,'#6732a1',.52);oval(183,-98,73,48,'#9654da');oval(217,-84,62,28,'#a978e1');oval(189,-108,12,15,'#ffd544');oval(192,-108,5,12,'#3c1654');poly([132,-117,107,-173,164,-134],'#ffd868')})
 shape(x,y+sin(clock*3)*3-(ride?56*k:0),k,()=>{
 let teal=grad(-259,232,'#39f0cf','#03baa7','#086579')
 oval(0,-71,73,86,teal)
 for(let a of [-1,1])oval(a*29,-3,32,15,'#ff9d24')
 poly([-61,-126,26,-135,-13,-18,-66,20,-129,13,-100,-22],grad(-116,145,'#f94157','#a31337'))
 poly([-42,-95,-57,-12,-101,13,-74,-40],'#fa3446')
 oval(-62,-92,24,75,'#076971',-.33)
 oval(85,-112,63,27,teal,-.32)
 oval(0,-141,76,24,'#a52242');oval(0,-153,78,23,'#ff4b4c')
 oval(3,-222,89,82,teal)
 oval(59,-217,33,47,'#8ff5d9');oval(71,-220,18,24,'#fffbeb')
 oval(78,-220,12,19,'#112442');oval(82,-227,5,6,'white')
 poly([81,-206,112,-196,96,-187,80,-183],'#ffab20','#cb6616',3)
 oval(0,-259,117,22,'#07534d',.04)
 poly([-93,-260,-83,-290,-52,-331,-1,-347,64,-312,83,-255],grad(-338,95,'#67cb68','#116b51','#094135'))
 oval(-1,-271,86,12,'#73352c');oval(-3,-264,95,10,'#cb7435')
 oval(-9,-257,106,10,'#4dbc78');oval(-64,-280,16,19,'#ffcc47');oval(-64,-280,10,13,'#1ac9a3')
 poly([-65,-294,-126,-323,-133,-343,-116,-335,-128,-359,-121,-385,-82,-350,-81,-330,-72,-335],'#ff4355')
 path([-62,-281,-91,-322,-121,-375],'#ff9b69',3)
 ctx.save();ctx.translate(-45,-42);ctx.rotate(-.37)
 for(let j=-1;j<=1;j++){let a=j*13;path([a,1,a,-141+j*6],'#673324',6);poly([a,-98,a-8,-117,a-8,-145,a,-136,a+9,-145,a+9,-117],'#ffae23')}
 rect(-26,-91,52,112,'#763927',9);rect(-29,-90,58,13,'#f7bc43',4);rect(-26,-11,52,11,'#f7bc43');ctx.restore()
 ctx.save();ctx.translate(149,-122-aim.y*34);ctx.rotate(-.17+aim.x*.13)
 let b=56*draw
 let pts=[-14,-143,22,-111,29,-76,0,-13,0,14,29,79,20,114,-14,146]
 path([-14,-143,-34-b,0,-14,146],'#fff8c7',2.3)
 path(pts,'#5a2d29',17);path(pts,'#ef9326',11);path(pts,'#ffdf76',4)
 rect(-10,-28,20,56,'#283c50',4)
 for(let a of [-1,1]){poly([-16,38*a,0,11*a,17,38*a,0,58*a],'#ffca42');poly([-9,38*a,0,21*a,10,38*a,0,49*a],'#12d5c7')}
 path([-34-b,0,83-b*.38,-48],'#ffc14e',5)
 poly([83-b*.38,-48,68-b*.38,-32,61-b*.38,-48],'#ddffff')
 ctx.restore()
 })
 }
 return {setPixelRatio(n){dpr=Math.min(n,1.35)},setSize(w,h){W=canvas.width=Math.round(w*dpr);H=canvas.height=Math.round(h*dpr);last=''},render(scene,cam,{stage,world,ride,clock,targets,draw,aim,flight,spark}){
 if(last!==stage+':'+ride){back(world,ride,stage);last=stage+':'+ride}
 let zoom=1+draw*.047+(flight?.cinema?.32*Math.sin(Math.min(1,flight.t)*pi):0)
 c.drawImage(still,(1-zoom)*W/2,(1-zoom)*H/2,W*zoom,H*zoom)
 function pt(v){let a=v.clone().project(cam);return [(a.x+1)*W/2,(1-a.y)*H/2]}
 if(ride)for(let i=0;i<32;i++){let f=(clock*.66+i*.1751)%1;let a=(i%2?1:-1)*(.07+f*.52),b=(.15+sin(i)*.17)*f;path([W*(.5+a),H*(.61+b),W*(.5+a*1.14),H*(.61+b*1.14)],'#ffffff87',1.9)}
 for(let i=0;i<42;i++)oval((sin(2.73*i+clock*.19)+1)*W/2,((i*69-clock*18)%H+H)%H,2,2,'#fff49aab')
 for(let t of [...targets].sort((a,b)=>b.d-a.d)){
 if(t.hit)continue
 if(t.center.clone().applyMatrix4(cam.matrixWorldInverse).z>=-.1)continue;let [x,y]=pt(t.center),r=t.radius*H/(2*(-t.center.clone().applyMatrix4(cam.matrixWorldInverse).z)*Math.tan(cam.fov*pi/360))
 shape(x,y,r/50,()=>{
 if(t.kind==='balloon'){
 path([0,44,-7,67,3,89],'white',1.5);oval(0,0,45,50,grad(-50,100,'#ff9d71','#fe3058','#b70f58'));oval(-18,-23,8,13,'#ffd4bf',.4)
 }else if(t.kind==='crystal'){
 poly([0,-62,43,-10,0,61,-43,-10],grad(-62,123,'#86ffff','#1cadee','#453dfa'),'#fff',3)
 poly([0,-62,0,61,-17,1],'#d1ffff')
 }else{
 if(!ride){rect(-6,41,12,160,'#7b3822');rect(-3,42,4,158,'#e29948');oval(0,189,28,6,'#834937')}
 oval(0,4,54,53,'#643221')
 ;['#ebb873','#e63536','#fff9e6','#e63536','#fff9e6','#d22337'].forEach((v,i)=>oval(0,0,[52,47,38,29,21,14,6][i],[52,47,38,29,21,14,6][i],v))
 if(t.kind==='shield'){ctx.rotate(-t.rotor.rotation.z);for(let j of [-1,1]){rect(j*31-13,-34,26,68,'#193f5c',6);oval(j*31,0,9,13,'#ffbe28')}}
 }
 oval(0,0,50*t.bull,50*t.bull,'#ffda19')
 })
 }
 for(let s of spark){let [x,y]=pt(s.m.position);oval(x,y,4*s.age,5*s.age,'#ffe366')}
 if(!flight?.cinema)hero(draw,ride,clock,aim,world)
 if(flight)for(let a of flight.arrows){if(a.done)continue;let [x,y]=pt(a.old);path([x-31,y+45,x,y],'#ffcb26',6);oval(x,y,6,6,'white')}
 }}
}
