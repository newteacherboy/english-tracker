/* Papi first discovery. No member economy is awarded by the six-question demo. */
(()=>{'use strict';
 if(window.dmTeacherPortalMode)return;
 const ctx=window.dmDiscoveryContext;if(!ctx)return;
 const oauthProvider=new URLSearchParams(location.search).get('kesifKayit')==='apple'?'apple':'google';
 const A='discovery-assets/',DRAFT='dm_discovery_draft_v1',SUMMARY='dm_discovery_summary_v1';
 const $=id=>document.getElementById(id),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const questions=[
  {word:'apple',tr:'elma',title:'Papi neyi arıyor?',choices:['apple','book','ball','cat']},
  {word:'book',tr:'kitap',title:'Papi neyi arıyor?',choices:['dog','book','pencil','star']},
  {word:'ball',tr:'top',title:'Papi neyi arıyor?',choices:['cat','bag','ball','apple']},
  {word:'cat',tr:'kedi',title:'Papi neyi arıyor?',choices:['book','dog','apple','cat']},
  {word:'pencil',tr:'kalem',title:'Papi neyi arıyor?',choices:['pencil','ball','bag','book']},
  {word:'dog',tr:'köpek',title:'Papi neyi arıyor?',choices:['star','cat','dog','apple']}
 ];
 const filenames={apple:'elma',book:'kitap',ball:'top',cat:'kedi',pencil:'kalem',dog:'kopek',bag:'canta',star:'yildiz'};
 const image=(name,cls='fd-art',alt='Papi')=>`<img class="${cls}" src="${({'papi-merhaba':'papi-variants-v1/student.svg','papi-kutlama':'papi-variants-v1/reward.svg','papi-mektup':'papi-variants-v1/mail.svg','papi-kesif-karti':'papi-variants-v1/quest.svg'})[name]||A+name+'.webp'}" alt="${escape(alt)}" decoding="async">`;
 let root,screen='',step=0,busy=false,password='',googleReady=false,googleSession=null,registered=null,verified=false,placementHandled=false,question=0,selected='',correct=0,startedAt=0;
 let activeMs=0,lastTick=performance.now(),inviteDue=false,lastInvite=0,homeHidden=false,visited=new Set(),demoComplete=false;
 let draft={role:'student',purpose:'',ageBand:'',educationStage:'',goal:'daily',startChoice:'new',knownLevel:'A1',first:'',last:'',username:'',grade:'',branch:'',school:'',schoolCity:'',schoolDistrict:'',phone:'',email:'',method:'email',consent:false};
 const parse=(storage,key)=>{try{return JSON.parse(storage.getItem(key)||'null');}catch(_){return null;}};
 const saved=parse(ctx.session,DRAFT);if(saved&&Date.now()-saved.savedAt<3600000){draft={...draft,...saved.values,consent:false,progressMail:false};if(draft.startChoice==='some')draft.startChoice='new';if(draft.role==='parent')draft.role='student';}else ctx.session.removeItem(DRAFT);
 const inviteParams=new URLSearchParams(location.search);
 const inviteKey='dm_zk_teacher_invite';
 const incomingTeacher=(inviteParams.get('zirveOgretmen')==='1'||inviteParams.get('sinifaKatil')==='1')?(inviteParams.get('kod')||'').trim().toUpperCase():'';
 const validInvite=code=>/^[A-Z0-9]{1,10}$/.test(code);
 if(validInvite(incomingTeacher)&&!ctx.member){
  draft.role='student';
  ctx.session.setItem(inviteKey,JSON.stringify({code:incomingTeacher,at:Date.now(),general:inviteParams.get('sinifaKatil')==='1'}));
  save();
 }
 function signupInvite(){
  const pending=parse(ctx.session,inviteKey);
  if(ctx.member||draft.role==='teacher'||parentSignup||!pending||!validInvite(pending.code))return '';
  const age=Date.now()-pending.at;
  return age>=0&&age<86400000?pending.code:'';
 }
 function clearSignupInvite(){
  ctx.session.removeItem(inviteKey);
  const u=new URL(location.href);
  if(u.searchParams.has('sinifaKatil')||u.searchParams.has('zirveOgretmen')){
   for(const key of ['kod','sinifaKatil','zirveOgretmen'])u.searchParams.delete(key);
   history.replaceState(history.state,'',u.pathname+u.search+u.hash);
  }
 }
 const parentSignup=new URLSearchParams(location.search).get('veliCocuk')==='1'&&!!ctx.raw.getItem('dm_parent_session_v1')&&Date.now()-(parse(ctx.session,'dm_parent_child_signup')?.at||0)<3600000;
 if(parentSignup){const parentEmail=parse(ctx.session,'dm_parent_child_signup')?.email||'';if(draft.parentSignupOwner!==parentEmail)draft={...draft,parentSignupOwner:parentEmail,role:'student',purpose:'',ageBand:'',educationStage:'',grade:'',first:'',last:'',username:'',email:parentEmail,phone:'',consent:false};}
 let welcomeMood=0;
 const summary=parse(ctx.raw,SUMMARY);demoComplete=!!summary?.completed;
 function save(){ctx.session.setItem(DRAFT,JSON.stringify({savedAt:Date.now(),values:{...draft,consent:false,progressMail:false}}));}
 function setSummary(){const value={completed:true,total:6,correct,seconds:Math.max(1,Math.round((Date.now()-startedAt)/1000)),at:new Date().toISOString()};ctx.raw.setItem(SUMMARY,JSON.stringify(value));demoComplete=true;}
 function mount(){if(root)return;root=document.createElement('div');root.id='dmDiscovery';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Papi ile ilk keşif');document.body.append(root);
  document.addEventListener('dm:boot-ready',()=>{root.inert=false;if(!root.hidden)focusScreen();},{once:true});
  root.addEventListener('click',onClick);root.addEventListener('submit',e=>{e.preventDefault();if(screen==='register'&&step>0)void submit();});root.addEventListener('input',e=>{const k=e.target.dataset.field;if(k){draft[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;save();}});
  root.addEventListener('change',e=>{
   const key=e.target.dataset.field;
   if(!['educationStage','schoolCity','ageBand'].includes(key)||screen!=='register'||step===0)return;
   // Keep the native select and focused element mounted. Replacing/refocusing the
   // active select reopens the iOS picker and can jump the form scroll position.
   collect();
   if(key==='educationStage'){
    draft.grade='';
    const host=root.querySelector('[data-fd-grades]');if(host)host.innerHTML=gradeFields();
   }
   if(key==='schoolCity'&&e.target.tagName==='SELECT'){
    draft.schoolDistrict='';
    const district=root.querySelector('[data-field="schoolDistrict"]');
    if(district?.tagName==='SELECT')district.innerHTML=option('','Seçiniz','')+(window.dmTeacherSchoolLocations?.[draft.schoolCity]||[]).map(item=>option(escape(item),escape(item),'')).join('');
   }
   if(key==='ageBand'){
    draft.consent=false;draft.progressMail=false;
    const guardian=usesGuardianContact();
    const note=root.querySelector('[data-fd-guardian-note]');if(note)note.hidden=!guardian;
    const declaration=root.querySelector('[data-fd-guardian-declaration]');if(declaration)declaration.hidden=!guardian;
    const progress=root.querySelector('[data-fd-progress-text]');if(progress)progress.textContent=guardian?'Veli olarak çocuğumun gelişim özetleri ve Papi haberlerini':'Gelişim özetleri ve Papi haberlerini';
    for(const name of ['consent','progressMail']){const box=root.querySelector('[data-field="'+name+'"]');if(box)box.checked=false;}
   }
   save();
  });
  root.addEventListener('input',e=>{if(e.target?.dataset?.field!=='branch')return;const input=e.target,start=input.selectionStart,end=input.selectionEnd;input.value=input.value.toLocaleUpperCase('tr-TR');try{input.setSelectionRange(start,end);}catch(_){}});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy){if(screen==='home')welcome();else if(screen==='question'){welcome();}else if(screen==='register'&&step>0){step=adjacentRegistrationStep(-1);renderRegistration();}}if(e.key==='Tab'){const nodes=[...root.querySelectorAll('button:not(:disabled),a[href],input,select')].filter(n=>!n.hidden);if(!nodes.length)return;const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
 }
 let focusBefore=null;const inerted=new Map();
 function focusScreen(){const target=root.querySelector('h1')||root.querySelector('section');target.tabIndex=-1;target.focus({preventScroll:true});}
 function show(content,actions,progress=0,cls='',back=true){mount();if(parentSignup&&screen==='register')actions+=button('Veli Paneline Dön · Kaydı İptal Et','parent-cancel','link');if(root.hidden)focusBefore=document.activeElement;
  const bootSplash=$('dmBootSplash');
  for(const node of document.body.children)if(node!==root&&node!==bootSplash&&!['SCRIPT','LINK','STYLE'].includes(node.tagName)&&!inerted.has(node)){inerted.set(node,node.inert);node.inert=true;}
  if(bootSplash)root.inert=true;
  root.hidden=false;document.body.classList.add('dm-discovery-open');root.innerHTML=`<section class="fd-screen ${cls}"><header class="fd-top">${['welcome','teacher-code'].includes(screen)?'':"<button type=\"button\" class=\"fd-back\" data-action=\"back\" aria-label=\"Geri\">←</button>"}${progress?`<div class="fd-progress"><i style="width:${progress}%"></i></div>`:''}${screen==='question'?`<span class="fd-step">${question+1} / 6</span><button type="button" class="fd-skip-signup" data-action="register">Üye Ol</button>`:''}${['login-roles','register'].includes(screen)?'<span class="fd-top-brand">DijiMedu</span>':''}</header><form class="fd-content" novalidate>${content}<div class="fd-error" role="status" aria-live="polite"></div></form><footer class="fd-actions">${actions}</footer></section>`;
  if(!root.inert)focusScreen();
 }
 function hide(){if(!root)return;root.hidden=true;document.body.classList.remove('dm-discovery-open');for(const [node,value]of inerted){if(node.isConnected)node.inert=value;}inerted.clear();focusBefore?.isConnected&&focusBefore.focus?.({preventScroll:true});}
 const button=(text,action='next',kind='primary')=>`<button type="button" class="fd-${kind}" data-action="${action}">${text}</button>`;
 function error(message){const node=root.querySelector('.fd-error');if(node){node.textContent=message;node.scrollIntoView?.({block:'nearest'});}}
 function lock(value){busy=value;root.querySelectorAll('button').forEach(b=>b.disabled=value);}
 const roleIcons={
  school:'M2 9l10-5 10 5-10 5-10-5zm4 2v5c4 3 8 3 12 0v-5m4-2v5',
  parent:'M3 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2m4 0v-2a5 5 0 0 0-3-4.6M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zm3-3a3.5 3.5 0 0 1 0 7',
  independent:'M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  teacher:'M3 4h18v12H3zM12 16v5m-5 0 5-5 5 5'
 };
 function roleCard(label,action,key){
  return `<button type="button" class="fd-choice" data-action="${action}" data-role="${key}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${roleIcons[key]}"/></svg><strong>${label}</strong></button>`;
 }
 function welcome(){screen='welcome';const live=window.DMPapi?.html?.('merhaba');const markup=window.dmPapiSplash?.characterMarkup?.();const mascot=markup?'<button type="button" class="fd-welcome-papi" data-action="papi-react" aria-label="Papi’ye dokun, duygusunu değiştir">'+markup.replace('class="dm-papi-character-svg"','class="dm-papi-character-svg dmp m-merhaba"')+'<span class="fd-papi-speech" role="status">Merhaba!</span></button>':window.DMPapi?'<button type="button" class="fd-welcome-papi" data-action="papi-react" aria-label="Papi’ye dokun, duygusunu değiştir">'+live+'<span class="fd-papi-speech" role="status">Merhaba!</span></button>':image('papi-merhaba');show('<h1 class="fd-wordmark">DijiMedu</h1>'+mascot,button('Üye Ol','begin')+button('Hesabım Var','login-roles','secondary'),0,'fd-welcome',false);}
 function loginRoles(){
  screen='login-roles';
  show('<h1>Hesabım Var</h1>'+roleCard('Öğrenci Girişi','login','school')+roleCard('Veli Girişi','parent-login','parent')+roleCard('İngilizce Öğretmeni Girişi','teacher-login','teacher'),'',0,'fd-role-screen');
 }
 function parentEntry(){
  screen='parent-login';
  show('<iframe class="fd-parent-frame" title="Veli Girişi" src="veli-paneli.html?dijiEmbed=1"></iframe>','',0,'fd-parent-embedded');
 }
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||screen!=='parent-login')return;
  const frame=root?.querySelector('.fd-parent-frame');if(!frame||event.source!==frame.contentWindow)return;
  if(event.data==='dm-parent-auth-back')loginRoles();
  else if(event.data==='dm-parent-auth-ready')navigate('veli-paneli.html');
 });
 const navigate=url=>ctx.navigate?ctx.navigate(url):location.assign(url);
 function login(){
  hide();document.documentElement.classList.remove('dm-first-entry');
  if(ctx.guest){navigate('./?giris=1');return;}
  const panel=$('login-container');
  panel.style.display='block';document.body.classList.add('dm-discovery-login');
  let back=$('dmDiscoveryLoginBack');
  if(!back){
   back=document.createElement('button');back.id='dmDiscoveryLoginBack';back.type='button';back.className='fd-login-back';back.textContent='← Geri';
   back.onclick=()=>{panel.style.display='none';loginRoles();};
   panel.prepend(back);
  }
  ensureGoogleLogin();
 }
 function ensureGoogleLogin(){
  const panel=$('login-container'),form=$('loginForm');if(!panel||!form)return;
  let fallback=$('dmDiscoveryGoogleFallback');
  // Play Store ve App Store uygulamalarında Google girişi kapalı: yedek buton da gösterilmez.
  if(window.dmAndroidUygulama){fallback?.remove();return;}
  const original=panel.querySelector('#dmGoogleLoginArea .dm-google-login');
  if(original&&original.getClientRects().length&&!original.closest('[hidden]')){fallback?.remove();return;}
  if(fallback)return;
  fallback=document.createElement('button');
  fallback.id='dmDiscoveryGoogleFallback';fallback.type='button';
  fallback.className='fd-google fd-google-login-fallback';
  fallback.innerHTML='<img src="discovery-assets/google-g.svg" alt="" width="22" height="22"> Google ile Giriş Yap';
  fallback.style.cssText='display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:52px;margin-top:16px;border:1px solid #dadce0;border-radius:12px;background:#fff;color:#202124;font-weight:700;font-size:15px;cursor:pointer';
  fallback.onclick=async()=>{
    const configured=window.supabaseClient?.auth;
    if(!configured){fallback.textContent='Google bağlantısı şu an yüklenemedi. Sayfayı yenileyin.';return;}
    if(window.dmAndroidUygulama){fallback.textContent='Bu sürümde Google girişi kullanılamıyor.';return;}
    fallback.disabled=true;
    try{
      const callback=new URL(location.pathname,location.origin);
      callback.searchParams.set('kesifKayit','google');
      ctx.session.setItem('dm_discovery_google','1');
      const {error:oauthError}=await window.supabaseClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.href,queryParams:{prompt:'select_account'}}});
      if(oauthError)throw oauthError;
    }catch(e){
      ctx.session.removeItem('dm_discovery_google');
      fallback.disabled=false;
      fallback.textContent='Google girişi açılamadı. Tekrar dene.';
    }
  };
  form.after(fallback);
 }
 const navIcons=['M3 11 12 3l9 8v10h-6v-7H9v7H3z','M7 7h10c6 0 7 13 3 13l-4-4H8l-4 4C0 20 1 7 7 7m0 4v6m-3-3h6m7-2h1m1 3h1','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m-9 10h18M12 2c5 6 5 14 0 20C7 16 7 8 12 2','M12 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10M3 22v-3c0-7 18-7 18 0v3z'];
 function nav(){return '<nav class="fd-nav" aria-label="Uygulama sekmeleri">'+['Oyna','Oyunlar','Dünyam','Profil'].map((n,i)=>`<button type="button" data-action="tab" data-tab="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${navIcons[i]}"/></svg>${n}</button>`).join('')+'</nav>';}
 function showHome(){step=0;renderRegistration();}
 function openTab(){showHome();}
 function demoIntro(){screen='intro';show(image('papi-merhaba','fd-art fd-mini-papi')+'<span class="fd-mini-label">PAPİ İLE İLK KEŞİF</span><h1>Hadi başlamadan önce<br>minik bir test yapalım!</h1><p>6 kısa soruda Papi’yi dinle, doğru görseli bul.<br>Yanlış yapmak serbest; birlikte öğreneceğiz!</p>',button('Başla →','demo')+button('Doğrudan Üye Ol','register','secondary'),0,'fd-mini-intro');}
 function demoResult(){screen='mini-result';const title=correct>=4?'Harika bir başlangıç!':'İlk adımı attın, Papi yanında!';show(image('papi-kutlama','fd-art fd-mini-papi fd-mini-celebrate')+'<span class="fd-mini-label">İLK KEŞFİN TAMAMLANDI</span><h1>'+title+'</h1><div class="fd-mini-score"><strong>'+correct+'</strong><span>/ 6 doğru</span></div><p>'+ (correct>=4?'Bu enerjiyi kaybetme! Oyunlar, yeni kelimeler ve ödüller seni bekliyor.':'Her deneme yeni bir kelime demek. Papi ile küçük adımlar at, her gün biraz daha ilerle!')+'</p>',button('Haydi Üye Ol →','register')+button('Tekrar dene','begin','secondary'),100,'fd-mini-result');}
 function demo(){demoComplete=false;question=0;selected='';correct=0;startedAt=Date.now();renderQuestion();}
 function renderQuestion(){screen='question';const q=questions[question];show(`<h1>${q.title}</h1><button type="button" class="fd-audio" data-action="audio" aria-label="Kelimeyi dinle">🔊 Dinle</button><div class="fd-answers">${q.choices.map(w=>`<button type="button" class="fd-answer" data-action="answer" data-word="${w}">${image(filenames[w],'',w)}<span>${w}</span></button>`).join('')}</div>`,button('Kontrol et','check'),((question+1)/6)*100,'fd-question');root.querySelector('[data-action=check]').disabled=true;}
 function choose(word){if(selected)return;selected=word;const q=questions[question],good=word===q.word;if(good)correct++;feedbackSound(good);
  root.querySelectorAll('.fd-answer').forEach(b=>{b.disabled=true;if(b.dataset.word===q.word)b.classList.add('correct');else if(b.dataset.word===word)b.classList.add('wrong');});
  const actions=root.querySelector('.fd-actions');actions.innerHTML=`<div class="fd-feedback ${good?'':'wrong'}" role="status">${good?'✓ Buldun!':'Birlikte öğrenelim:'} ${q.word[0].toUpperCase()+q.word.slice(1)} = ${q.tr}</div>`+button('Devam et →','question-next');
 }
 function feedbackSound(good){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;const audio=new Audio();audio.resume();const gain=audio.createGain();gain.connect(audio.destination);gain.gain.setValueAtTime(.12,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.35);const tone=audio.createOscillator();tone.type=good?'sine':'triangle';tone.frequency.setValueAtTime(good?660:220,audio.currentTime);tone.frequency.setValueAtTime(good?880:150,audio.currentTime+.12);tone.connect(gain);tone.start();tone.stop(audio.currentTime+.35);tone.onended=()=>audio.close();}catch(_){}}
 function speak(){try{if(!window.speechSynthesis)throw Error();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(questions[question].word);u.lang='en-US';u.rate=.8;speechSynthesis.speak(u);}catch(_){error('Ses bu cihazda kullanılamıyor. Kelimeyi ekrandan okuyabilirsin.');}}
 function invite(expired=false){if(busy)return;lastInvite=Date.now();inviteDue=false;screen='invite';show(`<h1>${demoComplete?'İlk keşfin<br>tamamlandı!':'Keşfin güzel başladı!'}</h1>${demoComplete?'<p>★ 6 soruyu tamamladın</p>':''}${image('papi-kesif-karti')}<p><strong>Sana özel keşif kartını<br>hazırlayalım mı?</strong></p>${expired?'<p class="fd-note">Deneme süren tamamlandı. Yeni etkinlikler için hesabını oluşturabilirsin.</p>':''}`,button('Keşif kartımı oluştur →','register'),0,'fd-success',false);}
 const roles={school:'Öğrenciyim',teacher:'İngilizce Öğretmeniyim',independent:'Kendim için'};
 const asksAge=()=>draft.role!=='teacher';
 const usesGuardianContact=()=>asksAge()&&(draft.ageBand==='under13'||draft.ageBand==='teen');
 /* Seçimlerin sonucunu sunucudaki başlangıç kuralıyla (start-path.mjs) aynı dille anlatır. */
 function startSummary(){
  const school=draft.purpose==='school',stage=draft.educationStage,grade=Number(draft.grade)||0,classStart=school&&(['primary','middle'].includes(stage)&&grade>=1&&grade<=8||stage==='high'&&grade>=9&&grade<=10),whole=school&&(!classStart&&['high','university','graduate'].includes(stage));
  const classLine=classStart?' Okul parkurun '+grade+'. sınıftan başlar; 1–'+grade+'. sınıflar açık'+(grade<10?', '+(grade+1)+'. sınıf '+grade+'. sınıfın tüm durakları bitince açılır.':'.'):whole?' Okul parkurunun tamamı (1–8. sınıf) açık olur.':school&&!stage?' Okul parkurun, 3. adımda seçeceğin sınıftan başlar.':'';
  if(draft.startChoice==='test'&&draft.purpose==='independent')return 'Hesabın ve karakterin hazır olduktan sonra 24 soruluk başlangıç testini çözersin. Sonucunun doğruladığı seviyeler açılır.';
  if(draft.startChoice==='test')return 'Kayıttan sonra 24 soruluk başlangıç testini çözersin. Sonucuna kadar olan seviyeler açılır, nereden başlayacağını sen seçersin. Testi şimdilik geçersen '+(classStart?(grade>=9?'B1':grade>=5?'A2':'A1')+' seviyesinden':'A1’den')+' başlarsın; testi sonra Profil’den çözebilirsin.'+classLine;
  if(draft.startChoice==='known'){const k=draft.knownLevel||'A1';return upperTestNeeded()?'Önce hesabını ve karakterini oluşturursun. '+k+' seviyesine erişmek için ardından 24 soruluk seviye testini tamamlaman gerekir. Testten önce A1 açıktır.':k+' seviyesinden başlarsın; '+k+' ve altındaki konular açık olur. Üst seviye, '+k+' konularını bitirince veya başlangıç testiyle açılır.'+classLine;}
  const cefr=classStart?(grade>=9?'B1':grade>=5?'A2':'A1'):'A1';
  return (classStart?grade+'. sınıf için '+cefr+' konularından':'A1’den')+' başlarsın. Üst seviye, '+cefr+' konularını bitirince veya başlangıç testiyle açılır.'+classLine;
 }
 function upperTestNeeded(){return draft.role!=='teacher'&&draft.purpose==='independent'&&(draft.startChoice==='test'||draft.startChoice==='known'&&draft.knownLevel!=='A1');}
 function skipLine(){const grade=Number(draft.grade)||0,classStart=draft.purpose==='school'&&(['primary','middle'].includes(draft.educationStage)&&grade>=1&&grade<=8||draft.educationStage==='high'&&grade>=9&&grade<=10);return draft.startChoice==='known'?(draft.knownLevel||'A1')+' seviyesinden başlarsın':classStart?grade+'. sınıftan ve '+(grade>=9?'B1':grade>=5?'A2':'A1')+' konularından başlarsın':'A1’den başlarsın';}
 const pathNote=()=>`<p class="fd-note fd-path" role="status">🧭 ${escape(startSummary())}</p>`;
 const learnerProfile=()=>({placementPolicy:draft.role!=='teacher'&&draft.purpose==='independent'?'verified-upper':undefined,version:1,purpose:draft.role==='teacher'?'independent':draft.purpose,ageBand:asksAge()?draft.ageBand:'',educationStage:draft.purpose==='school'?draft.educationStage:'',goal:draft.goal,startChoice:draft.startChoice,knownLevel:draft.knownLevel});
 const option=(value,label,selected)=>`<option value="${value}" ${value===selected?'selected':''}>${label}</option>`;
 function gradeFields(){const grades={primary:[1,2,3,4],middle:[5,6,7,8],high:[9,10,11,12]}[draft.educationStage]||[];return grades.length?`<label class="fd-field">Sınıf<select data-field="grade" required>${option('','Seçiniz',draft.grade)}${grades.map(n=>option(String(n),n+'. sınıf',String(draft.grade))).join('')}</select></label>`:'';}
 function educationFields(){return `<label class="fd-field">Eğitim kademen<select data-field="educationStage" required>${option('','Seçiniz',draft.educationStage)}${[['primary','İlkokul'],['middle','Ortaokul'],['high','Lise'],['university','Üniversite'],['graduate','Mezun']].map(([v,l])=>option(v,l,draft.educationStage)).join('')}</select></label><div data-fd-grades>${gradeFields()}</div>`;}
 const field=(label,key,options={})=>`<label class="fd-field">${label}<input data-field="${key}" value="${escape(draft[key])}" ${options.type?`type="${options.type}"`:'type="text"'} ${options.required===false?'':'required'} maxlength="${options.max||120}" ${options.extra||''} ${options.placeholder?`placeholder="${escape(options.placeholder)}"`:''}></label>`;
 function discoveryCard(){return `<div class="fd-card"><strong>${escape(draft.username||'Keşif kartın')}</strong><small>${draft.role==='teacher'?'Öğretmen':draft.purpose==='independent'?'Kendi hızında İngilizce':draft.grade?escape(draft.grade)+'. sınıf'+(draft.branch?' / '+escape(draft.branch):''):draft.educationStage==='university'?'Üniversite':'Rotan birlikte hazırlanıyor'}</small></div>`;}
 function maskEmail(){const [name,domain]=draft.email.split('@');return escape(name?.slice(0,1)+'***@'+(domain||''));}
 function adjacentRegistrationStep(direction){
  const candidate=step+direction;
  return direction<0?0:1;
 }
 function schoolLocationFields(){
  const locations=window.dmTeacherSchoolLocations;
  if(!locations)return field('İl','schoolCity',{max:40})+field('İlçe','schoolDistrict',{max:60})+field('Okul Adı','school');
  const select=(label,key,items)=>`<label class="fd-field">${label}<select data-field="${key}" required>${option('','Seçiniz',draft[key])}${items.map(item=>option(escape(item),escape(item),escape(draft[key]))).join('')}</select></label>`;
  return select('İl','schoolCity',Object.keys(locations))+select('İlçe','schoolDistrict',locations[draft.schoolCity]||[])+field('Okul Adı','school',{placeholder:'Okul adını yazın'});
 }
 function formMascot(mood='merhaba'){return window.DMPapi?.html?'<div class="fd-form-papi" aria-hidden="true">'+window.DMPapi.html(mood)+'</div>':image('papi-merhaba','fd-form-papi');}
 function renderRegistration(){
  if(parentSignup&&!draft.email)draft.email=parse(ctx.session,'dm_parent_child_signup')?.email||'';
  screen='register';save();
  if(step===0){show(formMascot()+'<h1>DijiMedu’ya hoş geldin!</h1>'+Object.entries(roles).map(([key,label])=>roleCard(label,'role',key)).join(''),'',0,'fd-role-screen fd-compact');return;}
  const teacher=draft.role==='teacher',school=draft.purpose==='school'&&!teacher,guardian=usesGuardianContact();
  let body=formMascot()+'<h1>'+(teacher?'İngilizce Öğretmeni Kaydı':school?'Öğrenci hesabı':'Hesabını oluştur')+'</h1>';
  if(signupInvite())body+=`<p class="fd-note">Kaydolduğunda <b>${escape(signupInvite())}</b> kodlu öğretmene bağlanacaksın. <button type="button" data-action="remove-teacher-invite">Daveti kaldır</button></p>`;
  if(asksAge())body+=`<label class="fd-field">Yaş aralığı<select data-field="ageBand" required>${[['','Seçiniz'],['under13','13 yaş altı'],['teen','13–17 yaş'],['adult','18 yaş ve üzeri']].map(([v,l])=>option(v,l,draft.ageBand)).join('')}</select></label>`;
  if(asksAge())body+='<p class="fd-note" data-fd-guardian-note '+(guardian?'':'hidden')+' >Kayıt işlemini velin veya yasal temsilcinle birlikte tamamla. E-posta alanına onun e-posta adresini gir.</p>';
  if(teacher)body+='<p class="fd-note">Öğretmen panelimiz İngilizce öğretmenlerine özel olarak hazırlanmıştır. Farklı bir branştaysanız kişisel öğrenme hesabı oluşturabilirsiniz.</p><label class="fd-consent fd-teacher-primary-cta"><input type="checkbox" data-field="englishTeacher" required '+(draft.englishTeacher?'checked':'')+'><span>İngilizce Öğretmeniyim</span></label><button type="button" class="fd-link fd-other-branch" data-action="other-branch">Farklı bir branştayım (kişisel hesap aç)</button>';
  if(teacher)body+=field('İsim','first',{max:30,extra:'autocomplete="given-name"'})+field('Soyisim','last',{max:30,extra:'autocomplete="family-name"'});
  body+=field('Kullanıcı adı','username',{max:20,extra:'autocomplete="username" autocapitalize="off" spellcheck="false"'})+'<p class="fd-note">Gerçek adından farklı bir takma ad seç.</p>';
  if(school)body+=educationFields();
  if(teacher)body+=schoolLocationFields()+field('Telefon','phone',{type:'tel',max:20,extra:'autocomplete="tel" inputmode="tel"'});
  body+=field('E-posta adresi','email',{type:'email',placeholder:'ornek@eposta.com',extra:'autocomplete="email"'});
  if(googleSession)body+='<div class="fd-private">✓ Kimlik sağlayıcı oturumu doğrulandı.</div>';
  else body+='<label class="fd-field">Şifre<div class="fd-password"><input id="fdPassword" type="password" minlength="6" maxlength="64" autocomplete="new-password" required><button type="button" class="fd-eye" data-action="eye" aria-label="Şifreyi göster">◉</button></div></label>';
  body+='<label class="fd-consent"><input type="checkbox" data-field="consent" '+(draft.consent?'checked':'')+'><span><a href="gizlilik.html" target="_blank" rel="noopener">Gizlilik bildirimini</a> okudum, <a href="kullanim-kosullari.html" target="_blank" rel="noopener">kullanım koşullarını</a> kabul ediyorum.'+'<span data-fd-guardian-declaration '+(guardian?'':'hidden')+'> Çocuğun yasal temsilcisi olarak bu kayıt talebini iletiyorum.</span></span></label>';
  body+='<label class="fd-consent fd-consent-optional"><input type="checkbox" data-field="progressMail" '+(draft.progressMail?'checked':'')+'><span><span data-fd-progress-text>'+(guardian?'Veli olarak çocuğumun gelişim özetleri ve Papi haberlerini':'Gelişim özetleri ve Papi haberlerini')+'</span> e-postayla almak istiyorum. <small>İsteğe bağlıdır; istediğin zaman abonelikten çıkabilirsin.</small></span></label>';
  if(googleReady&&!googleSession&&!teacher)body+='<button type="button" class="fd-google" data-action="google"><img src="discovery-assets/google-g.svg" alt="">Google ile devam et</button>';
  show(body,button(teacher?'Kayda devam et':'Hesap oluştur','submit'),65,'fd-register fd-compact');
  if(!googleSession&&$('fdPassword'))$('fdPassword').value=password;
 }
 function collect(){root.querySelectorAll('[data-field]').forEach(el=>draft[el.dataset.field]=el.type==='checkbox'?el.checked:el.value.trim());save();}
 function validate(skipPassword=false){
  const invalid=[...root.querySelectorAll('input,select')].find(el=>!el.validity.valid&&!(skipPassword&&el.id==='fdPassword'));
  if(invalid){invalid.reportValidity();return false;}
  if(asksAge()&&!draft.ageBand){error('Yaş aralığını seç.');return false;}
  if(!/^[A-Za-zÇĞİÖŞÜçğıöşü0-9._-]{3,20}$/.test(draft.username)){error('Kullanıcı adı 3–20 karakter olmalı; boşluk kullanma.');return false;}
  if(draft.role==='teacher'){
   if(!draft.englishTeacher){error('İngilizce öğretmeni olduğunu onayla.');return false;}
   if(draft.first.length<2||draft.last.length<2||!draft.schoolCity||!draft.schoolDistrict||!draft.school){error('Ad, soyad, il, ilçe ve okul adını tamamla.');return false;}
   if(!/^(05\d{9}|5\d{9}|905\d{9})$/.test(draft.phone.replace(/\D/g,''))){error('Geçerli bir telefon numarası yaz.');return false;}
  }
  if(!draft.consent){error('Gizlilik bildirimini ve kullanım koşullarını okuyup onayla.');return false;}
  return true;
 }
 function next(){if(!busy&&screen==='register'&&step>0)void submit();}
 async function submit(){if(busy||screen!=='register'||step===0)return;collect();if(!validate())return;if(!googleSession)password=$('fdPassword').value;lock(true);try{
  const teacher=draft.role==='teacher',school=draft.purpose==='school'&&!teacher;
  const body={registrationVersion:2,ogrenciAdi:draft.username,adSoyad:teacher?(draft.first+' '+draft.last).trim():'',sinif:school&&['primary','middle','high'].includes(draft.educationStage)?draft.grade:'',sube:'',okul:teacher?draft.school:'',telefon:teacher?draft.phone:'',email:draft.email,ogretmenKodu:signupInvite(),learnerProfile:learnerProfile(),kvkkOnay:true,kvkkOnayTarihi:new Date().toISOString(),ilerlemeMailOnay:draft.progressMail===true};
  registered=await ctx.request({...body,requestTeacherAccess:teacher,...(teacher?{englishTeacher:draft.englishTeacher===true,okulIl:draft.schoolCity,okulIlce:draft.schoolDistrict}:{}),islem:googleSession?(oauthProvider==='apple'?'appleKayit':'googleKayit'):'kayitOl',...(googleSession?{}:{sifre:password})},googleSession?.access_token);if(!registered.token)throw Error(registered.message||registered.mesaj||'Kayıt oturumu alınamadı.');if(body.ogretmenKodu||teacher)clearSignupInvite();ctx.session.setItem('dm_discovery_new_session',JSON.stringify({token:registered.token,student:registered.ogrenci||draft.username,created:true,at:Date.now()}));password='';if(registered.teacherAccount&&/^\d{6}$/.test(registered.teacherCode||''))teacherCodeScreen();else verification();
 }catch(e){error(e.name==='AbortError'?'Bağlantı zaman aşımına uğradı. Tekrar denemeden önce giriş ekranından hesabını kontrol edebilirsin.':e.message);}finally{lock(false);}}
 function teacherCodeScreen(){
  window.dmTeacherSignupCodeHandled=true;
  screen='teacher-code';
  const code=registered.teacherCode;
  show('<h1>Öğretmen kodun hazır! 🎓</h1>'+image('papi-mektup')+
   '<p>Bu 6 haneli kodu güvenli bir yere kaydet. Öğretmen panelin hemen kullanıma hazır! E-posta adresini doğrulamayı unutma; panel içinde adım adım doğrulama rehberini de bulabilirsin.</p>'+
   '<div style="font-size:32px;font-weight:800;letter-spacing:7px;text-align:center;background:#e5f3ff;color:#174e88;padding:17px;border-radius:17px">'+escape(code)+'</div>'+
   '<p class="fd-note">Kodunu unutursan doğrulanmış e-posta adresinle yenileyebilirsin. Bu kod, öğrencilerin sınıfa katılma kodundan farklıdır.</p>',
   button('📋 Kodu Kopyala','teacher-code-copy','secondary')+button('Öğretmen Paneline Geç →','teacher-code-next'),100,'fd-teacher-code',false);
 }
 function verification(){screen='verification';show('<h1>Son bir adım!</h1>'+formMascot('mutlu')+'<h2>E-posta adresini doğrula</h2><p>Gönderdiğimiz bağlantıya dokun.</p><div class="fd-private">✉ '+maskEmail()+'</div><p class="fd-note">Hesabın oluşturuldu. Mevcut sistemde uygulamaya şimdi de devam edebilirsin.</p>'+(registered.mailQueued===false?'<p class="fd-note">Doğrulama e-postası henüz gönderilemedi; yeniden göndermeyi deneyebilirsin.</p>':''),button('📖 Görselli doğrulama rehberini aç','emailhelp','secondary')+button('Doğrulamayı kontrol et','verify')+button('Tekrar gönder','resend','secondary')+button('Şimdi uygulamaya devam et','success','link'),100,'',false);}
 async function checkVerification(){if(busy)return;lock(true);try{const data=await ctx.request({islem:'memberStatus',t:registered.token});if(data.emailVerified){verified=true;password='';success();}else error('Henüz doğrulanmadı. E-postadaki bağlantıya dokun; istersen uygulamaya şimdi devam edebilirsin.');}catch(e){error(e.message);}finally{lock(false);}}
 async function resend(){if(busy)return;lock(true);try{const r=await ctx.request({islem:'memberEmailResend',t:registered.token});error(r.mesaj);}catch(e){error(e.message);}finally{lock(false);}}
 function success(){screen='success';const teacher=draft.role==='teacher',school=draft.purpose==='school'&&!teacher&&['primary','middle'].includes(draft.educationStage),s=parse(ctx.raw,SUMMARY);show(`<h1>${teacher?'Kişisel hesabın hazır!':'Hoş geldin, '+escape(draft.first||draft.username)+'!'}</h1>`+image(teacher?'papi-mektup':'papi-kutlama')+discoveryCard()+`<p><strong>${teacher?'Kendi hesabınla parkurlara ve sıralamalara katılabilirsin.':s?.completed?'6 soruluk keşfin kaydedildi.':'Hesabın hazır!'}</strong></p><p>${teacher?'Öğretmen paneliyle sınıfında oyunlar ve etkinlikler açabilir, ödev verebilir ve öğrenci gelişimini takip edebilirsin. Öğretmen kodun kayıt sırasında oluşturuldu. E-postanı doğruladığında öğretmen erişimin otomatik açılır.':school?'Okul Yolum, kayıtlı sınıfından başlayacak.':'Öğrenme Yolum’da A1 seviyesinden başlayacaksın. Seviye testini istersen daha sonra Profil’den çözebilirsin.'}</p>${!teacher&&!verified?'<p class="fd-note">E-posta doğrulaman henüz bekliyor.</p>':''}`,teacher?button('Kişisel hesabıma gir →','enter'):school?button('Okul Yolum’a başla →','enter'):button('Öğrenme Yolum’a başla →','enter'),100,'fd-success',false);}
 function startSignupPlacement(){
  if(!registered?.token||!window.dmStartPlacement){error('Test henüz yüklenmedi. Biraz sonra tekrar dene veya doğrudan başla.');return;}
  root.inert=true;root.setAttribute('aria-hidden','true');
  const v=window.dmStartPlacement.open({registration:true,owner:registered.ogrenci||draft.username,profile:learnerProfile(),request:(islem,data)=>ctx.request({islem,t:registered.token,...data}),onDone:reason=>{root.inert=false;root.removeAttribute('aria-hidden');placementHandled=true;if(reason==='skip'||reason==='done')enter();else success();}});
  if(!v){root.inert=false;root.removeAttribute('aria-hidden');error('Test açılamadı. Tekrar deneyebilirsin.');}
 }
 async function enter(){if(busy||!registered?.token)return;lock(true);try{
  const s=parse(ctx.raw,SUMMARY);if(s?.completed)await ctx.request({islem:'ekVeriKaydet',t:registered.token,ogrenci:registered.ogrenci||draft.username,anahtar:'dmFirstDiscovery',deger:JSON.stringify(s)});
  if(registered.status==='success'||registered.kayitOlustu){const r=await ctx.request({islem:'ekVeriGetir',t:registered.token,ogrenci:registered.ogrenci||draft.username,anahtar:'yo'});let y={};try{y=typeof r?.deger==='string'?JSON.parse(r.deger||'{}'):r?.deger||{};}catch(_){}const expectedRoute=draft.role!=='teacher'&&draft.purpose==='school'&&(!['high','university','graduate'].includes(draft.educationStage)||draft.educationStage==='high'&&[9,10].includes(Number(draft.grade)))?'school':'independent';/* [18 Kas 2026] Okul derslerim için (ilk/ortaokul) → Okul Yolum; lise/üniversite ve Kendim için → Öğrenme Yolu (lise/üniversitede Okul Yolum tamamen açık) */if(y.dmLearningPurpose!==expectedRoute){const base=Number(y.guncelleme)||0;y.dmLearningPurpose=expectedRoute;y.guncelleme=Date.now();await ctx.request({islem:'ekVeriKaydet',t:registered.token,ogrenci:registered.ogrenci||draft.username,anahtar:'yo',_taban:base,deger:JSON.stringify(y)});}}
  if(upperTestNeeded())ctx.raw.setItem('dm_independent_upper_after_character',JSON.stringify({owner:registered.ogrenci||draft.username,choice:draft.startChoice,level:draft.knownLevel,at:Date.now()}));
  ctx.raw.removeItem('dm_start_placement_pending');
  ctx.raw.setItem('dm_discovery_return_tab','0');
  ctx.raw.setItem('ing_token',registered.token);ctx.raw.setItem('ing_oturumAcik','true');ctx.raw.setItem('ing_aktifOgrenci',registered.ogrenci||draft.username);ctx.raw.setItem('ing_toplamSaniye','0');if(googleSession)ctx.raw.setItem('ing_google_auth','true');
  ctx.session.removeItem(DRAFT);ctx.session.removeItem('dm_discovery_new_session');ctx.session.removeItem('dm_discovery_google');ctx.raw.removeItem(SUMMARY);password='';
  if(draft.role==='teacher'||registered.teacherAccount){
   try{
    const entered=await ctx.request({islem:'teacherPortalEnter',t:registered.token});
    if(entered?.ok&&entered.token){
     const participant=await ctx.request({islem:'teacherPortalParticipant',self:true,t:entered.token});
     if(participant?.token){
      const tpSession={teacherToken:entered.token,name:entered.name,participant,playAsSelf:true,route:'home'};
      ctx.session.setItem('dm_tp_session',JSON.stringify(tpSession));
      ctx.session.removeItem('dm_teacher_parkur_stay');
      try{window.dmTeacherDevice?.remember?.(tpSession);}catch{}
      if(window.dmSmartboardReturn?.resume('signup',true))return;
      if(ctx.navigate)ctx.navigate('./?ogretmen=1');else location.replace('./?ogretmen=1');
      return;
     }
    }
   }catch(err){console.warn('[Teacher direct signup redirect]',err?.message||err);}
  }
  if(window.dmSmartboardReturn?.resume('signup'))return;
  if(ctx.navigate)ctx.navigate('./?preview-complete=1');else location.replace(location.pathname);
 }catch(e){error('Hesabın hazır; keşif sonucunu aktarırken bağlantı kesildi. Tekrar deneyebilirsin.');}finally{lock(false);}}
 async function google(){if(busy||!googleReady)return;collect();if(!validate(true))return;save();lock(true);try{ctx.session.setItem('dm_discovery_google','1');const callback=new URL(location.pathname,location.origin);callback.searchParams.set('kesifKayit','google');const {error:e}=await window.supabaseClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback.href,queryParams:{prompt:'select_account'}}});if(e)throw e;}catch(e){ctx.session.removeItem('dm_discovery_google');error('Google ile giriş başlatılamadı. E-posta ile devam edebilirsin.');lock(false);}}
 async function receiveGoogle(force=false){if(!ctx.oauth&&!force)return;googleReady=true;step=draft.purpose?1:0;renderRegistration();lock(true);try{const {data,error:e}=await window.supabaseClient.auth.getSession();if(e||!data.session)throw Error('Google oturumu alınamadı. E-posta ile devam edebilirsin.');googleSession=data.session;const r=await ctx.request({islem:oauthProvider==='apple'?'appleGiris':'googleGiris'},googleSession.access_token);if(r.ok&&r.token){registered=r;verified=!!r.emailVerified;success();return;}if(r.baglantiGerekli){draft.method='google';step=draft.purpose?1:0;renderRegistration();return;}throw Error(r.mesaj||'Google bağlantısı tamamlanamadı.');}catch(e){googleSession=null;step=draft.purpose?1:0;renderRegistration();error(e.message);}finally{lock(false);history.replaceState(null,'',location.pathname);}}
 async function readiness(){if(window.dmAndroidUygulama||!window.supabaseClient?.auth)return;try{const r={hazir:true};/* [Kota] googleDurum her açılışta sorulmaz */googleReady=!!r.hazir&&await ctx.googleAvailable(typeof SUPABASE_ANON_KEY!=='undefined'?SUPABASE_ANON_KEY:'');}catch(_){googleReady=false;}}
 function onClick(e){const el=e.target.closest('[data-action]');if(!el||busy)return;const a=el.dataset.action;
  if(a==='remove-teacher-invite'){collect();clearSignupInvite();el.closest('p').remove();return;}
  if(a==='parent-cancel'){ctx.session.removeItem(DRAFT);ctx.session.removeItem('dm_parent_child_signup');password='';navigate('veli-paneli.html');return;}else if(a==='papi-react'){const moods=['sevinc','saskin','teselli','cosku','havali','merhaba'];const labels=['Birlikte öğrenelim!','Vay canına!','Yanındayım!','Harikasın!','Hazırım!','Merhaba!'];const i=welcomeMood++%moods.length;window.DMPapi?.react(el,moods[i],0);const bubble=el.querySelector('.fd-papi-speech');if(bubble)bubble.textContent=labels[i];return;}else if(a==='begin'){step=0;renderRegistration();}else if(a==='demo-intro')demoIntro();
  else if(a==='login-roles')loginRoles();else if(a==='login')login();else if(a==='parent-login')parentEntry();else if(a==='demo')demo();else if(a==='audio')speak();else if(a==='answer')choose(el.dataset.word);
  else if(a==='question-next'){selected='';question++;if(question===6){setSummary();demoResult();}else renderQuestion();}
  else if(a==='register'){step=0;renderRegistration();}else if(a==='role'||a==='other-branch'){
   const role=a==='other-branch'?'independent':el.dataset.role;
   draft.englishTeacher=false;
   draft.role=role==='teacher'?'teacher':'student';
   draft.purpose=role==='teacher'?'independent':role;
   draft.ageBand='';draft.educationStage='';draft.grade='';draft.branch='';draft.school='';draft.schoolCity='';draft.schoolDistrict='';draft.phone='';draft.first='';draft.last='';draft.consent=false;draft.progressMail=false;draft.startChoice='new';draft.knownLevel='A1';password='';
   step=1;
   renderRegistration();
  }
  else if(a==='next')next();else if(a==='submit')submit();else if(a==='edit'){step=Number(el.dataset.step);renderRegistration();}
  else if(a==='eye'){const input=$('fdPassword');input.type=input.type==='password'?'text':'password';el.setAttribute('aria-label',input.type==='password'?'Şifreyi göster':'Şifreyi gizle');}
  else if(a==='google')google();else if(a==='emailhelp')window.dmEmailGuide?.open('signup');else if(a==='verify')checkVerification();else if(a==='resend')resend();else if(a==='success'){password='';success();}else if(a==='enter'){placementHandled=true;enter();}else if(a==='placement')startSignupPlacement();
  else if(a==='teacher-login'){window.dmTeacherPortal?.openLogin();}
  else if(a==='teacher-code-copy'){if(!navigator.clipboard?.writeText)error('Kodu elle not alabilirsin.');else navigator.clipboard.writeText(registered?.teacherCode||'').then(()=>error('Kod kopyalandı. Güvenli bir yerde sakla.')).catch(()=>error('Kodu elle not alabilirsin.'));}
  else if(a==='teacher-code-next'){placementHandled=true;void enter();}
  else if(a==='teacher-done'){ctx.session.removeItem(DRAFT);login();}
  else if(a==='tab')openTab(Number(el.dataset.tab));else if(a==='explore')invite();
  else if(a==='back'){if(parentSignup&&screen==='register'&&step===0){ctx.session.removeItem(DRAFT);ctx.session.removeItem('dm_parent_child_signup');navigate('veli-paneli.html');return;}if(screen==='parent-login'){loginRoles();return;}if(screen==='register'){collect();if(step>0){if(!googleSession)password=$('fdPassword')?.value||password;step=adjacentRegistrationStep(-1);renderRegistration();}else if(demoComplete)demoResult();else welcome();}else if(screen==='question')demoIntro();else if(screen==='intro')welcome();else if(screen==='mini-result')demoIntro();else if(screen==='invite')welcome();else if(screen==='welcome')login();else if(screen==='verification')renderRegistration();else if(screen==='success')login();else welcome();}
 }
 function activityOpen(){if(['question','register','verification','success','parent-login'].includes(screen))return true;if(typeof OC!=='undefined'&&OC?.aktif)return true;
  return !![...document.querySelectorAll('#genelSonucOverlay.acik,#dmResultOverlay,.bz-oyun,.kp-oyun,.bs-perde,.hb-overlay,.gs-perde')].find(el=>el.getClientRects().length&&getComputedStyle(el).display!=='none');}
 function tick(){const now=performance.now();if(!document.hidden)activeMs+=Math.min(2000,now-lastTick);lastTick=now;if(!ctx.guest)return;if((inviteDue||(visited.size>=3&&activeMs>=120000))&&Date.now()-lastInvite>=120000&&!activityOpen()&&(!root||root.hidden||screen==='home'))invite();}
 function initialize(){if(window.dmGuestMode&&!ctx.guest)return;mount();if(!ctx.guest)document.body.classList.add('dm-discovery-login');readiness();window.dmFirstDiscovery={openRegistration:showHome,openDemo:demoIntro,openGoogleRegistration:()=>receiveGoogle(true),showHome,invite,questions,activityOpen,notifyActivityComplete:()=>{inviteDue=true;},expire:()=>{inviteDue=true;if(!activityOpen())invite(true);},screen:()=>screen,hasPendingAccount:()=>!!registered,openLogin:login};
  window.kayitOlAc=function(){step=0;renderRegistration();};
  if(!ctx.member&&!ctx.guest&&!location.search&&!location.hash&&ctx.raw.getItem('dm_parent_session_v1')){navigate('veli-paneli.html');return;}
  if(parentSignup){step=0;renderRegistration();return;}
  if(ctx.member){document.addEventListener('dm:login',()=>{const tab=ctx.raw.getItem('dm_discovery_return_tab');ctx.raw.removeItem('dm_discovery_return_tab');if(tab==='0'){setTimeout(()=>{if(!window.dmTeacherPortalMode&&document.getElementById('panel-alani')?.style.display==='block')window.dunyaAc?.();},300);}else if(tab){const fns=['dunyaAc','aktivitelerTamEkranAc','sanaOzelTamEkranAc','profilAc'];window[fns[Number(tab)]]?.();}},{once:true});return;}
  const pending=parse(ctx.session,'dm_discovery_new_session');const urlParams=new URLSearchParams(location.search);if(pending?.token&&Date.now()-pending.at<3600000&&!ctx.member){registered={token:pending.token,ogrenci:pending.student,status:pending.created?'success':undefined};success();}else if(!ctx.oauth&&inviteParams.get('sinifaKatil')==='1'&&signupInvite()){draft.role='student';draft.purpose='school';step=1;renderRegistration();}else if(urlParams.get('rol')==='ogretmen'&&!ctx.member){draft.role='teacher';draft.purpose='independent';step=1;renderRegistration();}else if(urlParams.get('rolSec')==='1'){showHome();}else if(urlParams.get('girisSecenekleri')==='1'){loginRoles();}else if(ctx.welcome){welcome();}else if(ctx.oauth){receiveGoogle();}else if(urlParams.get('giris')==='1'){login();}else if(urlParams.get('kayit')==='1'&&!ctx.member){step=0;renderRegistration();}

 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
})();
