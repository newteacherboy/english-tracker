const style=`
:host{color:#143156;font:700 clamp(15px,2.4vmin,26px)/1.25 system-ui,sans-serif}
*{box-sizing:border-box}
main{height:100%;display:flex;flex-direction:column;gap:2vmin;padding:max(12px,env(safe-area-inset-top)) 3vw max(12px,env(safe-area-inset-bottom));background:radial-gradient(ellipse 45% 25% at 8% 106%,white 75%,transparent 76%),radial-gradient(ellipse 60% 30% at 90% 110%,#fff 75%,transparent 76%),linear-gradient(#65cefc,#e0fbff);overflow:auto}
header,footer,nav,.pair{display:flex;align-items:center;justify-content:center;gap:2vmin;flex-wrap:wrap}
header{justify-content:space-between}
b{font-size:1.22em}
button,select,input{font:inherit;color:inherit;background:white;min-height:44px;border:0;border-radius:18px;padding:.65em 1em;box-shadow:0 4px 0 #12376630;cursor:pointer;touch-action:manipulation}
button:active{transform:translateY(2px)}
button:disabled{opacity:.55;cursor:default}
.primary{background:#d92f49;color:white;box-shadow:0 5px #a81d36}
section{background:white;margin:auto;width:min(100%,880px);padding:3vmin;border-radius:28px;box-shadow:0 10px 30px #225e8926;display:grid;gap:2vmin}
label{display:flex;gap:1em;align-items:center;justify-content:space-between}
select,input,section button:not(.primary){background:#eef6ff;box-shadow:none}
section button[aria-pressed=true]{background:#175bb6;color:white}
.units{display:flex;gap:10px;flex-wrap:wrap;max-height:37dvh;overflow:auto;padding:5px}
.units button{flex:1 1 200px;font-size:.92em}
output{text-align:center;display:block;min-height:1.3em}
.pair{flex:1;flex-wrap:nowrap;gap:6vw}
.choice{width:min(42vw,49dvh);aspect-ratio:1;position:relative;border-radius:50%;padding:0;border:solid 1.35vmin #0977b8;box-shadow:0 0 0 .9vmin #53dafa,0 1.9vmin 0 #095281,0 3vmin 4vmin #13487845}
img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.choice span{position:absolute;bottom:-5%;left:50%;transform:translateX(-50%);background:white;border:4px solid #245681;border-radius:50%;display:grid;place-items:center;width:clamp(40px,8vmin,100px);aspect-ratio:1;font-size:1.4em}
.choice[aria-pressed=true]{border-color:#ffb020;box-shadow:0 0 0 .9vmin #ffe783,0 1.9vmin #cb7300}
.choice.good,.choice.bad{opacity:1;border-color:var(--mark);box-shadow:0 1vmin var(--mark)}
.good{--mark:#008450}.bad{--mark:#cc2544}
.choice:is(.good,.bad) span{background:var(--mark);color:white;border-color:white}
#listen{background:#6943d8;color:white;box-shadow:0 5px #392693}
footer button{border-radius:99px;min-width:18vw}
footer .primary{background:#f53857}
.pair.classroom-pair{gap:clamp(8px,3vw,60px)}
.classroom-pair .choice{width:min(37vw,49dvh);flex-shrink:0}
.classroom-pair #listen{min-width:clamp(54px,10vmin,110px);width:clamp(54px,10vmin,110px);height:clamp(54px,10vmin,110px);font-size:clamp(22px,5vmin,52px);padding:0;border-radius:50%;flex-shrink:0}
#countdown{font-size:clamp(18px,3vmin,34px);font-weight:950;min-width:3.5em;color:#123156;background:white;border-radius:40px;padding:.3em .7em;text-align:center}
#countdown.urgent{background:#b92343;color:white}
.classroom-pair .choice.good{transform:scale(1.05);box-shadow:0 0 0 1.3vmin #32d68a,0 2vmin #176444}
.classroom-pair .choice.dim{opacity:.36;transform:scale(.93)}
#exit{background:#a92743;color:white;font-weight:900}
output.answer-reveal{font-size:clamp(18px,3.2vmin,36px);font-weight:900;background:#fff;border-radius:16px;padding:.4em .8em}

main:has(.pair) header{position:relative;min-height:11vmin}
main:has(.pair) header b{background:white;color:#ec3954;border-radius:99px;padding:.4em 1em}
#banner{display:grid;position:absolute;top:0;left:50%;transform:translateX(-50%);width:35vw;max-width:650px;text-align:center;background:#ffda56;border-radius:0 0 3vmin 3vmin;box-shadow:0 .9vmin #db8712;padding:1vmin;font-size:clamp(17px,4.6vmin,48px);font-weight:900}
#topic{font-size:.54em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#805115}
#step{position:absolute;left:22%;top:4vmin;background:white;border-radius:99px;padding:.4em .8em}
@media(max-aspect-ratio:13/10){#banner{position:static;transform:none;width:100%;border-radius:2vmin}#step{position:static;align-self:center}main:has(.pair) header b{display:none}}
@media(max-height:520px){#full{display:none}#step{left:20%}main:has(.pair) header b{font-size:13px}}
footer{padding-bottom:1vmin}footer button{font-size:1.12em}
@media(max-height:500px),(max-width:540px){button,select{padding:.45em .6em}header b{font-size:1em}.choice{width:min(41vw,43dvh)}footer button{font-size:1em}}
`;
// The pool contains duplicate illustrations under different object IDs.
const sharedArt={"1041":"1040","1989":"1701","1990":"1701","2006":"2005","2553":"2552","2706":"2705","0044":"0043","0061":"0053","0100":"0096","0132":"0095","0161":"0026","0172":"0011","0188":"0183","0243":"0010","0245":"0087","0257":"0214","0299":"0061","0315":"0311","0322":"0316","0326":"0005","0337":"0324","0341":"0199","0342":"0277","0349":"0211","0370":"0369","0398":"0217","0412":"0410","0418":"0231","0421":"0416","0424":"0098","0426":"0178","0428":"0255","0429":"0124","0493":"0465","0957":"0790","0393":"0167"};
const unclearArt=new Set('0172 0243 0299 0315 0341 0369 0412 0255 0429 2705'.split(' '));
function imageKey(src){
 const reviewed=src.match(/\/review-dec23\/(\d{4})\.webp/)?.[1];
 if(reviewed)return ({'1973':'0096','2430':'2431','2598':'2599'})[reviewed]||src;
 const id=src.match(/\/(?:256|512)\/(\d{4})\.webp(?:\?|$)/)?.[1];
 if(!id)return src;
 if(unclearArt.has(id))return null;
 return sharedArt[id]||id;
}
function shuffle(list){
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [list[i],list[j]]=[list[j],list[i]];
 }
 return list;
}
function mediaReady(el,url,signal){
 return new Promise(resolve=>{
  const finish=ok=>{
   clearTimeout(timer);
   signal.removeEventListener('abort',cancel);
   el.onload=el.onloadedmetadata=el.onloadeddata=el.onerror=null;
   if(!ok)el.removeAttribute('src');
   resolve(ok);
  };
  const cancel=()=>finish(false);
  const timer=setTimeout(cancel,6000);
  if(signal.aborted)return cancel();
  signal.addEventListener('abort',cancel,{once:true});
  el.onerror=cancel;
  el.onload=()=>finish(el.naturalWidth>0);
  el.onloadedmetadata=el.onloadeddata=()=>finish(el.duration>0);
  el.src=url;
 });
}
export async function open(owner,initialGrade,homework=null){
 if(document.getElementById('dmListenPick')||!owner())return;
 const dialog=document.createElement('dialog');
 dialog.id='dmListenPick';
 dialog.setAttribute('aria-label','Dinle ve Seç');
 dialog.style.cssText='margin:0;padding:0;border:none;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden';
 const host=document.createElement('div');
 host.style.height='100%';
 dialog.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style>'+style+'</style><main><header><b>Dinle ve Seç</b><nav><button id="full">Tam ekran</button><button id="exit">✕ Çıkış</button></nav></header><section>Kelime havuzu yükleniyor…</section></main>';
 const $=s=>root.querySelector(s);
 document.body.append(dialog);
 dialog.showModal();
 const effects=['correct','wrong'].map(name=>{
  const sound=new Audio(new URL('game-sounds/listen-'+name+'.mp3',import.meta.url).href);
  sound.preload='auto';
  return sound;
 });
 let cancelFeedback, cancelRound;
 let job,playing,rows,grades,grade,units,count=10;
 const assigned=!!homework;
 const titles=new Map();
 const watch=setInterval(()=>{if(!owner())dialog.close()},750);
 function stop(){cancelRound?.();cancelRound=null;cancelFeedback?.();job?.abort();playing?.pause();playing=null}
 dialog.onclose=()=>{stop();clearInterval(watch);dialog.remove()};
 $('#exit').onclick=()=>dialog.close();
 const main=$('main');
 const full=$('#full');
 full.hidden=!main.requestFullscreen;
 full.onclick=async()=>{
  try{if(root.fullscreenElement)await document.exitFullscreen();else await main.requestFullscreen()}
  catch{full.hidden=true}
 };
 main.onfullscreenchange=()=>full.textContent=root.fullscreenElement?'Küçült':'Tam ekran';
 function view(html,title='Dinle ve Seç'){
  $('header b').textContent=title;
  while(main.children.length>1)main.lastChild.remove();
  main.insertAdjacentHTML('beforeend',html);
 }
 if(assigned){
  const data=homework.data;
  grade={grade:data.grade};units=new Set(data.cards.map(c=>c.unit));
  for(const c of data.cards)titles.set(data.grade+':'+c.unit,c.topic||'');
  async function loadAssignment(){
   stop();job=new AbortController();const {signal}=job;
   view('<section><output>Ödevin ses ve görselleri yükleniyor…</output></section>');
   try{
    const cards=await Promise.all(data.cards.map(async c=>{
     const img=new Image(),audio=new Audio();audio.preload='auto';
     if(!await mediaReady(img,c.src,signal)||!await mediaReady(audio,c.url,signal))throw Error('Ses veya görsel yüklenemedi.');
     return {...c,img,audio};
    }));
    if(!signal.aborted&&dialog.open&&owner())play(cards);
   }catch(e){
    if(signal.aborted||!dialog.open)return;
    view('<section><output>Ödevin ses veya görselleri yüklenemedi.</output><button class="primary">Tekrar dene</button></section>');
    $('.primary').onclick=loadAssignment;
   }
  }
  await loadAssignment();return;
 }
 try{
  if(!window.masterKelimeHavuzu?.length)await window.dijiKelimeHavuzunuYukle?.();
  if(!dialog.open||!owner())return;
  rows=window.dmTeacherWorksheetRows?.()??window.masterKelimeHavuzu??[];
  grades=window.DMTeacherActivityVocabulary.catalog(rows);
  if(!grades.length||!window.DMWordImagePool?.resolve||!window.dmSharedVoice?.urlFor)throw Error();
  for(const row of rows)if(row.unit_name||row.unit_title)titles.set(+row.sinif+':'+ +row.unite,row.unit_name||row.unit_title);
  grade=grades.find(g=>g.grade===+initialGrade)||grades[0];
  units=new Set([grade.units[0]]);
  setup();
 }catch{$('section').textContent='Kelime, ses veya görsel havuzu yüklenemedi. Paneli kapatıp tekrar açın.'}
 function setup(){
  stop();
  view('<section><label>Sınıf <select id="grade"></select></label><label>Tema / Ünite <button id="all"></button></label><div class="units"></div><label>Soru sayısı <select id="count"></select></label><output></output><button class="primary">Oyunu başlat</button></section>');
  for(const g of grades)$('#grade').add(new Option(g.grade+'. sınıf',g.grade,false,g===grade));
  $('#grade').onchange=e=>{grade=grades.find(g=>g.grade===+e.target.value);units=new Set([grade.units[0]]);setup()};
  for(const n of [5,10,15,20,30])$('#count').add(new Option(n,n,false,n===count));
  $('#count').onchange=e=>count=+e.target.value;
  function paint(){
   $('#all').textContent=units.size===grade.units.length?'Seçimi temizle':'Tümünü seç';
   $('.primary').disabled=!units.size;
   for(const b of $('.units').children)b.setAttribute('aria-pressed',units.has(+b.value));
  }
  for(const u of grade.units){
   const b=document.createElement('button');
   b.value=u;b.textContent=u+'. '+(titles.get(grade.grade+':'+u)||'Ünite');
   b.onclick=()=>{if(!units.delete(u))units.add(u);paint()};
   $('.units').append(b);
  }
  $('#all').onclick=()=>{units=new Set(units.size===grade.units.length?[]:grade.units);paint()};
  paint();
  const start=assign=>prepare(assign).catch(()=>{if(dialog.open){setup();$('output').textContent='Sorular hazırlanamadı. Tekrar deneyin.'}});
  $('.primary').onclick=()=>{if(!document.fullscreenElement)main.requestFullscreen?.().catch(()=>{});start(false)};

 }
 async function prepare(assign=false){
  stop();job=new AbortController();
  const {signal}=job;
  view('<section><output></output><button>Seçime dön</button></section>');
  $('section button').onclick=setup;
  const pool=await window.DMTeacherActivityVocabulary.loadWords({rows,grade:grade.grade,units:[...units]});
  if(signal.aborted)return;
  const seen=new Set(),ambiguous=new Set();
  for(const w of pool){
   w.key=w.en.toLowerCase();
   if(seen.has(w.key))ambiguous.add(w.key);
   seen.add(w.key);
   w.url=window.dmSharedVoice.urlFor(w.en,'en-US',w.tr);
  }
  const groups=shuffle([...units]).map(u=>shuffle(pool.filter(w=>w.unit===u&&w.url&&!ambiguous.has(w.key))));
  const queue=[];
  while(groups.some(a=>a.length))for(const a of groups)if(a.length)queue.push(a.pop());
  const cards=[];
  for(let i=0;i<queue.length&&cards.length<count;i+=6){
   $('output').textContent='Ses ve görseller kontrol ediliyor… '+cards.length+' / '+count;
   const batch=await Promise.all(queue.slice(i,i+6).map(async w=>{
    try{
     let src=await window.DMWordImagePool.resolve(w.en,w.tr,512);
     if(!src||signal.aborted||!imageKey(src))return;
     const img=new Image(),audio=new Audio();
     audio.preload="auto";
     if(!await mediaReady(img,src,signal)){
      const fallback=await window.DMWordImagePool.resolve(w.en,w.tr,256);
      if(!fallback||!imageKey(fallback)||fallback===src||!await mediaReady(img,fallback,signal))return;
      src=fallback;
     }
     if(await mediaReady(audio,w.url,signal))return {...w,img,audio,src};
    }catch{}
   }));
   if(signal.aborted||!dialog.open)return;
   for(const c of batch)if(c&&!cards.some(w=>imageKey(w.src)===imageKey(c.src)||w.tr.toLocaleLowerCase('tr')===c.tr.toLocaleLowerCase('tr')))cards.push(c);
  }
  if(cards.length<2){setup();$('output').textContent='İki farklı sesli ve görselli kelime bulunamadı. Başka bir tema ekleyin.';return}
  const round=cards.slice(0,count);
  const missing=[...units].filter(u=>!round.some(w=>w.unit===u));
  if(round.length<count||missing.length){
   view('<section><output></output><button class="primary">Devam et</button><button id="back">Seçime dön</button></section>');
   $('output').textContent=round.length+' soru hazır.'+(missing.length?' Bu turda yer almayan üniteler: '+missing.join(', '):'');
   $('#back').onclick=setup;
   $('.primary').onclick=()=>assign?assignRound(round):play(round);
  }else if(assign)await assignRound(round);else play(round);
 }
 async function assignRound(cards){
  stop();
  const token=()=>{try{return JSON.parse(sessionStorage.getItem('dm_tp_session')||'null')?.teacherToken||sessionStorage.getItem('ing_ogr_token')||''}catch{return ''}};
  const t=token();
  view('<section><b>Dinle ve Seç · Ödev ver</b><output>Sınıflar yükleniyor…</output><label>Sınıf / Şube <select id="class"></select></label><label>Son teslim <input type="date" id="due"></label><label>Not <input id="note" maxlength="500" placeholder="İsteğe bağlı"></label><button class="primary" disabled>Ödevi gönder</button><button id="back">Seçime dön</button></section>');
  $('#back').onclick=setup;
  try{
   const result=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-classes',{method:'POST',headers:{'content-type':'application/json','x-diji-token':t},body:JSON.stringify({action:'list'})});
   const list=await result.json();
   if(!result.ok||!list.ok)throw Error(list.mesaj||'Sınıflar yüklenemedi.');
   if(!dialog.open||!owner()||!$('#class'))return;
   const classes=(list.classes||[]).filter(c=>Number(c.classNo)===grade.grade&&(c.students||[]).length);
   for(const c of classes)$('#class').add(new Option(c.classNo+'. sınıf / '+c.branch+' · '+c.students.length+' öğrenci',c.id));
   const status=$('output'),send=$('.primary');
   status.textContent=classes.length?cards.length+' soru hazır.':'Bu sınıf düzeyinde öğrencisi olan kendi sınıfın bulunamadı.';
   send.disabled=!classes.length;
   const sides=shuffle(cards.map((_,i)=>i%2));
   const assetUrl=url=>{const u=new URL(url,location.href);const p=u.pathname.match(/\/ingilizce\/assets\/.*$/);return p?'https://app.dijimedu.com'+p[0]:u.href};
   const deck=cards.map((c,i)=>({en:c.en,tr:c.tr,unit:c.unit,topic:titles.get(grade.grade+':'+c.unit)||'',src:assetUrl(c.src),url:assetUrl(c.url),answer:sides[i],other:(i+1+Math.floor(Math.random()*(cards.length-1)))%cards.length}));
   send.onclick=async()=>{
    if(!owner()||token()!==t)return;
    const classId=$('#class').value;
    const dueDate=$('#due').value,note=$('#note').value;
    send.disabled=$('#back').disabled=true;status.textContent='Gönderiliyor…';
    try{
     const res=await fetch(apiURL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({islem:'teacherPortalAssignment',t,classId,kind:'listenPick',grade:grade.grade,cards:deck,dueDate,note})});
     const data=await res.json();if(!res.ok||!data.ok)throw Error(data.mesaj||'Ödev gönderilemedi.');
     if(!dialog.open||!owner())return;
     status.textContent='✓ Ödev '+data.studentCount+' öğrenciye gönderildi.';send.textContent='Gönderildi';
     document.dispatchEvent(new Event('dm:teacher-classroom-changed'));
    }catch(e){if(dialog.open&&owner()){status.textContent=e.message;send.disabled=false}}
    finally{if(dialog.open&&owner()&&$('#back'))$('#back').disabled=false}
   };
  }catch(e){if(dialog.open&&$('#class'))$('output').textContent=e.message}
 }
 function play(cards){
  let i=0;
  const mistakes=[],answers=[];
  const sides=shuffle(cards.map((_,n)=>n%2));
  if(Math.random()<.5)sides.reverse();
  function question(){
   if(!assigned)return classroomQuestion();
   playing?.pause();
   const target=cards[i],answer=assigned?target.answer:sides[i];
   const options=[target,cards[assigned?target.other:(i+1+Math.floor(Math.random()*(cards.length-1)))%cards.length]];
   if(answer)options.reverse();
   view('<div id="banner">Listen and choose<small id="topic"></small></div><div id="step"></div><div class="pair"></div><output aria-live="polite">Dinle ve doğru görseli seç.</output><footer><button id="listen">🎧 Dinle</button><button class="primary" disabled>Kontrol et</button><button id="menu">Ayarlar</button></footer>','DijiMedu');
   $('#topic').textContent=titles.get(grade.grade+':'+target.unit)||grade.grade+'. sınıf · '+target.unit+'. ünite';
   $('#step').textContent=(i+1)+' / '+cards.length;
   const check=$('.primary'),msg=$('output');
   let chosen=-1,checked=false,heard=false;
   const buttons=options.map((w,n)=>{
    const b=document.createElement('button');
    b.className='choice';b.setAttribute('aria-pressed','false');
    w.img.alt=(n?'B':'A')+' görseli';
    b.append(w.img,document.createElement('span'));
    b.lastChild.textContent=n?'B':'A';
    b.onclick=()=>{
     chosen=n;check.disabled=!heard;
     buttons.forEach((el,k)=>el.setAttribute('aria-pressed',n===k));
    };
    $('.pair').append(b);return b;
   });
   if(assigned)$('#menu').remove();else $('#menu').onclick=setup;
   playing=target.audio;
   async function listen(){
    try{
     target.audio.currentTime=0;await target.audio.play();
     heard=true;
     if(!checked){msg.textContent='Doğru görseli seç.';check.disabled=chosen<0}
    }catch{if(!checked&&!heard)msg.textContent='Sesi başlatmak için Dinle’ye dokun.'}
   }
   $('#listen').onclick=listen;
   check.onclick=()=>{
    if(checked){
     if(++i<cards.length)return question();
     playing.pause();
     if(assigned){finishAssignment();return;}
     view('<section><b></b><output></output><button id="again" class="primary">Yeniden oyna</button><button id="menu">Tema seçimine dön</button></section>','Tur tamamlandı');
     $('section b').textContent=(cards.length-mistakes.length)+' / '+cards.length+' doğru';
     $('output').textContent=mistakes.length?'Tekrar edelim • '+mistakes.map(w=>w.en).join(', '):'Hepsi doğru!';
     if(mistakes.length>=2){
      const retry=document.createElement('button');retry.textContent='Yanlışları tekrar et';retry.onclick=()=>play(shuffle([...mistakes]));$('output').after(retry);
     }
     $('#again').onclick=()=>play(shuffle([...cards]));
     $('#menu').onclick=setup;return;
    }
    checked=true;
    answers.push(chosen);
    if(chosen!==answer)mistakes.push(target);
    buttons.forEach((b,n)=>{b.disabled=true;if(n===answer||n===chosen){b.classList.add(n===answer?'good':'bad');b.lastChild.textContent=n===answer?'✓':'✕'}});
    msg.textContent=(chosen===answer?'Doğru! ':'Doğru cevap '+(answer?'B':'A')+' • ')+target.en+' — '+target.tr;
    // Reveal the answer immediately, then replay the target even after a wrong choice.
    const replay=$('#listen'),cue=effects[chosen===answer?0:1];
    check.disabled=replay.disabled=true;
    playing.pause();
    let timer;
    function clear(){
     clearTimeout(timer);
     cue.onended=cue.onerror=target.audio.onended=target.audio.onerror=null;
     cue.pause();
    }
    function unlock(){
     clear();cancelFeedback=null;
     check.disabled=replay.disabled=false;
    }
    const cancel=()=>{clear();cancelFeedback=null};
    cancelFeedback=cancel;
    function repeat(){
     if(cancelFeedback!==cancel||cue.onended!==repeat)return;
     clear();
     target.audio.onended=target.audio.onerror=unlock;
     timer=setTimeout(unlock,Math.min(15000,1500+1000*(target.audio.duration||3)));
     target.audio.currentTime=0;
     target.audio.play().catch(()=>{if(cancelFeedback===cancel)unlock()});
    }
    cue.onended=cue.onerror=repeat;
    timer=setTimeout(repeat,950);
    cue.currentTime=0;
    cue.play().catch(repeat);
    check.textContent=i===cards.length-1?'Sonuçları gör':'Sonraki →';
   };
   listen();
  }
  function classroomQuestion(){
   cancelRound?.();cancelFeedback?.();playing?.pause();
   const target=cards[i],answer=sides[i];
   const options=[target,cards[(i+1+Math.floor(Math.random()*(cards.length-1)))%cards.length]];
   if(answer)options.reverse();
   view('<div id="banner">Listen and choose<small id="topic"></small></div><div id="step"></div><div class="pair classroom-pair"></div><output aria-live="polite">Dinle ve doğru görseli seç.</output><footer><span id="countdown" role="timer">7 sn</span><button id="next" class="primary" hidden>Sonraki →</button><button id="menu">Ayarlar</button></footer>','DijiMedu');
   $('#topic').textContent=titles.get(grade.grade+':'+target.unit)||grade.grade+'. sınıf · '+target.unit+'. ünite';
   $('#step').textContent=(i+1)+' / '+cards.length;
   const msg=$('output'),pair=$('.pair'),clock=$('#countdown'),next=$('#next');
   const speaker=document.createElement('button');speaker.id='listen';speaker.type='button';speaker.textContent='🔊';speaker.setAttribute('aria-label','Kelimeyi dinle');
   let resolved=false,interval,timeout,feedbackTimer,active=true;
   playing=target.audio;
   const buttons=options.map((w,n)=>{
    const b=document.createElement('button');b.type='button';b.className='choice';b.setAttribute('aria-label',n?'B görseli':'A görseli');w.img.alt=n?'B görseli':'A görseli';
    b.append(w.img,document.createElement('span'));b.lastChild.textContent=n?'B':'A';b.onclick=()=>reveal(n);return b;
   });
   pair.append(buttons[0],speaker,buttons[1]);
   const cueFor=n=>effects[n===answer?0:1];
   function listen(){try{target.audio.currentTime=0;target.audio.play().catch(()=>{if(!resolved)msg.textContent='Sesi açmak için ortadaki hoparlöre dokun.'})}catch{}}
   function cleanup(){active=false;clearInterval(interval);clearTimeout(timeout);clearTimeout(feedbackTimer);target.audio.pause();for(const cue of effects){cue.onended=cue.onerror=null;cue.pause()}}
   cancelRound=cleanup;
   speaker.onclick=listen;$('#menu').onclick=setup;
   const end=performance.now()+7000;
   function tick(){const remaining=Math.max(0,end-performance.now()),sec=Math.ceil(remaining/1000);clock.textContent=sec+' sn';clock.classList.toggle('urgent',sec<=3);if(!remaining)reveal(-1)}
   function reveal(n){
    if(resolved||!active)return;
    if(performance.now()>=end)n=-1;
    resolved=true;clearInterval(interval);clearTimeout(timeout);
    answers.push(n);if(n!==answer)mistakes.push(target);
    for(const [k,b] of buttons.entries()){b.disabled=true;b.classList.add(k===answer?'good':k===n?'bad':'dim');b.lastChild.textContent=k===answer?'✓':k===n?'✕':b.lastChild.textContent}
    msg.classList.add('answer-reveal');msg.textContent=(n===answer?'Doğru! ':n===-1?'Süre doldu! ':'Yanlış! ')+' · '+target.en+' — '+target.tr;
    clock.hidden=true;next.hidden=false;next.disabled=true;next.textContent=i===cards.length-1?'Sonuçları gör':'Sonraki →';
    target.audio.pause();
    const cue=cueFor(n);let repeated=false;
    function repeat(){if(!active||repeated)return;repeated=true;clearTimeout(feedbackTimer);cue.onended=cue.onerror=null;cue.pause();listen();next.disabled=false}
    cue.onended=cue.onerror=repeat;feedbackTimer=setTimeout(repeat,850);try{cue.currentTime=0;cue.play().catch(repeat)}catch{repeat()}
   }
   next.onclick=()=>{
    if(!resolved)return;cleanup();cancelRound=null;
    if(++i<cards.length)return question();
    view('<section><b></b><output></output><button id="again" class="primary">Yeniden oyna</button><button id="menu">Tema seçimine dön</button></section>','Tur tamamlandı');
    $('section b').textContent=(cards.length-mistakes.length)+' / '+cards.length+' doğru';
    $('output').textContent=mistakes.length?'Tekrar edelim • '+mistakes.map(w=>w.en).join(', '):'Hepsi doğru!';
    if(mistakes.length>=2){const retry=document.createElement('button');retry.textContent='Yanlışları tekrar et';retry.onclick=()=>play(shuffle([...mistakes]));$('output').after(retry)}
    $('#again').onclick=()=>play(shuffle([...cards]));$('#menu').onclick=setup;
   };
   interval=setInterval(tick,100);timeout=setTimeout(()=>reveal(-1),7000);listen();
  }
  async function finishAssignment(){
   view('<section><b></b><output></output><button class="primary">Teslim et</button><button id="return" hidden>Ödevlerime dön</button></section>','Tur tamamlandı');
   $('section b').textContent=(cards.length-mistakes.length)+' / '+cards.length+' doğru';
   const submit=$('.primary'),status=$('output');
   $('#return').onclick=()=>dialog.close();
   submit.onclick=async()=>{
    if(!owner()||submit.disabled)return;
    submit.disabled=true;status.textContent='Ödev kaydediliyor…';
    try{
     const result=await homework.complete(answers);
     if(!dialog.open||!owner())return;
     status.textContent='✓ Ödev tamamlandı · '+result.score+'/100'+(result.recordedScore!==result.score?' · İlk teslim: '+result.recordedScore+'/100':'');
     submit.hidden=true;$('#return').hidden=false;
    }catch(e){if(dialog.open&&owner()){status.textContent=e.message||'Ödev kaydedilemedi. Tekrar dene.';submit.disabled=false;submit.textContent='Tekrar gönder'}}
   };
   await submit.onclick();
  }
  question();
 }
}
