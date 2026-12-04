/* Diji Medu | Cumle Yarisi. One-screen 1-4 player classroom race; no student rewards. */
(function(){
'use strict';
if(window.dmSentenceRace)return;
var TOTAL=12, BASE=100, WRONG=40, DEFAULT_TIME=15;
var CLASS_RACE_SECONDS=100, CLASS_FINISH_CORRECT=15;
var TEAM_META=[
 {key:'red',name:'Kırmızı Takım',emoji:'🔴',car:'red',mascot:'red',pan:-0.45},
 {key:'blue',name:'Mavi Takım',emoji:'🔵',car:'blue',mascot:'blue',pan:0.45},
 {key:'green',name:'Yeşil Takım',emoji:'🟢',car:'blue',mascot:'blue',pan:-0.2},
 {key:'orange',name:'Turuncu Takım',emoji:'🟠',car:'red',mascot:'red',pan:0.2}
];
var playerCount=2;
var overlay=null,session=null,ticker=null,previousFocus=null,finalTimer=null,soundEnabled=true,audioContext=null;
function safe(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function teamMeta(i){return TEAM_META[i]||TEAM_META[0];}

function carMarkup(team){
 var m=teamMeta(team);
 return '<img src="games-assets/arena-v1/'+m.car+'-car.webp" alt="'+m.name+' yarış arabası" draggable="false">';
}

function blockContextMenu(e){e.preventDefault();}

function playSound(type,team){
 if(!soundEnabled)return;
 try{
  var C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  if(!audioContext)audioContext=new C();
  if(audioContext.state==='suspended')audioContext.resume().catch(function(){});
  var start=audioContext.currentTime,notes=type==='right'?[660,880,1090]:type==='wrong'?[360,270]:[523,659,784,1046];
  var panValue=teamMeta(team).pan;
  notes.forEach(function(f,i){
   var osc=audioContext.createOscillator(),gain=audioContext.createGain();
   var pan=audioContext.createStereoPanner?audioContext.createStereoPanner():null;
   osc.type=type==='wrong'?'triangle':'sine';osc.frequency.setValueAtTime(f,start+i*.085);
   gain.gain.setValueAtTime(.0001,start+i*.085);gain.gain.exponentialRampToValueAtTime(.045,start+i*.085+.015);
   gain.gain.exponentialRampToValueAtTime(.0001,start+i*.085+.19);
   osc.connect(gain);if(pan){pan.pan.value=panValue;gain.connect(pan);pan.connect(audioContext.destination);}else gain.connect(audioContext.destination);
   osc.start(start+i*.085);osc.stop(start+i*.085+.21);
  });
 }catch(_){/* Safari / muted browsers do not block answers */ }
}
function soundToggle(){
 var b=overlay?.querySelector('[data-audio-toggle]');
 if(b){b.setAttribute('aria-pressed',String(soundEnabled));b.textContent=soundEnabled?'🔊':'🔇';b.setAttribute('aria-label',soundEnabled?'Sesi kapat':'Sesi aç');}
}

function clean(v){return String(v==null?'':v).replace(/\s+/g,' ').trim();}
function shuffle(input){var a=input.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var tmp=a[i];a[i]=a[j];a[j]=tmp;}return a;}
function bank(){return (Array.isArray(window.masterKelimeHavuzu)?window.masterKelimeHavuzu:[]).map(function(w){return {en:clean(w.ingilizce||w.english||w.en),tr:clean(w.turkce||w.turkish||w.tr),cl:Number(w.sinif||w.class_no),unit:Number(w.unite||w.unit_no)};}).filter(function(w){return w.en&&w.tr&&w.cl>=1&&w.cl<=10&&Number.isInteger(w.unit)&&w.unit>=1&&w.unit<=25&&w.en.length<=100&&w.tr.length<=100&&/^[a-zA-Z]/.test(w.en);});}
function scope(items,cl,units){var set=new Set(units.map(Number));var seen=new Set();return items.filter(function(w){if(w.cl!==Number(cl)||!set.has(w.unit))return false;var k=w.en.toLocaleLowerCase('en')+'|'+w.tr.toLocaleLowerCase('tr');if(seen.has(k))return false;seen.add(k);return true;});}
function questionPool(items){
 var words=items.filter(function(w){return w.en.split(' ').length<=9;});
 var english=[...new Set(words.map(function(w){return w.en.toLocaleLowerCase('en');}))];
 var turkish=[...new Set(words.map(function(w){return w.tr.toLocaleLowerCase('tr');}))];
 if(english.length<3||turkish.length<3)return [];
 var out=[];
 function make(w,kind){
  // Doğrudan soru (4 Kas 2026): 0 = Türkçe ifade → İngilizcesi, 1 = İngilizce ifade → Türkçesi.
  var en=kind===1,loc=en?'tr':'en',answer=en?w.tr:w.en,source=words.map(function(x){return en?x.tr:x.en;});
  var wrongs=shuffle([...new Set(source.filter(function(x){return x.toLocaleLowerCase(loc)!==answer.toLocaleLowerCase(loc);}))]).slice(0,2);
  if(wrongs.length<2)return;
  var prompt='“'+(en?w.en:w.tr)+'”';
  var tip=en?'Türkçesi hangisi?':'İngilizcesi hangisi?';
  var question={id:w.cl+'-'+w.unit+'-'+w.en+'-'+kind,prompt:prompt,tip:tip,answer:answer,choices:shuffle([answer].concat(wrongs)),kind:kind};
  if(window.dmTeacherPortalMode)question.artWord=w;
  out.push(question);
 }
 function contextual(w){
  if(w.en.split(' ').length!==1)return;
  var en=w.en.toLocaleLowerCase('en'),line='',answers=[];
  var forms={
    has:['She ___ a dog.','have','having'],
    have:['I ___ a pencil.','has','having'],
    go:['They ___ to school every day.','goes','going'],
    is:['She ___ a student.','am','are'],
    are:['They ___ students.','is','am'],
    am:['I ___ a student.','is','are'],
    like:['I ___ music.','likes','liking'],
    can:['I ___ swim.','cans','can to'],
    plays:['She ___ football after school.','play','playing'],
    play:['We ___ football after school.','plays','playing'],
    likes:['He ___ reading.','like','liking'],
    goes:['She ___ to school by bus.','go','going'],
    eats:['He ___ breakfast every morning.','eat','eating'],
    eat:['I ___ breakfast every morning.','eats','eating'],
    drink:['I ___ water every day.','drinks','drinking'],
    read:['I ___ books every day.','reads','reading'],
    write:['I ___ a letter.','writes','writing']
  };
  if(forms[en]){line=forms[en][0];answers=forms[en].slice(1);}
  else{
    var animals=new Set(['bird','cat','cow','dog','duck','elephant','fish','horse','lion','rabbit','sheep','turtle','monkey','bear','tiger','giraffe','zebra','penguin']);
    var stationery=new Set(['pen','pencil','ruler','book','notebook','eraser','desk','chair','bag','backpack','computer','table','dictionary']);
    var food=new Set(['apple','banana','orange','peach','pear','carrot','egg','lemon','grape']);
    var verbs=new Set(['run','walk','jump','swim','sing','dance','sleep','draw','listen','watch','open','close']);
    var feelings=new Set(['happy','sad','angry','tired','hungry','thirsty','scared','excited']);
    var colors=new Set(['red','blue','green','yellow','black','white','purple','pink','brown','orange']);
    var article=/^[aeiou]/.test(en)?'an':'a';
    if(animals.has(en))line='I can see '+article+' ___ in the picture.';
    else if(stationery.has(en))line='There is '+article+' ___ in the classroom.';
    else if(food.has(en))line='There is '+article+' ___ on the table.';
    else if(verbs.has(en))line='I can ___ in my free time.';
    else if(feelings.has(en))line='I feel ___ today.';
    else if(colors.has(en))line='The ball is ___.';
  }
  if(!line)return;
  var other=words.map(function(x){return x.en;}).filter(function(x){return x!==w.en&&!x.includes(' ');});
  if(!answers.length)answers=shuffle([...new Set(other)]).slice(0,2);
  if(answers.length<2)return;
  out.push({id:w.cl+'-'+w.unit+'-'+w.en+'-2',prompt:line+'  ('+w.tr+')',tip:'Cümlede boşluğu tamamla',answer:w.en,choices:shuffle([w.en].concat(answers)),kind:2});
 }
 for(var i=0;i<words.length;i++){make(words[i],0);make(words[i],1);contextual(words[i]);}
 return shuffle(out);
}
function makeDeck(items,count){
 var teamCount=Math.max(2,Number(count)||2);
 var q=questionPool(items);
 if(q.length<TOTAL*2)return null;
 var distinct=new Map();q.forEach(function(c){var k=c.id.replace(/-[012]$/,'');if(!distinct.has(k))distinct.set(k,[]);distinct.get(k).push(c);});
 var keys=shuffle([...distinct.keys()]);
 // Each team gets 12 distinct targets. When content has 24+ words no targets overlap for 2 teams.
 if(keys.length<12)return null;
 var aKeys=keys.slice(0,12),bKeys=keys.length>=24?keys.slice(12,24):keys.slice(-12);
 var a=aKeys.map(function(k){return shuffle(distinct.get(k))[0];});
 var ids=new Set(a.map(function(c){return c.id;}));
 var b=bKeys.map(function(k){return shuffle(distinct.get(k)).find(function(c){return !ids.has(c.id);});});
 if(b.some(function(c){return !c;}))return null;
 var decks=[shuffle(a),shuffle(b)];
 for(var extra=2;extra<teamCount;extra++){
  var offset=(extra*4)%keys.length;
  var rotated=keys.slice(offset).concat(keys.slice(0,offset)).slice(0,TOTAL);
  decks.push(shuffle(rotated.map(function(k){return shuffle(distinct.get(k))[0];})));
 }
 return decks;
}
function classroomQuestions(items){
 var prompts=new Set();
 return questionPool(items).filter(function(question){
  var language=question.kind===0?'tr':'en';
  var key=language+':'+clean(question.prompt.normalize('NFKC')).toLocaleLowerCase(language).replace(/[“”"'’.,!?…]+/g,'').trim();
  if(prompts.has(key))return false;
  prompts.add(key);return true;
 });
}
// Reuse the selected unit's questions only after the available unique ones run out.
function nextClassroomQuestion(race,team){
 var queue=race.questions,pool=race.questionPool;
 if(!queue.length)queue.push(...shuffle(pool));
 var other=race.teams.filter(function(t){return t!==team;}).map(function(t){return t.deck[t.index];});
 var previous=team.deck[team.index-1];
 function eligible(q){return !other.includes(q);}
 var at=queue.findIndex(function(q){return eligible(q)&&q!==previous;});
 if(at<0)at=queue.findIndex(eligible);
 if(at>=0)return queue.splice(at,1)[0];
 // A slower opponent can hold the only pending question. Keep it pending,
 // and give the faster team a different question without stopping the race.
 var alternatives=shuffle(pool.filter(eligible));
 return alternatives.find(function(q){return q!==previous;})||alternatives[0];
}
function root(html){if(!overlay)return;overlay.innerHTML=html;overlay.querySelectorAll('[data-close]').forEach(function(b){b.addEventListener('click',close);});}
function status(message){var p=overlay&&overlay.querySelector('[data-status]');if(p)p.textContent=message;}
function close(){
 clearInterval(ticker);clearTimeout(finalTimer);finalTimer=null;ticker=null;session=null;
 document.removeEventListener('contextmenu',blockContextMenu,true);
 window.removeEventListener('resize',onResize);
 if(overlay){overlay.remove();overlay=null;}
 document.documentElement.classList.remove('dm-sr-active');
 document.body.classList.remove('dm-sr-active');
 document.body.removeAttribute('data-tp-game-open');
 window.dmPapiNotices?.resume?.();
 if(previousFocus&&document.contains(previousFocus))previousFocus.focus({preventScroll:true});
}
function onResize(){
 if(!session||!overlay||session.finished)return;
 measureTrack();
 drawCars();
}
function open(){
 if(overlay)return;
 previousFocus=document.activeElement;
 overlay=document.createElement('div');
 overlay.className='dm-sr-overlay';
 overlay.classList.toggle('dm-sr-class-art',!!window.dmTeacherPortalMode);
 overlay.setAttribute('role','dialog');
 overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-label','Cümle Yarışı');
 document.body.appendChild(overlay);
 document.documentElement.classList.add('dm-sr-active');
 document.body.classList.add('dm-sr-active');
 document.body.setAttribute('data-tp-game-open','1');
 // Block right-click / long-press context menu ONLY while this classroom game is open.
 document.addEventListener('contextmenu',blockContextMenu,true);
 window.addEventListener('resize',onResize);
 window.dmPapiNotices?.pause?.();
 overlay.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){var f=[...overlay.querySelectorAll('button:not([disabled]),select:not([disabled])')].filter(function(el){return el.getClientRects().length;});if(!f.length)return;var at=f.indexOf(document.activeElement);if(e.shiftKey&&at===0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&at===f.length-1){e.preventDefault();f[0].focus();}}});
 overlay.dmGameFrameActions={back:()=>session?setup():close(),exit:close};
 setup();
}
function setup(){
 clearInterval(ticker);clearTimeout(finalTimer);ticker=null;session=null;
 var timed=overlay.classList.contains('dm-sr-class-art');
 var preferences=timed?window.dmTeacherDevice?.gameSettings?.('sentence-race'):null;
 var saved=preferences?.load();
 var values=bank(),classes=shuffle([...new Set(values.map(function(w){return w.cl;}).sort(function(a,b){return a-b;}) )]).sort(function(a,b){return a-b;});
 root('<section class="dm-sr-shell dm-sr-setup dm-cs-card"><header class="dm-sr-header dm-cs-head"><div class="dm-cs-head-left"><div class="dm-cs-icon" aria-hidden="true">🏁</div><div><div class="dm-cs-eyebrow"><span>DİJİ MEDU · SINIFTA OYNA</span><span class="dm-cs-badge">'+(timed?'100 sn · 15 Doğru':'12 Tur · Süre Bonusu')+'</span></div><h2 class="dm-cs-title">Cümle Yarışı</h2><p class="dm-cs-sub">Hızlı cevapla, yarış arabanı öne geçir! 1–4 kişi aynı anda kapışabilir.</p></div></div><button type="button" data-close class="dm-cs-close" aria-label="Oyunu kapat">✕ Kapat</button></header>'+
 '<div class="dm-sr-setup-body"><div class="dm-cs-grid"><label class="dm-sr-setting dm-cs-field"><span>👥 Oyuncu</span><select data-players aria-label="Oyuncu sayısı"><option value="1">Tek Kişilik</option><option value="2">2 Kişilik</option><option value="3">3 Kişilik</option><option value="4">4 Kişilik</option></select></label><label class="dm-sr-setting dm-cs-field"><span>🎓 Sınıf</span><select data-class aria-label="Sınıf seç">'+classes.map(function(n){return '<option value="'+n+'">'+n+'. Sınıf</option>';}).join('')+'</select></label>'+
 (timed?'<div class="dm-sr-setting dm-cs-field is-special"><span>🏁 Yarış Modu (Özel)</span><strong style="font-size:13px;color:#0f2f34">15 doğru · 100 sn puan yarışı</strong></div>':'<label class="dm-sr-setting dm-cs-field is-special"><span>⏱️ Soru Süresi (Özel)</span><select data-duration aria-label="Her soru için süre"><option value="10">10 saniye</option><option value="15" selected>15 saniye</option><option value="20">20 saniye</option></select></label>')+'</div>'+
 '<fieldset class="dm-sr-setting dm-sr-unit-setting dm-cs-units-box"><legend class="dm-cs-units-head"><span>📚 Ünite / Tema (Birden fazla seçebilirsin)</span></legend><div data-units class="dm-sr-units"></div></fieldset>'+
 '<div class="dm-sr-setup-extras"><label class="dm-sr-sound-option"><input type="checkbox" data-sound checked> 🔊 Doğru / yanlış sesleri</label><span>✅ Doğru +100 + süre bonusu &nbsp; ❌ Yanlış −40</span></div>'+
 '<p data-status role="status" class="dm-sr-status dm-cs-status"></p><button class="dm-sr-primary" type="button" data-start>🏁 Yarışı Başlat</button></div></section>');
 var footer=document.createElement('footer');footer.className='dm-sr-setup-footer';footer.append(overlay.querySelector('[data-status]'),overlay.querySelector('[data-start]'));overlay.querySelector('.dm-sr-setup').append(footer);
 var selector=overlay.querySelector('[data-class]'),unitsEl=overlay.querySelector('[data-units]'),selected=new Set();
 function fill(restore=[]){
  unitsEl.innerHTML='';selected.clear();var classNo=Number(selector.value),units=[...new Set(values.filter(function(w){return w.cl===classNo;}).map(function(w){return w.unit;}))].sort(function(a,b){return a-b;});
  units.filter(n=>restore.includes(n)).forEach(n=>selected.add(n));
  units.forEach(function(n){var btn=document.createElement('button');btn.type='button';btn.className='dm-sr-unit';btn.textContent=window.DMSchoolCurriculum?.unitLabel(classNo,n)||n+'. Ünite';btn.dataset.unit=String(n);btn.setAttribute('aria-pressed','false');btn.onclick=function(){if(selected.has(n))selected.delete(n);else selected.add(n);update();};unitsEl.append(btn);});
  update();
 }
 function update(){
  unitsEl.querySelectorAll('button').forEach(function(b){var chosen=selected.has(Number(b.dataset.unit));b.classList.toggle('selected',chosen);b.setAttribute('aria-pressed',String(chosen));});
  var words=scope(values,Number(selector.value),[...selected]),usable=timed?classroomQuestions(words):questionPool(words);
  var ready=timed?usable.length>=playerCount:words.length>=TOTAL&&usable.length>=TOTAL*2;
  overlay.querySelector('[data-start]').disabled=!ready;
  status(!values.length?'Kelime havuzu henüz yüklenmedi. Oyunlar sayfasını yenileyip tekrar deneyin.':!selected.size?'Başlamak için en az bir ünite seç.':ready?'Hazır: '+words.length+' kelime / '+usable.length+' farklı soru.'+(timed?'':' 12 soru / oyuncu.'):timed?'Yeterli farklı soru yok. Bir ünite daha seç.':'En az 12 farklı kelime/ifade gerekiyor. Başka üniteler de seç ('+words.length+' kelime).');
 }
 selector.onchange=()=>fill();
 overlay.querySelector('[data-players]').onchange=function(){playerCount=Number(this.value);update();};
 if(timed){
  playerCount=[1,2,3,4].includes(saved?.playerCount)?saved.playerCount:2;
  if(classes.includes(saved?.classNo))selector.value=String(saved.classNo);
  overlay.querySelector('[data-sound]').checked=saved?.soundEnabled!==false;
 }
 overlay.querySelector('[data-players]').value=String(playerCount);
 overlay.querySelector('[data-start]').onclick=function(){var units=[...selected];var words=scope(bank(),Number(selector.value),units);var queue=timed?classroomQuestions(words):null;
  var decks=timed?Array.from({length:playerCount},()=>[]):makeDeck(words,playerCount);
  if(!decks||(timed&&queue.length<playerCount)){status('Soru hazırlanamıyor; başka üniteler ekle.');return;}
  soundEnabled=!!overlay.querySelector('[data-sound]')?.checked;
  start(playerCount===1?[decks[0]]:decks.slice(0,playerCount),timed?CLASS_RACE_SECONDS:Number(overlay.querySelector('[data-duration]').value),Number(selector.value),units,queue);
  preferences?.save({classNo:Number(selector.value),units,playerCount,soundEnabled});
 };
 fill(saved?.classNo===Number(selector.value)&&Array.isArray(saved.units)?saved.units:[]);overlay.querySelector('[data-close]')?.focus();
}
function measureTrack(){
 if(!session||!overlay)return;
 session.teams.forEach(function(t){
  var car=t.el&&t.el.car;
  if(car&&car.parentElement){
   t.trackTravel=Math.max(0,car.parentElement.clientWidth-car.offsetWidth);
  }
 });
}
function start(decks,duration,cl,units,questions){
 var started=performance.now();
 var count=decks.length;
 session={duration:duration,classNo:cl,units:units,started:started,endsAt:started+duration*1000,timed:!!questions,questions:questions,questionPool:questions?questions.slice():null,finished:false,pauseBtn:null,teams:decks.map(function(deck,i){return {deck:deck,index:0,score:0,correct:0,wrong:0,timeout:0,deadline:performance.now()+duration*1000,locked:false,last:null,lastSec:-1,trackTravel:0,el:{},team:i};})};
 var lanesHtml=session.teams.map(function(t){
  var m=teamMeta(t.team);
  return '<div class="dm-sr-lane dm-sr-'+m.key+'"><span class="dm-sr-lane-label">'+m.name+'</span><strong class="dm-sr-track-score" data-live-score="'+t.team+'">0</strong><div class="dm-sr-track-line"><div data-car="'+t.team+'" class="dm-sr-car">'+carMarkup(t.team)+'</div></div></div>';
 }).join('');
 var sidesHtml=session.teams.map(function(t){
  var m=teamMeta(t.team);
  return '<section class="dm-sr-side dm-sr-side-'+m.key+'" data-side="'+t.team+'"></section>';
 }).join('');
 var playClass='dm-sr-shell dm-sr-play'+(count===1?' dm-sr-solo':' dm-sr-players-'+count);
 root('<section class="'+playClass+'"><header class="dm-sr-header dm-sr-game-head"><div><small>🏁 DİJİ MEDU · '+(session.timed?'100 SANİYELİK YARIŞ':'12 SORULUK KAPIŞMA')+'</small><h2>Cümle Yarışı</h2></div><div class="dm-sr-game-meta"><span>'+safe(cl)+'. Sınıf · '+units.map(safe).join(', ')+'. Ünite</span><button type="button" data-audio-toggle aria-pressed="true" class="dm-sr-audio">🔊 Ses Açık</button><button type="button" class="dm-local-game-pause" data-pause aria-label="Yarışı duraklat">Ⅱ</button><button type="button" data-close aria-label="Yarışı kapat" class="dm-sr-close">×</button></div></header>'+
 '<div class="dm-sr-track"><span class="dm-sr-startflag">BAŞLA</span><div class="dm-sr-track-lanes">'+lanesHtml+'</div><span class="dm-sr-finishflag">🏁 BİTİŞ</span><div class="dm-sr-finish-banner" data-finish-banner hidden></div></div>'+
 '<div class="dm-sr-dual">'+sidesHtml+'</div><p class="dm-sr-game-footer">✅ Doğru: +100 + '+(session.timed?'hız bonusu':'kalan süre × 10')+' &nbsp; ❌ Yanlış: −40</p></section>');
 session.pauseBtn=overlay.querySelector('[data-pause]');
 session.teams.forEach(function(t){
  t.el.side=overlay.querySelector('[data-side="'+t.team+'"]');
  t.el.car=overlay.querySelector('[data-car="'+t.team+'"]');
  t.el.liveScore=overlay.querySelector('[data-live-score="'+t.team+'"]');
 });
 var audioButton=overlay.querySelector('[data-audio-toggle]');audioButton.onclick=function(){soundEnabled=!soundEnabled;soundToggle();};soundToggle();
 overlay.dataset.gameMusic='racing';
 session.pauseBtn.onclick=pause;
 session.teams.forEach(function(t){drawTeam(t);});
 measureTrack();
 drawCars();
 // 250ms tick + GPU transform bars eliminates layout thrashing on smartboards.
 ticker=setInterval(tick,250);
 if(session.timed)tick();
}
function pause(){
 var race=session;
 if(!window.dmLocalGamePause||!race||race.finished||race.paused||race.teams.some(t=>t.locked))return;
 race.paused=true;
 window.dmLocalGamePause(overlay,overlay.querySelector('.dm-sr-play'),function(elapsed){
  race.paused=false;
  race.started+=elapsed;race.endsAt+=elapsed;
  race.teams.forEach(function(team){team.deadline+=elapsed;if(team.questionAt!==undefined)team.questionAt+=elapsed;});
  tick();
 });
}
function drawTeam(team){
 if(!overlay||!session)return;
 var side=team.el.side||overlay.querySelector('[data-side="'+team.team+'"]');if(!side)return;
 var m=teamMeta(team.team);
 var name=session.teams.length===1?'Sen':m.name;
 if(!session.timed&&team.index>=TOTAL){side.innerHTML='<header><h3>'+m.emoji+' '+name+'</h3><b>'+team.score+' puan</b></header><div class="dm-sr-done">🏁<h4>12 soru tamamlandı!</h4><p>✅ '+team.correct+' doğru · ❌ '+team.wrong+' yanlış · ⌛ '+team.timeout+' süre doldu</p><p>Sorular tamamlandı.</p></div>';team.el.clock=null;team.el.bar=null;team.el.score=null;return;}
 if(session.timed){
  side.classList.remove('dm-sr-answered-right','dm-sr-answered-wrong');
  team.deck[team.index]=nextClassroomQuestion(session,team);
  team.questionAt=performance.now();
 }
 var q=team.deck[team.index];
 var remaining=session.timed?Math.max(0,Math.ceil((session.endsAt-performance.now())/1000)):session.duration;
 if(!q){
  if(session.timed)result('questions');
  return;
 }
 team.lastSec=remaining;
 side.innerHTML='<header><h3>'+name+'</h3><b data-score>'+team.score+' puan</b><div class="dm-sr-side-meta"><span>Soru '+(team.index+1)+(session.timed?'':' / '+TOTAL)+'</span><strong data-clock aria-label="Kalan süre">'+remaining+' sn</strong></div></header><div class="dm-sr-time-track"><div data-time-bar></div></div><img class="dm-sr-panel-mascot" src="games-assets/arena-v1/'+m.mascot+'-mascot.webp" alt="Papi" draggable="false"><div class="dm-sr-question"><small>'+safe(q.tip)+'</small><p>'+safe(q.prompt)+'</p></div><div class="dm-sr-choices">'+q.choices.map(function(c,i){return '<button type="button" data-answer="'+i+'">'+safe(c)+'</button>';}).join('')+'</div><p class="dm-sr-feedback" data-feedback role="status" aria-live="polite"></p><div class="dm-sr-counts">✅ '+team.correct+' doğru <span>❌ '+team.wrong+' yanlış</span> <span>⌛ '+team.timeout+' süre</span></div>';
 team.el.clock=side.querySelector('[data-clock]');
 team.el.bar=side.querySelector('[data-time-bar]');
 team.el.score=side.querySelector('[data-score]');
 if(q.artWord&&overlay.classList.contains('dm-sr-class-art')&&session.teams.length<=2){
  const question=side.querySelector('.dm-sr-question');
  const art=document.createElement('span'),copy=document.createElement('div');
  art.className='dm-sr-art-slot';art.hidden=true;
  copy.className='dm-sr-art-copy';
  copy.append(...question.childNodes);
  question.append(art,copy);
  window.DMWordImagePool?.attachGameArt?.(art,q.artWord.tr,q.artWord.en);
 }
 side.querySelectorAll('[data-answer]').forEach(function(btn){
  var fired=false;
  var select=function(){if(fired||!btn.isConnected)return;fired=true;answer(team,q.choices[Number(btn.dataset.answer)]);};
  btn.onclick=select;
  // Immediate multi-touch response on smartboards without waiting for 300ms click.
  btn.addEventListener('pointerdown',function(event){
   if(event.pointerType!=='touch')return;
   event.preventDefault();
   select();
  });
 });
}
function grade(remaining,correct){return correct?BASE+Math.max(0,Math.ceil(remaining/1000))*10:-WRONG;}
function answer(team,value){
 if(!session||session.finished||session.paused||team.locked||!team.deck[team.index])return;
 var left=(session.timed?session.endsAt:team.deadline)-performance.now();
 if(left<=0){if(session.timed)result('time');else finishQuestion(team,null,true);return;}
 finishQuestion(team,value,false);
}
function finishQuestion(team,value,timedOut){
 if(!session||session.finished||session.paused||team.locked||!team.deck[team.index])return;
 var q=team.deck[team.index],correct=!timedOut&&value===q.answer;
 var left=Math.max(0,(session.timed?DEFAULT_TIME*1000+team.questionAt:team.deadline)-performance.now());
 team.score=Math.max(0,team.score+grade(left,correct));
 if(correct)team.correct++;else if(timedOut)team.timeout++;else team.wrong++;
 team.locked=true;
 var side=team.el.side||overlay.querySelector('[data-side="'+team.team+'"]');if(side){
  side.querySelectorAll('[data-answer]').forEach(function(btn){btn.disabled=true;var text=btn.textContent;if(text===q.answer)btn.classList.add('correct');else if(text===value)btn.classList.add('incorrect');});
  var fb=side.querySelector('[data-feedback]');if(fb){fb.textContent=correct?'✅ Harika! +'+grade(left,true)+' puan!':timedOut?'⌛ Süre doldu · −40 puan. Doğru: '+q.answer:'❌ Yanlış! −40 puan. Doğru: '+q.answer;fb.classList.add(correct?'right':'wrong');side.classList.add(correct?'dm-sr-answered-right':'dm-sr-answered-wrong');}
  playSound(correct?'right':'wrong',team.team);
  if(team.el.liveScore)team.el.liveScore.textContent=team.score;
  if(team.el.score)team.el.score.textContent=team.score+' puan';
 }
 drawCars();
 if(session.timed&&team.correct>=CLASS_FINISH_CORRECT){result('finish',team.team);return;}
 var current=session;
 setTimeout(function(){if(!session||session!==current||current.finished)return;if(current.timed&&performance.now()>=current.endsAt){result('time');return;}team.index++;team.locked=false;team.deadline=performance.now()+current.duration*1000;drawTeam(team);if(!current.timed&&current.teams.every(function(t){return t.index>=TOTAL;}))result();},1050);
}
function drawCars(){
 if(!session||!overlay||session.finished)return;
 var max=TOTAL*(BASE+session.duration*10);
 session.teams.forEach(function(team){
  var car=team.el.car||overlay.querySelector('[data-car="'+team.team+'"]');
  if(!car)return;
  var length=team.trackTravel;
  if(!length&&car.parentElement){length=Math.max(0,car.parentElement.clientWidth-car.offsetWidth);team.trackTravel=length;}
  var ratio=session.timed?Math.min(1,team.correct/CLASS_FINISH_CORRECT):Math.min(.87,team.score/max*.87);
  car.style.transform='translate3d('+Math.round(length*ratio)+'px,0,0)';
 });
}
function tick(){
 if(!session||session.finished||!overlay)return;
 if(session.pauseBtn)session.pauseBtn.disabled=session.teams.some(function(t){return t.locked;});
 if(session.paused)return;
 var now=performance.now();
 if(session.timed&&now>=session.endsAt){result('time');return;}
 var durMs=session.duration*1000;
 session.teams.forEach(function(team){
  if(!session.timed&&(team.index>=TOTAL||team.locked))return;
  var remain=(session.timed?session.endsAt:team.deadline)-now;
  if(remain<=0){finishQuestion(team,null,true);return;}
  var seconds=Math.ceil(remain/1000);
  if(team.el.clock&&team.lastSec!==seconds){
   team.lastSec=seconds;
   team.el.clock.textContent=seconds+' sn';
   team.el.clock.classList.toggle('urgent',seconds<=5);
  }
  if(team.el.bar){
   var ratio=Math.max(0,Math.min(1,remain/durMs));
   team.el.bar.style.transform='scaleX('+ratio.toFixed(3)+')';
   team.el.bar.classList.toggle('urgent',seconds<=5);
  }
 });
}
function result(reason,first){
 if(!session||session.finished)return;
 session.finished=true;
 if(session.pauseBtn)session.pauseBtn.hidden=true;
 clearInterval(ticker);ticker=null;
 var current=session,teams=session.teams;
 var topScore=-1,leaders=[];
 teams.forEach(function(t){
  if(t.score>topScore){topScore=t.score;leaders=[t.team];}
  else if(t.score===topScore){leaders.push(t.team);}
 });
 var tie=teams.length>1&&leaders.length>1;
 var winner=teams.length===1?0:tie?-1:leaders[0];
 if(reason==='finish'){winner=first;tie=false;}
 current.reason=reason;
 overlay.querySelectorAll('[data-answer]').forEach(function(button){button.disabled=true;});
 var banner=overlay.querySelector('[data-finish-banner]'),track=overlay.querySelector('.dm-sr-track');
 if(track)track.classList.add('dm-sr-finishing');
 var totalScores=teams.reduce(function(sum,t){return sum+t.score;},0);
 if(!current.timed)teams.forEach(function(team){
  var car=team.el.car||overlay.querySelector('[data-car="'+team.team+'"]');if(!car)return;
  var length=team.trackTravel||Math.max(0,car.parentElement.clientWidth-car.offsetWidth);
  var currentFraction=team.score/(TOTAL*(BASE+current.duration*10))*.87;
  var isLeader=(tie&&leaders.includes(team.team))||winner===team.team;
  var targetFraction=isLeader?1:Math.min(.9,Math.max(currentFraction,.4+team.score/Math.max(1,totalScores)*.25));
  car.style.transform='translate3d('+Math.round(length*targetFraction)+'px,0,0)';
  if(isLeader)car.classList.add('dm-sr-winner-car');
 });
 if(reason==='finish')overlay.querySelector('[data-car="'+winner+'"]')?.classList.add('dm-sr-winner-car');
 if(banner){
  banner.hidden=false;
  banner.textContent=teams.length===1?'🏁 YARIŞI TAMAMLADIN!':tie?'🏁 BERABERE!':'🏆 '+teamMeta(winner).name.toLocaleUpperCase('tr-TR')+' KAZANDI!';
 }
 playSound('finish',winner===-1?0:winner);
 clearTimeout(finalTimer);
 finalTimer=setTimeout(function(){if(session===current&&overlay)showResult(current,tie,winner);},window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?400:1950);
}
function showResult(current,tie,winner){
 if(!session||current!==session)return;
 var win=current.teams.length===1?'🏆 Yarışı Tamamladın!':tie?'🏁 Berabere!':'🏆 '+teamMeta(winner).name+' Kazandı!';
 var rows=current.teams.map(function(t){
  var m=teamMeta(t.team);
  return '<div class="dm-sr-final-team '+m.key+'"><h3>'+m.emoji+' '+m.name+'</h3><strong>'+t.score+' puan</strong><p>✅ '+t.correct+' doğru · ❌ '+t.wrong+' yanlış · ⌛ '+t.timeout+' süre doldu</p></div>';
 }).join('');
 root('<section class="dm-sr-shell dm-sr-final"><button data-close class="dm-sr-close dm-sr-final-close" aria-label="Kapat">×</button>'+(window.DMPapi?window.DMPapi.tag(current.teams.length===1?'cosku':'alkis','dm-sr-trophy'):'<div class="dm-sr-trophy">🏆</div>')+'<h2>'+win+'</h2><p>'+(current.timed?(current.reason==='finish'?'Kazanan araç bitiş çizgisine ulaştı!':current.reason==='questions'?'Soru havuzu kullanılamadı. Sonucu puanlar belirledi.':'100 saniye doldu. Sonucu puanlar belirledi.'):'12 soruluk yarış tamamlandı · Kazanan araç bitiş çizgisine ulaştı!')+'</p><div class="dm-sr-final-grid dm-sr-final-grid-'+current.teams.length+'">'+rows+'</div><div class="dm-sr-final-actions"><button type="button" data-again class="dm-sr-primary">🔄 Yeniden Yarış</button><button type="button" data-close class="dm-sr-secondary">Oyunlara Dön</button></div><p>Bu karşılaşma yalnızca sınıf içinde oynandı; öğrenci puanlarına ve sıralamalara aktarılmadı.</p></section>');
 if(window.dmTeacherPortalMode) window.dmGuardClassroomResult?.(overlay);
 overlay.querySelector('[data-again]').onclick=setup;
}
window.dmSentenceRace={open:open,close:close,scope:scope,questionPool:questionPool,makeDeck:makeDeck,classroomQuestions:classroomQuestions,nextClassroomQuestion:nextClassroomQuestion,grade:grade,TOTAL:TOTAL,CLASS_RACE_SECONDS:CLASS_RACE_SECONDS,CLASS_FINISH_CORRECT:CLASS_FINISH_CORRECT};
})();
