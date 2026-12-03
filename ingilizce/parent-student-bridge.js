/* Parent transitions and home practice use explicit student/parent sessions. */
(()=>{
 'use strict';
 const API='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api';
 let activePanel=null;
 async function call(token,renew){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({islem:'parentStudentAccessCode',t:token,renew})});
   const result=await response.json();
   if(!response.ok||result.ok===false)throw Error(result.mesaj||'Veli kodu hazırlanamadı.');
   return result;
  }finally{clearTimeout(timer);}
 }
 function open(panel,trigger){
  if(!panel||!trigger){location.assign('veli-paneli.html');return;}
  const expanded=panel.hidden;
  panel.hidden=!expanded;trigger.setAttribute('aria-expanded',String(expanded));
  if(!expanded){panel.replaceChildren();activePanel=null;return;}
  activePanel=panel;
  panel.innerHTML='<strong>Veli Giriş Kodu</strong><p>Velin kendi cihazında Hesabım Var → Veli Girişi ekranına bu kodu yazabilir. Kodu yalnızca velinle paylaş.</p><div class="dm-parent-code-actions"><output aria-label="Veli giriş kodu"></output><button type="button" data-copy hidden>Kopyala</button><button type="button" data-new-code>Kodu Yenile</button></div><p data-state role="status"></p><a href="veli-paneli.html">Bu cihazda veli girişi</a>';
  const status=panel.querySelector('[data-state]'),output=panel.querySelector('output'),copy=panel.querySelector('[data-copy]'),renew=panel.querySelector('[data-new-code]');
  const current=()=>activePanel===panel&&panel.isConnected&&panel.contains(output);
  async function load(shouldRenew=false){
   const token=localStorage.getItem('ing_token')||'';
   output.textContent='';copy.hidden=true;renew.disabled=true;status.textContent='Veli kodu hazırlanıyor…';
   try{
    const data=await call(token,shouldRenew);
    if(!current()||localStorage.getItem('ing_token')!==token)return;
    output.textContent=data.code.match(/.{4}/g).join('-');
    copy.hidden=!navigator.clipboard?.writeText;
    renew.textContent='Kodu Yenile';
    status.textContent=shouldRenew?'Kod yenilendi. Eski kod artık geçersiz.':'Kod, sen yenileyene kadar geçerli.';
   }catch(e){if(current()){renew.textContent='Tekrar Dene';status.textContent=e.name==='AbortError'?'Bağlantı zaman aşımına uğradı. Tekrar dene.':e.message;}}
   finally{if(current())renew.disabled=false;}
  }
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(output.textContent);if(current())status.textContent='Kod kopyalandı.';}
   catch{if(current())status.textContent='Kod kopyalanamadı. Ekrandan okuyarak girebilirsin.';}
  };
  renew.onclick=()=>void load(Boolean(output.textContent));
  panel.scrollIntoView?.({block:'nearest'});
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
    let panel=strips.querySelector('.dm-profile-parent-code');
    if(!panel){
     panel=document.createElement('section');panel.className='dm-profile-parent-code';panel.id='dmProfileParentCode';panel.hidden=true;
     panel.setAttribute('aria-label','Veli giriş kodu');trigger.setAttribute('aria-controls',panel.id);strips.append(panel);
    }
    open(panel,trigger);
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
 function destroy(){disposed=true;observer.disconnect();cancelAnimationFrame(frame);scheduled=false;activePanel=null;}
 window.dmParentBridge={open,destroy};document.addEventListener('dm:teacher-switch-ready',schedule);document.addEventListener('dm:login',schedule);window.addEventListener('pagehide',destroy);window.addEventListener('pageshow',e=>{if(e.persisted)observe();});observe();
})();
