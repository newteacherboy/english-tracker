(() => {
let destroy=()=>{},audio,muted=false;
let threeReady;
const asset=path=>new URL(path,document.baseURI).href;
window.dmMuStage={end:()=>destroy(),open};
function open(root,items,owner,dates,close){
 destroy();
 root.innerHTML="<style>*{box-sizing:border-box}:host{display:block;margin:0;background:#0e0929;color:white;font:800 16px Nunito,sans-serif}button,a{color:inherit;font:inherit;cursor:pointer;border:none;background:none;display:flex;align-items:center;justify-content:center;gap:9px;padding:0;text-decoration:none;transition:transform .2s,background .2s}button:hover,a:hover{transform:translateY(-2px)}button:active{transform:scale(.95)}button:focus-visible,a:focus-visible{outline:3px solid #45ffef}svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n#sky{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}main{position:relative;min-height:100svh;height:100dvh;min-height:max(550px,100svh);display:grid;grid-template-rows:auto 1fr auto auto;justify-items:center;padding:max(12px,env(safe-area-inset-top)) 16px max(15px,env(safe-area-inset-bottom));gap:clamp(10px,2vh,24px);overflow:hidden}\nheader{display:flex;align-items:center;width:min(100%,1220px);gap:10px}header strong{font-size:23px;letter-spacing:-1px;font-weight:1000;margin-right:auto;display:flex;align-items:center;gap:9px}strong span{width:42px;height:42px;background:url(junior.webp) 0 0/300% 200%}header button,.x{width:44px;height:44px;border-radius:50%;background:#ffffff12;border:1px solid #ffffff35}#stage{width:100%;height:100%;min-height:0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px}\n#stage small{color:#ffdf84;font-size:clamp(12px,1.8vh,16px);letter-spacing:2.8px;font-weight:1000;display:flex;align-items:center;gap:12px}\nsmall:before,small:after{content:'';width:42px;height:1px;background:linear-gradient(90deg,transparent,#ffe28a)}small:after{rotate:180deg}h1{font-size:clamp(26px,min(5.1vh,7.2vw),55px);line-height:1.12;margin:3px auto 0;font-weight:1000;letter-spacing:-.035em;text-shadow:0 3px 14px #1e0043}\n#frame{position:relative;width:100%;flex:1;min-height:0;perspective:1000px;display:grid;place-items:center}\n#art{position:absolute;height:100%;width:100%;object-fit:contain;filter:drop-shadow(0 14px 17px #0c002c80)}\np{font-size:clamp(15px,2.1vh,21px);margin:0;color:#eee8ff;text-wrap:balance}p b{color:#ffdf81;font-weight:1000}\nnav,.actions{display:flex;gap:12px;width:min(100%,520px);justify-content:center}.actions button,dialog a{background:linear-gradient(#fff095,#ffc43a);color:#48260e;border-radius:18px;padding:0 19px;min-height:50px;box-shadow:inset 0 2px #fff9,0 4px #ca7316;font-weight:1000}.actions #all{color:#fff;background:#ffffff14;box-shadow:inset 0 0 0 1px #ffffff47,0 3px 0 #10052b66}\nnav{margin-top:8px;gap:5px;padding:6px;border-radius:26px;border:1px solid #ffffff26;background:#0d0a24ce;box-shadow:0 6px 32px #09011a77}nav button{flex:1;min-width:0;flex-direction:column;gap:4px;color:#ccc7eb;font-size:14px;padding:9px 0;border-radius:20px;position:relative}nav button[aria-pressed=true]{background:linear-gradient(#7750df,#4d2ea2);box-shadow:inset 0 0 0 1.5px #c0a8ff;color:white}nav svg{width:34px;height:34px;stroke:none;filter:drop-shadow(0 3px 3px #0004)}#line{position:absolute;bottom:0;left:0;height:3px;background:#ffdc74}\ndialog{border:1px solid #ffffff35;border-radius:28px;color:white;background:#201440;padding:20px;max-width:94vw;text-align:center}dialog::backdrop{background:#070320ed}dialog img{display:block;height:min(60vh,125vw);max-width:100%;object-fit:contain;margin:12px auto;border-radius:14px}dialog a{margin:15px auto 5px}dialog .x{position:absolute;right:8px;top:8px}dialog small{display:block;font-size:14px;color:#d9cfec}dialog h2{font-size:20px;margin:0}\n@media(max-width:510px){main{padding-inline:12px}nav button{font-size:13px}.actions{gap:9px}.actions button{padding:0 10px;min-height:47px;font-size:15px;flex:1;gap:6px}header strong{font-size:20px}#stage small{letter-spacing:1.7px}.actions svg{width:18px}}\n@media(max-height:710px){main{gap:9px}nav button{padding:5px 0}nav svg{height:26px}.actions button{min-height:42px}header button{height:40px;width:40px}}\n\n[hidden]{display:none!important}header button{width:auto;font-size:14px;padding:0 10px;border-radius:17px}\nheader strong{font-size:18px}header strong span{display:none}#exit{width:42px;font-size:22px}#multi{background:#fff2;border-radius:22px;padding:10px 18px}\n#again{width:42px;padding:0}#done{background:#ffffff19;color:white;box-shadow:inset 0 0 0 1px #fff6}\n#caption{max-width:520px}#modal img{height:min(45dvh,85vw)}#modal a{min-height:42px}#modal label{display:block;margin:8px}#share{margin:14px auto 0}\nh1{font-size:clamp(23px,min(4.6vh,6.5vw),46px)}\n@media(max-width:370px){header{gap:5px}header button{font-size:12px}.actions button{font-size:14px}#multi{font-size:14px}}\n</style><canvas id=\"sky\"></canvas><main><header><strong><span></span>DijiMedu</strong><button id=\"again\" aria-label=\"Tekrar izle\" title=\"Tekrar izle\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6\"/></svg></button><button id=\"sound\"></button><button id=\"exit\" aria-label=\"Kapat\">×</button></header><section id=\"stage\" aria-live=\"polite\"><small id=\"tag\"></small><h1 id=\"title\"></h1><div id=\"frame\"><canvas id=\"art\" width=\"960\" height=\"1200\"></canvas></div><p id=\"caption\"></p></section>\n<div class=\"actions\"><button id=\"save\"><svg viewBox=\"0 0 24 24\"><path d=\"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4\"/></svg>Görseli indir</button><button id=\"done\">Devam et</button></div><button id=\"multi\" hidden></button></main><dialog id=\"modal\"><button id=\"dismiss\" class=\"x\" aria-label=\"Geri dön\">✕</button><h2>Başarı hikâyem</h2><img id=\"story\" alt=\"Başarı kartı\"><label><input id=\"personal\" type=\"checkbox\"> Kullanıcı adımı göster</label><small id=\"message\">Görsele basılı tutarak da kaydedebilirsin.</small><a id=\"download\">PNG indir</a><a id=\"pdf\">A4 PDF indir</a><button id=\"share\">Paylaş</button></dialog>";
 const $=id=>root.getElementById(id),el=$('art'),c=el.getContext('2d'),sky=$('sky'),s=sky.getContext('2d');
 const control=new AbortController(),signal=control.signal;
 let raf,chosen,artwork,stamp,heading,metal,active=0,urls=[],disposed=false;
 destroy=()=>{disposed=true;control.abort();cancelAnimationFrame(raf);urls.forEach(u=>URL.revokeObjectURL(u));renderGold?.dispose?.()};
const scenes=[
['EFSANEVİ KART','Dil Büyücüsü','<b>20. seviyeye</b> ulaştın! Yeni unvanın hazır.','#5925b4','#120a36','#8ef7ff'],
['ALTIN HEYKEL','Yüz Günlük Efsane','Tam <b>100 gün</b> üst üste İngilizce çalıştın!','#ab4b0b','#220e22','#ffd352'],
['KRALİYET BELGESİ','Kelime Ustası','<b>1.000 kelimeyi</b> öğrendin. Belgen hazır!','#136f70','#031f39','#ffdb76'],
['GALAKTİK BAŞARI','Yıldızlar Arası','<b>50 durağı</b> tamamladın. Yeni bir galaksi keşfettin!','#3424ac','#040c31','#45ffff']]
let index=0,start=performance.now(),playing=false,soundOn=false,timer,renderGold,tx=0,ty=0,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,seed=Array.from({length:190},()=>[Math.random(),Math.random(),Math.random(),Math.random()])
const jr=new Image(),sr=new Image();jr.src='junior.webp';sr.src='legend-papi.webp'
const clamp=x=>Math.min(1,Math.max(0,x)),PI=Math.PI
function grad(y,h,...cols){let g=c.createLinearGradient(0,y,0,y+h);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
function rect(x,y,w,h,r,f,b,l=2){c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(b){c.lineWidth=l;c.strokeStyle=b;c.stroke()}}
function txt(t,y,f,col='#fff',w=800,font='Nunito,system-ui'){c.textAlign='center';c.font='1000 '+f+'px '+font;c.fillStyle=col;c.fillText(t,0,y,w)}
function star(x,y,r,col,n=5,k=.49){c.beginPath();for(let j=0;j<2*n;j++){let a=PI*j/n,v=r*(j%2?k:1);c.lineTo(x+v*Math.sin(a),y-v*Math.cos(a))}c.closePath();c.fillStyle=col;c.fill()}
function pic(img,...args){if(img?.naturalWidth)c.drawImage(img,...args);else star(0,0,180,'#ffdc70')}
function draw(i,t,still=false){
c.resetTransform();c.clearRect(0,0,960,1200);c.translate(480,600);let u=clamp(t/.84),v=clamp((t-.45)/.65)
c.save();c.globalAlpha=clamp(t*4);c.translate(0,still?0:8*Math.sin(t*2))
if(i===0){
c.scale(.1+.9*Math.abs(Math.cos((1-u)**2*PI*1.5)),.65+.35*u);c.rotate(-.02+(1-u)*.4)
let gl=grad(-540,1080,'#fffabb','#f4a629','#fffbb0','#b07223','#fff0a1')
rect(-382,-542,764,1084,68,gl);rect(-367,-527,734,1054,56,grad(-526,1050,'#201247','#8247e3','#34116b','#130934'),'#40105e',8)
rect(-348,-506,696,1012,44,null,'#ffea9c',4)
c.save();c.clip()
let glow=c.createRadialGradient(0,-40,20,0,-40,440);glow.addColorStop(0,'#ffcefc');glow.addColorStop(.5,'#be60ff55');glow.addColorStop(1,'#831da600');c.fillStyle=glow;c.fillRect(-360,-530,720,1060)
for(let k=0;k<30;k++){let a=k*PI/15+t*.06;c.beginPath();c.moveTo(0,-50);c.lineTo(610*Math.sin(a),610*Math.cos(a));c.lineTo(610*Math.sin(a+.08),610*Math.cos(a+.08));c.fillStyle='#ffffff13';c.fill()}
seed.slice(0,58).forEach(([x,y,r],j)=>star(x*680-340,y*860-430,3+8*r*(1+Math.sin(j+t*2)),'#fff9f2',4,.23))
c.restore()
for(let j=-2;j<=2;j++)star(83*j,-429+7*Math.abs(j),j===0?46:33,grad(-470,96,'#fffeb4','#ffac0a'))
pic(jr,...[[0,0],[512,0],[1024,0],[0,512],[512,512]][chosen.key==="dogru"?4:chosen.variant%5],512,512,-328,-365,656,656)
rect(-309,277,618,130,31,grad(277,130,'#7132ca','#291051'),'#ffdc75',5)
txt(heading,365,73,'#fff7c6',564);txt('D I J I M E D U',473,37,'#ffdf86')
c.save();rect(-380,-540,760,1080,65);c.clip();c.translate(((t*.36)%1)*2200-1100,0);c.rotate(.4)
let g=c.createLinearGradient(-200,0,200,0);['#fff0','#1bfffb35','#fff7','#ff9ce239','#fff0'].forEach((h,j)=>g.addColorStop(j/4,h));c.fillStyle=g;c.fillRect(-200,-850,400,1700);c.restore()
for(let j of [-1,1])for(let k of [-1,1])star(j*333,k*485,34,gl,4)
}else if(i===1){
c.translate(0,230*(1-u)**3);c.scale(.6+.4*u,.6+.4*u)
const [body,shine,trim,accent]=metal;
c.save();
if(renderGold)c.drawImage(renderGold(t,metal),-460,-551,920,920)
else{
 rect(-302,219,604,107,50,grad(219,107,shine,trim,body),shine,6);
 rect(-283,237,566,64,31,'#19112d');star(0,270,29,accent);
 pic(jr,...[[0,0],[512,0],[1024,0],[0,512],[512,512]][metal[6]%5],512,512,-367,-501,734,734);
}
c.restore();txt(chosen.n+' GÜN',510,101,grad(410,106,'#fff',shine))
}else if(i===2){
c.save();rect(-440,-535,880,1070,24);c.clip();let h=540*(1-(1-u)**3);c.beginPath();c.rect(-440,-h,880,h*2);c.clip()
rect(-436,-532,872,1064,22,grad(-532,1064,'#fdd887','#fff8dc','#fff7d3','#f4c77e'),'#e8a23d',8)
rect(-404,-500,808,1000,13,null,'#b87a28',6);rect(-389,-485,778,970,10,null,'#b87a28')
for(let j of [-1,1])for(let k of [-1,1])star(j*340,k*436,36,'#b37c25',4)
pic(jr,1024,512,512,512,-117,-487,234,234)
txt('D İ J İ M E D U',-201,39,'#997123')
txt('Başarı Belgesi',-95,88,'#153d43',720,'Georgia')
txt(heading,30,81,'#985114',725,'Georgia')
txt($('personal').checked?owner:'DijiMedu',108,50,'#403320')
txt(completedGoal(),177,32,'#403320')
txt(stamp||'DijiMedu',383,31,'#7d5226')
pic(jr,512,0,512,512,-352,209,230,230)
c.translate(254,312);c.scale(v,v);c.rotate(-.18);rect(-69,0,138,135,4,'#af2932');star(0,0,116,'#9f4e12',24,.91);star(0,0,108,'#f8b838',24,.91);rect(-86,-86,172,172,86,'#bc2832','#ffed8d',6);star(0,0,59,'#ffe096');c.restore()
}else{
c.scale(.4+.6*u,.4+.6*u)
for(let j=0;j<3;j++){c.save();c.rotate(t*(j%2?-.21:.15)+j);c.beginPath();c.ellipse(0,0,454,311,0,0,PI*2);c.lineWidth=4;c.strokeStyle=['#48edff','#9673ff','#ff90f5'][j];c.stroke();star(454,0,24,'#fff7a4',4);c.restore()}
c.save();c.beginPath();c.arc(0,0,355,0,PI*2);c.clip();if(chosen.key==='parkur')pic(sr,512,430,473,473,-356,-353,712,712);else{
 c.fillStyle=grad(-350,700,'#7539bc','#190d4d');c.fillRect(-355,-355,710,710);
 for(const side of [-1,1])rect(side*188-92,-195,184,227,90,null,'#ffba33',36);
 rect(-41,36,82,173,14,'#ffbb33');rect(-176,188,352,63,20,'#ffe376');
 rect(-216,-248,432,366,[22,22,186,186],grad(-248,380,'#fff498','#ffad19','#a35803'));pic(artwork,-151,-218,302,302)
};c.restore()
rect(-355,-355,710,710,355,null,'#9bfaff',8);txt(chosen.key==='parkur'?chosen.n+' DURAK':heading,495,70,'#aafbff',890)
}
c.restore()
}
function background(t){
let w=sky.width,h=sky.height,x=w/2,y=h*.44,R=Math.max(w,h)*.73,a=scenes[index],g=s.createRadialGradient(x,y,0,x,y,R)
g.addColorStop(0,a[3]);g.addColorStop(.73,a[4]);g.addColorStop(1,'#080619');s.fillStyle=g;s.fillRect(0,0,w,h)
s.save();s.translate(x,y);s.rotate(t*.024);for(let j=0;j<32;j++){s.rotate(PI/16);s.beginPath();s.moveTo(0,0);s.lineTo(-R*.04,-R);s.lineTo(R*.04,-R);s.fillStyle='#ffffff05';s.fill()}s.restore()
seed.forEach(([p,q,r,z],j)=>{
let X=p*w,Y=(q*h-t*14*z+h*10)%h,sz=1+r*r*4
s.globalAlpha=.56+.39*Math.sin(t*2+j);s.fillStyle=j%3?a[5]:'#fff';s.beginPath();s.arc(X,Y,sz*.48,0,PI*2);s.fill()
if(j%9===0){s.fillRect(X-sz*2,Y-1,sz*4,2);s.fillRect(X-1,Y-sz*2,2,sz*4)}
let v=(t-.64-z*.48)/2.5;if(!reduce&&v>0&&v<1){s.save();s.globalAlpha=1-v*v;s.translate(x+(p-.5)*w*1.5*v,y-h*(.5+r)*v+1.7*h*v*v);s.rotate(10*v+j);s.fillStyle=['#ffce60','#ff84bb','#b395ff',a[5]][j%4];s.fillRect(0,0,8,22);s.restore()}
});s.globalAlpha=1
}
let last=0
function resize(){last=0;let d=Math.min(1.6,devicePixelRatio);sky.width=innerWidth*d;sky.height=innerHeight*d}
resize();window.addEventListener('resize',resize,{signal})
function loop(now){if(disposed||!root.host.isConnected)return;raf=requestAnimationFrame(loop);if(now-last<32||$('modal').open)return;last=now;let t=(now-start)/1000;let time=reduce?2.1:Math.max(0,t);background(time);draw(index,time);if(reduce&&t>1&&!playing)last=Infinity}
function voice(){
 if(muted||!soundOn||!audio)return
 let notes=[[523,659,784,1047,1318,1568],[262,392,523,659,784,1047],[440,554,659,880,1108],[392,587,784,988,1175,1568]][index]
 if(index===1)notes=notes.map(f=>f*2**((metal[6]-2)/12));
 notes.forEach((f,i)=>{let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.145;o.frequency.value=f*(1+.03*(chosen.variant%5));o.type=index===1?'triangle':'sine';g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.115,t+.026);g.gain.exponentialRampToValueAtTime(.0001,t+1.05);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+1.1)})
}
function enable(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});soundOn=true}catch{}}
 function completedGoal(){
  const endings={bitir:'bitirdin',tamamla:'tamamladın',yanıtla:'yanıtladın',çalış:'çalıştın',geç:'geçtin',gir:'girdin',yap:'yaptın',ulaş:'ulaştın',topla:'topladın',biriktir:'biriktirdin',kazan:'kazandın',ver:'verdin',al:'aldın',geçir:'geçirdin',doğruluk:'doğruluk oranına ulaştın'};
  return chosen.kosul.replace(/([^\s.]+)\.?$/,(_,v)=>(endings[v]||v)+'.');
 }
 const styles={
  3:['#ff383a','#ffbf46','#a41b47','#fff394','#c6393a','#340c41',0],
  7:['#b95c30','#ffb576','#703121','#3cf0d8','#98471f','#281324',1],
  14:['#a5bcdc','#edfaff','#436187','#4173ff','#406cac','#101535',2],
  30:['#ffb32b','#ffdf7b','#bb5011','#6022ad','#ab650b','#291029',3],
  60:['#14d4ba','#a1ffe8','#087890','#fff5af','#008d89','#022243',4],
  100:['#32baff','#d7faff','#2761cc','#f1fbff','#176ebe','#10133f',5],
  180:['#873aed','#f6a4ff','#41167c','#5ffff3','#7624d6','#0a0c3c',6],
  365:['#fff1cc','#ffe877','#d78a0b','#ff245a','#a11368','#260436',7]
 };
 function run(n){
  active=n;chosen=items[n];index=chosen.cat;
  heading=chosen.ad;
  stamp=dates[chosen.id]?new Date(dates[chosen.id]).toLocaleDateString('tr-TR'):'';
  artwork=new Image();artwork.src=asset(chosen.resim);
  const label=['EFSANEVİ KART','SERİ HEYKELİ','BAŞARI BELGESİ',chosen.key==='parkur'?'GALAKTİK BAŞARI':'ŞAMPİYONLUK KUPASI'][index];
  scenes[index][0]=label;scenes[index][1]=heading;
  $('tag').textContent=label;
  $('title').textContent=heading;
  $('caption').textContent=completedGoal();
  $('multi').hidden=items.length===1;
  $('multi').textContent=(n+1)+' / '+items.length+'  ·  Sıradaki başarı';
  $('personal').checked=index===2;
  $('pdf').hidden=index!==2;
  if(index===1){
   metal=styles[chosen.n];scenes[1].splice(3,3,metal[4],metal[5],metal[1]);
   if(!renderGold){
    threeReady??=import('./museum-gold.js?v=31');
    threeReady.then(mod=>{if(!disposed&&!renderGold){renderGold=mod.sculpture();start=performance.now()}}).catch(()=>{});
   }
  }
  last=0;start=performance.now();voice();
 }
 function flipSound(){muted=!muted;try{localStorage.setItem('dmMuMute',muted?'1':'0')}catch{}
 if(muted)audio?.suspend();else{enable();voice()}soundLabel()}
 function soundLabel(){$('sound').textContent=muted?'Sesi aç':'Sesi kapat'}
 try{muted=localStorage.getItem('dmMuMute')==='1'}catch{}
 if(!muted)enable();soundLabel();
 $('sound').onclick=flipSound;
 $('again').onclick=()=>run(active);
 $('multi').onclick=()=>run((active+1)%items.length);
 $('exit').onclick=$('done').onclick=close;
 $('frame').onpointermove=e=>{if(reduce||index!==0)return;let b=e.currentTarget.getBoundingClientRect();el.style.transform='rotateY('+((e.clientX-b.left)/b.width-.5)*20+'deg)'};
 $('frame').onpointerleave=()=>el.style.transform='';
 function exportCard(){
  draw(index,2.15,true);
  let out=document.createElement('canvas');out.width=1080;out.height=1920;let g=out.getContext('2d'),a=scenes[index],bg=g.createRadialGradient(540,880,50,540,880,1180)
  bg.addColorStop(0,a[3]);bg.addColorStop(1,a[4]);g.fillStyle=bg;g.fillRect(0,0,1080,1920);
  seed.forEach(([x,y,z])=>{g.fillStyle='#fff8';g.fillRect(x*1080,y*1920,z*6,z*6)});
  g.textAlign='center';g.fillStyle='#ffe996';g.font='1000 40px Nunito, sans-serif';g.fillText(a[0],540,172);g.font='1000 88px Nunito, sans-serif';g.fillStyle='white';g.fillText(heading,540,291,1010);g.drawImage(el,60,316);
  g.font='900 52px Nunito, sans-serif';g.fillText($('personal').checked?owner:'Başardım!',540,1600,950);
  g.fillStyle='#ffe895';g.fillText('DijiMedu',540,1800);
  const url=out.toDataURL();$('story').src=$('download').href=url;
  const base='DijiMedu-'+chosen.id;
  $('download').download=base+'.png';
  if(index===2){
   const page=document.createElement('canvas');page.width=1240;page.height=1754;
   const p=page.getContext('2d');p.fillStyle='white';p.fillRect(0,0,1240,1754);p.drawImage(el,40,152,1160,1450);
   const file=makePDF(page);urls.push(file);$('pdf').href=file;$('pdf').download=base+'.pdf';
  }
  const share=$('share');share.hidden=!navigator.share;
  share.onclick=()=>out.toBlob(async b=>{try{
    const files=[new File([b],base+'.png',{type:'image/png'})];
    if(navigator.canShare?.({files}))await navigator.share({files});
    else $('message').textContent='Görseli indirip paylaşabilirsin.';
  }catch(e){if(e.name!=='AbortError')$('message').textContent='Görseli indirip paylaşabilirsin.'}})
 }
 function makePDF(page){
  const jpeg=Uint8Array.from(atob(page.toDataURL('image/jpeg',.96).split(',')[1]),x=>x.charCodeAt(0));
  const parts=[],offsets=[0];let pos=0;
  function push(a){parts.push(a);pos+=a.length}
  function obj(n,str){offsets[n]=pos;push(n+' 0 obj\n'+str+'\nendobj\n')}
  push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>');
  offsets[4]=pos;push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');push(jpeg);push('\nendstream\nendobj\n');
  const cmd='q 595 0 0 842 0 0 cm /I Do Q\n';obj(5,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream');
  const end=pos;push('xref\n0 6\n0000000000 65535 f \n');offsets.slice(1).forEach(o=>push(String(o).padStart(10,'0')+' 00000 n \n'));push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+end+'\n%%EOF');
  return URL.createObjectURL(new Blob(parts,{type:'application/pdf'}))
 }
 $('save').onclick=()=>{exportCard();$('modal').showModal()};
 $('personal').onchange=exportCard;
 $('dismiss').onclick=()=>$('modal').close();
 $('modal').oncancel=e=>{e.stopPropagation()};
 $('save').disabled=true;
 run(0);$('done').focus({preventScroll:true});
 Promise.allSettled([jr.decode(),sr.decode(),artwork.decode(),document.fonts.ready]).then(()=>{
 if(disposed)return;
 $('save').disabled=false;start=performance.now();raf=requestAnimationFrame(loop)
 });
}
})();
