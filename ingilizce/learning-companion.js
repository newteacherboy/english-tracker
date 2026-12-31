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
const agenda=(()=>{
const css="*{box-sizing:border-box}body{margin:0;font:700 16px Nunito,system-ui,sans-serif;background:#fff;color:#231c4c}button{cursor:pointer;font:inherit;color:inherit;padding:0;background:none;border:0;-webkit-tap-highlight-color:transparent}button:active{transform:scale(.97)}button:focus-visible{outline:3px solid #a77bff;outline-offset:2px}svg{display:block;width:100%}main{width:min(100%,820px);margin:auto;min-height:100dvh;padding:0 clamp(15px,4.4vw,32px) calc(32px + env(safe-area-inset-bottom))}.bar,.tools,.line,.tabs,.group,.nav,.row,.msg,.mark,.tile,.actions{display:flex;align-items:center}.bar,.group,.line,.nav{justify-content:space-between}.bar{padding:calc(13px + env(safe-area-inset-top)) 0 12px;background:#fff;position:sticky;top:0;z-index:5}.bar h1{font-size:clamp(21px,5.9vw,28px);letter-spacing:-.6px;line-height:1.15;margin:0 auto 0 11px;-webkit-text-stroke:.55px}.icon{width:42px;height:42px;display:grid;place-items:center;border-radius:15px;border:1.5px solid #e8e5f2;box-shadow:0 3px #f1eef7;color:#42336c;background:white;flex:none}.icon svg{width:23px}.icon:hover{background:#f5f0ff}.mark{font-size:14px;color:#7041d1;gap:5px;min-height:42px}.mark svg{width:21px}.mark:disabled{color:#8c879e}\n.banner{position:relative;isolation:isolate;display:flex;align-items:center;background:linear-gradient(115deg,#f4edff,#e5dbff 71%,#e1ceff);border-radius:25px;overflow:hidden;min-height:136px;padding:20px clamp(15px,4vw,26px);color:#35255e}.banner:before,.banner:after{content:\"\";position:absolute;border:1.5px solid #ffffff75;width:290px;height:290px;right:-78px;top:-36px;transform:rotate(28deg);border-radius:40%;z-index:-1}.banner:after{width:260px;height:260px;top:-19px;right:-62px;background:#d6c0ff85}.intro{max-width:61%;z-index:1}.intro b{display:block;font-size:clamp(20px,5vw,28px);letter-spacing:-.6px;line-height:1.15;-webkit-text-stroke:.45px}.intro p{font-size:15px;line-height:1.35;color:#63538c;margin:7px 0 0}.mascot{position:absolute;width:min(43%,175px);right:1%;bottom:-11px;animation:float 4s ease-in-out infinite}.bird{overflow:visible}.eye{transform-origin:0 -4px;animation:blink 4s infinite}.left{animation:wave 1.1s alternate infinite;transform-origin:-75px 0}.envelope{position:absolute;bottom:7%;width:45%;right:23%;transform:rotate(-11deg);filter:drop-shadow(0 4px 2px #67144f33)}.spark{position:absolute;color:#fff;font-size:25px;right:39%;top:15%;animation:shine 1.5s alternate infinite}.s2{right:6%;color:#ffc02e;top:25%;font-size:20px;animation-delay:-.9s}.s3{top:73%;right:37%;font-size:16px}\n.tabs{gap:8px;overflow:auto;scrollbar-width:none;padding:17px 1px 12px}.tabs button{flex:none;padding:10px 16px;font-size:15px;border-radius:22px;background:#f4f3f9;color:#645e7f;line-height:20px}.tabs .active{background:#7242db;color:#fff;box-shadow:0 3px #5026b2}.tabs span{margin-left:6px;padding:1px 6px;border-radius:12px;background:white;color:#6732ce;font-size:13px}.group{margin:12px 2px 4px}.group h2{font-size:18px;margin:0;-webkit-text-stroke:.35px}.group small{font-size:13px;color:#807895}.row{position:relative;width:100%;text-align:left;gap:14px;padding:17px 8px 17px 2px;border-bottom:1px solid #eeebf5;animation:show .3s both}.row:hover{background:#faf8ff}.tile{width:58px;aspect-ratio:1;flex:none;justify-content:center;border-radius:20px;background:var(--bg);position:relative}.tile svg{width:78%;filter:drop-shadow(0 3px 0 #12053a13)}.msg{flex-direction:column;align-items:stretch;gap:5px;flex:auto;min-width:0}.line{gap:6px}.line strong{font-size:17px;letter-spacing:-.25px;line-height:1.22;-webkit-text-stroke:.35px}.line time{white-space:nowrap;font-size:13px;color:#7b7390;align-self:start}.row.new time{color:#7343cc}.new .tile:after{content:\"\";width:11px;height:11px;border:3px solid white;position:absolute;top:-3px;right:-3px;background:#8950ec;border-radius:50%}.body{font-size:15px;color:#716b89;line-height:1.4;text-wrap:pretty}.new .body{color:#5f5879}.tag{font-size:13px;color:var(--accent);display:inline-block;align-self:start}.row:not(.new) .line strong{-webkit-text-stroke:0;color:#575171}.row:not(.new) .tile{opacity:.8}.empty{text-align:center;color:#675a88;padding:32px 6px}.empty .tile{margin:auto}.empty h2{font-size:21px}\ndialog{border:0;background:white;color:inherit;border-radius:30px;width:min(92%,420px);padding:32px 23px 24px;text-align:center;animation:show .25s both}dialog::backdrop{background:#23114c88;backdrop-filter:blur(4px)}dialog h2{line-height:1.18;letter-spacing:-.6px;margin:8px auto}dialog p{color:#625b7e;line-height:1.5;margin:12px 0 22px}.primary{display:block;min-height:48px;background:#7042da;box-shadow:0 4px #4d28ab;border-radius:17px;color:#fff;width:100%;padding:12px 15px}.secondary{font-size:15px;padding:12px 10px;color:#633abc;margin-top:6px}.actions{justify-content:center;gap:8px}.nav{margin:22px auto}.nav b{font-size:27px;letter-spacing:-1px}.nav span{color:#fa555b}.nav .icon{position:relative}.nav .icon i{font:700 13px N;position:absolute;background:#ef414e;color:white;min-width:20px;border-radius:16px;top:-7px;right:-6px}.landing{text-align:center;margin:7vh auto;max-width:400px}.landing>.bird{width:155px;margin:auto}.landing h2{margin:12px 0}.landing p{color:#79718e;line-height:1.5}.landing .tabs{justify-content:center}.landing .primary{margin-top:12px}#toast{position:fixed;z-index:10;bottom:calc(14px + env(safe-area-inset-bottom));left:50%;translate:-50%;background:#251d43;color:white;padding:15px 20px;border-radius:19px;width:max-content;max-width:94vw;font-size:14px;box-shadow:0 5px 16px #23184628}#toast button{color:#f6df91;margin-left:14px}\n@keyframes float{50%{translate:0 -4px}}@keyframes wave{from{rotate:-12deg}to{rotate:24deg}}@keyframes blink{0%,45%,50%,100%{scale:1}47%{scale:1 .05}}@keyframes shine{to{scale:.6;opacity:.4}}@keyframes show{from{opacity:0;translate:0 8px}}\n@media(min-width:640px){.banner{min-height:150px}.mascot{right:6%;width:190px}.spark{right:34%}.s2{right:7%}.s3{right:38%}.intro p{font-size:17px}.tabs{gap:12px}.tabs button{padding:11px 21px}.row{gap:19px}.body{font-size:16px}.line strong{font-size:18px}.bar{padding-block:23px}.group{margin-top:18px}}@media(max-width:450px){.mark{font-size:13px;gap:3px}.row{padding-right:0;gap:11px}.line strong{font-size:16px}.tile{width:49px;border-radius:17px}.intro p,.body{font-size:14px}.tabs button{padding:9px 12px;font-size:14px}.banner{min-height:126px}.mark span{display:none}.intro{max-width:58%}.bar h1{margin-left:9px}.mascot{bottom:-3px}}@media(max-width:360px){.mark{font-size:12px}.mark svg{width:18px}.intro b{font-size:18px}.tile{width:44px}.line time{font-size:12px}.row{gap:8px}.line strong{font-size:15px}.intro p{font-size:13px}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}\n.bar small{font-size:13px;color:#776b94}.tabs button{flex:1;border-radius:16px;font-size:16px;padding:12px}.tabs{padding:17px 1px 10px}.meter{height:9px;background:#ebe7f6;border-radius:9px;overflow:hidden}.meter i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#9163f8,#7240dc);animation:grow .55s ease-out;transform-origin:left}.intro{width:58%}.intro .meter{margin-top:13px;background:white;max-width:245px}.check,.go{flex:none;background:#eee7ff;border-radius:14px;padding:9px 14px;color:#6639c5;font-size:14px}.check{width:33px;background:#0bc29c;color:white;border-radius:50%;padding:6px}.check svg{stroke-width:8}.block{margin:14px auto 32px}.block .row{padding-block:15px}.row .line strong{color:#29204b!important;-webkit-text-stroke:.3px!important}.row .tile{opacity:1!important}.reward{display:flex;gap:12px;align-items:center;background:linear-gradient(110deg,#fff5d6,#ffe8b5);border-radius:21px;padding:13px 16px;color:#71350b;width:100%;margin-top:17px;text-align:left;box-shadow:0 3px #f6d797}.reward small,.reward b{display:block}.reward small{color:#a15a14}.reward .tile{background:transparent;width:47px}.reward em{font-style:normal;margin-left:auto;font-size:14px}.reward em svg{width:25px}.launch{display:grid;justify-items:center;color:#55279b;gap:4px}.group small{color:#706889}footer{text-align:center}.block+.block{border-top:1px solid #eeeaf7;padding-top:10px}dialog .secondary{width:100%;background:#efe9ff;border-radius:17px;margin-top:14px}.envelope{bottom:6%;width:48%}@keyframes grow{from{scale:0 1}}@media(max-width:360px){.reward{gap:6px;padding:12px 8px;font-size:14px}.bar small{font-size:11px}.go{padding:7px 10px}.group h2{font-size:16px}}\n:host{font:700 16px Nunito,system-ui,sans-serif;color:#231c4c}\ndialog.screen{position:fixed;inset:0;width:100%;max-width:none;height:100%;max-height:none;border:0;border-radius:0;padding:0;margin:0;overflow:auto;overscroll-behavior:contain;animation:show .22s both}\n.screen::backdrop{background:#20144488}\n.bar{padding-top:max(15px,env(safe-area-inset-top),var(--nativeTop,0px))}\n.reward em{display:flex;align-items:center;justify-content:center;min-height:30px}\n.reward.ready em{color:#fff;background:#972f05;padding:8px 11px;border-radius:15px;box-shadow:0 3px #652404}\n.reward:disabled{cursor:wait;opacity:.75}\n.library{display:flex;align-items:center;gap:12px;padding:14px 8px;width:100%;text-align:left;border-top:1px solid #eee9fb}\n.library small{display:block;margin-top:4px;color:#72688e}\n.library b{margin-left:auto;font-size:25px;color:#7251da}\n#notice{position:fixed;bottom:calc(22px + env(safe-area-inset-bottom));left:50%;translate:-50%;padding:14px 18px;border-radius:20px;max-width:92%;width:max-content;background:#2a2049;color:white;z-index:20;text-align:center}\n.win{--halo:#a881ff;--mid:#6931cc;--edge:#231057;--dance:stamp;--light:#fff0a5;background:radial-gradient(ellipse at 50% 37%,var(--halo),var(--mid) 43%,var(--edge) 94%);color:white}\n.win.daily{--halo:#90fff1;--mid:#007b96;--edge:#043260;--dance:lift;--light:#bffff5}\n.win.weekly{--halo:#ffbd59;--mid:#a53375;--edge:#281253;--dance:spinIn;--light:#fff395}\n.stage{display:grid;justify-items:center;align-content:center;gap:clamp(12px,2.3vh,26px);text-align:center;min-height:100%;position:relative;overflow:hidden;isolation:isolate;padding:max(35px,env(safe-area-inset-top),var(--nativeTop,0px)) 16px max(35px,env(safe-area-inset-bottom))}\n.stage:before{content:'';position:absolute;inset:-28vmax;z-index:-2;background:repeating-conic-gradient(#fff2 0 8deg,transparent 8deg 22.5deg);animation:rays 42s linear infinite}\n.daily .stage:before{background:repeating-radial-gradient(circle,#ffffff28 0 3px,transparent 5px 64px);animation:pulse 3s ease-out infinite}\n.weekly .stage:before{background:repeating-conic-gradient(transparent 0 13deg,#ffda6240 14deg 17deg,transparent 20deg 30deg)}\n.stage h2{font-size:clamp(29px,7.8vw,49px);letter-spacing:-1px;margin:0;max-width:17em;line-height:1.13;color:white;text-shadow:0 4px #24143d55;-webkit-text-stroke:.6px}\n.stage .label{color:var(--light);letter-spacing:2px;font-size:14px}\n.stage p{color:white;font-size:clamp(15px,4vw,20px);margin:0;max-width:31em}\n.heroArt{position:relative;width:min(70vw,36vh,315px);animation:var(--dance) .85s cubic-bezier(.22,1.45,.42,1) both}\n.heroArt .bird{animation:float 2s infinite;filter:drop-shadow(0 11px 8px #27053c44)}\n.heroArt .emblem{position:absolute;bottom:-4%;left:29%;width:42%;filter:drop-shadow(0 5px 0 #40177740);animation:stamp .5s .42s both}\n.weekly .emblem{width:54%;left:23%;bottom:-7%}\n.crown{position:absolute;top:-8%;right:19%;width:30%;transform:rotate(14deg);filter:drop-shadow(0 4px #b16216)}\n.gain{display:flex;gap:12px;justify-content:center;width:min(100%,410px);animation:lift .55s .4s both}\n.gain b{display:flex;align-items:center;justify-content:center;gap:5px;flex:1;background:#fff;color:#5427ad;font-size:clamp(16px,4.6vw,23px);border-radius:20px;padding:14px 4px;box-shadow:0 5px #e4d4ff}\n.gain b+b{color:#853b00;background:#fff3c5;box-shadow:0 5px #f6b245}\n.gain svg{width:clamp(22px,7vw,35px)}\n.stage button{width:min(95%,390px);padding:16px;border-radius:20px;background:linear-gradient(#fff699,#ffc83a);color:#612701;box-shadow:0 6px #e48213;font-size:19px;margin-top:10px}\n.bits{position:absolute;inset:0;z-index:-1;pointer-events:none}\n.bits i{position:absolute;top:0;left:var(--x);background:var(--c);width:9px;height:16px;border-radius:3px;animation:fall var(--t) var(--delay) both}\n.daily .bits i{border-radius:100%;background:#b4ffff50;border:2px solid #cfffff99;width:19px;height:19px;animation-name:bubbles}\n.weekly .bits i{width:21px;height:21px;clip-path:polygon(50% 0,63% 36%,100% 50%,63% 63%,50% 100%,36% 63%,0 50%,36% 36%);animation-name:fire;top:42%;left:50%}\n@keyframes stamp{0%{transform:scale(2) rotate(-22deg);opacity:0}70%{transform:scale(.88) rotate(3deg)}}\n@keyframes lift{from{transform:translateY(65px) scale(.6);opacity:0}}\n@keyframes spinIn{from{transform:rotateY(-270deg) scale(.3);opacity:0}}\n@keyframes rays{to{transform:rotate(360deg)}}\n@keyframes pulse{from{scale:.8;opacity:.75}to{scale:1.15;opacity:0}}\n@keyframes fall{from{transform:translateY(-5vh)}to{transform:translate(6vw,110vh) rotate(650deg)}}\n@keyframes bubbles{from{transform:translateY(110vh)}to{transform:translate(-7vw,-6vh)}}\n@keyframes fire{from{transform:rotate(var(--a)) translateY(0) scale(.2)}to{transform:rotate(var(--a)) translateY(65vmax) scale(1.6);opacity:0}}\n@media(max-height:520px) and (orientation:landscape){.stage{grid-template-columns:35% 60%;gap:10px;padding:18px}.heroArt{grid-area:1/1/6/2;width:90%}.stage h2{font-size:26px}.stage button,.gain b{padding:9px}}\n@media(prefers-reduced-motion:reduce){*,*:before{animation:none!important}.bits{display:none}}\ndialog.screen:not(.win){text-align:left;color:#241d49;background:#fff;--theme:#7140d8;--tint:#efe9ff}\n.screen main{padding-inline:clamp(13px,4vw,32px);padding-bottom:calc(22px + max(env(safe-area-inset-bottom,0px),var(--bi-safe-bottom,0px)))}\n.screen .bar{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;align-items:center;position:sticky;top:0;z-index:9;padding:calc(10px + max(env(safe-area-inset-top,0px),var(--bi-safe-top,0px),var(--nativeTop,0px))) 0 13px;background:#fff}\n.bar .icon{position:static;width:44px;height:44px;box-shadow:0 2px #ece6fa;color:#5934b0}\n.bar h1{margin:0;font-size:clamp(21px,5.8vw,27px)}\n.bar small{font-size:clamp(11px,3.3vw,14px);text-align:right;line-height:1.2}\n.screen .tile{width:clamp(43px,13vw,56px);margin:0;border-radius:17px;animation:none}\n.screen .reward .tile{width:41px}\n.screen .row{padding:clamp(10px,1.8vh,16px) 2px;gap:11px}\n.screen .group h2{margin:0;font-size:clamp(16px,4.3vw,19px)}\n.screen .group small{font-size:12px}\n.screen .group{margin:4px 0}\n.screen .block{margin:8px auto 20px}\n.screen .banner{min-height:clamp(110px,15dvh,145px);padding:16px 5%}\n.screen .intro{max-width:59%;width:59%}\n.screen .intro b{font-size:clamp(18px,5vw,25px)}\n.screen .mascot{width:min(38%,15dvh,148px);bottom:auto;top:52%;transform:translateY(-50%);right:2%}\n.screen .envelope{width:39%;right:29%;bottom:1%}\n.screen .spark{right:37%;top:10%}.screen .s2{right:4%}\n.screen .go{color:var(--theme);background:var(--tint);padding:8px 12px;font-size:13px}\n.screen .tabs{padding:15px 0 10px}\n.screen .tabs button{min-height:44px;padding:10px}\n.screen .subtabs{display:flex;gap:6px;padding:5px;border-radius:17px;background:#f3f2fa;margin:3px 0 17px}\n.subtabs button{display:flex;align-items:center;justify-content:center;gap:6px;flex:1;font-size:clamp(12px,3.4vw,15px);line-height:1.25;min-height:44px;border-radius:13px;color:#514c70}\n.subtabs svg{width:23px;flex:none}\n.subtabs [aria-pressed=true]{background:#00796e;box-shadow:0 2px 5px #21245124;color:#fff}\n.subtabs [aria-pressed=true]:last-child{background:#6236bd}\nmain[data-period=\"1\"]{--theme:#00695f;--tint:#dcfaf0}\nmain[data-period=\"1\"] .banner{background:linear-gradient(110deg,#e1fff6,#a6f3eb);color:#074f55}\nmain[data-period=\"1\"] .intro p{color:#12645f}\nmain[data-period=\"1\"] .banner:after{background:#59ddc249}\nmain[data-period=\"1\"] .meter i{background:linear-gradient(90deg,#1ace9c,#008777)}\nmain[data-period=\"2\"] .banner{background:linear-gradient(115deg,#512295,#8948de);color:#fff}\nmain[data-period=\"2\"] .intro p{color:#fff4c6}\nmain[data-period=\"2\"] .banner:after{background:#d6b7ff42}\nmain[data-period=\"2\"] .meter i{background:linear-gradient(90deg,#ffd83a,#fd9315)}\n.screen .reward{margin-top:13px;padding:12px;gap:10px}\n.screen .reward em{flex:none}\n.screen .line strong{font-size:clamp(14px,4.1vw,18px)}\n.screen .body{font-size:clamp(12px,3.6vw,15px)}\n@media(max-width:360px){.screen .bar{gap:7px}.screen .row{gap:7px}.screen .go{padding:7px 8px}.subtabs svg{width:17px}.screen .reward{padding:9px;gap:5px;font-size:14px}.screen .reward em{font-size:12px}.screen .group small{font-size:11px}}\n@media(max-height:710px){.screen .banner{min-height:94px;padding:12px}.screen .tile{width:42px}.screen .row{padding-block:9px}.screen .tabs{padding:10px 0 7px}.screen .block{margin-bottom:12px}.screen .subtabs{margin-bottom:11px}}\n";
const wing='<path fill="#029aae" d="M-66 14C-100 44-148 6-160-21Q-168-42-148-34L-97-13Z"/><path fill="#16d4c5" d="M-63 21C-115 36-158-23-163-50Q-167-72-144-58Q-112-35-83-41Z"/><path fill="#5df2da" d="M-162-47Q-166-72-144-58Q-112-35-83-41L-91-27Q-134-32-162-47"/>'
function papi(mood=''){return `<svg class="bird ${mood}" viewBox="-185 -170 370 340" overflow="visible">
<defs><linearGradient id="body" x2="0" y2="1"><stop stop-color="#40e6cd"/><stop offset=".6" stop-color="#04c6be"/><stop offset="1" stop-color="#0096ab"/></linearGradient><linearGradient id="bill" x2="0" y2="1"><stop stop-color="#ffe458"/><stop offset="1" stop-color="#ff9822"/></linearGradient></defs>
<g class="fly"><g class="left">${wing}</g><g transform="scale(-1 1)"><g class="right">${wing}</g></g>
<g class="feet" fill="#ffad24" stroke="#e98420" stroke-width="4"><rect x="-59" y="94" width="43" height="36" rx="18" transform="rotate(-14 -40 110)"/><rect x="16" y="94" width="43" height="36" rx="18" transform="rotate(14 40 110)"/></g>
<path d="M-86 9Q-87-59 0-59T86 9L80 61C75 147-75 147-80 61Z" fill="url(#body)"/>
<ellipse cy="65" rx="57" ry="46" fill="#82f5d8"/><path fill="#ffa723" d="M-62 30Q0 87 62 30L60 43Q0 102-60 43Z"/><circle cy="72" r="23" fill="#ffb021" stroke="#ffe964" stroke-width="6"/><path fill="white" d="M-3 56L-13 75H-2L-6 89L14 67H3L8 56Z"/>
<g class="head"><g class="crest"><path d="M-20-82Q-78-154-22-124L-10-115Q-10-179 13-150Q25-141 12-115Q60-153 43-119L16-79Z" fill="#5126ba"/><path d="M-8-134Q2-170 13-145L7-114Z" fill="#b898ff"/></g>
<path fill="url(#body)" d="M-103 1C-103-75-54-101 0-101S103-75 103 1C103 88-103 88-103 1"/>
<path d="M-72-54Q-55-78-22-82" stroke="#87ffe3" fill="none" stroke-width="9" stroke-linecap="round"/>
<path fill="#66f2d7" d="M0-33C-86-102-126 46-33 46H33C126 46 86-102 0-33"/>
${[1,-1].map(s=>`<g transform="scale(${s} 1)"><ellipse cx="-70" cy="22" rx="13" ry="7" fill="#ff9698"/><path d="M-61-51Q-46-63-30-56" fill="none" stroke="#253054" stroke-width="8" stroke-linecap="round"/><g class="eye"><ellipse cx="-36" cy="-4" rx="32" ry="36" fill="white"/><ellipse cx="-30" cy="-2" rx="21" ry="26" fill="#192349"/><circle cx="-36" cy="-13" r="8" fill="white"/><circle cx="-23" cy="6" r="4" fill="#b5eaff"/></g></g>`).join('')}
<g class="mouth"><path d="M-25 20Q0 88 25 20Z" fill="#fc8126"/><path d="M-19 22Q0 74 19 22" fill="#591d49"/><path d="M-11 41Q0 30 11 41Q0 55-11 41" fill="#ff6975"/></g><path d="M-28 19C-28-3 28-3 28 19Q0 30-28 19" fill="url(#bill)"/><path stroke="#fff6a4" stroke-width="5" stroke-linecap="round" d="M-13 12L-7 10"/></g></g></svg>`}

const svg=s=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+s+'</svg>',line=d=>svg('<path d="'+d+'" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>')
const shapes={
medal:['#fff2ce','#ad5800','<path fill="#ff5962" d="M18 33 9 59l14-4 7 8 7-28 5 28 7-8 12 4-15-29Z"/><circle cx="32" cy="25" r="23" fill="#f39a00"/><circle cx="32" cy="23" r="22" fill="#ffcc29"/><circle cx="32" cy="23" r="16" stroke="#fff696" stroke-width="3" fill="#ffaa09"/><path fill="#fffbd4" d="m32 10 4 8 10 2-7 7 1 9-8-5-9 5 2-10-7-6 10-2Z"/>'],
task:['#e2f2ff','#1966b9','<rect x="10" y="7" width="44" height="54" rx="9" fill="#3788ec"/><rect x="15" y="13" width="34" height="42" rx="5" fill="white"/><rect x="21" y="3" width="22" height="13" rx="5" fill="#65cffc"/><path d="M22 27h19M22 35h12" stroke="#9dcaf6" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="46" r="15" fill="#0ecda4"/><path d="m39 46 5 5 9-10" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>'],
duel:['#f0e6ff','#7641cd','<path d="m6 3 12 3 35 41-7 7L8 16Z" fill="#ac80ff"/><path d="m58 3-12 3-36 41 8 7 39-38Z" fill="#7251da"/><path stroke="#33217f" d="m10 55 9-10m35 10-9-10" stroke-width="9" stroke-linecap="round"/><path d="m9 36 18 17m28-17L37 53" stroke="#ffba24" stroke-width="8" stroke-linecap="round"/>'],
energy:['#ffebdc','#b64a0b','<path d="M37 4 10 36h18l-5 24 31-36H36Z" fill="#ffbf24" stroke="#ff8423" stroke-linejoin="round" stroke-width="6"/><path d="M34 14 19 32h11" fill="#fff79e"/>'],
team:['#dbfaf4','#057b69','<circle cx="46" cy="20" r="11" fill="#7276eb"/><rect x="29" y="34" width="33" height="21" rx="10" fill="#7276eb"/><circle cx="23" cy="18" r="14" fill="#06bfa9"/><path fill="#0dd3af" d="M2 49q0-15 21-15t21 15q0 9-21 9T2 49"/>'],
cup:['#ffefd0','#ac5504','<path d="M19 14H6q0 21 15 21M45 14h13q0 21-15 21M32 40v13" stroke="#f48c16" stroke-width="6" fill="none"/><path d="M13 7h38q0 36-19 36T13 7" fill="#ffc22d"/><path fill="#fffbbb" d="m32 11 3 7 8 1-6 6 1 7-6-4-7 4 2-7-6-6 8-1Z"/><rect x="16" y="51" width="32" height="9" rx="4" fill="#ed8029"/>'],
mail:['#ffe0e6','#cb3759','<rect x="2" y="11" width="60" height="44" rx="9" fill="#ec446b"/><path d="M4 50 31 28l29 22q0 5-9 5H12q-8 0-8-5" fill="#ff7492"/><path d="M3 16 28 37q4 3 8 0l25-21q-1-6-10-6H13q-8 0-10 6" fill="#ff98aa"/><path d="m6 17 26 20 26-20" stroke="white" stroke-width="4" fill="none"/>']}
const tile=k=>'<span class="tile" style="--bg:'+shapes[k][0]+'">'+svg(shapes[k][2])+'</span>'
shapes.book=['#e6efff','#2668ca','<path d="M3 12Q16 6 32 16Q48 6 61 12V54Q49 49 32 59Q17 49 3 54Z" fill="#377bf7"/><path d="M7 7Q19 4 30 12V49Q19 41 7 45M57 7Q45 4 34 12V49Q45 41 57 45" fill="white"/><path stroke="#73abff" stroke-width="4" d="m12 18 13 3m-13 7 10 2m17-9 12-3m-12 13 9-3"/>']
shapes.chat=['#ffe8ef','#eb4875','<rect x="19" y="20" width="42" height="31" rx="13" fill="#a440de"/><path fill="#a440de" d="M42 49 56 60V44"/><path fill="#ff5985" d="M4 18Q4 5 17 5H36Q49 5 49 18V27Q49 39 36 39H22L8 50V36Q4 34 4 26Z"/><path d="M15 22h1m10 0h1m10 0h1" stroke="white" stroke-width="6" stroke-linecap="round"/>']
shapes.flag=['#f0e6ff','#723cd1','<ellipse cx="27" cy="55" rx="21" ry="6" fill="#c7a7ff"/><path d="M19 54V7" stroke="#653bba" stroke-width="6" stroke-linecap="round"/><path fill="#9661ff" d="M21 8Q34 1 43 9Q51 14 60 9V35Q51 42 41 35Q33 29 21 34Z"/><path fill="#fff381" d="m38 11 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>']
shapes.pad=['#dff9f8','#098975','<path fill="#08baa9" d="M3 40Q7 8 20 12Q32 16 44 12Q57 8 61 40Q65 65 43 45H21Q-1 65 3 40Z"/><path stroke="white" stroke-width="5" stroke-linecap="round" d="M13 29h13m-6-7v14"/><circle cx="42" cy="32" r="4" fill="#ffed79"/><circle cx="50" cy="24" r="4" fill="#ff79a8"/>']
const goals=[
[['book','Kelime tekrarı','Dünkü 3 kelimeyi hatırla',0,1],['flag','Yeni bir bölüm bitir','Kaldığın yerden devam et',1,1],['chat','Kısa bir diyalog çalış','Sıradaki diyalog',2,1]],
[['flag','1 bölüm tamamla','Parkur',7,1],['pad','1 oyun oyna','Oyunlar',3,1],['book','3 kelime tekrar et','Kelime tekrarı',8,3]],
[['flag','10 bölüm tamamla','Parkur',4,10],['pad','20 oyun oyna','Oyunlar',5,20],['task','5 gün çalış','Haftalık seri',6,5]]]
const rewards=['120 XP + 50 altın','70 XP + 30 altın','120 XP + 100 altın']
const completed=g=>goals[g].filter(([,,,i,m])=>done[i]>=m).length
const bar=p=>'<div class="meter"><i style="width:'+p+'%"></i></div>'
const back='<button class="icon" data-a="back" aria-label="Geri">'+line('M39 13 20 32l19 19')+'</button>'
function block(g){
 let n=completed(g)
 return '<section class="block"><div class="group"><h2>'+['Bugünkü planım','Günlük görevler','Haftalık görevler'][g]+'</h2><small>'+n+' / 3 tamamlandı</small></div>'+goals[g].map(([k,title,sub,i,m],j)=>{
 let ok=done[i]>=m
 return '<button class="row" data-a="step" data-g="'+g+'" data-j="'+j+'">'+tile(k)+'<span class="msg"><span class="line"><strong>'+title+'</strong></span>'+(g===2?bar(100*done[i]/m):'<span class="body">'+sub+'</span>')+'</span><span class="'+(ok?'check':'go')+'">'+(ok?line('M10 31 25 46 54 16'):g===2?done[i]+' / '+m:g?'Git':'Başla')+'</span></button>'
 }).join('')+'<button class="reward '+(n===3&&!claimed[g]?'ready':'')+'" data-a="reward" data-g="'+g+'">'+tile('medal')+'<span><small>'+['Plan ödülü','Günlük ödül','Haftalık ödül'][g]+'</small><b>'+rewards[g]+'</b></span><em>'+(claimed[g]?(waiting(g)?'Bekliyor':'Alındı ✓'):n===3?'Ödülü al':line('M16 27h32v28H16zM22 27V17a10 10 0 0 1 20 0v10M32 38v6'))+'</em></button></section>'
}
function draw(){
 const date=new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long',timeZone:'Europe/Istanbul'})
 const period=tab?subtab:0,n=completed(period)
 app.dataset.period=period
 const chooser='<nav class="subtabs" aria-label="Görev dönemi">'+['Günlük Görevler','Haftalık Görevler'].map((label,i)=>'<button data-a="period" data-g="'+(i+1)+'" aria-pressed="'+(period===i+1)+'">'+svg(shapes[i?'cup':'energy'][2])+label+'</button>').join('')+'</nav>'
 app.innerHTML='<header class="bar">'+back+'<h1>Ajandam</h1><small>'+date+'</small></header><section class="banner"><div class="intro"><b>'+(n===3?'Harika iş çıkardın!':tab?(period===1?'Bugünün hedefleri':'Haftanın hedefleri'):'Bugün '+(3-n)+' adım kaldı!')+'</b><p>'+(tab?n+' / 3 görev tamamlandı':n===3?'Üç adımı da tamamladın.':n+' / 3 adım tamamlandı')+'</p>'+bar(n*100/3)+'</div><i class="spark">✦</i><i class="spark s2">✦</i><div class="mascot">'+'<img src="papi-loading.webp" alt="">'+'<div class="envelope">'+svg(shapes[['book','medal','cup'][period]][2])+'</div></div></section><nav class="tabs">'+['Plan','Görevler'].map((label,i)=>'<button data-a="tab" data-g="'+i+'" aria-pressed="'+(tab===i)+'" class="'+(tab===i?'active':'')+'">'+label+'</button>').join('')+'</nav>'+(tab?chooser+block(period):block(0))+(tab?'':'<button class="library" data-a="library">'+tile('chat')+'<span>Hikâye ve Diyalog<small>Oku, dinle, keşfet · Enerji harcanmaz</small></span><b>›</b></button>')
}
let app,host,root,panel,win,account,tab=0,subtab=1,done=[],claimed=[],timer,busy=false
const periods=['plan','daily','weekly']
const waiting=g=>g>0&&window.dmRouteMissions?.pending?.(periods[g])
const agendaSheetStyle=`
.screen:not(.win){inset:auto 0 0;margin:0 auto;width:min(calc(100% - 14px),520px);height:auto;max-height:calc(100dvh - 36px);border-radius:28px 28px 0 0;background:#faf9fe;box-shadow:0 -8px 32px #2c175338;animation:none}
.screen:not(.win)::backdrop{background:#20144475;backdrop-filter:none}
.screen:not(.win) main{min-height:0;padding:6px 15px max(18px,env(safe-area-inset-bottom));display:flex;flex-direction:column}
.screen:not(.win) .bar{order:-3;min-height:48px;padding:5px 0;background:#faf9fe;justify-content:center}.screen:not(.win) .bar h1{margin:0 auto!important;font-size:20px;text-align:center;position:relative}.screen:not(.win) .bar small{display:none}.screen:not(.win) .bar .icon{position:absolute;right:0;border-radius:50%;background:#eee9fc;color:#6235b4}.screen:not(.win) .bar .icon svg{display:none}.screen:not(.win) .bar .icon:after{content:"×";font-size:26px}
.screen:not(.win) .tabs{order:-2;padding:4px;background:#efebf7;border-radius:13px;margin:0 0 12px;gap:3px}.screen:not(.win) .tabs button{border-radius:10px;background:transparent}.screen:not(.win) .tabs .active{background:#6635c8;color:white}
.screen:not(.win) .banner{order:-1;background:radial-gradient(ellipse at 90% 0,#9565f2,#5429b0 70%);min-height:140px;border-radius:20px;color:white;margin:0 0 10px}.screen:not(.win) .banner:before,.screen:not(.win) .banner:after{display:none}.screen:not(.win) .banner .intro,.screen:not(.win) .banner .intro p{color:white}.screen:not(.win) .banner .meter{background:#2e176c80}.screen:not(.win) .banner .meter i{background:#ffda55}.screen:not(.win) .banner .mascot{right:8px;width:34%;height:96%}.screen:not(.win) .banner .mascot img{width:100%;height:100%;object-fit:contain}.screen:not(.win) .banner .envelope{display:none}
.screen:not(.win) .row,.screen:not(.win) .reward{border:1px solid #e5dff1;border-radius:15px;background:white;box-shadow:0 2px #e8e4f3;margin:0 0 10px;padding:10px}.screen:not(.win) .block{background:none;border:0;box-shadow:none;padding:0;width:100%!important;max-width:100%!important}.screen:not(.win) .group{padding:4px 0}
.screen:not(.win){max-height:calc(100dvh - max(14px,env(safe-area-inset-top,0px),var(--nativeTop,0px)))}
.screen:not(.win) main{width:100%!important;max-width:none!important;margin:0!important;padding-inline:clamp(10px,3.3vw,15px)!important;align-items:stretch!important;box-sizing:border-box}
.screen:not(.win) .bar{display:flex!important;position:relative!important;min-height:48px}
.screen:not(.win) .tabs,.screen:not(.win) .banner,.screen:not(.win) .subtabs,.screen:not(.win) .block{width:100%!important;max-width:none!important;min-width:0!important;align-self:stretch!important;margin-inline:0!important}
.screen:not(.win) .block{margin-block:8px 0!important;display:flex!important;flex-direction:column!important;align-items:stretch!important}
.screen:not(.win) .block .row,.screen:not(.win) .block .reward,.screen:not(.win) .block .group{width:100%!important;min-width:0!important;max-width:none!important;margin-inline:0!important;box-sizing:border-box}
.screen:not(.win) .subtabs{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:4px}
.screen:not(.win) .subtabs button{min-width:0;padding:8px 3px;font-size:clamp(11px,3.5vw,15px);gap:4px}
.screen:not(.win) .subtabs svg{width:20px;flex:none}
.screen:not(.win) .row .msg{min-width:0;flex:1}.screen:not(.win) .row .line strong{font-size:clamp(14px,4.1vw,17px);overflow-wrap:normal}
.screen:not(.win) .group{gap:7px}.screen:not(.win) .group h2{font-size:clamp(15px,4.3vw,18px)}
.screen:not(.win) .group small{font-size:clamp(11px,3.4vw,13px);white-space:nowrap}
.screen:not(.win) .reward span{min-width:0;flex:1}.screen:not(.win) .reward b{font-size:clamp(14px,4.2vw,18px)}

`;
function setup(){
 if(host&&account!==identity())dispose()
 if(host)return
 account=identity()
 host=document.createElement('div');host.id='dmAgenda24'
 root=host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+css+agendaSheetStyle+'</style><dialog aria-label="Ajandam" class="screen"><main></main><div hidden role="status" id="notice"></div></dialog><dialog class="screen win" aria-labelledby="awardTitle"></dialog>'
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)
 if(window.Capacitor?.isNativePlatform?.()||window.webkit?.messageHandlers||ios||/; wv\)/.test(navigator.userAgent))host.style.setProperty('--nativeTop',ios?'54px':'34px')
 document.body.append(host)
 panel=root.querySelector('dialog');win=root.querySelector('.win');app=root.querySelector('main')
 root.addEventListener('click',handle)
 root.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()})
 win.addEventListener('close',e=>{if(!e.target.open)e.target.replaceChildren()})
}
function dispose(){clearTimeout(timer);win?.close();panel?.close();host?.remove();host=panel=win=root=app=null;busy=false}
function note(t){
 if(!panel?.open)return window.yoToast?.(t)
 const n=root.querySelector('#notice');n.textContent=t;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>n.hidden=true,2700)
}
function paint(){
 if(!panel?.open||account!==identity()||owner!==account||!summary)return
 const d=summary,a=d.missions?.daily,w=d.missions?.weekly
 const count=(x,m)=>Math.min(m,Math.max(0,Number(x)||0))
 done=[Number(!!(d.reviewDone||d.review?.total>0&&d.review?.due===0)),+!!d.routeDone,+!!d.dialogueDone,count(a?.game,1),count(w?.route,10),count(w?.game,20),count(w?.days,5),count(a?.route,1),count(a?.review,3)]
 claimed=[!!d.planClaimed,...periods.slice(1).map(p=>!!window.dmRouteMissions?.finished(p))]
 goals[0][0][2]=done[0]?'Bugünkü tekrarın tamamlandı':d.review?.due?count(d.review.due,3)+' kelimeyi hatırla':'Bugünkü tekrarın'
 goals[1][2][2]=done[8]+' / 3 kelime'
 const scroll=panel.scrollTop
 draw()
 if(tab&&(!a||!w))app.querySelectorAll('.block').forEach((b,i)=>{if(!(subtab===2?w:a))b.innerHTML='<button class="secondary" data-a="retry">Görevler yüklenemedi. Tekrar dene</button>'})
 panel.scrollTop=scroll
}
async function openAgenda(t=0){
 setup();tab=t;subtab=1
 const current=panel
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 app.dataset.period='0'
 app.innerHTML='<div class="bar">'+back+'<h1>Ajandam</h1></div><div class="empty" role="status">Ajandan hazırlanıyor…</div>'
 try{
 const d=await load(true)
 if(current!==panel||!current.open)return
 if(!d||account!==identity()){dispose();return}
 paint();panel.setAttribute('aria-label','Ajandam')
 }catch(e){if(current===panel)app.querySelector('.empty')?.replaceChildren(Object.assign(document.createElement('button'),{className:'secondary',textContent:'Ajanda yüklenemedi. Tekrar dene',onclick:()=>openAgenda(t)}))}
}
function celebrate(period,gold,xp){
 if(!student())return false
 setup()
 const g=periods.indexOf(period)
 if(window.dmJourney26 && g>=0){window.dmJourney26.tasks(g,gold,xp,()=>{panel?.close()});return true}
 const [label,title,sub,icon]=[
 ['GÜNLÜK PLAN','Planını tamamladın!','Tekrar, bölüm ve diyalog. Üçü de tamam!','task'],
 ['GÜNLÜK GÖREVLER','Günün yıldızı sensin!','Bir bölüm, bir oyun ve üç kelimeyi tamamladın.','medal'],
 ['HAFTALIK GÖREVLER','Haftanın şampiyonu!','5 gün çalıştın, 10 bölüm bitirdin ve 20 oyun oynadın.','cup']][g]
 const coin=svg('<circle cx="32" cy="32" r="29" fill="#ffb719" stroke="#eb8618" stroke-width="4"/><circle cx="32" cy="32" r="22" fill="none" stroke="#ffe578" stroke-width="4"/><path fill="#fff4b8" d="M32 13l6 12 13 2-10 9 3 14-12-7-12 7 3-14-10-9 13-2Z"/>')
 const crown=svg('<path fill="#ffcb30" stroke="#fff78e" stroke-width="3" d="M9 51 3 15l17 13L32 6l12 22 17-13-6 36Z"/><path fill="#f46" d="m32 25 7 9-7 9-7-9Z"/>')
 const bits=Array.from({length:44},(_,i)=>'<i style="--x:'+((i*37)%101)+'%;--c:'+['#ffdc54','#f39eff','#fff','#47ffe1'][i%4]+';--a:'+i*137+'deg;--t:'+(1.5+i%7*.21)+'s;--delay:'+i%13*.1+'s"></i>').join('')
 win.className='screen win '+period
 win.innerHTML='<section class="stage"><div aria-hidden="true" class="bits">'+bits+'</div><div class="label">'+label+'</div><div class="heroArt">'+papi()+'<div class="emblem">'+svg(shapes[icon][2])+'</div>'+(g===2?'<div class="crown">'+crown+'</div>':'')+'</div><h2 id="awardTitle">'+title+'</h2><p>'+sub+'</p><div class="gain"><b>'+svg(shapes.energy[2])+'+'+Number(xp)+' XP</b><b>'+coin+'+'+Number(gold)+' altın</b></div><button data-a="dismiss">'+(panel.open?'Ajandama dön':'Harika!')+'</button></section>'
 if(!win.open)win.showModal()
 win.scrollTop=0
 return true
}
async function handle(e){
 const b=e.target.closest('button[data-a]');if(!b)return
 const {a}=b.dataset,g=Number(b.dataset.g),j=Number(b.dataset.j)
 if(account!==identity()){dispose();return}
 if(a==='dismiss')return win.close()
 if(a==='back')return panel.close()
 if(a==='retry'||summary?.day&&summary.day!==today())return openAgenda(tab)
 if(a==='period'){subtab=g;panel.scrollTop=0;paint();return}
 if(a==='tab'){tab=g;subtab=1;panel.scrollTop=0;paint();return}
 if(a==='library'){panel.close();return dialogues()}
 if(a==='step'){
 const [,,sub,i,m]=goals[g][j]
 if(done[i]>=m)return note('Bu adımı tamamladın.')
 if(i===6)return note('Her çalışma günü bir kez sayılır. '+(5-done[i])+' gün kaldı.')
 const action=[repeat,route,()=>nextDialogue(),window.aktivitelerTamEkranAc,route,window.aktivitelerTamEkranAc,null,route,repeat][i]
 if(!action)return note('Bu etkinlik henüz hazır değil.')
 panel.close();try{await action.call(window)}catch{window.yoToast?.('Etkinlik açılamadı. Tekrar deneyebilirsin.')}return
 }
 if(a!=='reward'||busy)return
 if(claimed[g])return note(waiting(g)?'Ödül isteğin sıraya alındı.':'Bu ödülü zaten aldın.')
 if(completed(g)!==3)return note('Ödül için '+(3-completed(g))+' adım kaldı.')
 const current=panel
 busy=true;b.disabled=true;b.querySelector('em').textContent='Alınıyor…'
 try{
 if(!g)await claimPlan(b)
 else if(window.dmRouteMissions?.claimAgenda){b.dataset.period=periods[g];await window.dmRouteMissions.claimAgenda(b)}
 else note('Görevler güncelleniyor. Sayfayı yenile.')
 }finally{if(current===panel){busy=false;paint()}}
}
document.addEventListener('click',e=>{
 const target=e.target.closest?.('.rt-agenda > summary')
 if(!target||!student())return
 e.preventDefault();e.stopImmediatePropagation();target.parentElement.open=false;openAgenda()
},true)
document.addEventListener('dm:logout',dispose)
document.addEventListener('dm:login',()=>{if(host&&account!==identity())dispose()})
document.addEventListener('dm:companion-summary',paint)
document.addEventListener('dm:odul-kuyruk',()=>{if(!busy)paint()})
return {celebrate,note,openAgenda}

})();
let planClaiming=false;
async function claimPlan(button){
 if(planClaiming||!student())return;planClaiming=true;const at=identity();if(button)button.disabled=true;
 try{const r=await api('companionPlanClaim');if(at!==identity())return;applyCompanionReward(r.reward,at);if(summary)summary.planClaimed=true;
 if(r.reward?.claimed)agenda.celebrate('plan',50,120);
 else agenda.note('Bugünkü plan ödülünü zaten aldın.');
 await load(true);document.querySelectorAll('#lcPlanSheet .lc-plan').forEach(el=>{el.innerHTML=planMarkup();el.querySelector('.lc-plan-steps')?.removeAttribute('hidden');});}catch(e){if(at===identity())agenda.note(e.message);}finally{planClaiming=false;if(button?.isConnected)button.disabled=false;}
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
window.dmLearningCompanion={celebrateAgenda:agenda.celebrate,agendaNote:agenda.note,openPlan:()=>student()?agenda.openAgenda():openPlan(),planState,reviewDue,refresh:()=>load(true),report,dialogues,openStory,nextDialogue,nextStory:()=>nextDialogue('story'),openMissions:period=>window.dmOpenMissions?.(period),teacherSummary,mount,markRouteComplete:lessonDone};
schedule();
})();


