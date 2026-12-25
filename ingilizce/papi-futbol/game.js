'use strict';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],bridge=window.frameElement?.arena,dialog=document.querySelector('aside'),ctx=document.querySelector('#match canvas').getContext('2d'),clock=()=>performance.now();
const clubs=['Fenerbahçe','Galatasaray','Beşiktaş','Samsunspor','Trabzonspor','Bursaspor','Konyaspor','Başakşehir'],short=['FB','GS','BJK','SAM','TS','BUR','KON','İBF'],stages=['Mahalle Sahası','Şehir Ligi','Türkiye Kupası','Avrupa Kupası','Dünya Kupası'],modes={bot:'Papi’ye Karşı',team:'Takım Maçı',career:'Kariyer',host:'Oda oluştur',join:'Odaya katıl',live:'Canlı Düello'};
let state,mode='bot',kit=0,room='',page='home',game=null,timer,serial=0,muted=false,ac=null,ref=0,showing='',busy=false,pending=0,celebrate=null,paused=false;
function screenPage(id){page=id;for(const a of all('section'))a.hidden=a.id!==id;dialog.hidden=true;celebrate=null}
function popup(title,desc,actions=[]){dialog.hidden=false;document.querySelector('h2').textContent=title;$('desc').textContent=desc;$('actions').replaceChildren(...actions.map(([label,fn])=>{let b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}))}
function tone(freq,d=.15,delay=0,end=freq){if(!ac||muted)return;let t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
document.onpointerdown=()=>{try{ac??=new AudioContext();ac.resume()}catch{}};
for(const k of ['contextmenu','dragstart','selectstart','dblclick','auxclick'])document.addEventListener(k,e=>{if(e.target.tagName!=='INPUT')e.preventDefault()});
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'🔇':'🔊';if(muted)window.speechSynthesis?.cancel()};
function quit(){serial++;clearTimeout(timer);window.speechSynthesis?.cancel();bridge?.close()}
$('back').onclick=()=>{if(page==='home'||page==='career'||(page==='team'&&bridge?.initial==='team'))quit();else if(page==='match')leave();else home()};
function leave(){popup('Maç sürüyor','Çıkarsan süre işlemeye devam eder.',[['Devam et',()=>dialog.hidden=true],['Çık',quit]])}
async function call(op,data={}){
 if(!bridge)throw Error('Oyunu Diji-Medu’daki kişisel hesabından aç.');
 const r=await bridge.call({p_op:op,...data});if(!r?.ok)throw Error(r?.message||'Bağlantı kurulamadı.');return r
}
async function home(auto=bridge?.initial||'career'){
 const sn=++serial;clearTimeout(timer);game=null;busy=false;pending=0;showing='';screenPage('home');state=null;
 try{let s=await call('status');if(sn!==serial)return;state=s;kit=s.kit;

 if(s.resume){mode=s.kind;popup('Maçına dön','Devam eden bir maçın var.',[['Maça dön',()=>sync('poll',{p_id:s.resume})],['Çık',quit]]);return}
 if(auto==='duel'){popup('Futbol Düellosu','Rakibini seç.',[['Canlı Düello',()=>chooseMode('live')],['Arkadaşınla Oyna',()=>chooseMode('friend')],['Çık',quit]]);return}
 chooseMode(auto==='team'?'team':'career')
 }catch(e){if(sn===serial)popup('Futbol Arenası',e.message,[['Tekrar dene',()=>home()],['Çık',quit]])}
}
function chooseMode(m){if(!state)return;tone(480);mode=m;room='';
 if(m==='friend'){
 popup('Arkadaşınla Oyna','Arkadaşın da bu menüden oda kodunu girebilir.',[['Oda oluştur',()=>chooseMode('host')],['Koda katıl',()=>{let val=$('code').value.trim().toUpperCase();if(/^[0-9A-F]{8}$/.test(val)){mode='join';room=val;team()}else $('code').placeholder='8 karakterli kod gerekli'}],['Geri',()=>home()]]);
 let input=document.createElement('input');input.id='code';input.maxLength=8;input.placeholder='Oda kodu';$('desc').append(input);return}
 if(m==='career'){screenPage('career');let stage=Math.min(state.stage,4);$('stage').textContent=state.stage===5?'🏆 Dünya Şampiyonu':(stage+1)+'. aşama • '+stages[stage];$('nodes').replaceChildren(...stages.map((name,i)=>{let b=document.createElement('b');b.textContent=(i<state.stage?'✅ ':i===stage?'⚽ ':'🔒 ')+name;b.style.cssText='top:'+[81.7,62.6,45.5,30.6,22][i]+'%;left:'+[30,57,3,56,3][i]+'%';if(i===stage)b.className='current';return b}));return}
 team()
}
$('advance').onclick=()=>team();
const model=document.createElement('canvas');model.width=model.height=360;$('model').append(model);
function team(){screenPage('team');setKit(kit)}
function setKit(n){kit=(n+8)%8;$('club').textContent=clubs[kit];$('model').classList.toggle('alt',!!kit);model.hidden=!kit;all('#kits button').forEach((b,i)=>b.classList.toggle('chosen',kit===i));tone(620)}
clubs.forEach((name,i)=>{let b=document.createElement('button');b.ariaLabel=name;b.style.setProperty('--x',-(3.6+i%4*23.8)+'cqw');b.style.setProperty('--y',-(61.6+Math.floor(i/4)*12.8)+'cqh');b.onclick=()=>setKit(i);$('kits').append(b)});
$('prev').onclick=()=>setKit(kit-1);$('next').onclick=()=>setKit(kit+1);
$('go').onclick=()=>{
 if(!state.premium&&!state.left){const offers=state.plan==='free'&&bridge&&parent.dmPremiumPlayOffer?[
 ['🎬 Reklam İzle · 1 Hak Daha Oyna',()=>parent.dmPremiumPlayOffer.open({game:'football',onReady:async()=>{const next=await call('status');state=next;dialog.hidden=true;team();},onPlans:quit})],
 ['👑 Premium Pro ile Sınırsız Oyna',()=>{quit();parent.DMSatis?.planlar?.('papi-futbol','premium_pro');}]
 ]:[];return popup('Günlük hakkın bitti','Yeni maç hakkın Türkiye saatiyle 00.00’da açılır.',[...offers,['Ana menü',()=>home()]]);}
 popup(modes[mode],clubs[kit]+(mode==='career'?' • 15 soru\nKazanmak için en az 12 doğru\nHer soru için 5 saniye\n':' • 45 saniye\n')+(mode==='team'?'Galibiyette takımına +10 puan\n':'')+(state.premium?'Premium Pro • Sınırsız':'1 maç hakkı • 5 enerji')+'\nGalibiyet 300 XP + 30 altın',[['Başla',()=>{popup('Hazırlanıyor…','');sync('start',{p_mode:mode,p_kit:kit,p_room:room})}],['Geri',()=>dialog.hidden=true]])
};
function later(ms,op='poll'){clearTimeout(timer);timer=setTimeout(()=>sync(op),ms)}
async function sync(op,data={}){
 if(busy){if(op==='cancel')setTimeout(()=>{if(game?.wait)sync('cancel')},170);return}busy=true;clearTimeout(timer);const sn=serial;
 try{
 let t=clock(),r=await call(op,{p_id:game?.id,...data});if(sn!==serial)return;
 if(r.cancelled){home();return}
 if(r.resume){game=r;later(20);return}
 game=r;ref=(t+clock())/2;
 if(r.wait){popup(r.code?'Oda kodun':'Rakip aranıyor…',r.code?r.code+'\n'+Math.ceil(60-r.ms/1000)+' sn • Kodu arkadaşına ilet':'Rakip bulunamazsa Papi oynayacak.',[['İptal',()=>sync('cancel')]]);later(1100,!r.code&&r.ms>=10000?'fallback':'poll');return}
 kit=r.kits[r.side-1];if(page!=='match'){screenPage('match');tone(1900,.36,0,2600)}
 if(r.done){clearTimeout(timer);paintRound();timer=setTimeout(()=>result(r),Math.max(0,1430-(r.delta-5000)));return}
 paintRound();const ms=r.delta+(clock()-ref);
 later(ms<0?-ms+20:ms>=5000?80:Math.min(5040-ms,r.bot||r.ready?5300:1200));
 }catch(e){if(sn===serial){pending=0;popup('Maç bilgisi',e.message,[['Yenile',()=>home()],['Çık',quit]])}}
 finally{if(sn===serial){busy=false;if(pending&&game?.q&&!game.done){let choice=pending;pending=0;if(choice.round===game.round&&!game.pick)sync('pick',{p_round:choice.round,p_pick:choice.n})}}}
}
const opts=all('#options button');
opts.forEach((b,i)=>b.onclick=()=>{if(!game?.q||game.done||game.pick||pending||opts.some(o=>o.classList.contains('picked'))||game.delta+clock()-ref>=5000)return;tone(540);b.className='picked';if(busy)pending={n:i+1,round:game.round};else sync('pick',{p_round:game.round,p_pick:i+1})});
$('word').onclick=()=>{if(!muted&&window.speechSynthesis&&game?.q){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(game.q.en);u.lang='en-US';speechSynthesis.speak(u)}};
function paintRound(){let r=game,i=r.side-1,j=1-i,rev=r.delta<0||r.done,q=rev?r.last:r.q;
 [...$('score').children].forEach((n,k)=>n.textContent=r.career15?['Doğru',r.correct[0],'','12','Hedef'][k]:[short[r.kits[i]],r.goals[i],'',r.goals[j],short[r.kits[j]]][k]);
 $('score').classList.toggle('careerScore',!!r.career15);
 let key=(rev?'r':'q')+r.round;
 if(key!==showing){showing=key;if(rev&&q){tone(175,.23,0,38);if(q.w===r.side)[523,659,784,1047].forEach((f,k)=>tone(f,.27,.56+k*.09))}}
 $('status').textContent=r.career15?(rev?(q?.w===1?'GOOOL! Doğru ✓':q?.picks[0]?'Yanlış • Doğru cevap yeşilde':'Süre doldu'):r.correct[0]>=12?'Hedef tamamlandı ✓':'Kariyer • '+(12-r.correct[0])+' doğru daha gerekli'):rev?(!q?'Maç başlıyor…':q.w===3?'İki kurtarış!':q.w===0?'Aut!':q.w===r.side?'GOOOL!':'Rakip gol attı'):r.round>7?'Altın Gol':r.ready?'Rakip cevapladı ✓':r.pick?'Cevabın kaydedildi':r.bot?'Maç sürüyor':'Canlı düello';
 $('word').textContent=q?q.en+' 🔊':'Hazır mısın?';$('word').style.fontSize=Math.min(9,115/((q?.en.length||12)+2))+'cqw';
 opts.forEach((b,k)=>{let a=q?.choices[k]||'';b.textContent=a;b.style.fontSize=Math.min(6.5,65/(a.length||1))+'cqw';b.disabled=rev||!!r.pick||!q;b.className=rev&&q?(a===q.answer?'yes':q.picks[i]===k+1?'no':''):r.pick===k+1?'picked':''})
}
function result(r){const win=r.winner===r.side,i=r.side-1,j=1-i;
 if(r.yo){try{bridge.reward(r.yo)}catch{}}if(win)tone(880,.4);
 if(r.career15)popup(win?'🏆 Kariyer maçını kazandın!':'Hedefe ulaşamadın',r.correct[0]+' / 15 doğru • Hedef 12\n'+(win?'+300 XP   +30 altın':'Ödül yok'),[['Kariyer haritası',()=>home('career')],['Çık',quit]]);
 else popup(win?'🏆 '+clubs[r.kits[i]]+' kazandı!':r.winner?'Rakip kazandı':'Beraberlik',short[r.kits[i]]+'　'+r.goals[i]+' – '+r.goals[j]+'　'+short[r.kits[j]]+'\n'+r.correct[i]+' doğru • Rakip '+r.correct[j]+' doğru\n'+(win?' +300 XP   +30 altın'+(r.team?'\nTakımına +'+r.team+' puan':''):'Ödül yok'),[['Ana menü',()=>home()],['Çık',quit]]);
 celebrate=document.createElement('canvas');celebrate.width=celebrate.height=360;$('desc').prepend(celebrate);
}
const sheet=new Image(),grass=new Image(),tiles=new Map();sheet.src='players.webp';grass.src='../papi-gol-duellosu/stadium.webp';
function sprite(c,f,x,y,w,flip=false,k=0,angle=0){
 if(!sheet.naturalWidth)return;
 if(k===1&&f<8&&f!==7)f=[12,13,13,14,14,15,15][f];
 const key=f+'-'+k;
 if(!tiles.has(key)){
 let a=document.createElement('canvas');a.width=a.height=308;let d=a.getContext('2d'),n=sheet.width/4;
 d.drawImage(sheet,n*(f%4)+3,n*Math.floor(f/4)+3,n-6,n-6,0,0,308,308);
 if(k>1&&f<8){let pix=d.getImageData(0,0,308,308),p=pix.data,col=[[0],[0],[254,254,254],[251,252,255],[113,209,245],[255,255,255],[77,230,90],[254,120,18]][k],dark=[[0],[0],[18,20,35],[210,19,42],[122,16,56],[0,132,65],[4,58,33],[18,46,88]][k];
 for(let z=0;z<p.length;z+=4){let [r,g,b]=[p[z],p[z+1],p[z+2]],h=z/1232;if(h<126||!p[z+3])continue;
 let v=r>130&&g>94&&b<g*.65?col:b>r*1.4&&b>g*1.15&&h>145?dark:null;
 if(v)for(let l=0;l<3;l++)p[z+l]=v[l]*(v===col?r/255:Math.min(1,b/92))}
 d.putImageData(pix,0,0)}
 tiles.set(key,a)}
 c.save();c.translate(x,y);c.scale(flip?-1:1,1);c.rotate(angle);c.drawImage(tiles.get(key),-w/2,-w,w,w);c.restore()
}
function drawModel(a,f,t){let c=a.getContext('2d');c.clearRect(0,0,360,360);sprite(c,f,180,352+6*Math.sin(t*6),340,false,kit,.035*Math.sin(t*5))}
function pitch(t){
 let c=ctx,r=game;if(!r?.goals)return;
 const dt=clock()-ref,elapsed=r.elapsed+dt,ms=r.delta+dt,i=r.side-1;
 let rev=r.delta<0||r.done,action=rev?r.last?.w:null,z=(r.done?ms-5000:(r.career15?1100:1429)+ms)/1000;
 const s=Math.ceil(Math.min(45,Math.max(0,45-elapsed/1000)));
 document.querySelector('em').textContent=r.career15?((rev&&r.last?r.last.round:r.round)+'/15'):r.round>7?'★':'00:'+String(s).padStart(2,'0');
 document.querySelector('#time i').style.transform='scaleX('+Math.min(1,Math.max(0,r.career15?r.correct[0]/12:1-elapsed/45000))+')';
 let l=rev?0:Math.max(0,5-ms/1000);document.querySelector('#seconds i').style.transform='scaleX('+l/5+')';document.querySelector('small').textContent=Math.ceil(l)+' sn';
 c.fillStyle='#165d36';c.fillRect(0,0,900,524);if(grass.naturalWidth)c.drawImage(grass,0,-54,900,610);
 for(let side of [0,1]){
 c.save();if(side){c.translate(900,0);c.scale(-1,1)}
 const who=side?1-i:i,k=r.kits[who],scored=action===who+1,attack=action!=null&&(scored||action===3||action===0),defend=action!=null&&(action===2-who||action===3);
 function line(x,y,u,v,width){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=width>4?'white':'#ffffffa6';c.stroke()}
 for(let j=0;j<=12;j++){line(8+j*10,176+j*3,8+j*10,458-j*2,2);line(8,176+j*23.5,128,212+j*18.5,2)}
 line(8,176,8,458,10);line(8,176,128,212,10);line(128,212,128,434,9);
 let jump=Math.sin(Math.PI*Math.min(1,Math.max(0,(z-.26)/1.05))),d=defend?jump:0;
 for(const x of [92,262]){c.fillStyle='#00163266';c.beginPath();c.ellipse(x,452,76,10,0,0,7);c.fill()}
 c.save();if(side)c.filter='hue-rotate(95deg)';
 sprite(c,d>.78?11:d>.38?10:d>.1?9:8,93+d*(action===3?68:-34)+7*Math.sin(t*5+side),452-74*d+5*Math.sin(t*6+side),180+32*d,false,0,.04*Math.sin(t*6));c.restore();
 let f=attack?(z<.14?1:z<.25?2:z<.36?3:z<.65?4:scored?z<1?6:5:0):defend&&z>.8?7:0;
 sprite(c,f,263+(attack?37*jump:0),461-((f===6)?32:0)+5*Math.sin(t*6+side*3),216,false,k,.035*Math.sin(t*4+side));
 c.restore()
 }
 for(let side of [0,1]){
 let who=side?1-i:i;if(action!=null&&action!==3&&action!==0&&action!==who+1)continue;
 let u=action==null?0:Math.max(0,Math.min(1,(z-.25)/.53)),x=355+u*(action===3?339:action===0?610:501),y=431-115*u-82*Math.sin(u*Math.PI)+(side?33:-33)*Math.sin(u*Math.PI);
 if(action===0)y-=260*u;
 if(action===3&&z>.78){x-=185*(z-.78);y+=300*(z-.78)**2}
 if(side)x=900-x;
 if(u>0&&u<1){for(let j=1;j<15;j++){c.fillStyle='rgba(255,192,24,'+(.8-.05*j)+')';c.beginPath();c.arc(x+(side?1:-1)*j*8,y+j*(7-10*u),21-j,0,7);c.fill()}}
 c.font='47px Arial';c.textAlign='center';c.fillText('⚽',x,y+14)
 }
}
let last=0;function animate(n){requestAnimationFrame(animate);if(n-last<30)return;last=n;const t=n/1000;if(celebrate)drawModel(celebrate,game.winner===game.side?5+Math.floor(t*3)%2:7,t);else if(page==='team'&&kit)drawModel(model,0,t);else if(page==='match')pitch(t)}
requestAnimationFrame(animate);home(bridge?.initial)
