/* Parent transitions and home practice use explicit student/parent sessions. */
(()=>{
 'use strict';
 const API='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api';
 const normalize=value=>value.replace(/[\s\-–—]/g,'').toUpperCase();
 let closePanel=null;
 async function call(body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify(body)});
   const result=await response.json();
   if(!response.ok||result.ok===false)throw Error(result.mesaj||'Veli kodu hazırlanamadı.');
   return result;
  }finally{clearTimeout(timer);}
 }
 function open(profile,trigger){
  if(!profile||!trigger){location.assign('veli-paneli.html');return;}
  closePanel?.(false);
  const panel=document.createElement('dialog');
  panel.id='dmProfileParentCode';panel.setAttribute('aria-labelledby','dmParentCodeTitle');
  panel.innerHTML=`<header class="dm-parent-code-header">
   <h2 id="dmParentCodeTitle">Veli Giriş Kodu</h2>
   <button type="button" data-close-parent aria-label="Veli girişini kapat">×</button>
  </header>
  <div class="dm-parent-code-row">
   <output aria-label="Veli giriş kodu"></output>
   <button type="button" data-copy disabled>Kopyala</button>
  </div>
  <form data-parent-login>
   <label for="dmParentCodeInput">Giriş kodu</label>
   <div class="dm-parent-code-row">
    <input id="dmParentCodeInput" name="code" type="text" placeholder="Kodu yapıştır" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" disabled>
    <button type="submit" data-open-parent disabled>Veli Paneline Geç</button>
   </div>
  </form>
  <div class="dm-parent-code-footer">
   <p data-state role="status"></p>
   <button type="button" data-new-code>Kodu Yenile</button>
  </div>`;
  const status=panel.querySelector('[data-state]'),output=panel.querySelector('output'),copy=panel.querySelector('[data-copy]'),renew=panel.querySelector('[data-new-code]');
  const form=panel.querySelector('[data-parent-login]'),input=form.elements.code,submit=form.querySelector('[data-open-parent]');
  const closeButton=panel.querySelector('[data-close-parent]');
  const token=localStorage.getItem('ing_token')||'';
  let code='',opening=false;
  const current=()=>panel.open&&panel.isConnected&&localStorage.getItem('ing_token')===token;
  function dismiss(restoreFocus=true){
   closePanel=null;
   if(panel.open)panel.close?.();
   panel.remove();
   trigger.setAttribute('aria-expanded','false');
   if(restoreFocus&&trigger.isConnected)trigger.focus();
  }
  closePanel=dismiss;
  closeButton.onclick=()=>dismiss();
  panel.oncancel=event=>{event.preventDefault();dismiss();};
  panel.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();dismiss();}};
  panel.onclick=event=>{
   if(event.target!==panel)return;
   const bounds=panel.getBoundingClientRect();
   if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dismiss();
  };
  function sync(){submit.disabled=opening||!code||normalize(input.value)!==code;}
  async function load(shouldRenew=false){
   code='';output.textContent='';input.value='';copy.disabled=true;input.disabled=true;renew.disabled=true;sync();
   status.textContent='Veli kodu hazırlanıyor…';
   try{
    const data=await call({islem:'parentStudentAccessCode',t:token,renew:shouldRenew});
    if(!current())return;
    code=data.code;
    output.textContent=data.code.match(/.{4}/g).join('-');
    copy.disabled=false;input.disabled=false;
    renew.textContent='Kodu Yenile';
    status.textContent=shouldRenew?'Kod yenilendi. Eski kod artık geçersiz.':'Yenileyene kadar geçerli.';
   }catch(e){if(current()){renew.textContent='Tekrar Dene';status.textContent=e.name==='AbortError'?'Bağlantı zaman aşımına uğradı. Tekrar dene.':e.message;}}
   finally{if(current())renew.disabled=false;}
  }
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(output.textContent);if(current())status.textContent='Kod kopyalandı. Aşağıdaki alana yapıştırabilirsin.';}
   catch{if(current())status.textContent='Kopyalama bu cihazda kullanılamıyor. Kodu aşağıya yazabilirsin.';}
  };
  input.oninput=()=>{
   if(code&&normalize(input.value)===code)input.value=output.textContent;
   sync();
   status.textContent=normalize(input.value).length>=12&&submit.disabled?'Yukarıdaki kodu kontrol et.':'Yenileyene kadar geçerli.';
  };
  form.onsubmit=async event=>{
   event.preventDefault();
   if(submit.disabled||!current())return;
   opening=true;input.disabled=true;copy.disabled=true;renew.disabled=true;sync();
   status.textContent='Veli paneli açılıyor…';
   try{
    const result=await call({islem:'parentCodeLogin',code:normalize(input.value)});
    if(!current())return;
    localStorage.setItem('dm_parent_session_v1',result.token);
    location.assign('veli-paneli.html');
   }catch(e){
    if(current()){
     opening=false;input.disabled=false;copy.disabled=false;renew.disabled=false;sync();
     status.textContent=e.name==='AbortError'?'Bağlantı zaman aşımına uğradı. Tekrar dene.':e.message;
    }
   }
  };
  renew.onclick=()=>void load(Boolean(output.textContent));
  profile.append(panel);
  trigger.setAttribute('aria-expanded','true');
  if(typeof panel.showModal==='function')panel.showModal();
  else{panel.setAttribute('open','');panel.setAttribute('aria-modal','true');panel.dataset.modalFallback='true';}
  closeButton.focus();
  void load();
 }
 function mount(){
  if(window.dmTeacherPortalMode||!localStorage.getItem('ing_token'))return;
  const account=document.querySelector('#rtProfileBackdrop .au-account-entry');
  if(account){
   const hasPrimaryParent=!!document.querySelector('#rtProfileBackdrop [data-profile="parentSwitch"]');
   let strips=account.previousElementSibling;
   const ensureStrips=()=>{if(!strips?.classList.contains('dm-profile-role-strips')){strips=document.createElement('div');strips.className='dm-profile-role-strips';account.before(strips);}return strips;};
   const add=(key,label,handler,dismiss=true)=>{const host=ensureStrips();let b=host.querySelector('[data-role-strip="'+key+'"]');if(!b){b=document.createElement('button');b.type='button';b.dataset.roleStrip=key;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H4zM9 20h6M12 16v4M8 8h8M8 12h5"/></svg><span>'+label+'</span><b aria-hidden="true">›</b>';b.onclick=()=>{if(dismiss)document.querySelector('#rtProfileBackdrop .rt-close')?.click();handler(b);};host.append(b);}return b;};
   const parent=hasPrimaryParent?(strips?.querySelector?.('[data-role-strip="parent"]')?.remove(),null):add('parent','Veli Hesabına Geç',trigger=>{
    trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','dmProfileParentCode');
    open(account.closest('#rtProfileBackdrop'),trigger);
   },false);
   const primaryTeacher=document.querySelector('#rtProfileBackdrop [data-profile="teacherSwitch"]');
   const teacherAvailable=!!window.dmTeacherSwitch?.available?.();
   if(primaryTeacher){
    const legacyTeacher=typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher';
    const enabled=teacherAvailable||legacyTeacher;
    if(primaryTeacher.disabled===enabled){
     primaryTeacher.disabled=!enabled;
     if(enabled){
      primaryTeacher.removeAttribute('aria-disabled');
      primaryTeacher.removeAttribute('title');
     }else{
      primaryTeacher.setAttribute('aria-disabled','true');
      primaryTeacher.title='Öğretmen hesabı bağlı değil';
     }
    }
    strips?.querySelector?.('[data-role-strip="teacher"]')?.remove();
   }else if(teacherAvailable){
    const teacher=add('teacher','Öğretmen Hesabına Geç',()=>window.dmTeacherSwitch.open());
    if(parent&&teacher.nextElementSibling!==parent)strips.insertBefore(teacher,parent);
   }else strips?.querySelector?.('[data-role-strip="teacher"]')?.remove();
   if(strips?.classList.contains('dm-profile-role-strips')&&!strips.children.length)strips.remove();
  }
 }
 const style=document.createElement('style');style.textContent='.dm-profile-role-strips{display:grid;gap:7px;margin:9px 16px}.dm-profile-role-strips button{display:flex;align-items:center;gap:10px;min-height:45px;width:100%;padding:10px 14px;border:1px solid #abd4bf;border-radius:13px;background:linear-gradient(110deg,#f5fff5,#d9f1e5);color:#164f45;font:800 13px system-ui;text-align:left;box-shadow:0 3px 0 #bad4c740}.dm-profile-role-strips [data-role-strip=teacher]{background:linear-gradient(110deg,#fff9e8,#ffedbc);color:#664813;border-color:#e7cf8b}.dm-profile-role-strips span{flex:1}.dm-profile-role-strips svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.7}';document.head.append(style);
 let scheduled=false,frame=0,disposed=false;
 const schedule=()=>{if(scheduled||disposed)return;scheduled=true;frame=requestAnimationFrame(()=>{scheduled=false;if(!disposed)mount();});};
 const observer=new MutationObserver(schedule);
 function observe(){disposed=false;observer.observe(document.body,{childList:true,subtree:true});schedule();}
 function destroy(){disposed=true;observer.disconnect();cancelAnimationFrame(frame);scheduled=false;closePanel?.(false);}
 window.dmParentBridge={open,destroy};document.addEventListener('dm:teacher-switch-ready',schedule);document.addEventListener('dm:login',schedule);window.addEventListener('pagehide',destroy);window.addEventListener('pageshow',e=>{if(e.persisted)observe();});observe();
})();
