(() => {
'use strict';
window.dmFishDuelArena = function(canvas) {
 const ctx = canvas.getContext('2d');
 if (!ctx) return null;
 const area = 0, water = [['#20aeb4','#0d6b86','#092e52','#061d33']];
 const palette = [13,285,163,42];
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let w, h, frame, effect;
function oval(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill()}
function poly(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function gradient(y1,y2,colors){const g=ctx.createLinearGradient(0,y1,0,y2);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
function rodScale(){return Math.min(1,w/390,h/560)}
function terrain(t){
 const bottom=h*.91;
 for(let i=0;i<11;i++){
  const x=w*i/10, size=12+(i*37%29);
  if(area===0){
   for(let j=-1;j<=1;j++){ctx.strokeStyle=i%2?'#fd876768':'#56c7a465';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,bottom+30);ctx.quadraticCurveTo(x+j*15,bottom+9,x+j*13+Math.sin(t+i)*4,bottom-size);ctx.stroke()}
  }else{
   poly([[x-36,bottom+36],[x-18,bottom-size*.2],[x+4,bottom-size],[x+30,bottom+10],[x+43,bottom+36]],area===1?'#252d45':'#46283a');
   if(area===2)oval(x+2,bottom-size+3,7,2,'#fa90506c');
  }
 }
}
function scene(t){
 const s=h*.22;ctx.fillStyle=gradient(0,s,['#81cee6','#e5f5db']);ctx.fillRect(0,0,w,s);
 oval(w*.78,s*.49,21,21,'#fff0b0');
 for(let i=0;i<8;i++)oval(w*((i*.23+.05)%1),s*(.45+.13*(i%3)),19+(i%3)*12,5,'#ffffff49');
 ctx.fillStyle=gradient(s,h,water[area]);ctx.fillRect(0,s,w,h-s);
 for(let i=0;i<7;i++){const x=w*(i/6)+Math.sin(t*.5+i)*24;poly([[x-20,s],[x+11,s],[x+w*.25,h],[x+w*.06,h]],'#b2fff408')}
 for(let i=0;i<52;i++){const y=s+((i*73-t*(8+i%12))%(h-s)+(h-s))%(h-s);oval((i*43%w)+Math.sin(t+i)*8,y,1+i%3*.65,1+i%3*.65,'#a7f3ef29')}
 terrain(t);
 for(let i=0;i<45;i++){const x=(i*31+Math.sin(t+i)*12)%w,y=s+Math.sin(i*1.8+t*2)*5;oval(x,y,14+i%4*5,1.5,i%2?'#ddffef80':'#085f7e50')}
 ctx.save();ctx.translate(w*.5,s+Math.sin(t*2)*2);ctx.scale(rodScale(),rodScale());
 oval(0,7,103,9,'#d6fff04c');
 poly([[-92,-21],[86,-24],[69,2],[28,9],[-70,5]],gradient(-24,10,['#5796ce','#246899','#143d68']));
 poly([[-93,-22],[-68,-31],[62,-33],[86,-24],[59,-17],[-68,-16]],'#f9d195');
 poly([[-91,-22],[-68,-16],[59,-17],[85,-24],[78,-16],[54,-10],[-72,-10]],'#285077');
 ctx.fillStyle='#ffe3a2';ctx.font='bold 9px system-ui';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillText('PAPİ',-25,0);
 oval(-26,-34,17,17,'#15666e');oval(-22,-37,16,17,'#25bcb5');oval(-8,-54,20,19,'#149caa');oval(-12,-59,15,14,'#41e0c1');oval(0,-54,9,10,'#e6ffe5');oval(3,-55,3.5,5,'#142d3e');oval(13,-47,10,6,'#ffbf58');oval(-29,-36,9,14,'#168caa');
 oval(-10,-71,17,7,'#f38c43');oval(1,-68,23,3.5,'#ffb15e');
 ctx.strokeStyle='#573324';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-13,-27);ctx.quadraticCurveTo(42,-72,99,-53);ctx.stroke();oval(-7,-32,7,5,'#53e7b2');ctx.restore();
}
function drawFish(f,t){
 const size=Math.min(41,w*.092,h*.076),width=1;
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.facing,1);
 const forms=[[1,.41],[.76,.62],[1.17,.29],[.83,.47]];
 const [length,depth]=forms[f.shape],a=size*width*length;
 poly([[-a*.64,0],[-a-size*.44,-size*.34+Math.sin(t*9+f.phase)*5],[-a-size*.4,size*.36]],'hsl('+f.hue+' 63% 42%)');
 poly([[-a*.5,-size*.27],[0,-size*.6],[a*.25,-size*.25]],'hsl('+f.hue+' 76% 51%)');
 oval(0,0,a,size*depth,gradient(-size*depth,size*depth,['hsl('+f.hue+' 93% 81%)','hsl('+f.hue+' 78% 54%)','hsl('+f.hue+' 67% 29%)']));
 if(f.shape===1){for(let i=-1;i<=1;i++)oval(i*a*.35,0,a*.08,size*.47,'#fff8dc69')}
 if(f.shape===2)poly([[-a*.35,-size*.18],[-a*.03,-size*.63],[a*.21,-size*.17]],'hsl('+f.hue+' 60% 37%)');
 if(f.shape===3){for(let i=-1;i<=1;i++)oval(i*a*.32,size*.12,size*.055,size*.055,'#ffefd99f')}
 oval(a*.61,-size*.09,size*.098,size*.1,'#fff6dd');oval(a*.65,-size*.09,size*.051,size*.057,'#07293a');
 poly([[0,0],[-a*.36,size*.3],[a*.24,size*.16]],'hsl('+f.hue+' 65% 40%)');ctx.restore();
}

 function draw(now) {
  if (!canvas.isConnected) return;
  frame = requestAnimationFrame(draw);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
   canvas.width = Math.round(w * dpr);
   canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = reduced.matches ? 0 : now / 1000;
  scene(t);
  const picks = canvas.parentElement.querySelectorAll('.ld-snow-answers button');
  const box = canvas.getBoundingClientRect();
  for (const [i, button] of Array.from(picks).entries()) {
   const bounds = button.getBoundingClientRect();
   const x = bounds.left - box.left + bounds.width / 2;
   let y = bounds.top - box.top + bounds.height * .39 + Math.sin(t * 2 + i) * 3;
   if (effect?.index === i && !reduced.matches) {
    const progress = Math.min(1, (now - effect.start) / 500);
    const rodX = w * .5 + 99 * rodScale();
    const rodY = h * .22 - 53 * rodScale();
    const lineX = x + (rodX - x) * progress;
    if (effect.correct) y += (rodY - y) * progress;
    ctx.beginPath();
    ctx.moveTo(rodX, rodY);
    ctx.lineTo(effect.correct ? lineX : x, y);
    ctx.strokeStyle = '#dffcff';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawFish({x: effect.correct ? lineX : x, y, shape: i, hue: palette[i], phase: i, facing: i % 2 ? -1 : 1}, t);
   } else {
    drawFish({x, y, shape: i, hue: palette[i], phase: i, facing: i % 2 ? -1 : 1}, t);
   }
  }
  if (effect && now - effect.start > 520) effect = null;
 }
 frame = requestAnimationFrame(draw);
 return {
  throw(lane, index, correct) { effect = {index, correct, start: performance.now()}; },
  stop() { cancelAnimationFrame(frame); }
 };
};
})();
