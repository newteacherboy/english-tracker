// Perspective canvas renderer for devices without a WebGL context.
// The exact same map, collision geometry, quiz and input state drive both renderers.
import {rng,clamp} from './course.js'
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const shade=(c,a)=>'#'+[c>>16&255,c>>8&255,c&255].map(n=>Math.round(clamp(n*a,0,255)).toString(16).padStart(2,'0')).join('')
export function makeFallback(canvas){
 const cv=canvas.getContext('2d');if(!cv)throw Error('Canvas unsupported')
 let w=1,h=1,c,cam=0,t=0,art=new Image(),sprite=new Image(),lastD=-999,objects=[]
 art.src=__MAP__;sprite.src=__CART__
 function resize(){w=canvas.clientWidth;h=canvas.clientHeight;const scale=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);cv.setTransform(scale,0,0,scale,0,0)}
 function setup(course){c=course;cam=c.center(0);lastD=-999;objects=[];const r=rng(c.seed^0x8d5f);for(let d=-4;d<c.len+90;d+=4)objects.push({d,v:[r(),r(),r(),r(),r(),r()]})}
 const poly=(arr,color,stroke)=>{cv.beginPath();arr.forEach(([x,y],i)=>i?cv.lineTo(x,y):cv.moveTo(x,y));cv.closePath();cv.fillStyle=color;cv.fill();if(stroke){cv.strokeStyle=stroke;cv.stroke()}}
 function gem(x,y,size,col,a=1){cv.save();cv.translate(x,y);cv.globalAlpha=a;poly([[0,-size],[size*.53,-size*.26],[size*.41,size*.36],[0,size*.76],[-size*.44,size*.35],[-size*.56,-size*.25]],hex(col));cv.shadowBlur=0;poly([[0,-size],[-size*.56,-size*.25],[0,0],[size*.53,-size*.26]],shade(col,1.48));poly([[0,0],[0,size*.76],[size*.41,size*.36],[size*.53,-size*.26]],shade(col,.72));poly([[0,-size],[0,0],[-size*.37,-size*.25]],'#fff7');cv.restore()}
 function draw(s,now,dt){
  if(!c||!s)return;t=now
  const B=c.biome,d=s.d,base=c.height(d),target=c.x(d,s.lane)
  if(Math.abs(lastD-d)>16)cam=target
  cam=target;lastD=d
  const f=Math.min(w*.93,h*.55),hor=h*.31,depth=d0=>d0-d+7.8
  const p=(x,y,d0)=>{const z=Math.max(.8,depth(d0));const k=f/z;return [w/2+(x-cam)*k,hor+(5.55-(y-base))*k,k]}
  const grad=cv.createLinearGradient(0,0,0,h);grad.addColorStop(0,shade(B.bg,.62));grad.addColorStop(.37,shade(B.rock,.63));grad.addColorStop(1,shade(B.dark,.50));cv.fillStyle=grad;cv.fillRect(0,0,w,h)
  if(art.complete&&art.naturalWidth){cv.save();cv.globalAlpha=.12;cv.drawImage(art,0,-h*.25,w,h*1.35);cv.restore()}
  // A short perspective tunnel, with the sidewalls and track vanishing into a softly-lit opening.
  cv.save();cv.globalAlpha=.65;const glow=cv.createRadialGradient(w*.5,hor,3,w*.5,hor,w*.45);glow.addColorStop(0,hex(B.crystal));glow.addColorStop(1,'transparent');cv.fillStyle=glow;cv.fillRect(0,0,w,h*.62);cv.restore()
  const z0=Math.floor((d-3)/1.25)*1.25,Z=d+52
  const gaps=c.events.filter(o=>o.type==='gap');const gap=(d0,l)=>gaps.some(o=>o.l===l&&Math.abs(d0-o.d)<1.55)
  for(let end=Math.ceil(Z/1.25)*1.25;end>z0;end-=1.25){
   const start=end-1.25,far=c.center(end),near=c.center(start),fy=c.height(end),ny=c.height(start),width1=(c.x(end,1)-far)+3.8,width2=(c.x(start,1)-near)+3.8
   const a=p(far-width1,fy-1,end),b=p(far+width1,fy-1,end),cc=p(near+width2,ny-1,start),ee=p(near-width2,ny-1,start)
   poly([a,b,cc,ee],shade(B.dark,Math.floor(end/1.25)%2?.92:1.02))
   for(let side of [-1,1]){
    let x=far+side*width1,x2=near+side*width2
    const low=p(x,fy-1,end),low2=p(x2,ny-1,start),top=p(x+side*1.4,fy+8,end),top2=p(x2+side*1.4,ny+8,start)
    poly([low,low2,top2,top],shade(B.rock,.76+.16*Math.sin(end*.35+side)))
    poly([low,top,top2],shade(B.rock,.90+.16*Math.sin(end*.6+side)))
    if(Math.floor(end/1.25)%4===0){let k=(low[2]+low2[2])*.5;poly([low,[low[0]+side*k*.35,low[1]-k*.8],[top2[0]-side*k*.8,top2[1]+k*1.8],top],shade(B.rock,1.18));poly([low2,[low2[0]-side*k*.5,low2[1]-k*.5],[top2[0]-side*.2*k,top2[1]+k*1.25]],shade(B.dark,.85))}
   }
   for(let l of [-1,0,1]){
    if(gap(start+.6,l))continue
    const x=c.x(end,l),x2=c.x(start,l)
    poly([p(x-.8,fy-.22,end),p(x+.8,fy-.22,end),p(x2+.8,ny-.22,start),p(x2-.8,ny-.22,start)],'#463448')
    poly([p(x2-.78,ny+.06,start+.15),p(x2+.78,ny+.06,start+.15),p(x2+.78,ny+.06,start-.10),p(x2-.78,ny+.06,start-.10)],'#966044')
    for(let side of [-1,1]){
     const r=x+side*.51,r2=x2+side*.51
     poly([p(r-.07,fy+.14,end),p(r+.07,fy+.14,end),p(r2+.07,ny+.14,start),p(r2-.07,ny+.14,start)],'#e2c5b2')
     poly([p(r+.07,fy+.14,end),p(r+.12,fy+.04,end),p(r2+.12,ny+.04,start),p(r2+.07,ny+.14,start)],'#746574')
    }
   }
  }
  const drawable=[]
  for(let o of objects)if(o.d<Z&&o.d>d-5)drawable.push({d:o.d,o,kind:'scenery'})
  for(let o of c.events)if(!o.used&&o.d>d-5&&o.d<Z)drawable.push({d:o.d,o,kind:'event'})
  if(s.rival&&s.rival.d<Z&&s.rival.d>d-6)drawable.push({d:s.rival.d,o:s.rival,kind:'rival'})
  drawable.push({d,o:s,kind:'player'})
  drawable.sort((a,b)=>b.d-a.d)
  function line(a,b,color,thick){cv.strokeStyle=color;cv.lineWidth=thick;cv.beginPath();cv.moveTo(...a.slice(0,2));cv.lineTo(...b.slice(0,2));cv.stroke()}
  function rock(x,y,r,color){poly([[x-r,y-r*.25],[x-r*.7,y-r],[x+r*.25,y-r*1.25],[x+r,y-r*.55],[x+r*.7,y+r*.25],[x-r*.45,y+r*.35]],hex(color));poly([[x-r*.7,y-r],[x+r*.25,y-r*1.25],[x+r*.5,y-r*.4],[x-r*.3,y-r*.22]],shade(color,1.30));poly([[x+r*.25,y-r*1.25],[x+r,y-r*.55],[x+r*.7,y+r*.25],[x+r*.5,y-r*.4]],shade(color,.65))}
  function item(o){
   const y=c.height(o.d),[x,sy,k]=p(c.x(o.d,o.l),y+.85,o.d),r=k*.52
   if(o.type==='gem'){gem(x,sy,r*.75,B.crystal);return}
   if(o.type==='rock'){rock(x,sy+r*.6,r*1.27,B.rock);return}
   if(o.type==='beam'){const a=p(c.x(o.d,o.l)-.8,y,o.d),b=p(c.x(o.d,o.l)-.8,y+1.7,o.d),cc=p(c.x(o.d,o.l)+.8,y,o.d),ee=p(c.x(o.d,o.l)+.8,y+1.7,o.d);line(a,b,'#805032',k*.15);line(cc,ee,'#805032',k*.15);line(b,ee,'#ca8e53',k*.29);return}
   if(o.type==='gap'){cv.fillStyle='#ffbf5c';cv.font='900 '+k*.8+'px Nunito';cv.textAlign='center';cv.fillText('!',x,sy);return}
   if(o.type==='bat'){poly([[x,sy+r*.4],[x-r*1.6,sy-r*.4],[x-r*.7,sy-r*.7],[x-r*.15,sy],[x+r*.7,sy-r*.7],[x+r*1.6,sy-r*.4]],'#a26fdb');return}
   const colors={quiz:['#ffb02b','?'],magnet:['#48e67c','U'],turbo:['#3de9ff','⚡'],shield:['#2fd8dd','⬡'],heart:['#ff6995','♥'],double:['#b56af8','×2'],slush:['#cb66ed','!'],reverse:['#e85d8d','⇄'],fog:['#b0a0e8','!']}
   const [col,txt]=colors[o.type];cv.save();cv.fillStyle=col;cv.beginPath();cv.roundRect(x-r,sy-r,r*2,r*2,r*.23);cv.fill();cv.shadowBlur=0;cv.strokeStyle='#fff1cf';cv.lineWidth=Math.max(1,k*.055);cv.stroke();cv.fillStyle='#291639';cv.textAlign='center';cv.textBaseline='middle';cv.font='900 '+Math.max(9,k*.78)+'px Nunito';cv.fillText(txt,x,sy);cv.restore()
  }
  for(const el of drawable){
   const o=el.o
   if(el.kind==='scenery'){
    for(let side of [-1,1]){
     const x=c.x(o.d,side)+side*(2.1+o.v[0]*1.3),y=c.height(o.d)-.2, [a,b,k]=p(x,y,o.d)
     rock(a,b,k*(1.3+o.v[1]),B.rock)
     gem(a+k*.1,b-k*(1.0+o.v[1]),k*(.58+o.v[2]),o.v[3]<.25?B.accent:B.crystal)
     gem(a+k*.85*side,b-k*.45,k*.62,B.crystal)
     if(Math.floor(o.d/4)%4===0){const p1=p(x+side*.9,y,o.d),p2=p(x+side*.9,y+4.8,o.d);line(p1,p2,'#8c5a37',k*.19);const p3=p(x-side*.75,y+4.2,o.d);line(p2,p3,'#be864d',k*.18);cv.save();let rr=k*.72;let g=cv.createRadialGradient(p3[0],p3[1],1,p3[0],p3[1],Math.max(3,rr*3));g.addColorStop(0,'#ffdf87bb');g.addColorStop(1,'#ffad3b00');cv.fillStyle=g;cv.fillRect(p3[0]-rr*3,p3[1]-rr*3,rr*6,rr*6);cv.fillStyle='#ffe7a3';cv.fillRect(p3[0]-rr*.28,p3[1],rr*.56,rr*.82);cv.restore()}
    }
   }else if(el.kind==='event')item(o)
   else if(el.kind==='rival'){
    const [x,y,k]=p(c.x(o.d,o.lane),c.height(o.d)+.4,o.d)
    cv.save();const u=Math.min(1,(o.fall||0)/.76),side=o.side||1;cv.translate(x+side*u*2.4*k,y-4*u*(1-u)*k);cv.rotate(side*u*1.62);cv.translate(-x,-y);cv.fillStyle='#94552f';cv.beginPath();cv.roundRect(x-k*.72,y-k*.75,k*1.44,k*.8,k*.1);cv.fill();cv.fillStyle='#b87a4a';cv.beginPath();cv.ellipse(x,y-k*.90,k*.43,k*.51,0,0,Math.PI*2);cv.fill();cv.fillStyle='#ffd367';cv.beginPath();cv.ellipse(x,y-k*1.24,k*.43,k*.27,0,0,Math.PI*2);cv.fill();cv.fillStyle='#fff';cv.textAlign='center';cv.font='900 '+Math.max(9,k*.26)+'px Nunito';cv.fillText('Köstebek',x,y-k*1.7);cv.restore()
   }else{
    const jump=s.air>0?Math.sin(Math.PI*s.air/.78)*1.3:0
    const [x,y,k]=p(c.x(d,s.lane),base+jump,d)
    cv.save();cv.translate(x,y+Math.sin(t*18)*1.5);cv.rotate((s.target-s.lane)*.15)
    if(sprite.complete&&sprite.naturalWidth){const width=k*2.2,hh=width*sprite.naturalHeight/sprite.naturalWidth;cv.drawImage(sprite,-width/2,-hh,width,hh)}
    else {cv.fillStyle='#91542f';cv.beginPath();cv.roundRect(-k*.85,-k*1.0,k*1.7,k*1.0,7);cv.fill();cv.fillStyle='#08bfb4';cv.beginPath();cv.ellipse(0,-k*1.45,k*.55,k*.62,0,0,Math.PI*2);cv.fill();cv.fillStyle='#f8a52a';cv.beginPath();cv.ellipse(0,-k*1.95,k*.65,k*.35,0,0,Math.PI*2);cv.fill();gem(0,-k*.41,k*.35,B.crystal)}
    if(s.shield>0){cv.strokeStyle='#a9fff2b0';cv.lineWidth=2;cv.beginPath();cv.ellipse(0,-k, k*1.2,k*1.4,0,0,Math.PI*2);cv.stroke()}
    if(s.mode==='run')for(let i=0;i<18;i++){let n=Math.sin(t*16+i*2.4)*.5+.5;cv.strokeStyle='rgba(255,207,87,'+n+')';cv.lineWidth=1.2;const ax=(i%2?1:-1)*k*(.68+n*.42);cv.beginPath();cv.moveTo(ax,-k*.17+n*10);cv.lineTo(ax+(i%2?1:-1)*n*16,8+n*15);cv.stroke()}
    cv.restore()
   }
  }
  for(const f0 of c.forks){if(Math.abs(f0.d-d)>55)continue;const a=f0.d-10;for(let l of [-1,0]){for(let j=0;j<5;j++){let z=a+j*.9,z2=z+.9;if(z<d+1)continue;let zf=c.x(z,l)+((c.x(z,l+1)-c.x(z,l))*j/5),zf2=c.x(z2,l)+(c.x(z2,l+1)-c.x(z2,l))*(j+1)/5;for(let s0 of [-.44,.44])line(p(zf+s0,c.height(z)+.16,z),p(zf2+s0,c.height(z2)+.16,z2),'#cfb4ad',Math.max(1,p(zf,0,z)[2]*.07))}}}
  if(s.d>c.len-55){const [x,y,k]=p(c.center(c.len),c.height(c.len)+4,c.len);if(k>0&&k<160){cv.fillStyle='#fff2cb';cv.fillRect(x-4.9*k,y-0.5*k,9.8*k,k);cv.fillStyle='#321c48';for(let i=0;i<14;i++)cv.fillRect(x-4.9*k+i*.7*k,y+(i%2?-.5:0)*k,.7*k,.5*k);cv.fillStyle='#ffc646';cv.font='900 '+k*.5+'px Nunito';cv.textAlign='center';cv.fillText('FİNİŞ',x,y+.1*k)}}
 }
 return{setup,resize,draw}
}
