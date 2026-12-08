/* Teacher-led oral vocabulary: persistent questions and server-awarded XP. */
(()=>{'use strict';let root=null,questionView=null,pupils=[],question=null,busy=false,turn=0,requestId=null,requestUnit=null,accountToken='',timerId=null,deadline=0,expired=false,questionDismissed=false;
const token=()=>sessionStorage.getItem('ing_ogr_token')||'',esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(action,data={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const r=await fetch(String(apiURL).replace(/\/diji-api(?:\?.*)?$/,'/teacher-oral'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,t:accountToken,...data}),signal:controller.signal}),d=await r.json();if(!r.ok||!d.ok)throw Error(d.mesaj||'İşlem tamamlanamadı.');return d;}catch(e){if(e.name==='AbortError')throw Error('Bağlantı gecikti. Aynı işlemi güvenle tekrar deneyebilirsiniz.');throw e;}finally{clearTimeout(timer);}}
const el=q=>q==='[data-question-screen]'?(questionView||root?.querySelector(q)):(root?.querySelector(q)||questionView?.querySelector(q)),message=s=>{[root,questionView].forEach(host=>host?.querySelectorAll('[data-status]').forEach(node=>node.textContent=s));};
function questionScreen(open){
 const view=questionView||el('[data-question-screen]');if(!view)return;
 if(open&&!questionView){questionView=view;view.id='dmTeacherOralQuestion';document.body.append(view);}
 view.hidden=!open;
 root.style.visibility=open?'hidden':'';
 el('[data-picker-screen]').setAttribute('aria-hidden',String(open));
 if(!open){el('[data-open-question]').hidden=!question;const focusTarget=el('[data-open-question]');(focusTarget&&!focusTarget.hidden?focusTarget:el('[data-unit]'))?.focus();}
 else{el('[data-open-question]').hidden=true;el('[data-question-back]').focus();}
}
function backToPicker(){questionDismissed=true;questionScreen(false);}

