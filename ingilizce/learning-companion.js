/* Supplementary practice. Both maps, their rewards and the six destinations stay intact. */
(()=>{'use strict';
const $=id=>document.getElementById(id),bank=window.DMLearningDialogues||[];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const who=()=>typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
const identity=()=>who()+'|'+(localStorage.getItem('ing_token')||'');
const student=()=>!!who()&&who().toLowerCase()!=='teacher'&&!!localStorage.getItem('ing_token')&&!window.dmGuestMode;
const visible=el=>!!el&&el.getClientRects().length>0;
const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
const papi='<img class="lc-papi" src="route-assets/papi-profile.png" alt="Papi" decoding="async">';
let summary=null,owner='',loaded=0,inflight=null,scheduled=false,routePending=false;
async function api(islem,data={},teacher=false){
 const at=teacher?(sessionStorage.getItem('ing_ogr_token')||''):localStorage.getItem('ing_token')||'';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const response=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem,t:at,...data}),signal:controller.signal});const d=await response.json();if(!response.ok||d.ok===false)throw Error(d.mesaj||d.message||'İşlem tamamlanamadı.');return d;}
 catch(e){if(e.name==='AbortError')throw Error('Bağlantı gecikti. Tekrar deneyebilirsin.');throw e;}finally{clearTimeout(timer);}
}
function reset(){const at=identity();if(at===owner)return;owner=at;summary=null;loaded=0;inflight=null;routePending=false;$('lcPlan')?.remove();document.querySelectorAll('.lc-dialog').forEach(x=>x.remove());}
async function load(force=false){
 reset();if(!student())return null;const at=owner;
 if(summary?.day===today()&&!force&&Date.now()-loaded<60000)return summary;
 if(inflight)return inflight;
 const promise=api('companionSummary').then(d=>{if(at!==identity())return null;summary=d;loaded=Date.now();window.dmReviewDueCount=Number(d?.review?.due??0);window.dmRouteMissions?.set(d.missions,who());paintPlan();try{document.dispatchEvent(new CustomEvent('dm:companion-summary',{detail:{owner:who(),review:d.review||null,nextWords:d.nextWords||[]}}));}catch{}return d;}).finally(()=>{if(inflight===promise)inflight=null;});inflight=promise;return promise;
}
function sheet(title,html,id){
 const view=window.dmMemberUI?.sheet(title,html,id);if(!view)return null;
 view.el.classList.add('lc-dialog');const at=identity();
 const stop=()=>{try{speechSynthesis.cancel();}catch{}};view.el.addEventListener('dm:sheet-close',stop,{once:true});
 view.alive=()=>view.el.isConnected&&at===identity();return view;
}
const action=(label,id,extra='')=>'<button type="button" class="lc-button" data-lc="'+id+'" '+extra+'>'+label+'</button>';
const uiArt=(name,cell,cols=3,rows=3)=>'<i class="au-art au-'+name+'" style="--au-cols:'+cols+';--au-rows:'+rows+';--au-x:'+(cols===1?0:(cell%cols)*100/(cols-1))+'%;--au-y:'+(rows===1?0:Math.floor(cell/cols)*100/(rows-1))+'%" aria-hidden="true"></i>';
function planMarkup(){
 const d=summary,reviewDone=!!(d?.reviewDone||d?.review?.total>0&&d.review.due===0),state=[reviewDone,!!d?.routeDone,!!d?.dialogueDone],done=state.filter(Boolean).length;
 const rows=[['repeat','Dünkü kelimeleri tekrar et',d?.review?.due?Math.min(3,d.review.due)+' kelime':'Bugünkü tekrarın',0],['route','Yeni bir bölüm tamamla','Kaldığın yerden devam et',1],['next-dialogue','Kısa bir diyalog çalış','Sıradaki diyalog',2]];
 return '<div class="ap-hero"><h2>Bugünkü Planım</h2><span class="ap-book-title">ÖĞRENME<br>PASAPORTU<br>◎</span><div class="ap-stamps">'+['Tekrar','Bölüm','Diyalog'].map((label,i)=>'<button type="button" data-lc="'+rows[i][0]+'" aria-label="'+label+' · '+(state[i]?'Tamamlandı':'Çalışmaya başla')+'">'+uiArt('passport-icons',i,2,2)+(state[i]?'<em>✓</em>':'')+'<b>'+label+'</b></button>').join('')+'</div></div><div class="ap-progress"><b>'+done+' / 3 <small>tamamlandı</small></b><progress value="'+done+'" max="3" aria-label="Bugünkü planın ilerlemesi"></progress></div><div class="lc-plan-steps ap-steps">'+rows.map(([id,label,note,cell],i)=>'<button type="button" class="ap-task '+(state[i]?'ap-done':'')+'" data-lc="'+id+'">'+uiArt('passport-icons',cell,2,2)+'<span><b>'+label+'</b><small>'+note+'</small>'+(i===2&&!state[i]?'<strong>▶ Diyaloğa başla</strong>':'')+'</span><em aria-hidden="true">'+(state[i]?'✓':'›')+'</em></button>').join('')+'</div><div class="lc-plan-reward ap-reward">'+uiArt('passport-icons',3,2,2)+'<div><h3>Günlük plan ödülün</h3><div class="ap-prizes"><span><i class="ap-resource ap-gold" aria-hidden="true"></i><b>50</b> Altın</span><span><i class="ap-resource ap-xp" aria-hidden="true"></i><b>120</b> XP</span></div>'+(d?.planClaimed?'<p role="status">✓ Bugünkü ödülün alındı</p>':action('Ödülü al','claim-plan',state.every(Boolean)?'':'disabled'))+'</div></div>';
}
function paintPlan(){const sig=JSON.stringify([owner,summary?.day,summary?.review,summary?.reviewDone,summary?.routeDone,summary?.dialogueDone,summary?.planClaimed]);document.querySelectorAll('#lcPlan,#lcPlanSheet .lc-plan').forEach(el=>{if(el.dataset.signature===sig)return;const expanded=el.querySelector('[data-lc="toggle"]')?.getAttribute('aria-expanded')==='true';el.innerHTML=planMarkup();el.dataset.signature=sig;if(expanded){el.querySelector('.lc-plan-steps').hidden=false;el.querySelector('[data-lc="toggle"]').setAttribute('aria-expanded','true');}});}


