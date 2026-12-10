/* Canvas art and projectile from the approved seasonal prototype. */
(() => {
'use strict';
window.dmKartopuArena=function(canvas){
 const ctx=canvas.getContext('2d');
 const playerPanels=canvas.parentElement.querySelector('.kt-lanes');
 const compact=matchMedia('(prefers-reduced-motion: reduce)');
 const snow=Array.from({length:26},(_,i)=>[(i*43%109)/109,(i*71%113)/113,1+i%3*.65,1+i%4]);
 let shot=null, warm=false, frame=0, stopped=false, lanes=1, board=false, duel=false, impacts=[];
function oval(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function shape(points,color){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function box(x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
function line(points,color,weight){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
function grad(y0,y1,a,b){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
function tree(x,y,s,warm){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 if(warm){
  line([[0,0],[3,-38],[12,-73]],'#995d46',8);
  for(let i=0;i<6;i++){
   ctx.save();ctx.translate(12,-74);ctx.rotate((i-2.5)*.49);
   ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-27,-36,-43,-8);ctx.quadraticCurveTo(-23,-19,0,2);
   ctx.fillStyle=i%2?'#2d9875':'#25785f';ctx.fill();ctx.restore();
  }
 }else{
  box(-4,-15,8,15,2,'#475578');
  for(let i=0;i<3;i++){
   const y=-12-i*16,k=28-i*6;
   shape([[-k,y],[0,y-42],[k,y]],i%2?'#347a96':'#26617d');
   shape([[-k*.68,y-13],[0,y-42],[k*.70,y-12],[k*.22,y-17],[0,y-11],[-k*.26,y-18]],'#eef9ff');
  }
 }
 ctx.restore();
}
function cabin(x,y,s,warm){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 box(-40,-48,80,48,4,warm?'#f6a181':'#8c789c');
 shape([[-50,-44],[0,-78],[50,-44]],warm?'#f26058':'#536184');
 line([[-49,-45],[0,-79],[49,-45]],warm?'#ffcc90':'#f6fbff',8);
 box(-8,-25,16,25,3,warm?'#824455':'#554c76');
 for(const x of [-29,17]){box(x,-35,13,13,3,'#ffe99c');line([[x+6,-34],[x+6,-23]],'#dea76f',1);}
 ctx.restore();
}
const jackets=[['#476fe0','#26469d','#fff0a4','#e6f1ff'],['#ed6757','#b73851','#ffe0a1','#ffc1a0'],['#8266dd','#5a439f','#f8c86a','#ffe1fd']];
function child(x,y,s,style,back,warm,motion=0){
 const [coat,deep,trim,pom]=jackets[style];
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 oval(0,1,43,9,warm?'#6b53283d':'#335f9240');
 ctx.rotate(motion);
 box(-27,-36,21,32,8,deep);box(6,-36,21,32,8,deep);
 box(-33,-13,28,13,6,'#253a59');box(5,-13,28,13,6,'#253a59');
 line([[-21,-56],[-36,-44],[-37,-33]],deep,13);
 line([[21,-56],[36,-45],[38,-35]],deep,13);
 oval(-37,-34,8,9,trim);oval(38,-36,8,9,trim);
 box(-27,-66,54,45,16,coat);
 if(!back){line([[0,-60],[0,-27]],'#ffffff66',2);oval(13,-47,4,4,trim);}
 oval(0,-86,26,24,'#e9a373');oval(-23,-85,6,7,'#d78863');oval(23,-85,6,7,'#d78863');
 if(!back){
  oval(0,-88,23,22,'#f7bb8b');oval(-8,-86,2.4,3.5,'#282b45');oval(8,-86,2.4,3.5,'#282b45');
  oval(-14,-79,4,2.3,'#f18782');oval(14,-79,4,2.3,'#f18782');
  ctx.beginPath();ctx.arc(0,-81,5,.16,Math.PI-.16);ctx.strokeStyle='#a45143';ctx.lineWidth=1.7;ctx.stroke();
 }
 if(warm){
  ctx.beginPath();ctx.ellipse(0,-96,27,18,0,Math.PI,2*Math.PI);ctx.fillStyle=coat;ctx.fill();
  box(-31,-98,62,8,4,deep);oval(0,-108,5,2,trim);
 }else{
  ctx.beginPath();ctx.ellipse(0,-93,27,22,0,Math.PI,2*Math.PI);ctx.fillStyle=coat;ctx.fill();
  box(-27,-98,54,9,4,deep);oval(0,-115,9,8,pom);
  box(-23,-69,46,8,4,trim);box(back?-18:13,-64,9,16,3,trim);
 }
 ctx.restore();
}
function ball(x,y,r,warm){
 if(warm){box(x-r,y-r*.78,r*2,r*1.56,4,'#ffb332');box(x-r+2,y-r*.78,r*2-4,r*.61,3,'#ffe975');oval(x+2,y+2,2,1.5,'#df861f');}
 else{oval(x,y,r,r,'#d9efff');oval(x-r*.16,y-r*.18,r*.78,r*.77,'#fff');oval(x-r*.32,y-r*.28,r*.2,r*.13,'#e0f1ff');}
}

function draw(now){
 if(stopped)return;
 frame=requestAnimationFrame(draw);
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const sky=h*.42;
 ctx.fillStyle=grad(0,sky,warm?'#63cbe5':'#83c2f8',warm?'#e5fbf6':'#edfaff');ctx.fillRect(0,0,w,h);
 oval(w*.83,h*.125,32,32,warm?'#ffe287':'#ffffffa0');
 for(let i=0;i<4;i++){const x=w*(.07+i*.24),y=h*(.13+i%2*.076);
  oval(x,y,28,7,'#ffffff9d');oval(x+12,y-4,20,9,'#ffffff8d');
 }
 if(warm){
  ctx.fillStyle=grad(h*.26,h*.44,'#49b7d6','#81d9ce');ctx.fillRect(0,h*.26,w,h*.18);
  for(let i=0;i<6;i++){const x=w*(i+.18)/6;line([[x,h*.31+i%2*10],[x+24,h*.31+i%2*10]],'#f1fffda1',2);}
 }else{
  shape([[0,sky],[0,h*.27],[w*.12,h*.16],[w*.24,h*.28],[w*.4,h*.12],[w*.55,h*.29],[w*.7,h*.17],[w*.85,h*.28],[w,h*.19],[w,sky]],'#8caed9');
  shape([[w*.32,h*.21],[w*.4,h*.12],[w*.48,h*.22],[w*.42,h*.19],[w*.40,h*.21],[w*.37,h*.186]],'#f3faff');
  shape([[w*.61,h*.24],[w*.7,h*.17],[w*.79,h*.24],[w*.72,h*.215],[w*.7,h*.229],[w*.67,h*.213]],'#e7f7ff');
 }
 ctx.beginPath();ctx.moveTo(0,h*.365);ctx.quadraticCurveTo(w*.48,h*.465,w,h*.348);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
 ctx.fillStyle=grad(h*.35,h,warm?'#ffe5ad':'#f4fbff',warm?'#f0bf82':'#bdddf7');ctx.fill();
 for(let i=0;i<11;i++){
  const x=w*(i*.103%1),y=h*(.5+(i*13%43)/100);
  oval(x,y,14+i%4*8,2,warm?'#d9926850':'#8fb8e94f');
 }
 cabin(w*.52,h*.34,w<580?.52:.74,warm);
 tree(w*.07,h*.43,w<580?.65:1.08,warm);tree(w*.94,h*.432,w<580?.65:1.16,warm);
 if(w>600){tree(w*.13,h*.38,.69,warm);tree(w*.86,h*.37,.65,warm);}
 oval(w*.5,h*.725,w*.49,h*.14,warm?'#fff3cc22':'#edf9ff40');

 const s=Math.min(board?.83:1.18,h/345,w/(lanes*150));
 const ground=h*(duel?.43:board?.39:.45);
 const playerY=board?Math.max(ground+48*s,h-playerPanels.offsetHeight-8):h*(duel?.89:.91);
 const laneWidth=w/lanes;
 for(let i=0;i<lanes;i++){
  const center=laneWidth*(i+.5);
  const targets=board||duel?[center]:[w*.28,w*.72];
  targets.forEach((x,index)=>{
   const impact=impacts.find(hit=>hit.lane===i&&hit.side===index&&hit.correct&&!hit.incoming);
   child(x,ground,s*.82,(i+index+1)%3,false,warm,impact?Math.sin((now-impact.end)/38)*.13:0);
  });
  const spinning=impacts.find(hit=>hit.lane===i&&now<hit.end);
  child(center,playerY,s,(i+0)%3,true,warm,spinning?-.19*Math.sin(Math.PI*(now-spinning.start)/(spinning.end-spinning.start)):0);
  if(!spinning)ball(center+36*s,playerY-37*s,10*s,warm);
 }
 if(!warm&&!compact.matches){
  for(const [x,y,r,speed] of snow)oval((x*w+now*.008*speed)%w,(y*h+now*.017*speed)%h,r,r,'#ffffffa0');
 }
 impacts=impacts.filter(hit=>now<hit.end+450);
 for(const hit of impacts){
  const center=laneWidth*(hit.lane+.5);
  const endX=board||duel?center:w*(hit.side===0?.28:.72);
  const endY=hit.incoming?playerY-55*s:hit.correct?ground-42*s:h*.53;
  const p=Math.min(1,Math.max(0,(now-hit.start)/(hit.end-hit.start)));
  if(p<1){
   const left=center+36*s, top=hit.incoming?ground-37*s:playerY-37*s;
   for(let j=3;j>=0;j--){
    const t=Math.max(0,p-j*.047);
    const aimY=h*.55;
    const midpoint=hit.correct?.70:1, reach=Math.min(1,t/midpoint);
    const pass=hit.correct?Math.max(0,(t-midpoint)/(1-midpoint)):0;
    ctx.globalAlpha=j===0?1:.37-j*.085;
    ball(left+(endX-left)*reach,top+((hit.correct?aimY:endY)-top)*reach-Math.sin(Math.PI*reach)*h*.08+(endY-aimY)*pass,(12-5*t)*s,warm);
   }
  }else{
   const t=(now-hit.end)/450;
   ctx.globalAlpha=1-t;
   for(let j=0;j<18;j++){
    const angle=j*2.4,dist=(16+j%5*7)*Math.max(.14,t)*s;
    const r=(3+j%3)*s;
    oval(endX+Math.cos(angle)*dist,endY+Math.sin(angle)*dist+t*t*18,r,r,warm?'#e9fbff':j%3?'#fff':'#8dcdff');
   }
  }
  ctx.globalAlpha=1;
 }
}
frame=requestAnimationFrame(draw);
return {
 season(value){warm=value==='summer';},
 players(count,classroom){lanes=count;board=classroom;impacts=[];},
 duel(){duel=true;},
 incoming(){
  const start=performance.now();
  impacts.push({lane:0,side:0,correct:true,incoming:true,start,end:start+(compact.matches?160:480)});
 },
 throw(lane,side,correct){
  const start=performance.now(),duration=compact.matches?160:correct?590:460;
  impacts.push({lane,side:board||duel?0:side,correct,start,end:start+duration});
  return duration;
 },
 stop(){stopped=true;cancelAnimationFrame(frame);}
};
};
})();