let soundContext=null;
function unlockSound(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){soundContext ||= new A();soundContext.resume().catch(()=>{});}}catch{}}
function gradeSound(good){unlockSound();if(!soundContext)return;[...(good?[523,659,784]:[220,165])].forEach((f,i)=>{const o=soundContext.createOscillator(),g=soundContext.createGain(),t=soundContext.currentTime+i*.1;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.12,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(soundContext.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+.24);});}
const selectedUnits=()=>[...el('[data-unit]').selectedOptions].filter(o=>o.value).map(o=>Number(o.value));
function selectionButtons(){if(!root)return;root.querySelectorAll('.dm-oral-fields select').forEach(select=>{let box=select.nextElementSibling;if(!box?.classList.contains('dm-oral-choices')){box=document.createElement('div');box.className='dm-oral-choices';box.setAttribute('role','group');box.setAttribute('aria-label',select.parentElement.firstChild.textContent);select.after(box);select.classList.add('dm-oral-native');}box.replaceChildren(...[...select.options].filter(o=>o.value).map(o=>{const b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.disabled=select.disabled;b.setAttribute('aria-pressed',String(o.selected));b.onclick=()=>{unlockSound();if(select.multiple)o.selected=!o.selected;else select.value=o.value;select.dispatchEvent(new Event('change'));};return b;}));if(!box.children.length)box.textContent=select.options[0]?.textContent||'Önce seçim yapın';});}
function stopTimer(){clearInterval(timerId);timerId=null;}
function close(){stopTimer();turn++;questionView?.remove();questionView=null;root?.remove();root=null;pupils=[];question=null;busy=false;requestId=null;requestUnit=null;}
function controls(){if(!root)return;el('[data-class]').disabled=busy||question?.status==='pending'||!pupils.length;el('[data-student]').disabled=busy||question?.status==='pending'||!el('[data-class]').value;el('[data-unit]').disabled=busy||question?.status==='pending'||!el('[data-student]').value;el('[data-draw]').disabled=busy||!el('[data-student]').value||!selectedUnits().length||question?.status==='pending';const next=el('[data-next-word]');if(next){next.hidden=!question||question.status==='pending';next.disabled=busy;}(questionView||root).querySelectorAll('[data-grade]').forEach(e=>e.disabled=busy||question?.status!=='pending');el('[data-open-question]').hidden=!question||!questionView?.hidden;selectionButtons();}
function reset(){stopTimer();expired=false;question=null;questionDismissed=false;requestId=null;requestUnit=null;questionScreen(false);el('[data-card]').hidden=true;el('[data-meaning]').hidden=true;message('');controls();}
const normBranch=b=>String(b||'').trim().toLocaleUpperCase('tr-TR');
const classKey=p=>Number(p.class_no)+'|'+normBranch(p.branch);
async function classChanged(){reset();const selected=el('[data-class]').value;el('[data-student]').innerHTML='<option value="">Öğrenci seçin</option>'+pupils.filter(p=>classKey(p)===selected).map(p=>'<option value="'+p.id+'">'+esc(p.full_name&&p.full_name!==p.username?p.full_name+' (@'+p.username+')':p.username)+'</option>').join('');el('[data-unit]').innerHTML='<option value="">Önce öğrenci seçin</option>';el('[data-student]').disabled=!selected;controls();}
async function studentChanged(){reset();el('[data-unit]').innerHTML='<option value="">Üniteler yükleniyor…</option>';if(!el('[data-student]').value){el('[data-unit]').innerHTML='<option value="">Önce öğrenci seçin</option>';controls();return;}const id=++turn;busy=true;controls();try{const d=await api('units',{classNo:Number(el('[data-class]').value.split('|')[0])});if(!root||id!==turn)return;el('[data-unit]').innerHTML='<option value="">Ünite seçin</option>'+d.units.map(n=>'<option value="'+n+'">'+n+'. Ünite</option>').join('');if(!d.units.length)message('Bu sınıfta henüz kelime bulunmuyor.');}catch(e){if(root&&id===turn)message(e.message);}finally{if(root&&id===turn){busy=false;controls();}}}
function outcome(d){const q=d.question,n=Math.abs(Number(d.xp??q.xp??0));return q.status==='correct'?(d.alreadyGraded?'Bu cevap daha önce kaydedilmişti.':'✓ Doğru cevap!')+' Öğrencinin hesabına '+n+' XP kaydedildi.':('✕ Yanlış cevap. ')+n+' XP düşüldü.'+(d.alreadyGraded?' Bu işlem daha önce kaydedilmişti.':'');}
function tickTimer(){if(!root||busy||question?.status!=='pending'||expired)return;const left=Math.max(0,(deadline-performance.now())/1000);el('[data-seconds]').textContent=Math.ceil(left);el('[data-timebar]').style.width=(left/15*100)+'%';el('[data-timer]').classList.toggle('urgent',left<=3);if(left<=0){expired=true;stopTimer();el('[data-meaning]').hidden=false;el('[data-reveal]').hidden=true;message('Süre doldu. Anlamı kontrol edip ✓ veya ✕ ile değerlendirin.');controls();}}
function show(q,serverNow){stopTimer();question=q;expired=false;if(!questionDismissed)questionScreen(true);el('[data-question-loading]').hidden=true;delete el('[data-card]').dataset.result;el('[data-card]').hidden=false;el('[data-word]').textContent=q.english;el('[data-meaning]').textContent=q.turkish;el('[data-meaning]').hidden=true;el('[data-reveal]').hidden=q.status!=='pending';el('[data-timer]').hidden=q.status!=='pending';if(q.status==='pending'){deadline=performance.now()+Math.max(0,Date.parse(q.expires_at)-Date.parse(serverNow||new Date().toISOString()));timerId=setInterval(tickTimer,100);tickTimer();}controls();}
async function drawSelectedUnit(id){
 const units=selectedUnits();
 // Keep both the unit and id on a failed request so retrying is idempotent.
 const remaining=units.filter(unit=>unit!==requestUnit);
 for(let i=remaining.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[remaining[i],remaining[j]]=[remaining[j],remaining[i]];}
 const candidates=requestUnit===null?remaining:[requestUnit,...remaining];
 let result={exhausted:true,mesaj:'Seçilen ünitelerdeki tüm kelimeler soruldu. Başka üniteler seçebilirsin.'};
 for(const unit of candidates){
  requestUnit=unit;requestId=requestId||crypto.randomUUID();
  const data=await api('draw',{classNo:Number(el('[data-class]').value.split('|')[0]),studentId:el('[data-student]').value,unit,requestId});
  if(!root||id!==turn)return data;
  requestId=null;requestUnit=null;
  if(!data.exhausted)return data;
  result={...data,mesaj:candidates.length>1?'Seçilen ünitelerdeki tüm kelimeler soruldu. Başka üniteler seçebilirsin.':data.mesaj};
 }
 return result;
}
async function draw(){if(busy||!selectedUnits().length||question?.status==='pending')return;busy=true;const id=turn;requestId=requestId||crypto.randomUUID();questionDismissed=false;el('[data-question-loading]').hidden=false;el('[data-card]').hidden=true;questionScreen(true);message('Kelime seçiliyor…');controls();try{const d=await drawSelectedUnit(id);if(!root||id!==turn)return;requestId=null;if(d.exhausted){el('[data-question-loading]').hidden=true;questionScreen(false);el('[data-card]').hidden=true;message(d.mesaj);}else{show(d.question,d.serverNow);message(d.question.status==='pending'?(expired?'Süre doldu. Anlamı kontrol edip ✓ veya ✕ ile değerlendirin.':'Öğrenci 15 saniye içinde kelimenin Türkçe anlamını söylesin.'):outcome(d));}}catch(e){if(root&&id===turn){el('[data-question-loading]').hidden=true;questionScreen(false);message(e.message);}}finally{if(root&&id===turn){busy=false;controls();}}}
async function grade(known){
 if(busy||question?.status!=='pending')return;
 const id=turn,qid=question.id;
 busy=true;stopTimer();
 let saved=false;
 try{
  // Start the authenticated, idempotent write BEFORE any fragile UI updates.
  // A visual control error must never prevent the teacher's answer being submitted.
  const pending=api('grade',{questionId:qid,known});
  const timebar=el('[data-timer]');if(timebar)timebar.hidden=true;
  try{message('Cevap kaydediliyor…');controls();}catch(uiError){console.warn('Sözlü kontrol güncellemesi:',uiError);}
  const d=await pending;
  if(!root||id!==turn)return;
  saved=true;
  if(!d.question||!['correct','wrong'].includes(d.question.status))throw Error('Sunucudan geçerli değerlendirme sonucu alınamadı.');
  question=d.question;stopTimer();
  try{show(d.question,d.serverNow);}catch(uiError){
   console.warn('Sözlü sonuç ekranı:',uiError);
   const card=el('[data-card]');if(card){card.hidden=false;card.dataset.result=d.question.status;}
   const meaning=el('[data-meaning]');if(meaning){meaning.textContent=d.question.turkish||'';meaning.hidden=false;}
  }
  const meaning=el('[data-meaning]');if(meaning)meaning.hidden=false;
  const card=el('[data-card]');if(card)card.dataset.result=d.question.status;
  message(outcome(d));
  try{gradeSound(d.question.status==='correct');}catch{}
 }catch(error){
  if(root&&id===turn){
   if(saved)message('Cevap sunucuda kaydedildi ancak sonuç gösterilirken sorun oluştu. Ekranı kapatıp yeniden açabilirsin.');
   else message('Değerlendirme tamamlanamadı: '+(error?.message||'Bağlantıyı kontrol et.')+' Tekrar deneyebilirsin.');
   if(!saved&&question?.status==='pending'){expired=true;el('[data-meaning]').hidden=false;el('[data-reveal]').hidden=true;message('Değerlendirme kaydedilemedi: '+(error?.message||'Bağlantıyı kontrol et.')+' Aynı ✓ veya ✕ butonuna basarak tekrar dene.');}
  }
 }finally{
  if(root&&id===turn){
   busy=false;
   try{controls();}catch(uiError){
    console.warn('Sözlü kontrol yenileme:',uiError);
    questionView?.querySelectorAll('[data-grade]').forEach(button=>{button.disabled=question?.status!=='pending';});
    const drawButton=el('[data-draw]');if(drawButton)drawButton.disabled=question?.status==='pending';
   }
  }
 }
}
async function open(){if(root)return;if(!token()){window.yoToast?.('Öğretmen hesabına giriş yapın.');return;}accountToken=token();root=document.createElement('div');root.id='dmTeacherOral';root.className='dm-oral-overlay';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Sözlü Yap');root.innerHTML='<section class="dm-oral-panel" data-picker-screen><button class="dm-oral-close" data-close aria-label="Kapat">✕</button><small class="dm-oral-eyebrow">ÖĞRETMEN PANELİ</small><h1>🎙️ Sözlü Yap</h1><p>Sınıfını, öğrencini ve bir veya birden çok üniteyi seç. Her kelime için <strong>15 saniye</strong>. Doğru cevap <strong>+20 XP</strong>, yanlış cevap <strong>−20 XP</strong>. Süre dolunca anlam açılır; değerlendirmeyi sen yaparsın.</p><div class="dm-oral-fields"><label>Sınıf<select data-class disabled><option>Yükleniyor…</option></select></label><label>Öğrenci<select data-student disabled><option value="">Önce sınıf seçin</option></select></label><label>Üniteler · Birden çok seçebilirsin<select data-unit multiple disabled><option value="">Önce öğrenci seçin</option></select></label></div><button class="dm-oral-main" data-draw disabled>🎲 Kelime Getir</button><button class="dm-oral-resume" data-open-question hidden>🎤 Açık Sözlü Sorusuna Dön</button><p class="dm-oral-status" data-status role="status" aria-live="polite">Öğrenciler yükleniyor…</p><p class="dm-oral-note">Değerlendirmeyi öğretmen yapar. Sorulan kelimeler öğrenci bazında kaydedilir ve tekrar gelmez. Kelimeler seçtiğin ünitelerden karışık gelir. Tüm kelimeler bitince başka üniteler seçebilirsin.</p></section><section class="dm-oral-question-screen" data-question-screen hidden role="dialog" aria-modal="true" aria-label="Sözlü kelime ekranı"><div class="dm-oral-question-stage"><button type="button" class="dm-oral-question-back" data-question-back aria-label="Sözlü seçimlerine dön">✕</button><div class="dm-oral-question-heading"><small>🎙️ SÖZLÜ YAP</small><h2>Kelime Sorusu</h2><p>Öğrencinin cevabını dinle ve değerlendir.</p></div><p class="dm-oral-loading" data-question-loading hidden>Kelime hazırlanıyor…</p><article class="dm-oral-card" data-card hidden><small>BU KELİMENİN TÜRKÇESİ NEDİR?</small><div class="dm-oral-timer" data-timer hidden><span>⏱ <b data-seconds>15</b> saniye</span><div><i data-timebar></i></div></div><h2 data-word lang="en"></h2><button data-reveal>Anlamı göster</button><p data-meaning hidden></p><div class="dm-oral-grades"><button data-grade="yes">✓ Bildi · +20 XP</button><button data-grade="no">✕ Bilemedi · −20 XP</button></div><button type="button" class="dm-oral-next" data-next-word hidden>🎲 Yeni Kelime Getir →</button></article><p class="dm-oral-status" data-status role="status" aria-live="polite"></p></div></section>';document.body.append(root);el('[data-close]').onclick=close;questionView=el('[data-question-screen]');questionView.id='dmTeacherOralQuestion';document.body.append(questionView);el('[data-question-back]').onclick=backToPicker;questionView.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();backToPicker();}};el('[data-open-question]').onclick=()=>{questionDismissed=false;questionScreen(true);};el('[data-class]').onchange=classChanged;el('[data-student]').onchange=studentChanged;el('[data-unit]').onchange=reset;el('[data-draw]').onclick=draw;el('[data-next-word]').onclick=()=>{if(busy||question?.status==='pending')return;draw();};el('[data-reveal]').onclick=()=>{el('[data-meaning]').hidden=false;el('[data-reveal]').hidden=true;};questionView.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>grade(b.dataset.grade==='yes'));root.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(questionView&&!questionView.hidden)backToPicker();else close();}};el('[data-close]').focus();const id=++turn;try{const [d,clsData]=await Promise.all([api('setup'),fetch(String(apiURL).replace(/\/diji-api(?:\?.*)?$/,'/teacher-classes'),{method:'POST',headers:{'content-type':'application/json','x-diji-token':accountToken},body:JSON.stringify({action:'list'})}).then(r=>r.json()).catch(()=>null)]);if(!root||id!==turn)return;const byId=new Map();if(clsData?.ok&&Array.isArray(clsData.classes)){for(const c of clsData.classes){for(const s of c.students||[]){if(s?.id)byId.set(s.id,{id:s.id,username:s.username,full_name:s.fullName||'',class_no:Number(c.classNo),branch:normBranch(c.branch)});}}}for(const p of (d.pupils||[])){if(p.class_no>=1&&p.class_no<=8&&!byId.has(p.id))byId.set(p.id,{...p,class_no:Number(p.class_no),branch:normBranch(p.branch)});}pupils=[...byId.values()].filter(p=>p.class_no>=1&&p.class_no<=8);const classes=[...new Set(pupils.map(classKey))].sort((a,b)=>{const [an,ab]=a.split('|'),[bn,bb]=b.split('|');return Number(an)-Number(bn)||ab.localeCompare(bb,'tr');});el('[data-class]').innerHTML='<option value="">Sınıf seçin</option>'+classes.map(c=>{const [n,b]=c.split('|');return '<option value="'+esc(c)+'">'+n+'. Sınıf'+(b?' / '+esc(b):'')+'</option>';}).join('');message(pupils.length?'Başlamak için sınıf seçin.':'Sözlü yapılabilecek onaylı öğrenci bulunamadı.');controls();}catch(e){if(root&&id===turn)message(e.message);}}
window.dmTeacherOral={open,close};document.addEventListener('visibilitychange',()=>{if(root&&!document.hidden)tickTimer();});document.addEventListener('dm:login',()=>{if(root)close();});setInterval(()=>{if(root&&token()!==accountToken)close();},1500);
})();