// The goal and daily tasks occupy one place; only their presentation is changed.
let goalTimer=null,goalPauseUntil=0,goalSlide=1;
function goalCarousel(root){
 const weekly=root.querySelector(':scope > .rt-week'),daily=root.querySelector(':scope > .rt-tasks');
 let holder=root.querySelector(':scope > .dm-goal-carousel');
 if(!holder&&(!weekly||!daily))return;
 if(!holder){
  holder=document.createElement('section');holder.className='dm-goal-carousel';holder.setAttribute('aria-label','Haftalık hedef ve günlük üç görev');
  holder.innerHTML='<div class="dm-goal-tabs" role="tablist" aria-label="Görev dönemi"><button type="button" role="tab" data-goal="1">📋 Günün 3 Görevi</button><button type="button" role="tab" data-goal="0">🎯 Haftanın 3 Görevi</button></div><div class="dm-goal-pages" aria-live="off"></div>';
  weekly.before(holder);holder.querySelector('.dm-goal-pages').append(weekly,daily);
  holder.addEventListener('click',e=>{const b=e.target.closest('[data-goal]');if(!b)return;goalPauseUntil=Date.now()+6500;goalSlide=b.dataset.goal==='previous'?(goalSlide+1)%2:b.dataset.goal==='next'?(goalSlide+1)%2:Number(b.dataset.goal);showGoal(holder);});
  let touchX=null;holder.addEventListener('touchstart',e=>{touchX=e.changedTouches[0]?.clientX??null},{passive:true});
  holder.addEventListener('touchend',e=>{if(touchX===null)return;const delta=(e.changedTouches[0]?.clientX??touchX)-touchX;touchX=null;if(Math.abs(delta)>35){goalPauseUntil=Date.now()+6500;goalSlide=(goalSlide+1)%2;showGoal(holder);}},{passive:true});
  holder.addEventListener('focusin',()=>{goalPauseUntil=Date.now()+10000;});
 }
 showGoal(holder);

}
function showGoal(holder){
 const children=holder.querySelector('.dm-goal-pages')?.children;if(!children||children.length!==2)return;
 [...children].forEach((x,i)=>{x.hidden=i!==goalSlide;x.style.display=i===goalSlide?'':'none';});
 holder.querySelectorAll('.dm-goal-tabs button').forEach(b=>{const active=Number(b.dataset.goal)===goalSlide;b.setAttribute('aria-selected',String(active));b.tabIndex=0;});
}
function mount(){
 scheduled=false;reset();if(!student())return;
 const map=$('tab-dunya'),root=map?.querySelector('.rt-root');
 if(root&&visible(map)&&root.dataset.routeDesign!=='3'){
  let plan=$('lcPlan');if(!plan){plan=document.createElement('section');plan.id='lcPlan';plan.className='lc-plan';plan.setAttribute('aria-label','Bugünkü çalışma planın');root.prepend(plan);paintPlan();}
  else if(plan.parentElement!==root)root.prepend(plan);
  goalCarousel(root);
  // The map already has its own route-switch control; do not duplicate it.
  root.querySelector(':scope > .dm-parkur-shortcut')?.remove();
  load().catch(e=>{const note=$('lcPlan')?.querySelector('.lc-plan-foot>span');if(note)note.textContent='Plan alınamadı. Başla ile tekrar dene.';});
 }
 const study=$('suLevels');if(study&&visible(study)&&!$('lcDialogueEntry')){
  const entry=document.createElement('section');entry.id='lcDialogueEntry';entry.className='lc-entry';entry.innerHTML='<div class="lc-library-heading"><span aria-hidden="true">📖</span><div><h3>Hikâye ve Diyalog</h3><p>Oku, dinle, keşfet ve günlük hayata katıl.</p></div></div>'+storyGroups();study.append(entry);bindStories(entry);
 }
 // Karnem is now accessed from İlerlemem, not as a separate profile tile.
 document.querySelector('#rtProfileBackdrop [data-lc="report"]')?.remove();
 const teacher=$('ogretmenMenuModal')?.querySelector('.rubric-content');if(teacher&&visible(teacher)&&!$('lcTeacherEntry')){
  const b=document.createElement('button');b.type='button';b.id='lcTeacherEntry';b.className='ogretmen-menu-btn';b.dataset.lc='teacher';b.innerHTML='<span>🧭 Sınıfımın Öğrenme Özeti</span>';teacher.append(b);
 }
}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(mount);}
async function repeat(){
 if(!student())return;
 let observer=null,lastResult='',previous='';
 const refresh=()=>{
  const headings=[...document.querySelectorAll('.dm-member-sheet h1,.dm-member-sheet h2,.dm-member-sheet h3,[role="dialog"] h1,[role="dialog"] h2')];
  const h=headings.find(el=>el.textContent.trim()==='Hatırlama Zamanı');
  if(!h)return;
  h.style.setProperty('color','#153d51','important');
  h.style.setProperty('-webkit-text-fill-color','#153d51','important');
  h.style.setProperty('text-shadow','none','important');
  const panel=h.closest('.dm-member-sheet,[role="dialog"]');
  if(!panel)return;
  // Feedback is only sounded after an answer result is displayed, never on the initial prompt.
  const status=[...panel.querySelectorAll('[role="status"],[aria-live],.review-feedback,.wr-feedback')].map(x=>x.textContent.trim()).filter(Boolean).join(' ');
  const outcome=/^(?:✓\s*)?Doğru[!.:]|(?:^|\s)Doğru!/.test(status)?true:/^(?:✗\s*)?Yanlış[!.:]|(?:^|\s)Yanlış!/.test(status)?false:null;
  if(outcome!==null&&status!==lastResult&&status!==previous){lastResult=status;companionAnswerSound(outcome);}
  previous=status;
 };
 observer=new MutationObserver(refresh);
 observer.observe(document.body,{subtree:true,childList:true,characterData:true});
 try{refresh();await window.dmWrongWords?.review({limit:3,onComplete:()=>{observer.disconnect();load(true).catch(()=>{});}});}
 catch(e){observer.disconnect();throw e;}
}
async function route(){routePending=true;const p=window.dmLearningRoute?.purpose?.();if(p==='independent')return window.dmThematicLearning?.continueRoute();const current=document.querySelector('#tab-dunya .rt-medal-school .rt-medal-start,#tab-dunya .bi-continue,#tab-dunya .rt-start');if(current)return current.click();await window.dunyaAc?.();return document.querySelector('#tab-dunya .rt-medal-school .rt-medal-start,#tab-dunya .bi-continue,#tab-dunya .rt-start')?.click();}
async function start(){const b=$('lcPlan')?.querySelector('[data-lc="start"]');if(b)b.disabled=true;try{const d=await load(true);if(!d)return;if(d.review?.due&&!d.reviewDone)return repeat();if(!d.routeDone)return route();if(!d.dialogueDone)return nextDialogue();window.yoToast?.('Bugünkü planın tamamlandı! Yeni görevler için yarın tekrar gel.');return;}catch(e){window.yoToast?.(e.message);}finally{if(b?.isConnected)b.disabled=false;}}
// Fallback only when the app-wide correct/wrong audio handler is unavailable.
function companionAnswerSound(correct){
 if(typeof window.dmAnswerFeedback==='function'){window.dmAnswerFeedback(correct);return;}
 if(window.dmSoundEnabled===false||window.dmSfxEnabled===false)return;
 try{
  const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
  const ctx=new Ctx(),osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
  osc.type='sine';osc.frequency.setValueAtTime(correct?620:300,t);
  if(correct)osc.frequency.exponentialRampToValueAtTime(850,t+0.12);
  else osc.frequency.exponentialRampToValueAtTime(220,t+0.17);
  gain.gain.setValueAtTime(0.0001,t);gain.gain.exponentialRampToValueAtTime(0.09,t+0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001,t+0.21);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+0.23);
  osc.onended=()=>ctx.close().catch(()=>{});
 }catch(_){}
}
function skillBar(label,correct,total,icon){return '<article class="lc-skill"><span aria-hidden="true">'+icon+'</span><div><b>'+label+'</b><small>'+(total?correct+' / '+total+' doğru':'Henüz yeterli çalışma yok')+'</small></div><progress aria-label="'+label+' alıştırma doğruluğu" max="'+(total||1)+'" value="'+correct+'"></progress></article>';}
async function report(){
 if(!student())return;$('rtProfileBackdrop')?.remove();const v=sheet('Karnem','<p role="status">Çalışmaların yükleniyor…</p>','lcReport');if(!v)return;
 try{const d=await load(true);if(!v.alive()||!d)return;
  v.body.innerHTML='<p class="lc-muted">XP’den ayrı · Kaydedilen alıştırmaların özeti</p><div class="lc-skill-list">'+skillBar('Kelime',d.review.correct,d.review.attempts,'📖')+[['listening','Dinleme','🎧'],['reading','Okuma','📚'],['writing','Yazma','✎']].map(([id,label,icon])=>skillBar(label,d.skills[id].correct,d.skills[id].total,icon)).join('')+'</div><div class="lc-achievement">'+papi+'<div><b>'+d.review.strengthening+' kelimeyi farklı günlerde pekiştirdin.</b><p>'+d.review.reviewed+' kelimeyi tekrar ettin; '+d.review.due+' kelimenin tekrar zamanı geldi.</p></div></div><p class="lc-muted">Kelime sonuçları kişisel tekrardan; diğer sonuçlar hikâye ve diyalog alıştırmalarından gelir. Son 100 diyalog çalışması gösterilir. Bu bir CEFR seviyesi veya resmî yeterlilik ölçümü değildir.</p>'+action(d.review.due?'Kelimelerimi tekrar et':'Bir diyalog çalış',d.review.due?'report-repeat':'report-story');
 }catch(e){if(v.alive())v.body.textContent=e.message;}
}
window.dmKarneDetayAc=report;
function storyGroups(){
 const labels=['Başlangıç','Temel','Orta','Orta-Üstü'];
 return '<div class="lc-story-groups">'+['A1','A2','B1','B2'].map((level,i)=>{
  const stories=bank.filter(s=>s.level===level);
  return '<details class="lc-story-level" data-level="'+level+'"><summary><b>'+level+'</b><strong>'+labels[i]+'</strong><small>'+stories.length+' içerik</small><span class="lc-chevron" aria-hidden="true">⌄</span></summary><div class="lc-story-grid">'+stories.map(s=>'<button type="button" data-story="'+s.id+'" aria-label="'+esc(s.title)+' · '+(s.type==='story'?'Hikâye':'Diyalog')+'"><span class="lc-story-icon" aria-hidden="true">'+s.icon+'</span><span><b>'+esc(s.title)+'</b><small><em class="lc-type-badge">'+(s.type==='story'?'Hikâye':'Diyalog')+'</em> · '+esc(s.scene)+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div></details>';
 }).join('')+'</div>';
}
function bindStories(root,close){
 root.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>{close?.();openStory(b.dataset.story);});
 root.querySelectorAll('.lc-story-level').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)root.querySelectorAll('.lc-story-level').forEach(other=>{if(other!==d)other.open=false;});}));
}
function dialogues(){
 if(!student())return;const v=sheet('Hikâye ve Diyalog','<p class="lc-muted">Günlük hayattan kısa konuşmalar · Enerji harcanmaz</p>'+storyGroups(),'lcDialogues');if(v)bindStories(v.body,window.dmViewHistory?undefined:()=>v.close());
}
async function nextDialogue(type='dialogue'){
 try{const at=identity(),d=await load(true);if(!d||at!==identity())return;const completed=new Set(d.dialogueIds||[]),choices=bank.filter(s=>type==='story'?s.type==='story':s.type!=='story');const next=choices.find(s=>!completed.has(s.id));if(next)return openStory(next.id);window.yoToast?.(type==='story'?'Tüm hikâyeleri tamamladın! Dilediğini tekrar çalışabilirsin.':'Tüm diyalogları tamamladın! Dilediğini tekrar çalışabilirsin.');return dialogues();}catch(e){window.yoToast?.(e.message);}
}
function applyCompanionReward(r,at){
 if(!r||identity()!==at)return;
 if(r.yo)window.dmApplyRewardState?.(r.yo,who());
 if(r.enerjiKalan!=null){window.genelEnerjiKalan=r.enerjiKalan;window.headerEnerjiGoster?.(r.enerjiKalan,r.enerjiMax);}
 window.DijiMeduPapiWallet?.refresh();window.dmProgression?.refresh(true);
}
let planClaiming=false;
async function claimPlan(button){
 if(planClaiming||!student())return;planClaiming=true;const at=identity();if(button)button.disabled=true;
 try{const r=await api('companionPlanClaim');if(at!==identity())return;applyCompanionReward(r.reward,at);window.yoToast?.(r.reward?.claimed?'🎁 Plan tamamlandı! +120 XP ve +50 altın kazandın.':'Bugünkü plan ödülünü zaten aldın.');await load(true);document.querySelectorAll('#lcPlanSheet .lc-plan').forEach(el=>{el.innerHTML=planMarkup();el.querySelector('.lc-plan-steps')?.removeAttribute('hidden');});}catch(e){if(at===identity())window.yoToast?.(e.message);}finally{planClaiming=false;if(button?.isConnected)button.disabled=false;}
}
function say(text,rate,finished,failed){
 try{if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)throw Error('Ses desteklenmiyor.');speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-GB';utterance.rate=rate;utterance.onend=finished;utterance.onerror=failed;speechSynthesis.speak(utterance);}catch(e){failed(e);}
}
async function openStory(id,{onComplete,onBack}={}){
 const story=bank.find(s=>s.id===id);if(!story){window.yoToast?.('Bu içerik artık bulunamıyor.');return;}
 if(!student())return;
 reset();
 const account=identity();
 const v=sheet(story.title,'<p role="status">Metin yükleniyor…</p>','lcStory');if(!v)return;
 let state=null,played=false,audioBusy=false,slow=false,answering=false;
 if(window.dmTeacherPortalMode){
  v.body.insertAdjacentHTML('beforebegin',action('📝 Ödev olarak ver','assign-story'));
  v.body.previousElementSibling.onclick=()=>window.dmTeacherWorkspace?.openOwnedTool('legacyHomework',{
   content:{kind:story.type==='story'?'hikaye':'diyalog',level:story.level,storyId:story.id,label:story.title}
  });
 }
 let delivery=onComplete?'pending':'',deliveryRequest;
 function paintDelivery(){
  if(!v.alive())return;
  const status=v.body.querySelector('[data-homework-status]'),retry=v.body.querySelector('[data-lc="retry-homework"]');
  if(status)status.textContent={pending:'Ödev teslimi kaydediliyor…',saved:'✓ Ödev teslim edildi.',failed:'Ödev teslimi kaydedilemedi.'}[delivery];
  if(retry)retry.hidden=delivery!=='failed';
 }
 function submitHomework(){
  if(!onComplete||delivery==='saved'||deliveryRequest)return;
  delivery='pending';
  paintDelivery();
  deliveryRequest=Promise.resolve().then(onComplete).then(()=>{delivery='saved';},()=>{delivery='failed';})
   .finally(()=>{deliveryRequest=null;paintDelivery();});
 }
 const transcript=()=>'<details class="lc-transcript-panel" open><summary>'+(story.type==='story'?'Hikâye metni':'Konuşma metni')+'</summary><div class="lc-transcript">'+story.lines.map(([person,text])=>'<p><small>'+esc(person)+'</small><span>'+esc(text)+'</span></p>').join('')+'</div></details>';
 function audio(){return '<div class="lc-audio">'+action('▶ Dinle','audio')+action('Yavaş dinle','slow')+'</div><p class="lc-audio-note" role="status"></p>';}
 function bindAudio(){
  const play=(e)=>{e?.preventDefault?.();e?.stopPropagation?.();if(audioBusy)return;audioBusy=true;v.body.querySelectorAll('.lc-transcript-panel').forEach(x=>{if(!x.closest('[hidden]'))x.open=true;});const b=v.body.querySelector('[data-lc="audio"]');if(b)b.disabled=true;const note=v.body.querySelector('.lc-audio-note');note.textContent='Dinliyorsun…';const done=()=>{audioBusy=false;if(!v.alive())return;played=true;note.textContent='Dinledin. Şimdi soruyu yanıtlayabilirsin.';if(b)b.disabled=false;v.body.querySelectorAll('[data-option]').forEach(x=>x.disabled=false);};
   const fail=()=>{audioBusy=false;if(!v.alive())return;note.textContent='Ses oynatılamadı. Metni okuyarak devam edebilirsin; bu soru okuma olarak kaydedilir.';played=false;if(b)b.disabled=false;v.body.querySelector('[data-transcript]')?.removeAttribute('hidden');v.body.querySelectorAll('[data-option]').forEach(x=>x.disabled=false);};say(story.lines.map(x=>x[1]).join(' '),slow?.65:.85,done,fail);
  };v.body.querySelector('[data-lc="audio"]')?.addEventListener('click',play);v.body.querySelector('[data-lc="slow"]')?.addEventListener('click',e=>{e.stopPropagation();slow=!slow;e.target.textContent=slow?'Normal hız':'Yavaş dinle';});
 }
 function render(){
  if(!v.alive())return;played=false;audioBusy=false;
  if(state.cursor>=story.questions.length){
   const results=Object.values(state.answers||{}),count=results.filter(r=>r.correct).length;
   v.body.innerHTML='<div class="lc-complete">'+papi+'<h3>Bir metni daha tamamladın!</h3><p>'+count+' / '+story.questions.length+' doğru · Bugünkü çalışman kayıtlı.</p>'+(state.reward?'<p class="lc-earned" role="status">'+(state.reward.claimed?'🎁 +2 enerji · +50 XP · +20 altın':'✓ Bu içeriğin tamamlama ödülü daha önce alındı.')+'</p>':'')+'</div>'+transcript()+'<div class="lc-word-chips">'+story.words.map(w=>'<span>'+esc(w.en)+' · '+esc(w.tr)+'</span>').join('')+'</div>'
    +(onBack?action('Ödevlerime dön','back-homework'):action('Başka bir diyalog seç','another')+action('Parkuruma dön','back-route'));
   if(onComplete){
    v.body.insertAdjacentHTML('beforeend','<p data-homework-status role="status"></p>'+action('Teslimi tekrar dene','retry-homework','hidden'));
    v.body.querySelector('[data-lc="retry-homework"]').onclick=submitHomework;
    paintDelivery();
    if(delivery==='pending')submitHomework();
   }
   if(onBack)v.body.querySelector('[data-lc="back-homework"]').onclick=()=>{v.close();onBack();};
   else{
    v.body.querySelector('[data-lc="another"]').onclick=()=>{v.close();if(!$('lcDialogues'))dialogues();};
    v.body.querySelector('[data-lc="back-route"]').onclick=()=>{window.dmViewHistory?.clear();v.close();window.dunyaAc?.();};
   }
   load(true).catch(()=>{});return;
  }
  const i=state.cursor,q=story.questions[i],listening=q.skill==='listening';
  v.body.innerHTML='<div class="lc-story-kicker"><span>'+story.icon+' '+story.level+' · <em class="lc-type-badge">'+(story.type==='story'?'Hikâye':'Diyalog')+'</em> · '+({reading:'Okuma',listening:'Dinleme',writing:'Kısa yazma'}[q.skill])+'</span><b>'+(i+1)+' / '+story.questions.length+'</b></div><progress class="lc-story-progress" max="'+story.questions.length+'" value="'+(i+1)+'"></progress>'+audio()+(listening?'<div data-transcript hidden>'+transcript()+'</div>':transcript())+'<h3 class="lc-question">'+esc(q.prompt)+'</h3>'+(q.options?'<div class="lc-options">'+q.options.map(text=>'<button type="button" data-option="'+esc(text)+'" '+(listening?'disabled':'')+'>'+esc(text)+'</button>').join('')+'</div>':'<form class="lc-writing"><label>İngilizce cevabın<input name="answer" maxlength="140" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><button class="lc-button" type="submit">Kontrol et</button></form>')+'<div class="lc-answer-note" role="status" aria-live="polite"></div>'+(listening?action('Ses olmadan metinle çalış','read-instead'):'');
  bindAudio();
  v.body.querySelector('[data-lc="read-instead"]')?.addEventListener('click',e=>{try{speechSynthesis.cancel();}catch{}audioBusy=false;played=false;v.body.querySelector('[data-transcript]').hidden=false;v.body.querySelectorAll('[data-option]').forEach(x=>x.disabled=false);const play=v.body.querySelector('[data-lc="audio"]');if(play)play.disabled=false;e.target.disabled=true;v.body.querySelector('.lc-audio-note').textContent='Metinle çalışıyorsun; bu soru okuma olarak kaydedilecek.';});
  async function answer(text,button){
   if(answering||!v.alive())return;answering=true;v.body.querySelectorAll('[data-option],.lc-writing button').forEach(x=>x.disabled=true);const note=v.body.querySelector('.lc-answer-note');note.textContent='Kontrol ediliyor…';
   try{const r=await api('companionDialogueAnswer',{story:id,index:i,version:state.version,answer:text,audioPlayed:played});if(!v.alive())return;
    applyCompanionReward(r.reward,account);state={...state,reward:r.reward||state.reward,cursor:r.cursor,version:r.version,answers:{...state.answers,[i]:r}};if(r.cursor>=story.questions.length)submitHomework();button?.classList.add(r.correct?'lc-correct':'lc-wrong');
    v.body.querySelectorAll('[data-option]').forEach(x=>{if(x.dataset.option===r.answer)x.classList.add('lc-correct');});
    companionAnswerSound(r.correct);note.className='lc-answer-note '+(r.correct?'lc-correct-note':'lc-explain');note.innerHTML='<b>'+(r.correct?'✓ Doğru!':'Birlikte düzeltelim')+'</b><p>'+esc(r.explanation)+'</p>'+(!r.correct?'<p>Doğru cevap: <strong>'+esc(r.answer)+'</strong></p>':'');
    const next=document.createElement('button');next.type='button';next.className='lc-button';next.textContent=i===story.questions.length-1?'Çalışmayı tamamla':'Sonraki adım →';next.onclick=render;v.body.append(next);next.focus();
   }catch(e){if(v.alive()){note.textContent=e.message;v.body.querySelectorAll('[data-option],.lc-writing button').forEach(x=>x.disabled=false);}}finally{answering=false;}
  }
  v.body.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>answer(b.dataset.option,b));v.body.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();answer(new FormData(e.target).get('answer'),e.target.querySelector('button'));});
 }
 try{state=await api('companionDialogueOpen',{story:id});if(v.alive()){applyCompanionReward(state.reward,account);render();}}catch(e){if(v.alive())v.body.textContent=e.message;}
}
async function teacherSummary(){
 const v=sheet('Sınıfımın Öğrenme Özeti','<p role="status">Sınıfların yükleniyor…</p>','lcTeacherSummary');if(!v)return;v.el.classList.add('dm-teacher-child');
 const teacherToken=sessionStorage.getItem('ing_ogr_token');
 try{const [d,homework]=await Promise.all([api('teacherLearningSummary',{},true),api('odevListesiOgretmen',{},true)]);if(!v.alive()||teacherToken!==sessionStorage.getItem('ing_ogr_token'))return;
  if(!d.classes.length){v.body.textContent='Henüz sana bağlı aktif öğrenci bulunmuyor.';return;}
  v.body.innerHTML='<label class="lc-class-picker">Sınıf / Şube<select>'+d.classes.map(c=>'<option value="'+esc(c.classNo+'|'+c.branch)+'">'+esc(c.classNo+'/'+(c.branch||'Şubesiz'))+'</option>').join('')+'</select></label><div data-summary></div>';
  function paint(){const [classNo,branch]=v.body.querySelector('select').value.split('|'),pupils=d.pupils.filter(p=>String(p.classNo)===classNo&&String(p.branch||'')===branch),words=d.weak.filter(w=>String(w.classNo)===classNo&&String(w.branch||'')===branch).slice(0,5),tasks=(homework.liste||[]).filter(o=>String(o.sinif)===classNo&&(!o.sube||o.sube===branch)),assignments=tasks.reduce((n,o)=>n+o.hedef,0),done=tasks.reduce((n,o)=>n+o.yapanlar.length,0);
   v.body.querySelector('[data-summary]').innerHTML='<div class="lc-teacher-stats"><article><small>Tamamlanan ödev teslimi</small><b>'+done+' / '+assignments+'</b></article><article><small>Tekrar zamanı gelen öğrenci</small><b>'+pupils.filter(p=>p.needsReview).length+' / '+pupils.length+'</b></article></div><h3>Sınıfın tekrar edebileceği kelimeler</h3><div class="lc-weak-list">'+(words.map(w=>'<article><span><b>'+esc(w.en)+'</b><small>'+esc(w.tr)+'</small></span><span>'+w.students+' öğrenci</span></article>').join('')||'<p>Henüz tekrar önerilecek kelime kaydı yok.</p>')+'</div><p class="lc-muted">Kelimeler kişisel tekrar kayıtlarından gelir. Teslim sayısı tüm aktif ödevleri kapsar; öğrenci sayısı değildir.'+(d.limited?' Çok sayıda kayıt olduğu için özet sınırlıdır.':'')+'</p>'+action('Tekrar Ödevi Hazırla →','assign');
   v.body.querySelector('[data-lc="assign"]').onclick=()=>{
    v.close();
    const note=words.length?('Tekrar önerisi: '+words.map(w=>w.en+' ('+w.tr+')').join(', ')+'.').slice(0,300):'';
    window.dmTeacherWorkspace?.openOwnedTool('legacyHomework',{classNo,branch,note});
   };
  }v.body.querySelector('select').onchange=paint;paint();
 }catch(e){if(v.alive())v.body.textContent=e.message;}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lc]');if(!b||b.disabled)return;const id=b.dataset.lc;if(id==='toggle'){const steps=b.closest('.lc-plan')?.querySelector('.lc-plan-steps');if(steps){steps.hidden=!steps.hidden;b.setAttribute('aria-expanded',String(!steps.hidden));}return;}
 const actions={start,repeat,route,dialogues,'next-dialogue':nextDialogue,'claim-plan':()=>claimPlan(b),report,teacher:teacherSummary,'report-repeat':()=>repeat(),'report-story':()=>dialogues()};
 if(actions[id]){e.preventDefault();actions[id]();}
});
let completionInFlight='';
async function lessonDone(){
 if(!student())return;
 const account=identity(),day=today(),key=account+'|'+day;
 if(completionInFlight===key)return;
 /* [Kota 29 Eki 2026] Günlük plandaki parkur adımı gün içinde bir kez işaretlenir; sonraki duraklarda istek gönderilmez. */
 if(summary&&summary.day===day&&summary.routeDone&&owner===account)return;
 completionInFlight=key;
 routePending=false;
 try{
  await api('companionPlanStep',{step:'route'});
  if(identity()===account&&today()===day)await load(true);
 }catch{}finally{if(completionInFlight===key)completionInFlight='';}
}
document.addEventListener('dm:learning-progress',e=>{if(e.detail?.completed&&e.detail.owner===who())lessonDone();});
document.addEventListener('dm:lesson-completed',lessonDone);
document.addEventListener('dm:school-lesson-completed',lessonDone);
document.addEventListener('dm:mission-refresh',()=>{setTimeout(()=>load(true).catch(()=>{}),1500);});
document.addEventListener('dm:review-completed',()=>{load(true).catch(()=>{});});
document.addEventListener('dm:login',()=>{reset();schedule();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
// Observe screen switches and replaced map/profile content, not the full game tree.
for(const id of ['tab-dunya','tab-derscalis','ogretmenMenuModal']){const el=$(id);if(el)new MutationObserver(schedule).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});}
new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.id==='rtProfileBackdrop')))schedule();}).observe(document.body,{childList:true});
/* 11 Kas 2026 · Ders Çalış öğrencilerde kapalı: Hikâye ve Diyalog listesi Plan'da; dokununca diyalog doğrudan açılır. */
const planStories=()=>'<section class="lc-entry lc-plan-stories" aria-label="Hikâye ve Diyalog"><div class="lc-library-heading"><span aria-hidden="true">📖</span><div><h3>Hikâye ve Diyalog</h3><p>Oku, dinle, keşfet · Enerji harcanmaz</p></div></div>'+storyGroups()+'</section>';
async function openPlan(){
 try{await load(true);const view=sheet('Bugünkü Planım','<div class="lc-plan lc-plan-sheet">'+planMarkup()+'</div>'+planStories(),'lcPlanSheet');if(view){const steps=view.el.querySelector('.lc-plan-steps');if(steps)steps.hidden=false;view.el.querySelector('[data-lc="toggle"]')?.setAttribute('aria-expanded','true');const stories=view.el.querySelector('.lc-plan-stories');if(stories)bindStories(stories,()=>view.close());}}catch(e){window.yoToast?.(e.message);}
}
function planState(){if(!summary||owner!==identity())return null;const d=summary,reviewDone=d.reviewDone||d.review?.total>0&&d.review.due===0;const state=[!!reviewDone,!!d.routeDone,!!d.dialogueDone];return {done:state.filter(Boolean).length,total:state.length,claimable:state.every(Boolean)&&!d.planClaimed};}
function reviewDue(){return summary&&owner===identity()?Number(summary.review?.due)||0:null;}
window.dmLearningCompanion={openPlan,planState,reviewDue,refresh:()=>load(true),report,dialogues,openStory,nextDialogue,nextStory:()=>nextDialogue('story'),openMissions:period=>window.dmOpenMissions?.(period),teacherSummary,mount,markRouteComplete:lessonDone};
schedule();
})();
