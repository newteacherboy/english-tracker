/* Dörtnala duel track. The shared match controller owns the questions, scores and clock. */
(() => {
'use strict';
const source=document.currentScript.src;
window.dmGallopDuelArena=function(canvas){
const racers=[
  {light:'#ba744e',dark:'#653a28',silk:'#ff8f70',progress:0,shown:0},
  {light:'#655850',dark:'#312a29',silk:'#78dfad',progress:0,shown:0}
];
let raceTime=0;
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const scenery = new Image();
scenery.src = new URL('hipodrom.webp',source).href;
let width = 0;
let height = 0;
const observer = new ResizeObserver(() => {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const density = Math.min(devicePixelRatio,2);
  canvas.width = Math.round(width*density);
  canvas.height = Math.round(height*density);
  ctx.setTransform(density,0,0,density,0,0);
});
observer.observe(canvas);

function fillPath(commands, color) {
  const path = new Path2D(commands);
  ctx.fillStyle = color;
  ctx.fill(path);
}
function ellipse(x,y,w,h,color) {
  ctx.beginPath();
  ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(points,color,width) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}
function leg(x,y,angle,bend,color,front) {
  const knee = [x+Math.cos(angle)*20,y+Math.sin(angle)*20];
  const foot = [knee[0]+Math.cos(angle+bend)*22,knee[1]+Math.sin(angle+bend)*22];
  line([[x,y],knee],color,front?9:11);
  line([knee,foot],color,5.7);
  line([foot,[foot[0]+5,foot[1]+1]],'#2c2421',5);
}
function horse(x,y,scale,racer,t,pace) {
  const wave = Math.sin(t);
  const stride = pace === 0 ? 0 : reducedMotion.matches ? .26 : .99;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  ellipse(-4,19,48,5,'#4c2c2144');
  ctx.translate(0,(-1.8-Math.cos(2*t)*2.4)*stride);
  leg(-24,-22,1.45+Math.sin(t+2.2)*stride, .37+Math.cos(t+2.2)*.54*stride,racer.dark,false);
  leg(27,-24,1.5+Math.sin(t+3.4)*stride, -.15+Math.cos(t+3.4)*.63*stride,racer.dark,true);
  const tail = new Path2D();
  tail.moveTo(-40,-36);
  tail.bezierCurveTo(-56,-42,-58,-19+wave*8,-79,-27+wave*6);
  tail.bezierCurveTo(-68,-15+wave*4,-50,-18,-40,-29);
  ctx.fillStyle = '#36251f';
  ctx.fill(tail);
  leg(-30,-20,1.52+Math.sin(t)*stride,.35+Math.cos(t)*.6*stride,racer.light,false);
  leg(29,-21,1.49+Math.sin(t+1.1)*stride,-.18+Math.cos(t+1.1)*.6*stride,racer.light,true);
  const coat = ctx.createLinearGradient(0,-62,0,-12);
  coat.addColorStop(0,racer.light);
  coat.addColorStop(.54,racer.light);
  coat.addColorStop(1,racer.dark);
  fillPath('M -47 -30 C -48 -48 -29 -50 -17 -43 C -4 -40 9 -45 21 -42 C 32 -44 38 -58 47 -61 C 57 -62 57 -53 51 -45 C 43 -37 43 -21 29 -18 C 10 -15 -4 -17 -19 -20 C -33 -16 -47 -19 -47 -30 Z',coat);
  fillPath('M 22 -43 Q 36 -60 48 -64 L 53 -68 L 55 -58 Q 47 -54 43 -49 Q 37 -39 30 -37 Z',racer.dark);
  fillPath('M 46 -58 L 45 -70 Q 49 -72 53 -62 L 56 -70 Q 61 -71 60 -60 L 70 -55 L 75 -48 Q 74 -42 66 -42 L 54 -47 Q 45 -47 43 -52 Z',coat);
  ellipse(62,-55,1.8,1.7,'#171c17');
  ellipse(72,-47,1.5,1.1,'#312620');
  line([[56,-58],[63,-48],[70,-46]],'#4b3027',1.7);
  line([[61,-48],[37,-42],[16,-51]],'#efd1aa',1);
  fillPath('M -14 -45 L 16 -45 L 14 -27 L -16 -29 Z',racer.silk);
  line([[-12,-31],[12,-29]],'#ffefca',1.5);
  line([[-11,-51],[3,-47],[12,-35]],'#142721',6);
  line([[1,-59],[13,-54],[21,-50]],racer.silk,5.5);
  fillPath('M -14 -52 Q -6 -67 7 -67 L 13 -59 L 0 -53 L -8 -48 Z',racer.silk);
  ellipse(10,-66,7.6,7.1,'#47a887');
  fillPath('M 7 -69 Q 13 -73 18 -67 L 23 -66 L 17 -62 Q 14 -60 13 -65 Z','#ffd27a');
  ellipse(14,-68,1.6,1.6,'#182c25');
  fillPath('M 2 -71 Q 8 -78 17 -73 L 21 -70 L 12 -70 L 7 -68 Z',racer.silk);
  ctx.restore();
}
function background() {
  if (scenery.complete && scenery.naturalWidth) {
    const visibleWidth = Math.min(scenery.width,scenery.height*width/height);
    ctx.drawImage(scenery,(scenery.width-visibleWidth)/2,0,visibleWidth,scenery.height,0,0,width,height);
    return;
  }
  const sky = ctx.createLinearGradient(0,0,0,height*.47);
  sky.addColorStop(0,'#79acbe');
  sky.addColorStop(1,'#e1e3b4');
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,width,height*.46);
  ellipse(width*.8,height*.16,23,23,'#ffe7a8');
  ctx.fillStyle = '#536e4c';
  ctx.fillRect(0,height*.27,width,height*.16);
  const step = width/14;
  for (let i=0;i<14;i++) {
    const x = i*step;
    fillPath('M '+x+' '+height*.26+' l '+step*.49+' '+(-height*.09)+' l '+step*.51+' '+height*.09+' Z','#284f42');
    ctx.fillStyle = i%2 ? '#dccfb0' : '#e9dbc0';
    ctx.fillRect(x+1,height*.26,step-3,height*.09);
  }
  const dirt = ctx.createLinearGradient(0,height*.35,0,height);
  dirt.addColorStop(0,'#bd9263');
  dirt.addColorStop(1,'#d6a66f');
  ctx.fillStyle = dirt;
  ctx.fillRect(0,height*.36,width,height*.64);
  line([[0,height*.36],[width,height*.36]],'#fff0ca',4);
}
function render() {
  if (!width || !height) return;
  background();
  const top = height*(scenery.complete && scenery.naturalWidth ? .505 : .36);
  const lane = (height-top-14)/2;
  const scale = Math.min(lane/79,width/360,1.3);
  const start = 25 + scale*49;
  const finish = width-20;
  for (let i=0;i<2;i++) {
    const y = top+i*lane;
    ctx.fillStyle = i===0 ? '#ffbd8c45' : '#78cbaa30';
    ctx.fillRect(0,y,width,lane);
    ctx.setLineDash([6,6]);
    line([[0,y+lane],[width,y+lane]],'#fff0cb9b',1);
    ctx.setLineDash([]);
    ctx.fillStyle = '#321f16c9';
    ctx.fillRect(8,y+lane*.5-9,18,18);
    ctx.fillStyle = '#fff2d4';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(i+1,17,y+lane*.5+4);
  }
  const square = Math.max(4,lane*.12);
  for (let i=0;i<Math.floor(lane*2/square);i++) {
    for (let j=0;j<2;j++) {
      ctx.fillStyle = (i+j)%2 ? '#322f23' : '#fcf3d8';
      ctx.fillRect(finish+square*j-square,top+i*square,square,square);
    }
  }
  for (const [i,racer] of racers.entries()) {
    const progress = racer.shown;
    const x = start+(finish-start-60*scale)*(1-Math.exp(-progress/16));
    const y = top+lane*(i+.68);
    if (!reducedMotion.matches) {
      for (let j=0;j<5;j++) {
        const drift = ((raceTime*2.2+j*.2+i*.15)%1);
        ellipse(x-(46+drift*31)*scale,y+(10-drift*8)*scale, (3+drift*6)*scale, (2+drift*2)*scale, 'rgba(247,209,147,'+((1-drift)*.31)+')');
      }
    }
    const pose = raceTime*(18+i*.65)+i*1.6;
    horse(x,y,scale,racer,pose,1);
  }
}

let frame=0,lastTime=performance.now();
function animate(now) {
  const elapsed=Math.min(.065,(now-lastTime)/1000);
  lastTime=now;
  raceTime+=elapsed;
  for(const racer of racers) {
    racer.shown+=(reducedMotion.matches?1:Math.min(1,elapsed*9))*(racer.progress-racer.shown);
  }
  render();
  frame=requestAnimationFrame(animate);
}
frame=requestAnimationFrame(animate);
return {
  score(mine,theirs) {
    racers[0].progress=Number(mine)||0;
    racers[1].progress=Number(theirs)||0;
  },
  stop() {
    cancelAnimationFrame(frame);
    observer.disconnect();
  }
};
};
})();
