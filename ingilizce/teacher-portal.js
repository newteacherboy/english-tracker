(()=>{'use strict';
 const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api',mode=!!window.dmTeacherPortalMode,smartboardMode=!!window.dmSmartboardMode;
 function saveState(s){const raw=JSON.stringify(s);try{sessionStorage.setItem('dm_tp_session',raw);}catch(error){if(error.name!=='QuotaExceededError')throw error;for(const k of Object.keys(sessionStorage))if(k.startsWith('dm_tp_data:'))sessionStorage.removeItem(k);sessionStorage.setItem('dm_tp_session',raw);}if(mode)window.dmTeacherGrade7Games=smartboardMode||s.route==='games';if(!s?.smartboard){try{window.dmTeacherDevice?.remember(s);}catch(error){if(error.name!=='QuotaExceededError')throw error;}}}
 function rememberRoute(route){const s=state();if(s){s.route=route;saveState(s);}}
 const state=()=>{try{return JSON.parse(sessionStorage.getItem('dm_tp_session')||'null');}catch{return null;}};
 // Blog links carry only a validated book/unit pair; no teacher data or access tokens.
 const publicBoardPendingKey='dm_public_board_pending_v1';
 const validPublicBoard=value=>value&&['2','3','4','4m','5','5a','5b','6','6c','7','7c','7m','8','8c','8m','9','10','11','11y','12'].includes(value.book)&&Number.isInteger(value.unit)&&value.unit>0&&value.unit<100;
 const publicBoardParams=new URLSearchParams(location.search);
 const publicBoardTarget={book:publicBoardParams.get('board'),unit:Number(publicBoardParams.get('boardUnit')),at:Date.now()};
 if(validPublicBoard(publicBoardTarget)){try{sessionStorage.setItem(publicBoardPendingKey,JSON.stringify(publicBoardTarget));}catch{}}
 function consumePublicBoard(){try{const target=JSON.parse(sessionStorage.getItem(publicBoardPendingKey)||'null');sessionStorage.removeItem(publicBoardPendingKey);return validPublicBoard(target)&&Date.now()-Number(target.at)<1200000?target:null;}catch{return null;}}

 // Direct calls keep owner, participant and personal tokens explicit.
 const nativeFetch=window.fetch.bind(window);
 async function api(islem,data={},token){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
  try{const response=await nativeFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({islem,...data,t:token??(mode?state()?.teacherToken:sessionStorage.getItem('ing_ogr_token')||localStorage.getItem('ing_token')||'')})});if(response.status===429&&islem==='teacherPortalLogin')throw Error('Çok fazla giriş denemesi yaptınız. 15 dakika sonra tekrar deneyin.');const d=await response.json();if(!response.ok||d.ok===false||d.status==='error'||d.hata)throw Error(d.mesaj||d.message||'İşlem tamamlanamadı.');
   if(['ogretmenOgrenciOlustur','teacherPortalSyncStudents','teacherPortalRubric'].includes(islem)){
    document.dispatchEvent(new Event('dm:teacher-classroom-changed'));
   }
   return d;}
  catch(e){
   if(e.name==='AbortError')throw Error('Bağlantı gecikti. Tekrar dene.');
   if(e.name==='TypeError')throw Error('Sunucuya bağlanılamadı. Bağlantını kontrol edip tekrar dene.');
   throw e;
  }finally{clearTimeout(timeout);}
 }

 function sheet(title,html,onClose){document.querySelector('.tp-shade')?.remove();const shade=document.createElement('div');shade.className='tp-shade';shade.innerHTML='<section class="tp-card" role="dialog" aria-modal="true" tabindex="-1"><button class="tp-close" aria-label="Kapat">×</button><h1></h1><form>'+html+'<p class="tp-error" role="status" aria-live="polite"></p></form></section>';shade.querySelector('h1').textContent=title;const before=document.activeElement;const close=()=>{shade.remove();before?.focus?.();onClose?.();};shade.querySelector('.tp-close').onclick=close;shade.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const items=[...shade.querySelectorAll('input,select,button,a[href]')].filter(x=>!x.disabled&&x.type!=='hidden'&&!x.closest('[hidden]')),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});document.body.append(shade);shade.querySelector('input,select,button').focus();return {shade,close,form:shade.querySelector('form'),error:m=>shade.querySelector('.tp-error').textContent=m};}
 const codeField=(name,label)=>'<label>'+label+'<input name="'+name+'" type="password" inputmode="numeric" pattern="[0-9]{6}|[0-9]{8}" minlength="6" maxlength="8" autocomplete="off" required></label>';
 function submit(v,fn,validate){let pending=false;v.form.onsubmit=async e=>{e.preventDefault();if(pending||!v.form.reportValidity()||validate?.()===false)return;pending=true;const buttons=[...v.form.querySelectorAll('button:not(:disabled)')];buttons.forEach(b=>b.disabled=true);v.error('');try{await fn(new FormData(v.form));}catch(e){v.error(e.message);}finally{pending=false;buttons.forEach(b=>b.disabled=false);}};}
 function styleCodeSheet(view){
  view.shade.classList.add('tp-glass-login');
  view.shade.querySelector('h1').insertAdjacentHTML('beforebegin','<img class="tp-code-cap" src="teacher-dashboard-assets/cap.svg" alt="" width="48" height="48">');
 }
 function cancelBoardLogin(){if(window.dmSmartboardReturn?.entry){window.dmSmartboardReturn.clear();location.replace('./');}}
 function openLogin(){const v=sheet('İngilizce Öğretmeni Girişi','<p>E-postana gönderilen 6 veya 8 haneli öğretmen kodunu gir.</p>'+codeField('code','Öğretmen giriş kodun')+'<button class="tp-primary">Giriş Yap</button><button type="button" data-reset>Kodumu Unuttum</button><small>Onaylı öğretmen hesabınla giriş yapabilirsin. E-posta adresini panelden doğrulayabilirsin.</small>',cancelBoardLogin);styleCodeSheet(v);v.shade.querySelector('[data-reset]').onclick=resetRequest;let verifiedCode,verifiedLogin;submit(v,async f=>{const code=f.get('code');if(code!==verifiedCode){verifiedLogin=null;verifiedCode=code;}const r=verifiedLogin??=await api('teacherPortalLogin',{code},'');if(r.personal){if(window.dmSmartboardReturn?.entry)window.dmSmartboardReturn.clear();handoffPersonal(r);return;}const preview=await api('teacherPortalParticipant',{self:true},r.token);saveState({teacherToken:r.token,name:r.name,participant:preview,playAsSelf:true,route:'home'});if(window.dmSmartboardReturn?.resume('teacher',true))return;location.assign('./?ogretmen=1');});}
 function resetRequest(){const v=sheet('Öğretmen Kodumu Unuttum','<label>Kişisel kullanıcı adın<input name="username" required maxlength="40" autocomplete="username"></label><label>Kayıtlı e-posta adresin<input name="email" required type="email" autocomplete="email"></label><button class="tp-primary">Yenileme bağlantısı gönder</button><button type="button" data-back-login>← Öğretmen girişine dön</button>',cancelBoardLogin);styleCodeSheet(v);v.shade.querySelector('[data-back-login]').onclick=openLogin;submit(v,async f=>{const r=await api('teacherPortalResetRequest',Object.fromEntries(f),'');v.error(r.mesaj);});}
 async function resetPage(){const token=new URLSearchParams(location.hash.slice(1)).get('token');history.replaceState(null,'',location.pathname);const v=sheet('Yeni Öğretmen Giriş Kodu',codeField('code','Yeni 6 veya 8 haneli kod')+codeField('confirm','Yeni kodu tekrar yaz')+'<button class="tp-primary">Kodumu Yenile</button>');styleCodeSheet(v);v.shade.querySelector('.tp-close').onclick=()=>location.assign('./?ogretmenGiris=1');submit(v,async f=>{if(f.get('code')!==f.get('confirm'))throw Error('Kodlar eşleşmiyor.');const r=await api('teacherPortalReset',{resetToken:token,code:f.get('code')},'');v.form.replaceChildren();const message=document.createElement('p');message.textContent=r.mesaj;const link=document.createElement('a');link.href='./?ogretmenGiris=1';link.textContent='Öğretmen girişine dön';v.form.append(message,link);});}

 const adminEsc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const adminStatus=x=>({pending:'Bekliyor',approved:'Onaylı',rejected:'Reddedildi',revoked:'Kaldırıldı',legacy:'Eski hesap · İnceleme gerekli'}[x]||x||'Bekliyor');
 const adminStyle=String.raw`
 .tp-shade:has(.tp-admin-v1) .tp-card{width:min(96vw,680px);max-height:calc(100dvh - 90px);overflow:auto;background:#f8f6ff;border-radius:24px;padding:18px 16px 26px;color:#211943;box-sizing:border-box}
 .tp-shade:has(.tp-admin-v1) .tp-card>h1{font-size:24px;color:#23194d;margin:5px 44px 13px 0}
 .tp-admin-v1{font:inherit;color:#23194d}
 .tp-admin-v1 button{cursor:pointer;font:inherit}
 .tp-admin-v1 .ta-head{display:flex;gap:8px;align-items:stretch;margin:8px 0 12px}
 .tp-admin-v1 .ta-head button{flex:1;min-width:0;border:0;border-radius:14px;padding:12px 8px;background:linear-gradient(125deg,#8a49e7,#5a29bd);color:white;font-weight:900;text-align:left;font-size:13px;box-shadow:0 3px 0 #45228c}
 .tp-admin-v1 .ta-head small{display:block;font-size:10px;color:#eee5ff;margin-top:3px}
 .tp-admin-v1 .ta-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-bottom:12px}
 .tp-admin-v1 .ta-stats div{background:#fff;border:1px solid #e8ddfa;border-radius:14px;padding:12px 5px;text-align:center;box-shadow:0 2px 5px #3522640b}
 .tp-admin-v1 .ta-stats strong{display:block;font-size:22px;font-weight:900}
 .tp-admin-v1 .ta-stats small{display:block;font-size:11px;font-weight:800;color:#5b507f}
 .tp-admin-v1 .ta-search{display:flex;gap:7px;margin:11px 0}
 .tp-admin-v1 .ta-search[hidden]{display:none}
 .tp-admin-v1 ul.ta-list{list-style:none;padding:0}
 .tp-admin-v1 .ta-roster-filters{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
 .tp-admin-v1 .ta-roster-filters[hidden]{display:none}
 .tp-admin-v1 .ta-roster-filters label{flex:1 1 110px;min-width:0}
 .tp-admin-v1 .ta-roster-filters select{width:100%;font:inherit}
 .tp-admin-v1 .ta-search input{flex:1;min-width:0;border:1.5px solid #dac9fb;background:white;border-radius:13px;padding:12px;font-size:13px;color:#201942}
 .tp-admin-v1 .ta-search select{max-width:112px;border:1.5px solid #dac9fb;background:white;border-radius:13px;padding:7px;font-size:12px;color:#201942}
 .tp-admin-v1 .ta-row{display:flex;gap:10px;align-items:center;background:#fff;border:1px solid #e9e2f7;border-radius:16px;padding:11px;margin:8px 0;box-shadow:0 2px 0 #e7dff6}
 .tp-admin-v1 .ta-avatar{flex:none;width:40px;height:40px;display:grid;place-items:center;background:#eee5ff;border-radius:50%;font-size:20px}
 .tp-admin-v1 .ta-info{flex:1;min-width:0}
 .tp-admin-v1 .ta-info b{display:block;font-size:14px;color:#241a4d;overflow-wrap:anywhere}
 .tp-admin-v1 .ta-info small{display:block;font-size:11px;color:#6b6289;overflow-wrap:anywhere;line-height:1.5}
 .tp-admin-v1 .ta-pill{font-size:11px;font-weight:900;padding:6px 8px;border-radius:99px;background:#dcf9e7;color:#156d3b;white-space:nowrap}
 .tp-admin-v1 .ta-pill.off{background:#ffe5e5;color:#a62c31}
 .tp-admin-v1 .ta-action{flex:none;border:1px solid #ded2f7;background:#faf8ff;color:#42258b;border-radius:11px;padding:8px;font-weight:900}
 .tp-admin-v1 .ta-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;background:#eae3fb;border-radius:14px;padding:4px;margin:10px 0 14px}
 .tp-admin-v1 .ta-tabs button{border:0;border-radius:11px;background:transparent;color:#3d2a74;font-size:12px;font-weight:900;padding:12px 6px}
 .tp-admin-v1 .ta-tabs button[aria-selected=true]{background:#6b35d3;color:white}
 .tp-admin-v1 .ta-intro{background:#f0e9ff;border-radius:13px;padding:12px;color:#49357b;font-size:12px;line-height:1.5}
 .tp-admin-v1 .ta-title{font-size:16px;font-weight:900;margin:16px 0 8px}
 .tp-admin-v1 .ta-details{background:#fff;border:1px solid #e8dff7;border-radius:16px;padding:13px;margin:9px 0}
 .tp-admin-v1 .ta-details summary{cursor:pointer;font-weight:900;font-size:14px}
 .tp-admin-v1 .ta-details p{font-size:12px;color:#514769;overflow-wrap:anywhere;white-space:pre-line}
 .tp-admin-v1 .ta-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}
 .tp-admin-v1 .ta-actions button,.tp-admin-v1 .ta-create button{border:1px solid #dacaf5;background:white;color:#4a2992;border-radius:11px;padding:10px;font-size:12px;font-weight:900}
 .tp-admin-v1 .ta-actions .yes{background:#dcf9e7;color:#126c39;border-color:#d4f1df}
 .tp-admin-v1 .ta-actions .no{background:#ffe5e5;color:#a32b31;border-color:#ffdddd}
 .tp-admin-v1 .ta-create{display:grid;gap:9px;padding:13px;background:#fff;border-radius:16px;border:1px solid #e9dff7}
 .tp-admin-v1 .ta-create label{display:grid;gap:4px;font-size:12px;font-weight:800}
 .tp-admin-v1 .ta-create input{min-height:40px;border:1px solid #d9caee;border-radius:10px;padding:9px;background:white;color:#211943}
 .tp-admin-v1 .ta-create button{background:#6935d0;color:white}
 .tp-admin-v1 .ta-empty{padding:25px 10px;text-align:center;color:#776e9a;font-weight:800}
 @media(max-width:380px){.tp-admin-v1 .ta-head button{font-size:11px}.tp-admin-v1 .ta-row{gap:6px;padding:8px}.tp-admin-v1 .ta-avatar{width:34px;height:34px}.tp-admin-v1 .ta-pill{font-size:10px}}
`;
 function ensureAdminStyle(){if(document.getElementById('tp-admin-v1-css'))return;const el=document.createElement('style');el.id='tp-admin-v1-css';el.textContent=adminStyle;document.head.append(el);}
 async function management(initialTab='requests'){
  ensureAdminStyle();
  const v=sheet('👥 Erişim Başvuruları ve Özel Panel Kodları','<p>Başvurular yükleniyor…</p>');
  let rows=[],tab=initialTab,search='',filter='all',branchFilter='all',busy=false;
  // render() replaces form contents. Keep a live status node so action handlers never throw before the API call.
  const status=document.createElement('p');status.className='tp-error';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const notify=message=>{status.textContent=message||'';if(!status.isConnected)v.form.append(status);};
  const getRows=()=>rows.filter(r=>{const s=r.students||{};const term=(s.full_name+' '+s.username+' '+s.email+' '+s.school).toLocaleLowerCase('tr-TR');return (!search||term.includes(search))&&(filter==='all'||r.state===filter)&&(branchFilter==='all'||(branchFilter==='review'?r.branch_review_required:r.branch_status===branchFilter));});
  async function reload(){try{const result=await api('teacherPortalList');rows=result.items||[];render();}catch(e){notify(e.message);}}
  async function decide(row,decision){
   if(busy)return;
   if(decision==='revoked'&&!confirm('Öğretmenin panel erişimi kaldırılacak. Devam edilsin mi?'))return;
   busy=true;notify('');
   try{const result=await api('teacherPortalDecide',{id:row.id,decision});if(result.issuedCode){alert('Yeni özel giriş kodu: '+result.issuedCode+'\nBu kod yalnızca şimdi gösterilir. E-posta kuyruğuna alındı.');}await reload();}
   catch(e){notify(e.message);}finally{busy=false;}
  }
  async function issue(row){
   if(busy)return;
   if((row.codeReady||row.code_sent_at)&&!confirm('Yeni kod eski kodu ve açık öğretmen oturumlarını geçersiz kılar. Devam edilsin mi?'))return;
   busy=true;notify('');
   try{const result=await api('teacherPortalIssueCode',{id:row.id});alert('Yeni özel giriş kodu: '+result.issuedCode+'\nE-posta kuyruğuna alındı. Bu kod yalnızca şimdi gösterilir.');await reload();}
   catch(e){notify(e.message);}finally{busy=false;}
  }
  function render(){
   const pending=rows.filter(r=>r.state==='pending').length;
   const head='<div class="ta-tabs"><button type="button" data-tab="requests" aria-selected="'+(tab==='requests')+'">📋 Başvurular ('+pending+')</button><button type="button" data-tab="codes" aria-selected="'+(tab==='codes')+'">🔑 Panel Kodları</button></div>';
   const intro='<p class="ta-intro">ℹ️ Öğretmenlerin kayıt, erişim ve özel giriş kodu işlemlerini buradan yönetebilirsin. Onaylanan öğretmenlere bildirim e-postası gönderilir.</p>';
   const form='<details class="ta-details"><summary>＋ Yeni öğretmen hesabı ve başvuru oluştur</summary><div class="ta-create"><label>Kullanıcı adı<input name="username" maxlength="20" autocomplete="off"></label><label>Ad soyad<input name="fullName" maxlength="80"></label><label>E-posta<input name="email" type="email" autocomplete="off"></label><label>Başlangıç şifresi<input name="password" type="password" minlength="6" maxlength="64"></label><button type="button" data-create>Hesap ve başvuru oluştur</button><p role="status"></p><small>Öğretmen e-posta doğrulamasını tamamladıktan sonra özel panel erişimi kullanabilir.</small></div></details>';
   const list=getRows().filter(r=>tab==='codes'?r.state==='approved':true);
   v.form.innerHTML='<div class="tp-admin-v1">'+head+intro+'<div class="ta-search"><input type="search" data-search placeholder="Öğretmen ara (ad, e-posta, okul...)" aria-label="Öğretmen ara"><select data-filter aria-label="Durum filtresi"><option value="all">Tümü</option><option value="pending">Bekleyen</option><option value="approved">Onaylı</option><option value="rejected">Reddedilen</option><option value="revoked">Kaldırılan</option></select></div>'+form+'<h2 class="ta-title">'+(tab==='requests'?'Öğretmen Başvuruları':'Onaylı Öğretmen Kodları')+' · '+list.length+'</h2><div class="ta-list"></div></div>';
   v.form.append(status);
   const bf=document.createElement('select');bf.setAttribute('aria-label','Branş filtresi');
   for(const [value,label] of [['all','Tüm öğretmenler'],['pending','Branş onayı bekleyenler'],['english','İngilizce öğretmeni olduğunu beyan edenler'],['other','Farklı branşta olduğunu beyan edenler'],['review','Yönetici incelemesi gerekenler']]){const o=document.createElement('option');o.value=value;o.textContent=label;bf.append(o);}
   bf.value=branchFilter;v.form.querySelector('.ta-search').after(bf);bf.onchange=()=>{branchFilter=bf.value;fillList();};
   v.form.querySelector('[data-search]').value=search;v.form.querySelector('[data-filter]').value=filter;
   v.form.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{tab=btn.dataset.tab;render();});
   v.form.querySelector('[data-search]').oninput=e=>{search=e.target.value.toLocaleLowerCase('tr-TR').trim();fillList();};
   v.form.querySelector('[data-filter]').onchange=e=>{filter=e.target.value;fillList();};
   v.form.querySelector('[data-create]').onclick=async()=>{
    const area=v.form.querySelector('.ta-create'),btn=area.querySelector('[data-create]');
    const values=Object.fromEntries([...area.querySelectorAll('input')].map(el=>[el.name,el.value.trim()]));
    if(!values.username||!values.fullName||!values.email||!values.password){area.querySelector('[role="status"]').textContent='Tüm alanları doldur.';return;}
    btn.disabled=true;try{const result=await api('teacherPortalAdminCreate',values);notify(result.mesaj+' Öğretmen e-postasını doğrulamalıdır.');await reload();}catch(e){notify(e.message);}finally{btn.disabled=false;}
   };
   function fillList(){
    const list=getRows().filter(r=>tab==='codes'?r.state==='approved':true);
    const holder=v.form.querySelector('.ta-list');if(!holder)return;holder.replaceChildren();
    if(!list.length){const empty=document.createElement('p');empty.className='ta-empty';empty.textContent='Bu filtrede öğretmen bulunamadı.';holder.append(empty);return;}
    for(const row of list){
     const s=row.students||{},article=document.createElement('details');article.className='ta-details';
     const summary=document.createElement('summary');summary.textContent=(s.full_name||s.username||'Öğretmen')+' · '+adminStatus(row.state);
     const details=document.createElement('p');details.textContent=[s.username,s.email,'E-posta: '+(s.email_verified_at?'Doğrulandı':'Bekliyor'),'Okul: '+(s.school||'Eklenmemiş'),'Telefon: '+(s.phone||'Eklenmemiş'),'Öğretmen kodu: '+(row.codeReady?'Oluşturuldu':'Bekliyor'),'Branş: '+({pending:'Bekliyor',english:'İngilizce',other:'Farklı branş'}[row.branch_status]||'Bekliyor'),'Beyan tarihi: '+(row.branch_declared_at?new Date(row.branch_declared_at).toLocaleString('tr-TR'):'—'),'Yönetici incelemesi: '+(row.branch_review_required?'Gerekli':'Gerekli değil')].join('\n');
     const actions=document.createElement('div');actions.className='ta-actions';
     if(row.legacyOnly){details.textContent+='\nBağlı kişisel hesap kaydı bulunamadı. Kimlik eşleştirmesi yönetici incelemesi gerektirir; otomatik hesap oluşturulmaz.';article.append(summary,details);holder.append(article);continue;}
     for(const [decision,label,cls] of [['approved','✓ Onayla','yes'],['rejected','✕ Reddet','no'],['revoked','Erişimi Kaldır','']]){
      if(row.state===decision)continue;const button=document.createElement('button');button.type='button';button.className=cls;button.textContent=label;button.onclick=()=>decide(row,decision);actions.append(button);
     }
     if(row.state==='approved'){const button=document.createElement('button');button.type='button';button.textContent=row.codeReady||row.code_sent_at?'🔑 Yeni kod oluştur ve e-postala':'🔑 Kod oluştur ve e-postala';button.disabled=!s.email_verified_at;button.onclick=()=>issue(row);actions.append(button);}
     const branchEdit=document.createElement('select');branchEdit.setAttribute('aria-label','Yeni branş beyanı');
     for(const [value,label] of [['pending','Branş onayı bekliyor'],['english','İngilizce öğretmeni'],['other','Farklı branş']]){const option=document.createElement('option');option.value=value;option.textContent=label;branchEdit.append(option);}
     branchEdit.value=row.branch_status||'pending';
     const edit=document.createElement('button');edit.type='button';edit.textContent='Branş beyanını düzelt';edit.onclick=async()=>{
      if(busy)return;const choice=branchEdit.value;
      if(!['english','other','pending'].includes(choice)||choice===row.branch_status||!confirm('Branş beyanı değiştirilsin mi? Kişisel hesap korunacak.'))return;
      busy=true;try{await api('teacherPortalBranchCorrect',{id:row.id,choice});await reload();}catch(e){notify(e.message);}finally{busy=false;}
     };actions.append(branchEdit,edit);
     article.append(summary,details,actions);holder.append(article);
    }
   }
   fillList();
  }
  await reload();
 }
 function openTeacherConnections(){
  const session=state()?.teacherToken;
  if(!session||!window.dmTeacherVerifiedAdmin||window.dmTeacherVerifiedAdminToken!==session)return;
  ensureAdminStyle();
  const v=sheet('Öğretmen–Öğrenci Bağlantıları','<div class="tp-admin-v1"><div data-teacher-search class="ta-search"><input name="teacherSearch" type="search" placeholder="Öğretmen adı veya kullanıcı adı" aria-label="Öğretmen adı veya kullanıcı adı" maxlength="80"><button type="submit">Ara</button></div><div class="ta-roster-filters"><label>İl<select name="city"><option value="">Tüm iller</option></select></label><label>İlçe<select name="district" disabled><option value="">Tüm ilçeler</option></select></label><label>Sıralama<select name="sort"><option value="azalan">En çok öğrenci</option><option value="artan">En az öğrenci</option></select></label></div><button type="button" data-back hidden>Öğretmenlere dön</button><h2 class="ta-title" data-heading>Öğretmenler</h2><p role="status" data-count></p><ul class="ta-list" data-rows></ul><div class="ta-actions"><button type="button" data-prev>Önceki</button><button type="button" data-next>Sonraki</button></div></div>');
  const searchArea=v.form.querySelector('[data-teacher-search]');
  const filters=v.form.querySelector('.ta-roster-filters');
  const {city,district,sort,teacherSearch}=v.form.elements;
  function fillLocations(select,items,placeholder){
   const value=select.value;
   const options=items.map(item=>new Option(item.label,item.value));
   select.replaceChildren(new Option(placeholder,''),...options);
   select.value=items.some(item=>item.value===value)?value:'';
  }
  const heading=v.form.querySelector('[data-heading]');
  const summary=v.form.querySelector('[data-count]');
  const list=v.form.querySelector('[data-rows]');
  const back=v.form.querySelector('[data-back]');
  const prev=v.form.querySelector('[data-prev]');
  const next=v.form.querySelector('[data-next]');
  const title=teacher=>teacher.full_name ? teacher.full_name+' (@'+teacher.username+')' : '@'+teacher.username;
  let selected=null,teacherPage=0,page=0,search='',request=0;
  async function load(){
   const seq=++request;
   list.replaceChildren();
   summary.textContent='Yükleniyor…';
   v.error('');
   prev.disabled=next.disabled=true;
   back.hidden=!selected;
   searchArea.hidden=filters.hidden=!!selected;
   heading.textContent=selected?title(selected):'Öğretmenler';
   try{
    const data=await api('yoneticiOgretmenBaglantilari',{
     ogretmenId:selected?.id,arama:search,sayfa:page,il:city.value,ilce:district.value,siralama:sort.value
    },session);
    if(!v.shade.isConnected||seq!==request||session!==state()?.teacherToken)return;
    if(!selected){
     fillLocations(city,data.iller||[],'Tüm iller');
     fillLocations(district,data.ilceler||[],'Tüm ilçeler');
     district.disabled=!city.value||!data.ilceler?.length;
    }
    summary.textContent=data.toplam
     ? data.toplam+' '+(selected?'bağlı öğrenci':'öğretmen')+' · Sayfa '+(page+1)+' / '+Math.ceil(data.toplam/data.boyut)
     : selected?'Bu öğretmene bağlı öğrenci yok.':'Öğretmen bulunamadı.';
    for(const item of data.liste){
     const row=document.createElement('li');
     row.className='ta-details';
     if(selected){
      const student=document.createElement('strong');
      student.textContent=item.username;
      const detail=document.createElement('p');
      const status={approved:'Onaylı',pending:'Onay bekliyor',rejected:'Reddedildi'}[item.status];
      detail.textContent=[item.class_no?[item.class_no,item.branch].filter(Boolean).join('/')+' sınıfı':'Sınıf belirtilmemiş',status].filter(Boolean).join(' · ');
      row.append(student,detail);
     }else{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=title(item)+' · '+item.ogrenciSayisi+' öğrenci';
      button.onclick=()=>{teacherPage=page;selected=item;page=0;void load();back.focus();};
      const detail=document.createElement('p');
      detail.textContent=[[item.il,item.ilce].filter(Boolean).join(' / ')||'Konum belirtilmemiş',item.school,item.active===false?'Pasif':'Aktif'].filter(Boolean).join(' · ');
      row.append(button,detail);
     }
     list.append(row);
    }
    prev.disabled=page===0;
    next.disabled=(page+1)*data.boyut>=data.toplam;
   }catch(error){
    if(v.shade.isConnected&&seq===request&&session===state()?.teacherToken){
     summary.textContent='';
     v.error(error.message);
     const retry=document.createElement('button');
     retry.type='button';
     retry.textContent='Tekrar dene';
     retry.onclick=load;
     summary.append(retry);
    }
   }
  }
  back.onclick=()=>{selected=null;page=teacherPage;void load();teacherSearch.focus();};
  prev.onclick=()=>{page--;void load();};
  next.onclick=()=>{page++;void load();};
  const applyFilters=()=>{
   search=teacherSearch.value.trim();
   page=0;
   void load();
  };
  city.onchange=()=>{
   fillLocations(district,[],'Tüm ilçeler');
   district.disabled=true;
   applyFilters();
  };
  district.onchange=sort.onchange=applyFilters;
  v.form.onsubmit=event=>{
   event.preventDefault();
   if(!selected)applyFilters();
  };
  void load();
 }
 function openSmartboardHub(){
  if(smartboardMode)return;
  const v=sheet('🖥️ Papi ile Akıllı Tahta','<p style="margin-top:0">Akıllı tahtada <strong>app.dijimedu.com/tahta</strong> adresini aç. Tahtada görünen 6 karakterli bağlantı kodunu gir.</p><div style="display:grid;gap:10px;margin:12px 0 14px"><input name="boardCode" type="text" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC-123" aria-label="Tahta kodu" style="width:100%;box-sizing:border-box;text-align:center;font:900 24px/1.2 ui-monospace,monospace;letter-spacing:6px;text-transform:uppercase;padding:13px 12px;border:2px solid #0f8b7d;border-radius:14px;background:#e8f7f3;color:#123338;margin:0"><button type="submit" class="tp-primary" style="width:100%;margin:0;background:linear-gradient(180deg,#f54c61,#ca2441);border:0;color:#fff;padding:13px 16px;border-radius:14px;font-weight:900;font-size:16px;box-shadow:0 3px 0 #991830">Bağlan</button></div><p>İstersen telefonunun kamerasını açıp tahtadaki QR kodu okutabilirsin.</p><p data-sb-ok style="margin:0 0 10px;font-weight:800;color:#0a6359"></p><h3 style="margin:12px 0 6px;font-size:15px">Açık Akıllı Tahtalar</h3><div data-sb-list><p>Yükleniyor…</p></div>');
  const holder=v.form.querySelector('[data-sb-list]');
  const okEl=v.form.querySelector('[data-sb-ok]');
  const codeInput=v.form.elements.boardCode;
  const fmt=raw=>{const c=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);return c.length>3?c.slice(0,3)+'-'+c.slice(3):c;};
  codeInput.oninput=()=>{codeInput.value=fmt(codeInput.value);};
  const load=async()=>{
   try{
    const r=await api('smartboardListActive');
    holder.replaceChildren();
    const items=r.items||[];
    if(!items.length){const p=document.createElement('p');p.textContent='Şu anda açık akıllı tahta oturumu yok.';holder.append(p);return;}
    for(const item of items){
     const row=document.createElement('div');
     row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border:1.5px solid #c5e3db;border-radius:14px;background:#f2faf7;margin:8px 0';
     const remoteUrl=new URL('./tahta/',location.href);
     remoteUrl.searchParams.set('web','1');
     remoteUrl.searchParams.set('kumanda',item.id);
     if(mode)remoteUrl.searchParams.set('ogretmen','1');
     const info=document.createElement('a');
     info.href=remoteUrl.href;
     info.style.cssText='flex:1;min-width:0;display:block;color:#0a6359;border-radius:8px;padding:6px 0;overflow-wrap:anywhere';
     const title=document.createElement('strong');title.style.display='block';title.textContent=item.boardLabel||'Akıllı Tahta';
     const sub=document.createElement('small');
     const leftMin=item.expiresAt?Math.max(1,Math.ceil((Date.parse(item.expiresAt)-Date.now())/60000)):60;
     sub.textContent='Kumandayı Aç › · '+(item.status==='approved'?'Tahta açılıyor':'~'+leftMin+' dk kaldı');
     info.append(title,sub);
     const btn=document.createElement('button');btn.type='button';btn.textContent='Tahtayı Kapat';
     btn.style.cssText='flex:none;border:1.5px solid #f7b8c3;background:#fff0f2;color:#a61e35;border-radius:10px;padding:8px 12px;font-weight:800;cursor:pointer';
     btn.onclick=async()=>{
      btn.disabled=true;v.error('');okEl.textContent='';
      try{await api('smartboardRevoke',{pairingId:item.id});okEl.textContent='Tahta oturumu kapatıldı. Telefon oturumun devam ediyor.';await load();}
      catch(e){v.error(e.message||'Tahta kapatılamadı.');btn.disabled=false;}
     };
     row.append(info,btn);holder.append(row);
    }
   }catch(e){v.error(e.message||'Aktif tahtalar yüklenemedi.');}
  };
  submit(v,async f=>{
   const clean=String(f.get('boardCode')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
   if(clean.length!==6)throw Error('Tahtadaki 6 karakterli kodu eksiksiz yaz.');
   okEl.textContent='';
   const res=await api('smartboardApprove',{manualCode:clean});
   codeInput.value='';
   okEl.textContent='✓ '+(res.boardLabel||'Akıllı Tahta')+' onaylandı! Sınıf Oyunları birkaç saniye içinde açılacak.';
   await load();
  });
  void load();
 }
 function openSmartboardSessions(){openSmartboardHub();}
 function openProfile(){const v=sheet('Öğretmen Profilim','<p>Öğretmen alanında enerji harcanmaz ve ödül kazanılmaz. Yalnızca sıralama kaydedilir.</p><p>Hesabını güvende tutmak ve giriş kodunu yenileyebilmek için kişisel e-posta adresini doğrula.</p><p data-name></p>'+(smartboardMode?'<button type="button" data-exit style="background:linear-gradient(180deg,#f54c61,#ca2441);color:#fff;border:0;font-weight:900">Tahtadan Çık</button>':'<button type="button" data-smartboards style="background:linear-gradient(180deg,#f54c61,#ca2441);color:#fff;border:0;font-weight:900;box-shadow:0 4px 0 #991830">🖥️ Akıllı Tahtada Aç / Yönet</button><button type="button" data-game-player>🎮 Oyunlarda öğretmen / öğrenci seç</button><button type="button" data-appearance>🎨 Kişisel Karakterimi Düzenle</button><button type="button" data-personal>Kişisel Hesabıma Dön</button><button type="button" data-exit>Öğretmen Alanından Çık</button>'));v.shade.setAttribute('data-dm-theme-profile','');const themeButton=window.dmDayNightTheme?.createButton();if(themeButton)v.form.prepend(themeButton);v.shade.querySelector('[data-name]').textContent='Kullanıcı adı: '+(state()?.name||'—');const sbBtn=v.shade.querySelector('[data-smartboards]');if(sbBtn)sbBtn.onclick=()=>{v.close();openSmartboardHub();};const gpBtn=v.shade.querySelector('[data-game-player]');if(gpBtn)gpBtn.onclick=()=>{v.close();const s=state();s.playAsSelf=!s.playAsSelf;saveState(s);window.yoToast?.(s.playAsSelf?'Oyunlar öğretmen olarak açılacak.':'Oyun açılırken öğrenci veya misafir seçebilirsin.');};const appBtn=v.shade.querySelector('[data-appearance]');if(appBtn)appBtn.onclick=()=>{v.close();window.dmCharacterBuilder?.open?.();};const perBtn=v.shade.querySelector('[data-personal]');if(perBtn)perBtn.onclick=window.dmTeacherPortalPersonal;v.shade.querySelector('[data-exit]').onclick=async()=>{const s=state();try{await api('cikis',{},s?.teacherToken);await api('cikis',{},s?.participant?.token);}catch{}window.dmTeacherPortalExit();};}
 function openCodeChange(){const c=sheet('Giriş Kodumu Değiştir',codeField('currentCode','Mevcut giriş kodun')+codeField('code','Yeni 6 veya 8 haneli kod')+codeField('confirm','Yeni kodu tekrar yaz')+'<button class="tp-primary">Kodu Değiştir</button>');submit(c,async f=>{if(f.get('code')!==f.get('confirm'))throw Error('Kodlar eşleşmiyor.');await api('teacherPortalChangeCode',Object.fromEntries(f));window.dmTeacherPortalExit();});}
 let choosing=null,replay=false;
 function chooseParticipant(){if(choosing)return choosing;choosing=new Promise(resolve=>{const v=sheet('Bu oyunu kim oynayacak?','<p>Yalnızca oyun puanı ve sıralama kaydedilir. Enerji harcanmaz; XP ve altın kazanılmaz.</p><label>Bağlı öğrencin<select name="studentId"><option value="">Öğrenci seç</option></select></label><p>veya üye olmayan öğrenci için:</p><label>Sıralamada görünecek ad<input name="guestName" minlength="3" maxlength="32" autocomplete="off"></label><button class="tp-primary">Bu öğrenciyle devam et</button>');const guest=v.form.elements.guestName;guest.oninput=()=>{const short=guest.value.trim().length>0&&[...guest.value.trim()].length<3;guest.setCustomValidity(short?'En az 3 harf girin.':'');v.error(short?'En az 3 harf girin.':'');};v.form.elements.studentId.onchange=()=>{if(v.form.elements.studentId.value){guest.value='';guest.setCustomValidity('');v.error('');}};const finish=value=>{v.close();choosing=null;resolve(value);};v.shade.querySelector('.tp-close').onclick=()=>finish(null);v.shade.addEventListener('keydown',e=>{if(e.key==='Escape')finish(null);});api('teacherPortalStudents').then(r=>{for(const s of r.items){const o=document.createElement('option');o.value=s.id;o.textContent=(s.full_name?s.full_name+' · ':'')+s.username+(s.class_no?' · '+s.class_no+'. sınıf':'');v.form.elements.studentId.append(o);}}).catch(e=>v.error(e.message));submit(v,async f=>{const studentId=f.get('studentId'),guestName=String(f.get('guestName')||'').trim();if(!!studentId===!!guestName)throw Error('Bir öğrenci seç veya yalnızca misafir adını yaz.');if(guestName&&[...guestName].length<3)throw Error('En az 3 harf girin.');const r=await api('teacherPortalParticipant',{studentId,guestName});finish(r);});});return choosing;}
 async function beforeGame(target,args=[]){
  if(!mode||replay||window.dmGameReopeningSetup)return true;
  const initial=state();if(!initial?.teacherToken)return false;
  let participant;try{participant=initial.playAsSelf===false?await chooseParticipant():await api('teacherPortalParticipant',{self:true},initial.teacherToken);}catch(e){window.yoToast?.(e.message||'Öğretmen oyun oturumu açılamadı. Yeniden dene.');return false;}if(!participant)return false;
  const s=state(),changed=s.participant?.name!==participant.name;s.participant=participant;saveState(s);
  localStorage.setItem('ing_token',participant.token);localStorage.setItem('ing_aktifOgrenci',participant.name);
  // The legacy games use a global lexical binding, not the window property.
  try{aktifOgrenciAdi=participant.name;}catch{}window.aktifOgrenciAdi=participant.name;
  try{siniftaOynananOgrenci='';}catch{}window.dmGuestMode=false;window.dmTeacherToolsActive=false;window.dmClassroomOnlineOwner=null;
  try{if(typeof globalDataCache!=='undefined'&&Array.isArray(globalDataCache)&&!globalDataCache.some(x=>x.ogrenci===participant.name))globalDataCache.push({ogrenci:participant.name,Sinif:1,SinifSube:'',genelPuan:0});}catch{}
  window.yoHazirla?.(participant.name);
  if(changed)document.dispatchEvent(new CustomEvent('dm:login',{detail:{teacherParticipantChanged:true}}));
  teacherDestination('games');return true;
 }

 const paths={'mola':['dmMola','open'],'topic':['dmTopicGames','openTopic'],'wheel':['dmWordWheel','open'],'cards':['dmPapiCards','open']};
 async function runPending(){const raw=sessionStorage.getItem('dm_tp_pending');if(!raw)return;sessionStorage.removeItem('dm_tp_pending');try{const next=JSON.parse(raw),path=paths[next.target];if(next.target==='mola')await window.dmLazyGames?.prepareMola();wrapGames();replay=true;const object=path?window[path[0]]:window,fn=path?object?.[path[1]]:object[next.target];if(typeof fn!=='function')throw Error('Oyun henüz yüklenemedi. Yeniden aç.');await fn.apply(object,next.args||[]);}catch(e){window.yoToast?.(e.message);}finally{replay=false;}}
 const gameFunctions=['kelimeGoluAc','kelimeYarismasiAc','jpOyunAc','boslukOyunAc','hafizaOyunAc','yagmurOyunAc','asmacaOyunAc','kelimebulOyunAc','esOyunAc','trenOyunAc','dikteAc','cumleAc','harfBahcesiAc','canavarAvcisiAc','ralliOyunAc','dmArenaAc','dmMatchAc','dmInviteAc'];
 function wrapGames(){if(!mode)return;for(const name of gameFunctions){const old=window[name];if(typeof old!=='function'||old.__tp)continue;const fn=async function(...args){if(await beforeGame(name,args))return old.apply(this,args);};Object.assign(fn,old);fn.__tp=true;window[name]=fn;}}
 const applicationTitle='Öğretmen kodunla sınıfına özel paneli aç!';
 const applicationBenefits=[
  ['board','Akıllı tahtada birlikte oynayın','Sınıfına ve ünitesine uygun oyunları ve dersleri aç.'],
  ['class','Sınıfını tek yerden yönet','Öğrencilerini ekle, ödev ver ve ilerlemelerini izle.'],
  ['report','Kimin neye ihtiyacı var, gör','Raporlarla gelişimi ve tekrar gerektiren konuları gör.']
 ];
 const pendingApplication='Okul bilgilerinle öğretmen başvurun alındı. E-postanı doğruladığında, inceleme gerekmiyorsa öğretmen erişimin otomatik açılır.';
 const locationSearchKey=value=>value.trim().toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i');
 function locationPicker(form,name,label,placeholder,onSelect){
  // Native select avoids the custom menu being clipped by the scrolling application dialog.
  const input=form.elements[name];
  const initial=String(input.value||'');
  const select=document.createElement('select');
  select.name=name;select.required=true;select.className='tp-location-native';
  select.setAttribute('aria-label',label);
  const wrapper=document.createElement('label');
  wrapper.className='tp-location';
  wrapper.append(document.createTextNode(label),select);
  input.closest('label').replaceWith(wrapper);
  const update=(items,selected)=>{
   const current=selected===undefined?select.value:String(selected||'');
   const options=[...new Set(Array.isArray(items)?items:[])].filter(Boolean).sort((a,b)=>a.localeCompare(b,'tr'));
   select.replaceChildren(new Option(placeholder,''));
   for(const entry of options)select.add(new Option(entry,entry));
   select.value=options.find(item=>locationSearchKey(item)===locationSearchKey(current))||'';
   select.disabled=!options.length;
  };
  select.addEventListener('change',()=>onSelect?.(select.value));
  return {setChoices:update,focus:()=>select.focus(),value:()=>select.value,initial};
 }
 function renderApplication(v,r,token){
  const card=v.form.closest('.tp-card'),heading=card.querySelector('h1');
  const login='<button type="button" data-panel-login>Kodum Var, Giriş Yap</button>';
  if(r.state==='none'||r.state==='pending'&&r.offer){
   card.classList.add('tp-application');
   heading.textContent=applicationTitle;
   heading.id='tp-application-title';
   card.setAttribute('aria-labelledby',heading.id);
   heading.insertAdjacentHTML('beforebegin','<div class="tp-application-hero"><div class="tp-application-copy"><span class="tp-application-badge"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="m12 2 12 6-12 6L0 8l12-6ZM5 12l7 3.5 7-3.5v5l-7 4-7-4v-5Zm17-1 2-1v8h-2v-7Z"/></svg> Öğretmenlere Özel</span><span class="tp-application-free">Ücretsiz</span><p>Öğretmen kodunu ücretsiz al, DijiMedu’yu sınıfında kullanmaya başla.</p></div><img src="school-assets/teacher-invite-papi-key.webp" alt="" width="313" height="259"></div>');
   const copy=card.querySelector('.tp-application-copy');
   copy.insertBefore(heading,copy.querySelector('p'));
   v.form.innerHTML=`
    <div class="tp-application-benefits">${applicationBenefits.map(([icon,title,description])=>`
     <div class="tp-application-benefit tp-benefit-${icon}"><img src="school-assets/teacher-invite-${icon}.webp" alt=""><div><strong>${title}</strong><p>${description}</p></div></div>
    `).join('')}</div>
    <div class="tp-application-note"><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v2"/></svg><p>Öğretmen olduğunu doğrulayabilmemiz için okul bilgilerini paylaş. Başvurun onaylanıp e-postan doğrulandığında kodun sana gönderilir.</p></div>
    <div class="tp-application-location">
     <label>İl<input name="city" maxlength="40" required placeholder="İl seç"></label>
     <label>İlçe<input name="district" maxlength="60" required placeholder="İlçe seç"></label>
    </div>
    <small class="tp-application-hint">Listeden seçebilir veya yazarak arayabilirsin.</small>
    <label>Okul adı<input name="school" maxlength="120" required placeholder="Okulunun adını yaz"></label>
    ${!r.hasPhone?'<label>Telefon numarası<input name="phone" type="tel" maxlength="20" autocomplete="tel" required placeholder="05XX XXX XX XX"></label>':''}
    <label><input type="checkbox" name="englishTeacher" required> İngilizce öğretmeniyim.</label><button class="tp-primary"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="8" r="5"/><path d="m12.5 11.5-9 9m3-3 2 2m-4 0 2 2"/></svg> Öğretmen Kodumu İste</button>
    <div class="tp-application-actions">${login}<button type="button" data-later>Daha Sonra</button></div>
    <p class="tp-error" role="status" aria-live="polite"></p>`;
   for(const key of ['city','district','school'])v.form.elements[key].value=r.school?.[key]||'';
   const locations=window.dmTeacherSchoolLocations;
   let city,district;
   if(locations){
    city=locationPicker(v.form,'city','İl','İl seç',value=>district.setChoices(locations[value]));
    district=locationPicker(v.form,'district','İlçe','İlçe seç');
    city.setChoices(Object.keys(locations),r.school?.city);
    district.setChoices(locations[v.form.elements.city.value]||[],r.school?.district);
   }else{
    v.form.querySelector('.tp-application-hint').textContent='İlini ve ilçeni yaz.';
   }
   v.form.querySelector('[data-later]').onclick=v.close;
   submit(v,async form=>{
    if(localStorage.getItem('ing_token')!==token)throw Error('Hesap değişti. Lütfen yeniden giriş yap.');
    await api('teacherPortalApply',{...Object.fromEntries(form),englishTeacher:form.get('englishTeacher')==='on',confirm:true},token);
    if(v.shade.isConnected){
     renderApplication(v,{state:'pending',offer:false},token);
     v.form.querySelector('[data-panel-login]').focus();
    }
   },()=>{
    if(city&&!v.form.elements.city.value){v.error('Lütfen ilini seç.');city.focus();return false;}
    if(district&&!v.form.elements.district.value){v.error('Lütfen ilçeni seç.');district.focus();return false;}
   });
  }else{
   if(card.classList.contains('tp-application')){
    const hero=card.querySelector('.tp-application-hero');
    hero.replaceWith(heading);
    card.classList.remove('tp-application');
   }
   heading.textContent='Öğretmen Paneli';
   v.form.innerHTML='<p data-panel-status></p>'+login+'<p class="tp-error" role="status" aria-live="polite"></p>';
   v.form.querySelector('[data-panel-status]').textContent=({pending:pendingApplication,approved:r.codeSent?'Özel panel giriş kodun e-postana gönderilmek üzere sıraya alındı.':'Başvurun onaylandı. E-posta adresini doğruladığında kodun gönderilecek.',rejected:'Başvurun reddedildi. Destek ekibiyle görüşebilirsin.',revoked:'Öğretmen paneli erişimin kaldırıldı.'})[r.state]||'Başvuru durumu alınamadı.';
  }
  v.form.querySelector('[data-panel-login]').onclick=openLogin;
 }
 function statusButton(){
  if(mode)return;
  const menu=document.getElementById('rtProfileBackdrop');
  const button=menu?.querySelector('[data-profile=teacher]');
  if(!button||button.dataset.tpAccess||typeof aktifOgrenciAdi!=='undefined'&&aktifOgrenciAdi==='teacher')return;
  button.dataset.tpAccess='1';
  button.addEventListener('click',async e=>{
   e.preventDefault();e.stopPropagation();
   const token=localStorage.getItem('ing_token')||'';
   const v=sheet('Öğretmen Paneli','<p>Durum yükleniyor…</p>');
   try{const r=await api('teacherPortalStatus',{},token);if(v.shade.isConnected){if(r.branchStatus==='pending'&&r.teacherAccount){v.close();showBranchDialog(token,true);}else if(r.teacherAccount)renderApplication(v,r,token);else v.close();}}catch(e){v.error(e.message);}
  },true);
 }

 // Check once per personal session and wait for character selection and other dialogs.
 let noticeToken='',noticeResult=null;
 function teacherApplicationNotice(){
  if(mode||window.dmGuestMode||sessionStorage.getItem('ing_ogr_token'))return;
  const token=localStorage.getItem('ing_token');
  const current=typeof aktifOgrenciAdi==='undefined'?'':String(aktifOgrenciAdi||'');
  if(!token||!current||current==='teacher'||noticeToken===token&&!noticeResult?.offer)return;
  const hasCharacter=typeof yo!=='undefined'&&!!yo?.karakter?.cins;
  if(!hasCharacter&&!sessionStorage.getItem('dm_teacher_notice_character_ready'))return;
  const isVisible=el=>!!el&&el.isConnected&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  if(document.querySelector('.tp-shade')||[...document.querySelectorAll('#duyuruOverlay,.dm-announcement-overlay,.dm-urgent-announcement,[data-urgent-announcement],.dm-first-character,[role="dialog"][aria-modal="true"]')].some(isVisible))return;
  const shownKey='dm_teacher_application_offer_v2:'+current.toLocaleLowerCase('tr-TR');
  if(sessionStorage.getItem(shownKey))return;
  if(noticeToken!==token){
   noticeToken=token;
   noticeResult=null;
   if(teacherAccountToken===token&&teacherAccount){noticeResult=teacherAccount;teacherApplicationNotice();}else {noticeToken='';void refreshTeacherAccount();}
   return;
  }
  if(!noticeResult?.offer)return;
  sessionStorage.setItem(shownKey,'1');
  sessionStorage.removeItem('dm_teacher_notice_character_ready');
  renderApplication(sheet(applicationTitle,''),noticeResult,token);
 }
 if(!mode){
  const characterReady=()=>{sessionStorage.setItem('dm_teacher_notice_character_ready','1');setTimeout(teacherApplicationNotice,700);};
  window.addEventListener('dm:first-character-chosen',characterReady);
  window.addEventListener('dm:first-character-skipped',characterReady);
  document.addEventListener('dm:login',teacherApplicationNotice);
  setInterval(teacherApplicationNotice,1500);
 }

 // Put approval management inside the existing top Teachers list, instead of a separate dashboard tile.

 function pauseTeacherUpdates(){
  if(window.dmPerf?.pausePortalUpdates?.())return true;
  if(!mode||!document.documentElement.classList.contains('dm-mobile-perf'))return false;
  return Boolean(window.dmPerf?.isGamePlaying?.()||window.dmPapiBalikciClassroom||
   document.body.hasAttribute('data-tp-game-open')||
   document.getElementById('wordWheel')||document.getElementById('papiCards'));
 }
 function attachTeacherApprovals(){
  if(!mode)return;
  const panel=document.getElementById('tpDashboard');
  if(!panel?.classList.contains('is-visible'))return;
  const candidates=[...document.querySelectorAll('[role="dialog"],.cog-perde,.rubric-modal,.dm-member-overlay')];
  const teachers=candidates.find(el=>el.getClientRects().length&&/bağımsız öğrenciler/i.test(el.textContent||'')&&/öğretmenler/i.test(el.textContent||''));
  if(!teachers||teachers.querySelector('[data-tp-unified-approvals]'))return;
  ensureAdminStyle();
  teachers.classList.add('tp-admin-teachers-list');
  if(!document.getElementById('tp-admin-list-css')){
   const style=document.createElement('style');style.id='tp-admin-list-css';style.textContent=
   '.tp-admin-teachers-list{--ta-purple:#6c39d5}.tp-admin-teachers-list [data-tp-unified-approvals]{display:grid!important;grid-template-columns:1fr 1fr;gap:9px;margin:13px 0!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important}.tp-admin-teachers-list [data-tp-unified-approvals] button{min-width:0;min-height:68px;border:0;border-radius:15px;background:linear-gradient(115deg,#8c49e8,#5b2fc6);color:white;font-weight:900;font-size:13px;padding:11px;text-align:left;box-shadow:0 3px 0 #482596}.tp-admin-teachers-list [data-tp-unified-approvals] button small{display:block;font-size:10px;color:#eee5ff;margin-top:4px}.tp-admin-teachers-list [data-tp-teacher-search]{display:flex;gap:8px;margin:12px 0}.tp-admin-teachers-list [data-tp-teacher-search] input{flex:1;min-width:0;min-height:42px;padding:10px;border:1.5px solid #d9cafa;border-radius:13px;background:#fff;color:#241a4b;font-size:13px}.tp-admin-teachers-list [data-tp-teacher-search] select{width:106px;border:1.5px solid #d9cafa;border-radius:13px;background:#fff;color:#241a4b;font-size:12px}.tp-admin-teachers-list [data-tp-teacher-stats]{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:10px 0}.tp-admin-teachers-list [data-tp-teacher-stats] span{padding:11px 4px;border:1px solid #e8dff7;border-radius:13px;background:#faf7ff;text-align:center;font-size:12px;color:#4d3684;font-weight:900}.tp-admin-teachers-list [data-tp-teacher-stats] b{display:block;font-size:21px;color:#271b53}.tp-admin-teachers-list [data-tp-teacher-row]{border-radius:15px!important;border-color:#e6ddf5!important;background:#fff!important;box-shadow:0 2px 0 #ece4fb;padding:11px!important;margin:8px 0!important}.tp-admin-teachers-list [data-tp-teacher-row][hidden]{display:none!important}';
   document.head.append(style);
  }
  const wrapper=document.createElement('div');wrapper.dataset.tpUnifiedApprovals='1';
  const request=document.createElement('button');request.type='button';request.innerHTML='📋 Erişim Başvuruları<small>Başvuruları incele ve onayla</small>';request.onclick=()=>management('requests');
  const codes=document.createElement('button');codes.type='button';codes.innerHTML='🔑 Özel Panel Kodları<small>Kod oluştur · Yönet</small>';codes.onclick=()=>management('codes');
  wrapper.append(request,codes);
  const head=teachers.querySelector('h1,h2,h3');
  if(head)head.insertAdjacentElement('afterend',wrapper);else teachers.prepend(wrapper);
  const rows=[...teachers.querySelectorAll('article,li')].filter(el=>/kod|öğrenci|pasif|aktif/i.test(el.textContent||'')&&!el.contains(wrapper));
  rows.forEach(el=>el.dataset.tpTeacherRow='1');
  const stats=document.createElement('div');stats.dataset.tpTeacherStats='1';
  const updateStats=()=>{
   const total=rows.length,passive=rows.filter(el=>/pasif/i.test(el.textContent||'')).length;
   stats.innerHTML='<span><b>'+total+'</b>Toplam</span><span><b>'+(total-passive)+'</b>Aktif</span><span><b>'+passive+'</b>Pasif</span>';
  };
  updateStats();wrapper.insertAdjacentElement('afterend',stats);
  const search=document.createElement('div');search.dataset.tpTeacherSearch='1';
  search.innerHTML='<input type="search" placeholder="Öğretmen ara (ad, e-posta, kod...)" aria-label="Öğretmen ara"><select aria-label="Öğretmen durumu"><option value="all">Tümü</option><option value="active">Aktif</option><option value="passive">Pasif</option></select>';
  stats.insertAdjacentElement('afterend',search);
  const filter=()=>{
   const q=search.querySelector('input').value.toLocaleLowerCase('tr-TR').trim(),status=search.querySelector('select').value;
   for(const row of rows){const passive=/pasif/i.test(row.textContent||'');row.hidden=!( (!q||row.textContent.toLocaleLowerCase('tr-TR').includes(q))&&(status==='all'||(status==='passive'?passive:!passive)) );}
  };
  search.querySelector('input').addEventListener('input',filter);
  search.querySelector('select').addEventListener('change',filter);
 }
 if(mode){
  let pending=false;
  const scheduleApprovals=()=>{
   if(pending||pauseTeacherUpdates()||!document.getElementById('tpDashboard')?.classList.contains('is-visible'))return;
   pending=true;
   requestAnimationFrame(()=>{pending=false;if(!pauseTeacherUpdates())attachTeacherApprovals();});
  };
  const dialogs='[role="dialog"],.cog-perde,.rubric-modal,.dm-member-overlay';
  const observe=new MutationObserver(records=>{
   if(pending||pauseTeacherUpdates()||!document.getElementById('tpDashboard')?.classList.contains('is-visible'))return;
   if(records.some(r=>r.target.id==='tpDashboard'||r.target.closest(dialogs)||
    (r.type==='childList'&&Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches(dialogs)||n.querySelector(dialogs))))||
    (r.type==='attributes'&&r.target.querySelector(dialogs))))scheduleApprovals();
  });
  const start=()=>{observe.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});scheduleApprovals();};
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
  document.addEventListener('dm:game-playing',scheduleApprovals);
 }
 let checkedToken='',canManage=false;
 async function decorate(){statusButton();const menu=document.getElementById('ogretmenMenuModal');if(!menu)return;const token=sessionStorage.getItem('ing_ogr_token')||'';if(!token)return;if(checkedToken!==token){checkedToken=token;canManage=false;try{const d=await api('ogretmenBilgim',{},token);canManage=d.kullanici==='teacher'&&d.yonetici===true;}catch{}}if(canManage&&!menu.querySelector('[data-tp-manage]')){const b=document.createElement('button');b.type='button';b.className='ogretmen-menu-btn';b.dataset.tpManage='1';b.textContent='🔐 Öğretmen Erişim Onayları';b.onclick=management;menu.querySelector('.rubric-content')?.append(b);}}

 // Private teacher home: separate from the learner home and onboarding tours.
 // A private teacher login already requires the linked teacher's verified email.
 // Guest-preview prompts must not impersonate the teacher's personal account.
 function suppressPreviewPrompts(){
  if(!mode)return;
  for(const e of document.querySelectorAll('body [role="dialog"],body [aria-modal="true"],body .dm-first-character,body .character-choice-overlay')){
   if(e.closest('#tpTeacherHome,#tpDashboard,.tp-shade'))continue;
   const heading=e.querySelector('h1,h2,h3')?.textContent?.trim()||'';
   if(/karakterini seç/i.test(heading)&&e.style.display!=='none'){e.style.display='none';e.setAttribute('aria-hidden','true');}
  }
  // Suppress the preview pupil's generic notices, but keep teacher-manager announcements.
  for(const id of ['dmEmailVerifyBanner','dmEmailVerification','dmGoalAnnouncement','dmWeeklyPanel','dmLevelUp','dmNudge','dmPlacementInvite']){
   const e=document.getElementById(id);if(e&&e.style.display!=='none'){e.style.display='none';e.setAttribute('aria-hidden','true');}
  }
  const studentAnnouncement=document.getElementById('duyuruOverlay');
  if(studentAnnouncement&&!studentAnnouncement.dataset.teacherAdminAnnouncement&&studentAnnouncement.style.display!=='none'){
   studentAnnouncement.style.display='none';studentAnnouncement.setAttribute('aria-hidden','true');
  }
  for(const e of document.querySelectorAll('body section,body aside')){
   if(e.closest('#tpTeacherHome,#tpDashboard,.tp-shade'))continue;
   const title=e.querySelector('h2,h3,strong')?.textContent?.trim()||'';
   if(/e.postanı henüz doğrulamadın/i.test(title)&&e.textContent.length<600&&e.style.display!=='none')e.style.display='none';
  }
 }
 let teacherAppearanceReady=false;
 async function prepareTeacherAppearance(){
  if(!mode||teacherAppearanceReady||typeof yo==='undefined'||!yo)return;
  teacherAppearanceReady=true;
  try{
   const r=await api('teacherPortalAppearance');
   if(r.appearance?.cins&&r.appearance?.s){
    yo.karakter={...(yo.karakter||{}),...r.appearance};
    window.yoKaydet?.();
   }
  }catch(e){teacherAppearanceReady=false;console.warn('[Öğretmen karakteri]',e);}
 }
 if(mode)document.addEventListener('click',e=>{
  if(!e.target.closest?.('#dmBuilderSave'))return;
  setTimeout(async()=>{
   try{if(typeof yo==='undefined'||!yo?.karakter)return;await api('teacherPortalAppearance',{save:true,appearance:{cins:yo.karakter.cins,s:yo.karakter.s}});}
   catch(error){console.warn('[Öğretmen karakteri kaydı]',error);}
  },400);
 },true);
 function hideTeacherHeader(){
  for(const el of document.querySelectorAll('body button,body a')){
   if(/^(çık|çıkış)$/i.test((el.textContent||'').trim())&&/öğretmen modu/i.test(el.parentElement?.textContent||''))el.parentElement.style.display='none';
  }
 }
 function addPersonalSwitch(){
  if(!mode)return;
  const badge=[...document.querySelectorAll('body button,body a')].find(e=>/^(Çık|Çıkış)$/.test(e.textContent.trim())&&e.closest('.tp-participant,[class*="teacher-mode"],[class*="teacher-banner"]'));
  if(badge&&!badge.dataset.tpPersonal){
    badge.dataset.tpPersonal='1';badge.textContent='Kişisel hesabıma geç';
    badge.onclick=e=>{e.preventDefault();e.stopImmediatePropagation();window.dmTeacherPortalPersonal?.();};
  }
 }
 function mountSmartboardBar(){
  if(!smartboardMode||document.getElementById('dmSmartboardBar'))return;
  if(!document.getElementById('dmSmartboardStyle')){
   const st=document.createElement('style');st.id='dmSmartboardStyle';
   st.textContent=String.raw`
    html.dm-smartboard-mode #dmTeacherBackToParkur{display:none!important}
    #dmSmartboardBar{position:fixed;top:0;left:0;right:0;z-index:1200;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 16px;background:rgba(255,255,255,.96);border-bottom:2px solid #c5e3db;box-shadow:0 4px 16px rgba(15,76,82,.08);font:800 14px/1.2 Nunito,system-ui,sans-serif;color:#123338}
    #dmSmartboardBar .sb-bar-left{display:flex;align-items:center;gap:10px;min-width:0}
    #dmSmartboardBar .sb-bar-left img{width:30px;height:30px;border-radius:8px;flex:none}
    #dmSmartboardBar .sb-bar-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #dmSmartboardBar .sb-bar-right{display:flex;align-items:center;gap:8px;flex:none}
    #dmSmartboardBar .sb-bar-timer{padding:6px 10px;border-radius:999px;background:#e8f7f3;color:#0a6359;font-variant-numeric:tabular-nums;font-size:13px}
    #dmSmartboardBar button{border:1.5px solid #c5e3db;background:#fff;color:#123338;border-radius:10px;padding:7px 12px;font:800 13px/1.2 Nunito,system-ui,sans-serif;cursor:pointer}
    #dmSmartboardBar button.sb-bar-exit{border:0;background:linear-gradient(180deg,#f54c61,#ca2441);color:#fff}
    html.dm-smartboard-mode body{padding-top:52px!important}
   `;
   document.head.append(st);
  }
  const s=state()||{};
  const bar=document.createElement('header');bar.id='dmSmartboardBar';bar.setAttribute('aria-label','Papi ile Akıllı Tahta');
  bar.innerHTML='<div class="sb-bar-left"><img src="app-icons/papi-192.png" alt="Papi" width="30" height="30"><span class="sb-bar-title"></span></div><div class="sb-bar-right"><span class="sb-bar-timer" data-sb-timer>60:00</span><button type="button" data-sb-fs>⛶ Tam Ekran</button><button type="button" class="sb-bar-exit" data-sb-exit>Tahtadan Çık</button></div>';
  bar.querySelector('.sb-bar-title').textContent='Papi ile Akıllı Tahta · '+(s.name||'Öğretmen');
  const fsBtn=bar.querySelector('[data-sb-fs]');
  const syncFs=()=>{const on=Boolean(document.fullscreenElement||document.webkitFullscreenElement);fsBtn.textContent=on?'✕ Tam Ekrandan Çık':'⛶ Tam Ekran';};
  fsBtn.onclick=()=>{const on=Boolean(document.fullscreenElement||document.webkitFullscreenElement);if(on)(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{});else(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement)?.catch?.(()=>{});};
  document.addEventListener('fullscreenchange',syncFs);
  bar.querySelector('[data-sb-exit]').onclick=()=>window.dmTeacherPortalExit?.();
  document.body.prepend(bar);
  const timerEl=bar.querySelector('[data-sb-timer]');
  const expMs=Date.parse(s.boardExpiresAt||'')||(Date.now()+80*60000);
  const tick=()=>{const left=Math.max(0,Math.ceil((expMs-Date.now())/1000));const m=Math.floor(left/60),sec=left%60;timerEl.textContent=String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');};
  tick();setInterval(tick,1000);
 }
 function teacherDock(){
  if(!mode)return;
  if(smartboardMode)mountSmartboardBar();
  // The teacher dock must not wait for the learner's idle stylesheet loader.
  const sheet=document.querySelector('link[rel="stylesheet"][href*="teacher-portal.css"]');if(sheet&&sheet.media==='print')sheet.media='all';
  const native=document.getElementById('bottomNavMobile');
  if(native)native.style.setProperty('display','none','important');
  let dock=document.getElementById('tpTeacherDock');
  if(!dock){
   dock=document.createElement('nav');dock.id='tpTeacherDock';dock.setAttribute('aria-label','Öğretmen menüsü');
   const tabs=[
    ['home','home','Ana Sayfa'],['games','games','Oyunlar'],['study','book','Konu Anlat'],
    ['homework','clipboard','Ödev Ver/Verilenler'],['league','trophy','Sınıfım'],
    ...(canOpenBoard()?[['presentations','book','Akıllı Tahta Sunumları']]:[])
   ];
   dock.innerHTML=tabs.map(([route,icon,label])=>
    `<button type="button" data-route="${route}"><img class="tp-dock-icon" src="teacher-dashboard-assets/${icon}.svg" alt="" width="34" height="34"><span class="tp-dock-label">${label}</span></button>`
   ).join('');
   document.body.append(dock);
   dock.addEventListener('click',e=>{const b=e.target.closest('[data-route]');if(!b)return;e.preventDefault();e.stopPropagation();const route=b.dataset.route;if(route==='homework'){void window.dmTeacherWorkspace?.openOwnedTool('legacyHomework');return;}if(route==='presentations'){void openTeacherBoard();return;}if(route==='league'){if(window.dmTeacherLeagueOpen)window.dmTeacherLeagueOpen();else window.yoToast?.('Sınıfım yüklenemedi. Sayfayı yenile.');return;}window.dmTeacherLeagueClose?.();if(route==='home')teacherHomeShow();else teacherDestination(route);});
  }
  dock.hidden=false;
  for(const name of ['display','visibility','opacity'])if(dock.style.getPropertyValue(name))dock.style.removeProperty(name);
  window.dmGameViewport?.sync?.();
  const route=document.body.classList.contains('tp-league-active')?'league':document.body.classList.contains('tp-dash-active')?'panel':document.body.classList.contains('tp-home-active')?'home':state()?.route;
  dock.querySelectorAll('[data-route]').forEach(b=>{
   const selected=b.dataset.route===route;
   b.classList.toggle('active',selected);
   if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  window.dmTeacherWorkspace?.dmStudioDockSync?.(dock);
 }
 window.dmTeacherDockSync=teacherDock;
 function teacherHome(){
  if(!mode)return;
  let home=document.getElementById('tpTeacherHome');
  if(!home){
   home=document.createElement('section');home.id='tpTeacherHome';home.setAttribute('aria-label','Öğretmen Ana Sayfa');
   home.innerHTML='<div class="tp-home-inner"><section class="tp-home-hero"><div><h1>Merhaba Öğretmenim! 👋</h1><p>DijiMedu ile sınıfınızda öğrenmeyi daha eğlenceli ve etkili hale getirin.</p></div><img src="discovery-assets/papi-merhaba.webp" alt="Papi öğretmen maskotu"></section><h2>Bugün ne yapmak istersiniz?</h2><p class="tp-home-sub">Aşağıdaki seçeneklerden birini seçerek hemen başlayın.</p><div class="tp-home-actions"><button data-tp-action="study" class="tp-home-card tp-mint"><span class="tp-home-art">📖💡</span><strong>Yeni bir konu anlat</strong><small>Konuyu anlat, örnekleri paylaş ve alıştırmalarla pekiştir.</small><span class="tp-home-arrow">›</span></button><button data-tp-action="games" class="tp-home-card tp-lilac"><span class="tp-home-art">🎮✨</span><strong>Öğrencilerle oyun oyna</strong><small>Konu oyunlarıyla öğrenmeyi daha eğlenceli hale getir.</small><span class="tp-home-arrow">›</span></button><button data-tp-action="oral" class="tp-home-card tp-cream"><span class="tp-home-art">🎙️💬</span><strong>Sözlü yap</strong><small>Öğrencilerine sözlü sorular sor ve anında değerlendir.</small><span class="tp-home-arrow">›</span></button><button data-tp-action="panel" class="tp-home-card tp-blue"><span class="tp-home-art">📊⚙️</span><strong>Öğretmen paneline git</strong><small>Sınıfını yönet, ilerlemeleri gör ve raporları incele.</small><span class="tp-home-arrow">›</span></button><button data-tp-action="class" class="tp-home-card tp-mint"><span class="tp-home-art">🏫👩‍🎓</span><strong>Sınıf Oluştur</strong><small>Sınıfını kur, öğrencilerini kolayca ekle.</small><span class="tp-home-arrow">›</span></button></div><h2 class="tp-quick-title">⚡ Hızlı başlangıç</h2><div class="tp-home-shortcuts"><button data-tp-action="panel">👥 <span><strong>Öğrencilerini yönet</strong><small>Öğrenci ekle, listeni düzenle.</small></span> ›</button><button data-tp-action="study">📋 <span><strong>Hazır içerikleri keşfet</strong><small>Sınıfına uygun içerikleri bul.</small></span> ›</button></div></div>';
   document.body.append(home);
   home.addEventListener('click',e=>{const b=e.target.closest('[data-tp-action]');if(b)teacherDestination(b.dataset.tpAction);});
  }
  teacherDock();
  const nav=document.getElementById('bottomNavMobile');
  // Profile settings are now under the Teacher Panel sidebar.
  nav?.querySelectorAll('.bn-item').forEach(item=>{if((/profil/i.test(item.textContent||'')||item.dataset.ekran==='tab-profil'||item.dataset.ekran==='tab-profile-menu')&&!/öğretmen paneli/i.test(item.textContent||'')&&!item.dataset.tpHomeNav)item.remove();});
  if(nav&&nav.parentElement!==document.body)document.body.append(nav);
  if(nav&&!nav.querySelector('[data-tp-home-nav]')){
   const b=document.createElement('button');b.type='button';b.className='bn-item tp-home-nav';b.dataset.tpHomeNav='1';b.innerHTML='<span class="tp-nav-home-icon">🏠</span><span class="bn-label">Ana Sayfa</span>';b.onclick=()=>teacherHomeShow();nav.prepend(b);
   nav.addEventListener('click',e=>{const target=e.target.closest('.bn-item:not([data-tp-home-nav])');if(!target)return;
    if(/öğretmen paneli/i.test(target.textContent||'')||target.dataset.tpPanelNav==='1'){e.preventDefault();e.stopImmediatePropagation();teacherHomeShow();return;}
    if(target.dataset.ekran==='tab-profile-menu'){e.preventDefault();e.stopImmediatePropagation();teacherHomeShow();return;}
    if(/oyun/i.test(target.textContent||'')){e.preventDefault();e.stopImmediatePropagation();teacherDestination('games');return;}
    if(/ders çalış/i.test(target.textContent||'')){e.preventDefault();e.stopImmediatePropagation();teacherDestination('study');return;}
    teacherHomeHide();teacherDashboardHide();
   },true);
  }
  if(nav){
   for(const item of nav.querySelectorAll('.bn-item')){
    if(/öğretmen paneli/i.test(item.textContent||'')){
     item.dataset.tpPanelNav='1';
     const oldIcon=item.querySelector('.bn-icon');if(oldIcon)oldIcon.style.setProperty('display','none','important');
     let badge=item.querySelector(':scope > .tp-panel-visible-icon');
     if(!badge){badge=document.createElement('span');badge.className='tp-panel-visible-icon';badge.setAttribute('aria-hidden','true');badge.textContent='🎓';item.insertBefore(badge,item.querySelector('.bn-label'));}

    }
   }
  }
  if(!window.tpHomeInitialized){
   if(smartboardMode){
    window.tpHomeInitialized=true;
    teacherHomeShow();
    const css=document.createElement('link');css.rel='stylesheet';css.href='tahta/remote.css?v=20261217-panel';document.head.append(css);
    const remote=document.createElement('script');remote.src='tahta/remote.js?v=20261217-panel';
    remote.onload=()=>window.dmBoardRemote.board(state(),navigateFromRemote);
    document.head.append(remote);
    return;
   }
   // Game and study routes depend on scripts loaded later. Start on a stable page.
   try{teacherHomeShow();window.tpHomeInitialized=true;}
   catch(error){window.tpHomeInitialized=false;console.error('[Teacher route]',error);teacherHomeShow();}
  }
 }

 function teacherProfileShow(){
  teacherHomeHide();teacherDashboardHide();
  openProfile();
 }
 function canonicalDashboardTool(text){
  const title=String(text||'').toLocaleLowerCase('tr-TR').replace(/^[^\p{L}\p{N}]+/u,'').replace(/\s+/g,' ').trim();
  if(title==='sınıfım'||title.startsWith('sınıfım '))return 'league';
  if(title==='sınıflarım'||title.startsWith('sınıflarım '))return 'classes';
  if(title.includes('sınıf raporları'))return 'classReports';
  return '';
 }
 function dedupeDashboardTools(tiles){
  if(!tiles)return;
  const preferred=new Set([...tiles.querySelectorAll(':scope > button[data-dash]')].map(b=>b.dataset.dash));
  const seen=new Set();
  for(const button of [...tiles.querySelectorAll(':scope > button')]){
   // Old iOS/PWA bundles may still run a legacy injector. Keep its node hidden
   // rather than removing it: an older MutationObserver would immediately re-add it.
   if(button.matches('[data-dml],[data-dmc],[data-dmr]')){
    if(!button.hidden)button.hidden=true;
    continue;
   }
   const key=canonicalDashboardTool(button.dataset.nativeTitle||button.querySelector('strong')?.textContent||button.textContent);
   if(!key)continue;
   if(!button.dataset.dash&&preferred.has(key)){button.remove();continue;}
   if(seen.has(key)){button.remove();continue;}
   seen.add(key);
  }
 }
 function paginateDashboard(){
  const panel=document.getElementById('tpDashboard'),tiles=panel?.querySelector('.tp-real-tools');if(!tiles)return;
  dedupeDashboardTools(tiles);
  const buttons=[...tiles.children].filter(x=>x.tagName==='BUTTON'&&!x.matches('[data-dml],[data-dmc],[data-dmr]'));
  buttons.forEach((button,index)=>{button.dataset.toolPage=String(index<8?0:index<14?1:2+Math.floor((index-14)/8));});
  const pages=Math.max(1,...buttons.map(b=>Number(b.dataset.toolPage)+1)),page=Math.max(0,Math.min(Number(panel.dataset.toolPage)||0,pages-1));
  panel.dataset.toolPage=page;buttons.forEach(b=>b.hidden=Number(b.dataset.toolPage)!==page);
  tiles.style.setProperty('--tp-tool-rows',Math.ceil(buttons.filter(b=>!b.hidden).length/2));
  let pager=panel.querySelector('.tp-tools-pager');if(!pager){pager=document.createElement('nav');pager.className='tp-tools-pager';pager.setAttribute('aria-label','Öğretmen araç sayfaları');(panel.querySelector('.tp-account-settings')||tiles).after(pager);}
  pager.replaceChildren();pager.hidden=pages===1;
  for(const [delta,label] of [[-1,'‹ Önceki'],[1,'Sonraki ›']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=page+delta<0||page+delta>=pages;b.onclick=()=>{panel.dataset.toolPage=page+delta;paginateDashboard();};pager.append(b);if(delta===-1){const s=document.createElement('span');s.setAttribute('aria-live','polite');s.textContent=(page+1)+' / '+pages;pager.append(s);}}
 }
 window.addEventListener('resize',paginateDashboard);
 function teacherDashboardShow(){
  window.dmTeacherToolsActive=true;
  if(!mode)return;
  rememberRoute('panel');teacherHomeHide();
  let panel=document.getElementById('tpDashboard');
  if(!panel){
   panel=document.createElement('section');panel.id='tpDashboard';panel.setAttribute('aria-label','Öğretmen Paneli');
   panel.classList.add('tp-approved');
   panel.innerHTML='<div class="tp-dash-wrap"><header class="tp-dash-hero"><button type="button" data-dash="home" class="tp-approved-brand" aria-label="Ana sayfaya dön">🎓 DijiMedu</button><h1>Öğretmen Paneli</h1><button type="button" data-dash="sync" class="tp-approved-sync" aria-label="Verileri yenile" title="Verileri yenile">↻</button></header><section class="tp-approved-welcome"><div class="tp-approved-intro"><div><h2>Merhaba <span data-approved-name>Öğretmenim</span>!</h2><p>Sınıflarını yönet, öğrencilerinle etkileşimde bulun, öğrenme sürecini birlikte ilerletelim.</p><div class="tp-dash-metrics"><span>👥 <b data-dash-students>—</b> Öğrenci</span><span>🏫 <b data-dash-classes>—</b> Sınıf</span></div></div><span class="tp-approved-art tp-approved-papi" role="img" aria-label="Papi öğretmen maskotu"></span></div><div class="tp-approved-code"><span>Öğretmen kodun:</span><b data-approved-code>—</b><button type="button" data-dash="copyCode">▢ Kopyala</button></div><div class="tp-approved-invite"><button type="button" data-dash="invite">🔗 Davet Linki</button><button type="button" data-dash="students">♟ Öğrenci Ekle</button></div><p role="status" class="tp-dash-status">Öğretmen bilgileri yükleniyor…</p></section><nav class="tp-approved-shortcuts" aria-label="Sınıf etkinlikleri"><button type="button" data-dash="games"><span class="tp-approved-art tp-art-game" aria-hidden="true"></span>Oyunlar <span>›</span></button><button type="button" data-dash="homework"><span class="tp-approved-art tp-art-clipboard" aria-hidden="true"></span>Ödevler <span>›</span></button><button type="button" data-dash="tools"><span class="tp-approved-art tp-art-gear" aria-hidden="true"></span>Araçlar</button></nav><section class="tp-dash-main"><h2><span aria-hidden="true">▣</span> Araçlar</h2><div class="tp-dash-tiles tp-real-tools"><button type="button" data-dash="league"><span class="tp-tool-fallback-icon" aria-hidden="true">🏆</span><strong>Sınıfım</strong><i aria-hidden="true">›</i></button><button type="button" data-dash="homework"><span class="tp-approved-art tp-art-pencil" aria-hidden="true"></span><strong>Ödev Ver</strong><i aria-hidden="true">›</i></button><button type="button" data-dash="studentDetails"><span class="tp-approved-art tp-art-key" aria-hidden="true"></span><strong>Öğrenci Şifresi Değiştir</strong><i aria-hidden="true">›</i></button><button type="button" data-dash="oral"><span class="tp-approved-art tp-art-mic" aria-hidden="true"></span><strong>Sözlü Yap</strong><i aria-hidden="true">›</i></button></div></section><details class="tp-account-settings"><summary><span class="tp-approved-art tp-art-gear" aria-hidden="true"></span><strong>Hesap ve Ayarlar</strong><span class="tp-settings-chevron" aria-hidden="true">⌄</span></summary><div class="tp-dash-menu"><button type="button" data-dash="smartboards">🖥️ Akıllı Tahtada Aç / Yönet</button><button type="button" data-dash="code">Giriş Kodunu Değiştir</button><button type="button" data-dash="studentDetails">Öğrenci Şifresi Değiştir</button><button type="button" data-dash="switchAccount">Hesap Değiştir</button><button type="button" data-dash="settings">Ayarlar</button><button type="button" data-dash="plans">Öğretmen Paketleri</button><button type="button" data-dash="logout" class="tp-dash-logout">Çıkış Yap</button></div><div data-teacher-identity></div></details></div>';
   document.body.append(panel);
   panel.addEventListener('click',e=>{const b=e.target.closest('[data-dash]');if(b)teacherDashboardAction(b.dataset.dash);});
   // Existing admin student-management controls use the same class-creation workspace.
   panel.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button||button.closest('[data-dash]'))return;
    const label=String(button.textContent||'').trim().toLocaleLowerCase('tr-TR');
    if(/öğrenci hesaplarını yönet|öğrenci hesabı ekle/.test(label)){
     e.preventDefault();e.stopPropagation();openBulkStudents();
    }
   },true);
  }
  document.documentElement.classList.remove('tp-home-starting');document.getElementById('tpTeacherEmergency')?.remove();document.body.classList.remove('tp-legacy-child-open');panel.classList.add('is-visible');document.body.classList.add('tp-dash-active');observeTeacherChildren();teacherDock();void prepareTeacherTools().catch(showTeacherToolError);
  document.querySelector('[data-tp-home-nav]')?.classList.remove('active');
  document.querySelector('#bottomNavMobile [data-tp-panel-nav]')?.classList.add('active');
 }
 function teacherDashboardHide(){window.dmTeacherToolsActive=false;document.body.classList.remove('tp-legacy-child-open');document.getElementById('ogretmenMenuModal')?.classList.remove('dm-teacher-open');document.body.classList.remove('tp-legacy-inline');document.getElementById('ogretmenMenuModal')?.style.setProperty('display','none');document.getElementById('tpDashboard')?.classList.remove('is-visible');document.body.classList.remove('tp-dash-active');}
 window.dmTeacherBulkStudentsOpen = () => openBulkStudents();
 function openBulkStudents(classroom, onSaved, bulk=false){
  // Approved compact student-entry design; keep existing creation API and validation.
  const row=(n)=>'<div class="tp-pupil-row" data-pupil-row><span class="tp-pupil-num">'+n+'</span><label><span>Kullanıcı adı</span><input name="pupil_user" autocomplete="off" maxlength="20" aria-label="'+n+'. öğrencinin kullanıcı adı" placeholder="ogrenci'+String(n).padStart(2,'0')+'"></label><label><span>Başlangıç şifresi</span><input name="pupil_pass" type="password" autocomplete="new-password" minlength="6" maxlength="64" aria-label="'+n+'. öğrencinin başlangıç şifresi" placeholder="En az 6 karakter"></label><button type="button" class="tp-pupil-remove" aria-label="'+n+'. öğrenciyi kaldır">×</button></div>';
  const v=sheet('👥 Öğrenci Ekle','<p class="tp-bulk-intro">Sınıfını seç, öğrenci hesaplarını oluştur. Kullanıcı adlarında gerçek isim kullanma.</p><div class="tp-bulk-defaults"><label>Sınıf<select name="sinif">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'" '+(i===4?'selected':'')+'>'+(i+1)+'. sınıf</option>').join('')+'</select></label><label>Şube<input name="sube" value="A" required maxlength="10" placeholder="A"></label></div><details class="tp-bulk-extra"><summary>🏫 Okul bilgisi (isteğe bağlı)</summary><label>Okul<input name="okul" maxlength="120" placeholder="Okul adı"></label></details><div class="tp-pupil-title"><h2 class="tp-pupil-heading">👥 Öğrenciler</h2><span data-pupil-count>1 / 50</span></div><div class="tp-pupil-rows">'+row(1)+'</div><div class="tp-pupil-actions"><button type="button" data-add-pupils="1">＋ Öğrenci</button><button type="button" data-add-pupils="5">＋ 5 satır</button><button type="button" data-add-pupils="10">＋ 10 satır</button></div><div class="tp-pupil-options"><label class="tp-pupil-common"><input type="checkbox" name="common_pass"> Hepsine aynı şifre</label><label class="tp-pupil-common"><input type="checkbox" name="reveal_pass"> Şifreleri göster</label></div><label class="tp-pupil-shared" hidden>Ortak başlangıç şifresi<input name="shared_pass" type="password" minlength="6" maxlength="64" placeholder="En az 6 karakter"></label><p class="tp-pupil-hint">🔒 Öğrenciler öğretmen hesabına otomatik bağlanır. Şifreleri güvenli paylaş.</p><div class="tp-bulk-save"><button class="tp-primary" type="submit">Öğrencileri kaydet</button></div>');
  if(classroom){
   v.form.elements.sinif.value=String(classroom.classNo);
   v.form.elements.sube.value=classroom.branch;
   v.form.elements.sinif.disabled=true;
   v.form.elements.sube.readOnly=true;
  }
  if(bulk)v.shade.querySelector('h1').textContent='Toplu üyelik aç';
  v.shade.classList.add('tp-bulk-shade');
  v.form.closest('.tp-card')?.classList.add('tp-bulk-card');
  const list=v.form.querySelector('.tp-pupil-rows'),common=v.form.querySelector('[name="common_pass"]'),shared=v.form.querySelector('.tp-pupil-shared'),reveal=v.form.querySelector('[name="reveal_pass"]');
  const update=()=>{
   const rows=[...list.querySelectorAll('[data-pupil-row]')];
   rows.forEach((r,i)=>{r.querySelector('.tp-pupil-num').textContent=String(i+1);r.querySelector('.tp-pupil-remove').disabled=rows.length===1;const pass=r.querySelector('[name="pupil_pass"]');pass.disabled=common.checked;pass.required=false;pass.type=reveal.checked?'text':'password';});
   shared.hidden=!common.checked;shared.querySelector('input').required=common.checked;shared.querySelector('input').type=reveal.checked?'text':'password';
   v.form.querySelectorAll('[data-add-pupils]').forEach(b=>b.disabled=rows.length>=50);
   const counter=v.form.querySelector('[data-pupil-count]');if(counter)counter.textContent=rows.length+' / 50';
  };
  v.form.querySelectorAll('[data-add-pupils]').forEach(b=>b.onclick=()=>{
   const count=Math.min(Number(b.dataset.addPupils),50-list.children.length);
   for(let i=0;i<count;i++)list.insertAdjacentHTML('beforeend',row(list.children.length+1));
   update();
  });
  list.addEventListener('click',e=>{if(e.target.closest('.tp-pupil-remove')){e.target.closest('[data-pupil-row]').remove();update();}});
  common.onchange=update;reveal.onchange=update;update();
  if(bulk)v.form.querySelector('[data-add-pupils="5"]').click();
  submit(v,async f=>{
   const cls=classroom?.classNo??Number(f.get('sinif')),branch=classroom?.branch??String(f.get('sube')||'').trim(),school=String(f.get('okul')||'').trim();
   const input=[...list.querySelectorAll('[data-pupil-row]')].map((r,i)=>({i,kullanici:r.querySelector('[name="pupil_user"]').value.trim(),sifre:common.checked?shared.querySelector('input').value:r.querySelector('[name="pupil_pass"]').value}));
   const rows=input.filter(r=>r.kullanici||r.sifre);
   if(!rows.length||rows.length>50)throw Error('1–50 öğrenci gir.');
   const usernames=new Set();
   const ogrenciler=rows.map(r=>{
    if(!r.kullanici||!r.sifre)throw Error((r.i+1)+'. öğrencinin kullanıcı adı ve şifresi zorunlu.');
    if(r.sifre.length<6||r.sifre.length>64)throw Error((r.i+1)+'. öğrencinin şifresi 6–64 karakter olmalı.');
    const key=r.kullanici.toLocaleLowerCase('tr-TR');
    if(usernames.has(key))throw Error(r.kullanici+' aynı listede tekrar ediyor.');
    usernames.add(key);
    return {kullanici:r.kullanici,sifre:r.sifre,sinif:cls,sube:branch,okul:school};
   });
   const result=await api('ogretmenOgrenciOlustur',{ogrenciler});
   v.form.replaceChildren();const msg=document.createElement('p');msg.textContent=result.mesaj||ogrenciler.length+' öğrenci kaydedildi.';v.form.append(msg);onSaved?.();
  });
 }
 let preparingTools=null;
 function canOpenBoard(){
  return mode&&!!state()?.teacherToken;
 }
 // Apply the book defaults once per setup, before the teacher makes a selection.
 function watchLessonGames(grade,unit,isCurrent){
  const completed=new WeakSet(),started=new WeakSet(),frames=new Map();
  const chosen=b=>b.checked||b.getAttribute('aria-pressed')==='true';
  function preset(root,gradeKey,unitKey){
   if(!root)return;
   const pills=root.querySelector('#grade-picks');
   const select=pills||root.querySelector(gradeKey);
   const key=select?.hasAttribute('data-hc-grade')?root:select;
   if(!key||completed.has(key)||select.disabled)return;
   if(!started.has(key)){
    if(pills){
     const choice=Array.from(pills.children).find(b=>parseInt(b.textContent,10)===grade);
     if(!choice||choice.disabled)return;
     started.add(key);
     if(!chosen(choice))choice.click();
    }else if(select.options){
     if(!Array.from(select.options).some(o=>Number(o.value)===grade))return;
     started.add(key);
     select.value=String(grade);
     select.dispatchEvent(new Event('change',{bubbles:true}));
    }else{
     const b=root.querySelector('[data-hc-grade="'+grade+'"]');
     if(!b||b.disabled)return;
     started.add(key);b.click();
    }
   }
   const choices=()=>Array.from(root.querySelectorAll(pills?'#unit-picks button':unitKey));
   const units=choices(),first=units[0];
   if(!first||first.disabled)return;
   if(first.options){
    if(!Array.from(first.options).some(o=>Number(o.value)===unit))return;
    completed.add(key);
    first.value=String(unit);first.dispatchEvent(new Event('change',{bubbles:true}));
    return;
   }
   const number=b=>pills?parseInt(b.textContent,10):Number(b.dataset.unit||b.value);
   const target=units.find(b=>number(b)===unit);
   if(!target||target.disabled)return;
   completed.add(key);
   const all=root.querySelector('#unit-chips .all-chip');
   if(all){all.click();target.click();return;}
   if(root.querySelector('#units button[data-unit]')&&units.length>1&&units.every(chosen)){
    target.click();return;
   }
   if(!chosen(target))target.click();
   // Some games rebuild their unit buttons after each selection.
   for(const b of units){
    if(number(b)===unit)continue;
    const other=choices().find(x=>number(x)===number(b));
    if(other&&chosen(other))other.click();
   }
  }
  function scan(){
   if(!isCurrent())return;
   for(const [selector,field,units] of [
    ['.kt-classroom .kt-setup','select[name=grade]','input[name=unit]'],
    ['#halatCekmeOverlay','[data-hc-grade]','[data-hc-units] input'],
    ['#papiCards','#pcGrade','#pcUnit'],['#wordWheel','#wwGrade','#wwUnit'],
    ['.dm-sr-overlay','select[data-class]','[data-units] input,[data-units] button'],
    ['#kelimeGolu','select[data-grade]','[data-units] input']
   ])preset(document.querySelector(selector),field,units);
   for(const [frame,watch] of frames)if(!frame.isConnected){watch.disconnect();frames.delete(frame);}
   for(const frame of document.querySelectorAll('#dmCastleWarsOverlay iframe,dialog iframe[src*="papi-dortnala/"],dialog iframe[src*="papi-balikci-sinif/"],dialog iframe[src*="papi-balon-duellosu/"]')){
    if(frames.has(frame))continue;
    const watch=new MutationObserver(()=>apply());
    const apply=()=>{
     const doc=frame.contentDocument;
     if(!doc||!isCurrent())return;
     preset(doc,'#opt-grade,#grade','#unit-chips [data-unit],#units button[data-unit]');
     if(completed.has(doc.querySelector('#grade-picks')||doc.querySelector('#opt-grade,#grade')))watch.disconnect();
    };
    const load=()=>{
     if(!frames.has(frame)||!frame.contentDocument)return;
     watch.disconnect();watch.observe(frame.contentDocument,{childList:true,subtree:true});apply();
    };
    frames.set(frame,watch);frame.addEventListener('load',load,{once:true});load();
   }
  }
  // Skip score, countdown and canvas updates during the game.
  const controls='select,option,iframe,[data-hc-grade],input[name=unit],[data-unit],input[type=checkbox]';
  const observer=new MutationObserver(records=>{
   if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches(controls)||n.querySelector(controls)))))scan();
  });
  observer.observe(document.body,{childList:true,subtree:true});
  return ()=>{observer.disconnect();for(const watch of frames.values())watch.disconnect();frames.clear();};
 }
 function openLesson(route,{grade,unit,page,resume,isCurrent}){
  if(route==='print'){
   const workspace=window.dmTeacherWorkspace;
   if(!workspace?.openBookWorksheet)throw Error('İçerik Oluştur henüz yüklenmedi. Sayfayı yenile.');
   workspace.openBookWorksheet({grade,unit});
   const picker=document.getElementById('dmWorksheetDialog');
   if(!picker?.open)throw Error('İçerik Oluştur açılamadı.');
   picker.addEventListener('close',resume,{once:true});
   return ()=>picker.removeEventListener('close',resume);
  }
  if(!['games','study'].includes(route))throw Error('Araç bulunamadı.');
  const back=document.createElement('button');
  back.type='button';back.className='tb-back-to-book';
  back.textContent='Kitaba dön · '+page;
  back.onclick=resume;
  document.body.append(back);
  const stop=route==='games'?watchLessonGames(grade,unit,isCurrent):null;
  teacherDestination(route);
  return ()=>{stop?.();back.remove();};
 }
 function currentTeacherTab(){
  if(document.body.classList.contains('tp-league-active'))return 'league';
  if(document.body.classList.contains('tp-home-active'))return 'home';
  return state()?.route==='study'?'study':state()?.route==='games'?'games':'home';
 }
 let openingBoard=false;
 async function openTeacherBoard(initialSelection){
  const token=state()?.teacherToken;
  const isCurrent=()=>canOpenBoard()&&token===state()?.teacherToken;
  if(!isCurrent()||openingBoard)return;
  openingBoard=true;
  try{
   const parked=document.querySelector('dialog.teacher-board:not([open])');
   if(parked?.resumeLesson){parked.resumeLesson();return;}
   if(document.querySelector('dialog.teacher-board[open]'))return;
   const previousTab=currentTeacherTab();
   const onClose=()=>{
    if(currentTeacherTab()===previousTab)return;
    window.dmTeacherLeagueClose?.();
    if(previousTab==='league')window.dmTeacherLeagueOpen?.();
    else if(previousTab==='home')teacherHomeShow();
    else teacherDestination(previousTab);
   };
   const boardCss=new URL('teacher-board/board.css?v=827',document.baseURI).href;
   if(!document.querySelector('link[href="'+boardCss+'"]')){
    const hint=document.createElement('link');
    hint.rel='preload';hint.as='style';hint.href=boardCss;
    hint.onerror=()=>hint.remove();document.head.append(hint);
   }
   const {openBoard}=await import('./teacher-board/board.js?v=20261223-word-search');
   await openBoard({openLesson,onClose,initialSelection,editionPage:async(book,page,kind)=>{
    if(!isCurrent())throw Error('Öğretmen oturumu sona erdi.');
    const response=await nativeFetch(endpoint.replace(/diji-api$/,'teacher-board-assets'),{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({book,page,t:token,kind}),
      signal:AbortSignal.timeout(23000)
    });
    const contentType=kind==='audio'?'audio/mpeg':'image/webp';
    if(!response.ok||!isCurrent()||!response.headers.get('content-type')?.startsWith(contentType))
      throw Error(kind==='audio'?'Dinleme kaydı açılamadı.':'Sayfa açılamadı.');
    const blob=await response.blob();
    if(kind!=='audio')return blob;
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    });
   },request:(action,data)=>api(action,data,token),isCurrent});
  }catch(error){window.yoToast?.(error.message||'Sunumlar açılamadı.');}
  finally{openingBoard=false;}
 }
 const teacherChildren='.rubric-modal,.cog-perde,.sm-overlay,.dm-member-overlay,.dm-account-overlay,.dm-perde,.yo-modal,.yo-perde,#yoModalPerde,#omSifreModal,#odModal,.game-modal-overlay,.gso-overlay,#dmTeacherOral,.dm-teacher-child';
 function teacherToolVisible(){
  return [...document.querySelectorAll(teacherChildren)].some(el=>{
   if(el.id==='ogretmenMenuModal'||el.id==='sifreModal'||el.hidden||el.closest('[hidden],[aria-hidden="true"],[inert],.tp-shade'))return false;
   const style=getComputedStyle(el),rect=el.getBoundingClientRect();
   return style.display!=='none'&&style.visibility==='visible'&&Number(style.opacity)>0&&rect.width>0&&rect.height>0&&rect.bottom>0&&rect.right>0&&rect.top<innerHeight&&rect.left<innerWidth;
  });
 }
 function observeTeacherChildren(){
  const sync=()=>{const visible=document.body.classList.contains('tp-dash-active')&&!document.body.classList.contains('tp-league-active')&&teacherToolVisible();document.body.classList.toggle('tp-legacy-child-open',visible);const menu=document.getElementById('ogretmenMenuModal');if(menu?.style.display==='flex')menu.style.display='none';};
  requestAnimationFrame(sync);
  if(window.tpLegacyToolObserver)return;
  let queued=false;window.tpLegacyToolObserver=new MutationObserver(()=>{if(queued||pauseTeacherUpdates())return;queued=true;requestAnimationFrame(()=>{queued=false;if(!pauseTeacherUpdates())sync();});});
  document.addEventListener("dm:game-playing",e=>{if(!e.detail.playing)requestAnimationFrame(sync);});
  window.tpLegacyToolObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class','hidden','inert']});
 }
 function showTeacherToolError(error){const status=document.querySelector('.tp-dash-status');if(status)status.textContent='Öğretmen verileri yüklenemedi: '+(error.message||'Bağlantıyı kontrol edip Verileri yenile düğmesine bas.');}
 async function prepareTeacherTools(){
  if(preparingTools)return preparingTools;
  const token=state()?.teacherToken;if(!token)throw Error('Öğretmen oturumu bulunamadı. Kodla tekrar giriş yap.');
  preparingTools=(async()=>{
   const [info,rows,clsData]=await Promise.all([api('ogretmenBilgim',{},token),api('',{},token),nativeFetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-classes',{method:'POST',headers:{'content-type':'application/json','x-diji-token':token},body:JSON.stringify({action:'list'})}).then(r=>r.json()).catch(()=>null)]);
   if(token!==state()?.teacherToken)throw Error('Öğretmen hesabı değişti. Paneli yeniden aç.');
   if(!Array.isArray(rows))throw Error('Öğrenci listesi alınamadı. Verileri yenileyerek tekrar dene.');
   // Use the exact legacy dataset and selection controls, including the empty-list case.
   globalDataCache=rows;
   const pupils=rows.filter(x=>x.ogrenci&&String(x.ogrenci).toLowerCase()!=='teacher');
   const approvedName=document.querySelector('[data-approved-name]'),approvedCode=document.querySelector('[data-approved-code]');
   if(approvedName)approvedName.textContent=info.adSoyad||info.kullanici||'Öğretmenim';
   if(approvedCode)approvedCode.textContent=info.kod||'—';
   const studentsCount=document.querySelector('[data-dash-students]'),classesCount=document.querySelector('[data-dash-classes]');
   if(clsData?.ok&&Array.isArray(clsData.classes)){
    const ids=new Set();
    for(const c of clsData.classes){for(const s of (c?.students||[])){if(s?.id)ids.add(s.id);}}
    for(const s of (clsData.unassigned||[])){if(s?.id)ids.add(s.id);}
    if(studentsCount)studentsCount.textContent=String(ids.size);
    if(classesCount)classesCount.textContent=String(clsData.classes.length);
   }else{
    if(studentsCount)studentsCount.textContent=String(pupils.length);
    if(classesCount)classesCount.textContent=String(new Set(pupils.map(x=>String(x.Sinif||x.sinif||'')+'|'+String(x.Sube||x.sube||'').trim().toLocaleUpperCase('tr-TR')).filter(x=>x!=='|')).size);
   }
   sessionStorage.setItem('ing_ogr_token',token);
   sessionStorage.setItem('ing_ogr_ad',info.adSoyad||info.kullanici||'');
   sessionStorage.setItem('ing_ogr_yonetici',info.yonetici?'1':'');
   window.ogretmenSelectDoldur?.();window.yoOgretmenButonlariEkle?.();window.dmTeacherWorkspace?.prepare?.();
   await window.dmRefreshTeacherIdentity?.(info);
   const tiles=document.querySelector('#tpDashboard .tp-real-tools');
   const verifiedAdmin=info.yonetici===true;
   const owner=verifiedAdmin&&info.kullanici==='teacher';
   window.dmTeacherAnnouncementOwner=owner&&!smartboardMode;
   window.dmTeacherVerifiedAdmin=verifiedAdmin;window.dmTeacherVerifiedAdminToken=token;window.dispatchEvent(new Event('dm:teacher-admin-role-verified'));
   if(tiles&&!verifiedAdmin)tiles.querySelectorAll('[data-native-title]').forEach(button=>button.remove());
   const connections=tiles?.querySelector('[data-dash="teacherConnections"]');
   teacherDock();
   if(!owner)connections?.remove();
   if(!window.dmTeacherAnnouncementOwner)tiles?.querySelector('[data-dash="announcements"]')?.remove();
   if(tiles&&verifiedAdmin){
    if(window.dmTeacherAnnouncementOwner&&!tiles.querySelector('[data-dash="announcements"]')){
     const button=document.createElement('button');
     button.type='button';
     button.dataset.dash='announcements';
     button.innerHTML='<span class="tp-tool-fallback-icon" aria-hidden="true">📣</span><strong>Duyuru Yap</strong><i aria-hidden="true">›</i>';
     tiles.append(button);
    }
    if(owner&&!connections){
     const button=document.createElement('button');
     button.type='button';
     button.dataset.dash='teacherConnections';
     button.innerHTML='<span class="tp-tool-fallback-icon" aria-hidden="true">👥</span><strong>Öğretmen–Öğrenci Bağlantıları</strong><i aria-hidden="true">›</i>';
     tiles.append(button);
    }
    await decorate();
    const existing=[...tiles.querySelectorAll('[data-dash]')].map(b=>b.dataset.dash),patterns={league:/^sınıfım$/i,classes:/^sınıflarım$/i,classReports:/sınıf raporları/i,homework:/ödev ver/i,rubric:/rubrik/i,performance:/ders içi performans/i,announcements:/duyurular/i,weak:/zayıf noktalar/i,parent:/veli özetleri/i,studentDetails:/öğrenci şifresi/i,exams:/seviye sınavı/i,oral:/sözlü yap/i};
    for(const target of document.querySelectorAll('#ogretmenMenuModal button.ogretmen-menu-btn')){
     const title=String(target.dataset.dmTeacherTitle||target.querySelector('.dm-teacher-card-title')?.textContent||target.textContent).trim();
     if(/öğretmen erişim onayları|hediye üyelik|reklam ayarları|bildirim gönder|rapor|rubrik|ders içi performans|zayıf noktalar|veli özet|seviye sınavı/i.test(title))continue;
     if(existing.some(key=>patterns[key]?.test(title.toLocaleLowerCase('tr-TR')))||['league','classes','classReports'].includes(canonicalDashboardTool(title)))continue;
     if([...tiles.querySelectorAll('[data-native-title]')].some(b=>b.dataset.nativeTitle===title))continue;
     const b=document.createElement('button');b.type='button';b.dataset.nativeTitle=title;
      const icon=document.createElement('span'),label=document.createElement('strong'),arrow=document.createElement('i');
      const iconByTitle=[[/hediye üyelik/,'🎁'],[/reklam ayarları/,'📺'],[/bildirim gönder/,'🔔'],[/candy papiş/,'🍬'],[/kaptan pilot papi/,'✈️'],[/block papi/,'🧱'],[/papizzle/,'💎'],[/öğretmenler/,'👥'],[/öğrenci hesaplarını yönet/,'🔐'],[/üye iletişim/,'📇']];
      const nativeTitle=title.toLocaleLowerCase('tr-TR');
      icon.className='tp-tool-fallback-icon';icon.textContent=iconByTitle.find(([re])=>re.test(nativeTitle))?.[1]||'🛠️';
      icon.setAttribute('aria-hidden','true');label.textContent=title;arrow.textContent='›';arrow.setAttribute('aria-hidden','true');b.append(icon,label,arrow);b.onclick=()=>{window.dmTeacherToolsActive=true;target.click();observeTeacherChildren();};tiles.append(b);
    }
   }
   const slot=document.querySelector('[data-teacher-identity]'),card=document.getElementById('cogOgretmenKart');
   if(slot&&card){
    if(card.parentElement!==slot)slot.replaceChildren(card);
    // Keep the native handlers for header actions, but avoid a second set of buttons.
    for(const id of ['cogK1','cogK2','cogCreateStudents']){
     const action=card.querySelector('#'+id);if(action){action.hidden=true;action.style.setProperty('display','none','important');}
    }
    card.querySelectorAll(':scope > b,:scope > small,.kod').forEach(node=>node.hidden=true);
    const extra=card.querySelector(':scope > div'),actions=extra?[...extra.querySelectorAll('button')]:[];
    card.hidden=!actions.some(b=>!b.hidden&&b.style.display!=='none');
   }
   tiles?.querySelectorAll('[data-native-title]').forEach(b=>{if(/öğretmen erişim onayları/i.test(b.dataset.nativeTitle||''))b.remove();});
   const status=document.querySelector('.tp-dash-status');if(status)status.textContent='';
   dedupeDashboardTools(tiles);paginateDashboard();requestAnimationFrame(paginateDashboard);return rows;
  })();
  try{return await preparingTools;}finally{preparingTools=null;}
 }
 async function legacyTool(pattern){
  if(window.dmTeacherToolOpening)return;
  window.dmTeacherToolOpening=true;window.dmTeacherToolsActive=true;
  const buttons=[...document.querySelectorAll('#tpDashboard [data-dash]')];buttons.forEach(b=>b.disabled=true);
  try{
   await prepareTeacherTools();
   const menu=document.getElementById('ogretmenMenuModal');
   const target=[...(menu?.querySelectorAll('button.ogretmen-menu-btn')||[])].find(b=>pattern.test(String(b.dataset.dmTeacherTitle||b.querySelector('.dm-teacher-card-title')?.textContent||b.textContent||'').toLocaleLowerCase('tr-TR')));
   if(!target)throw Error('İlgili öğretmen aracı henüz hazır değil. Verileri yenileyerek tekrar dene.');
   target.click();
   if(menu){menu.classList.remove('dm-teacher-open');menu.style.setProperty('display','none');}
   observeTeacherChildren();
  }catch(error){showTeacherToolError(error);}
  finally{window.dmTeacherToolOpening=false;buttons.forEach(b=>b.disabled=false);}
 }
 async function chooseTeacherStudent(title,next){
  const v=sheet(title,'<p>Yalnızca hesabına bağlı öğrencileri seçebilirsin.</p><label>Sınıf<select name="grade"><option value="">Tüm sınıflar</option>'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'. sınıf</option>').join('')+'</select></label><label>Öğrenci<select name="studentId" required><option value="">Öğrenci seç</option></select></label><button class="tp-primary">Devam Et</button>');
  let data=[];
  try{const r=await api('teacherPortalStudents');data=r.items||[];}catch(e){v.error(e.message);}
  const select=v.form.elements.studentId,fill=()=>{const grade=v.form.elements.grade.value;select.replaceChildren(new Option('Öğrenci seç',''));data.filter(x=>!grade||String(x.class_no||'')===grade).forEach(x=>select.add(new Option((x.full_name||x.username)+' · '+(x.class_no||'?')+'. sınıf',x.id)));};
  v.form.elements.grade.onchange=fill;fill();
  submit(v,async form=>{const student=data.find(x=>x.id===form.get('studentId'));if(!student)throw Error('Bağlı bir öğrenci seç.');v.close();await next(student);});
 }
 async function refreshTeacherStats(){
  const panel=document.getElementById('tpDashboard');if(!panel)return;
  const tok=state()?.teacherToken;
  try{
   const clsData=tok?await nativeFetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-classes',{method:'POST',headers:{'content-type':'application/json','x-diji-token':tok},body:JSON.stringify({action:'list'})}).then(r=>r.json()).catch(()=>null):null;
   if(clsData?.ok&&Array.isArray(clsData.classes)){
    const ids=new Set();
    for(const c of clsData.classes){for(const s of (c?.students||[])){if(s?.id)ids.add(s.id);}}
    for(const s of (clsData.unassigned||[])){if(s?.id)ids.add(s.id);}
    panel.querySelector('[data-dash-students]').textContent=String(ids.size);
    panel.querySelector('[data-dash-classes]').textContent=String(clsData.classes.length);
    return;
   }
   const result=await api('teacherPortalStudents');const students=result.items||[];
   panel.querySelector('[data-dash-students]').textContent=String(students.length);
   panel.querySelector('[data-dash-classes]').textContent=String(new Set(students.map(s=>[s.class_no,String(s.branch||'').trim().toLocaleUpperCase('tr-TR')].join('|')).filter(x=>!x.startsWith('|'))).size);
  }catch(e){console.warn('[Teacher panel summary]',e);}
 }
 function openTeacherCodeSync(){
  const v=sheet('🔄 Verileri Otomatik Çek','<p>Öğrencilerin öğretmenine bağlanırken kullandığı öğretmen kodunu gir. Yalnızca senin doğrulanmış öğretmen hesabına ait kod kabul edilir.</p><label>Öğretmen bağlantı kodu<input name="teacherCode" autocomplete="off" required maxlength="32" placeholder="Öğretmen kodun"></label><button type="submit" class="tp-primary">Kodumu Doğrula ve Verileri Çek</button>');
  submit(v,async values=>{
   const code=String(values.get('teacherCode')||'').trim();if(!code)throw Error('Öğretmen bağlantı kodunu gir.');
   const result=await api('teacherPortalSyncStudents',{code});
   v.form.replaceChildren();
   const p=document.createElement('p');p.textContent=(result.count||0)+' bağlı öğrenci bulundu. Öğretmen paneli verileri güncellendi.';v.form.append(p);
   await refreshTeacherStats();
  });
 }

 async function pickClass(title,done){
  const v=sheet(title,'<label>Sınıf<select name="grade">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'. sınıf</option>').join('')+'</select></label><button type="submit" class="tp-primary">Raporu Göster</button>');
  submit(v,async f=>{const grade=Number(f.get('grade'));v.close();await done(grade);});
 }
 function showClassAnalytics(title,grade,report){
  const v=sheet(title,'<div class="tp-class-analytics"><p data-summary></p><h3>En çok yanlış yapılan oyun türleri</h3><div data-games></div><h3>Bu hafta oyun çalışması olmayan öğrenciler</h3><div data-inactive></div><h3>Öğrencilerin haftalık gelişimi</h3><div data-students></div><button type="button" data-copy>Haftalık özeti kopyala</button></div>');
  const summary='Sınıf '+grade+' · Oyunlar: '+report.summary.plays+' · Doğru: '+report.summary.correct+' · Yanlış: '+report.summary.wrong+' · Ortalama toplam XP: '+report.summary.averageXp;
  v.shade.querySelector('[data-summary]').textContent=summary;
  const games=v.shade.querySelector('[data-games]');(report.summary.wrongByGame||[]).forEach(([key,count])=>{const p=document.createElement('p');p.textContent=key+' — '+count+' yanlış';games.append(p);});
  if(!games.childNodes.length)games.textContent='Bu hafta oyun verisi bulunamadı.';
  v.shade.querySelector('[data-inactive]').textContent=report.inactive.length?report.inactive.join(', '):'Tüm öğrenciler bu hafta oyun çalışması yapmış.';
  const list=v.shade.querySelector('[data-students]');
  report.students.forEach(st=>{const p=document.createElement('p');p.textContent=st.name+' · XP: '+(st.xp||0)+' · Oyun: '+st.plays;list.append(p);});
  v.shade.querySelector('[data-copy]').onclick=()=>{const text=[summary,'Yanlış yapılan oyunlar: '+(report.summary.wrongByGame||[]).map(x=>x.join(': ')).join(', '),'Çalışma yapmayanlar: '+report.inactive.join(', '),...report.students.map(x=>x.name+': '+x.plays+' oyun, '+x.xp+' XP')].join('\n');navigator.clipboard?.writeText(text);};
 }
 function classroom(){if(window.dmTeacherOwnedTools?.reports)return window.dmTeacherOwnedTools.reports();window.yoToast?.('Raporlar yüklenemedi. Sayfayı yenile.');}
 function teacherPerformance(){if(window.dmTeacherOwnedTools?.performance)return window.dmTeacherOwnedTools.performance();window.yoToast?.('Performans ekranı yüklenemedi. Sayfayı yenile.');}
 function teacherRubric(){
  chooseTeacherStudent('Özel Ders Rubrik Değerlendirme',async student=>{
   const fields=[['reading_score','Okuma'],['writing_score','Yazma'],['vocabulary_score','Kelime'],['speaking_score','Konuşma'],['grammar_score','Dil bilgisi']];
   const html='<h3>'+String(student.username).replace(/[<>&]/g,'')+'</h3>'+fields.map(([k,label])=>'<label>'+label+' (0–100)<input type="number" name="'+k+'" min="0" max="100" required value="70"></label>').join('')+'<button class="tp-primary" type="submit">Rubriği Kaydet</button>';
   const v=sheet('Özel Ders Rubrik Değerlendirme',html);
   submit(v,async form=>{const values={studentId:student.id};fields.forEach(([k])=>values[k]=Number(form.get(k)));const r=await api('teacherPortalRubric',values);v.form.textContent='Değerlendirme kaydedildi. Genel ortalama: '+r.average;});
  });
 }
 function teacherStudentDetails(){
  chooseTeacherStudent('Öğrenci Şifresi ve Hesap Bilgileri',async student=>{
   const info=await api('teacherPortalStudentContact',{studentId:student.id});
   const v=sheet('Öğrenci Şifresi ve Hesap Bilgileri','<p data-name></p><p>Öğrenci kendi giriş ekranındaki Şifremi Unuttum seçeneğiyle yeni şifre belirleyebilir. Öğretmen mevcut şifreyi göremez veya değiştiremez. Telefon bilgisi burada güncellenebilir.</p><label>E-posta (salt okunur)<input name="email" readonly></label><label>Telefon<input name="phone" inputmode="tel" maxlength="12"></label><button type="submit" class="tp-primary">Telefonu Kaydet</button>');
   v.shade.querySelector('[data-name]').textContent=student.username;
   v.form.elements.email.value=info.student.email||'';v.form.elements.phone.value=info.student.phone||'';
   submit(v,async form=>{const r=await api('teacherPortalStudentContact',{studentId:student.id,save:true,phone:form.get('phone')});v.form.textContent=r.mesaj;});
  });
 }
 function individualReport(){
  chooseTeacherStudent('Öğrenci Bireysel Raporları',async student=>{
   const v=sheet('Öğrenci Bireysel Raporu','<p>Rapor yükleniyor…</p>');
   try{const report=await api('teacherPortalStudentReport',{studentId:student.id});if(!v.shade.isConnected)return;
    v.form.replaceChildren();const heading=document.createElement('h2');heading.textContent=report.student.fullName||report.student.username;v.form.append(heading);
    const stats=document.createElement('div');stats.className='tp-report-stats';
    for(const [label,value]of [['XP',report.student.xp],['Genel puan',report.student.points],['Çalışma serisi',report.student.streak],['Oyun',report.totals.plays],['Doğru',report.totals.correct],['Yanlış',report.totals.wrong]]){const box=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small');b.textContent=String(value??0);small.textContent=label;box.append(b,small);stats.append(box);}v.form.append(stats);
    const history=document.createElement('div');history.className='tp-report-history';for(const row of report.reports){const p=document.createElement('p');p.textContent=(window.DMTime?.format(row.report_date)||row.report_date)+' · Okuma: '+(row.reading_score??'—')+' · Yazma: '+(row.writing_score??'—')+' · Kelime: '+(row.vocabulary_score??'—')+' · Konuşma: '+(row.speaking_score??'—')+' · Dil bilgisi: '+(row.grammar_score??'—');history.append(p);}if(!history.children.length)history.textContent='Henüz rubrik değerlendirmesi yok.';v.form.append(history);
   }catch(e){v.error(e.message);}
  });
 }
 function teacherDashboardAction(action){
  if(action==='home'){teacherDashboardHide();teacherHomeShow();return;}
  if(action==='sync'){void prepareTeacherTools().catch(showTeacherToolError);return;}
  if(action==='copyCode'||action==='invite'){document.getElementById(action==='copyCode'?'cogK1':'cogK2')?.click();return;}
  if(action==='tools'){document.querySelector('#tpDashboard .tp-dash-main')?.scrollIntoView({block:'nearest',behavior:'smooth'});return;}
  if(action==='league'){window.dmTeacherLeagueOpen?.();return;}
  if(action==='classes'){window.dmTeacherClassesOpen?.();return;}
  if(['classReports','reports','weak','parent','exams','individual'].includes(action)){window.dmTeacherClassroom?.open({tab:action==='parent'?'share':['exams','individual'].includes(action)?'students':'learning'});return;}
  if(action==='logout'){const s=state();Promise.allSettled([api('cikis',{},s?.teacherToken),api('cikis',{},s?.participant?.token)]).finally(()=>window.dmTeacherPortalExit?.());return;}
  if(action==='switchAccount'){window.dmHesapDegistirAc?.();return;}
  if(action==='smartboards'){openSmartboardSessions();return;}
  if(action==='code'){openCodeChange();return;}
  if(action==='settings'){openProfile();return;}
  if(action==='teacherApprovals'){void management();return;}
  if(action==='teacherConnections'){openTeacherConnections();return;}
  if(action==='contacts'){window.dmStudentManagement?.openContacts();return;}
  if(action==='students'){openBulkStudents();return;}
  if(action==='games'||action==='library'){teacherDashboardHide();teacherDestination(action==='games'?'games':'study');return;}
  if(action==='oral'){void openTeacherOral();return;}
  if(action==='announcements'||action==='gameNotices'){
   window.dmGameNotices?.openPublisher(action==='gameNotices'?'solo':'general');
   return;
  }
  if(['performance','homework'].includes(action)){
   const tool={performance:'performance',homework:'legacyHomework'}[action]||'reports';
   const launch=window.dmTeacherWorkspace?.openOwnedTool;
   if(launch)void launch(tool);
   else void Promise.resolve().then(()=>window.dmTeacherOwnedTools[tool]()).catch(()=>window.yoToast?.('Sınıf aracı açılamadı.'));
   return;
  }
  if(action==='studentDetails'){void teacherStudentDetails().catch(showTeacherToolError);return;}
  const map={
   performance:/ders içi performans/i,
   individual:/bireysel rapor|öğrenci ilerleme|öğrenci rapor/i,
   weak:/sınıfın zayıf noktaları|zayıf noktalar/i,
   parent:/haftalık veli özetleri|veli özetleri/i,
   rubric:/rubrik/i,
   studentDetails:/öğrenci şifresi sıfırla|öğrenci bilgileri/i,
   summary:/sınıfımın öğrenme özeti|öğrenme özeti/i,
   exams:/seviye sınavı sonuçları/i,
   registrations:/bekleyen kayıt/i,
   homework:/ödev ver/i,
   reports:/rapor/i
  };
  if(map[action])legacyTool(map[action]);
 }

 function teacherHomeShow(){
  teacherDashboardHide();
  if(!mode)return;
  rememberRoute('home');
  const home=document.getElementById('tpTeacherHome');
  home?.classList.add('is-visible');
  document.body.classList.add('tp-home-active');teacherDock();
  document.querySelector('[data-tp-home-nav]')?.classList.add('active');
  document.dispatchEvent(new Event('dm:teacher-home-visible'));
  if(!document.documentElement.classList.contains('tp-home-starting'))return;
  const link=document.querySelector('link[rel="stylesheet"][href*="teacher-portal.css"]');
  const portalStyleReady=!link||link.sheet?true:new Promise(resolve=>{
   link.addEventListener('load',()=>resolve(true),{once:true});
   link.addEventListener('error',()=>resolve(false),{once:true});
  });
  Promise.all([portalStyleReady,window.dmTeacherWorkspace?.homeStylesReady??true]).then(styles=>{
   if(!home?.classList.contains('is-visible')||!styles.every(Boolean))return;
   document.documentElement.classList.remove('tp-home-starting');
   document.getElementById('tpTeacherEmergency')?.remove();
  });
 }
 function teacherHomeHide(){document.getElementById('tpTeacherHome')?.classList.remove('is-visible');document.body.classList.remove('tp-home-active');document.querySelector('[data-tp-home-nav]')?.classList.remove('active');}
 async function openTeacherOral(){
  const current=state(),teacherToken=current?.teacherToken;
  if(!teacherToken){window.yoToast?.('Sözlü yapmak için öğretmen kodunla giriş yapmalısın.');return;}
  // Oral authentication uses the same teacher session as class creation.
  // Set it every time so newly entered teachers do not depend on opening the legacy dashboard.
  sessionStorage.setItem('ing_ogr_token',teacherToken);
  sessionStorage.setItem('ing_ogr_ad',current?.name||'');
  try{
   if(typeof window.dmTeacherOral?.open!=='function')throw Error('Sözlü ekranı henüz yüklenemedi.');
   await window.dmTeacherOral.open();
  }catch(error){window.yoToast?.(error.message||'Sözlü ekranı açılamadı.');}
 }
 async function navigateFromRemote(route,target={}){
  const waitFor=async find=>{
   for(let attempt=0;attempt<60;attempt++){
    const node=find();
    if(node)return node;
    await new Promise(resolve=>setTimeout(resolve,100));
   }
   throw Error('Öğretmen ekranı hazır değil.');
  };
  const homework=document.getElementById('odModal');
  const changingHomework=!['homework','homework-new','homework-list'].includes(route);
  if(changingHomework&&homework?.style.display==='flex'){
   if(document.getElementById('odVer')?.hasAttribute('data-sending'))throw Error('Ödev gönderiliyor.');
   document.getElementById('odKapat')?.click();
  }
  for(const dialog of document.querySelectorAll('dialog.teacher-board,dialog#dmWorksheetDialog')){
   if(dialog.open){
    await new Promise(resolve=>{
     dialog.addEventListener('close',resolve,{once:true});
     dialog.close();
    });
   }else dialog.querySelector('[data-action="close"]')?.click();
  }
  window.dmTeacherOral?.close?.();
  if(route!=='league')window.dmTeacherLeagueClose?.();
  if(route==='home'){
   window.dersCalisTamEkranKapat?.();window.aktivitelerTamEkranKapat?.();
   teacherHomeShow();
  }else if(['games','class-games','topic-games','study'].includes(route)){
   const study=route==='study';
   if(study)window.dersCalisTamEkranKapat?.();
   teacherDestination(study?'study':'games',0,route==='class-games'?'free':route==='topic-games'?'konu':'all');
   const tab=await waitFor(()=>document.querySelector(study?'#tab-derscalis.active':'#tab-aktiviteler.active'));
   if(!study){
    const category=route==='class-games'?'free':route==='topic-games'?'konu':'all';
    const button=await waitFor(()=>tab.querySelector('[data-gg-party="'+category+'"]'));
    button.click();
   }
  }else if(route==='presentations'){
   await openTeacherBoard(target.book?{book:target.book,unit:Number(target.unit)}:undefined);
   await waitFor(()=>document.querySelector('dialog.teacher-board[open]'));
  }else if(['content','worksheet','lesson-book','theme-pack'].includes(route)){
   const workspace=await waitFor(()=>window.dmTeacherWorkspace);
   workspace.openContent(route);
   await waitFor(()=>document.querySelector('#dmWorksheetDialog[open]'));
  }else if(!changingHomework){
   const workspace=await waitFor(()=>window.dmTeacherWorkspace);
   await workspace.openOwnedTool('legacyHomework');
   await waitFor(()=>homework?.style.display==='flex');
   if(route!=='homework')homework.querySelector('[data-g="'+(route==='homework-list'?'liste':'yeni')+'"]')?.click();
  }else if(route==='league'){
   const open=await waitFor(()=>window.dmTeacherLeagueOpen);
   await open();
  }else if(route==='classes'){
   const open=await waitFor(()=>window.dmTeacherClassesOpen);
   await open();
  }else if(route==='performance'){
   const workspace=await waitFor(()=>window.dmTeacherWorkspace);
   await workspace.openOwnedTool('performance');
  }else if(route==='oral'){
   await openTeacherOral();
  }
 }
 function teacherDestination(action,retry=0,category){
  if(action==='class'){
   if(window.dmTeacherClassesOpen)window.dmTeacherClassesOpen();
   else window.yoToast?.('Sınıf yönetimi yüklenemedi. Sayfayı yenile.');
   return;
  }
  if(action==='panel'){teacherHomeShow();return;}
  if(action==='oral'){void openTeacherOral();return;}
  rememberRoute(action);teacherHomeHide();teacherDashboardHide();teacherDock();
  const id=action==='study'?'tab-derscalis':action==='games'?'tab-aktiviteler':'tab-profile-menu';
  const launch=action==='study'?window.dersCalisTamEkranAc:window.aktivitelerTamEkranAc;
  const target=document.querySelector('#bottomNavMobile [data-ekran="'+id+'"]');
  const recover=error=>{
   if(smartboardMode&&retry<40){setTimeout(()=>teacherDestination(action,retry+1,category),250);return;}
   console.error('[Teacher navigation]',error);
   if(!smartboardMode){teacherHomeShow();window.yoToast?.('Bu ekran açılamadı. Öğretmen ana sayfasına döndün.');}
  };
  try{
   if(typeof launch!=='function'&&!target){
    if(smartboardMode&&retry<40){setTimeout(()=>teacherDestination(action,retry+1,category),250);return;}
    throw Error('Hedef ekran henüz yüklenmedi.');
   }
   if(action==='games')window.dmGamesUI?.enter?.();
   const result=typeof launch==='function'?launch():target.click();
   if(action==='games'&&smartboardMode&&!category)setTimeout(()=>window.dmGamesUI?.changeCategory?.('free'),150);
   if(result&&typeof result.then==='function')result.catch(recover);
  }catch(error){recover(error);}

 }


 // A personal teacher account remains a normal learner for its first tour.
 // A PREVIEW never gets a teacher token. Only the server can issue one after
 // the owner's explicit approval and verified personal email.
 const teacherTools=[
  ['📖','Konu Anlat','Dersleri aç, örneklerle konuyu anlat, akıllı tahtada tekrar yaptır.'],
  ['🎮','Yarışma Yaptır','Öğrencilerinle kelime ve bilgi oyunları oynat, sınıf sonuçlarını gör.'],
  ['🏫','Sınıf Oluştur','Sınıfını düzenle ve öğrencilerini güvenli şekilde bağla.'],
  ['🎤','Sözlü Yap','Öğrencilerin kelime bilgisini değerlendir.'],
  ['📝','Ödev Ver/Verilenler','Ödevleri planla ve tamamlanma durumlarını takip et.'],
  ['📊','Raporlar','Öğrencilerinin güçlü ve gelişecek yönlerini incele.']
 ];
 let teacherAccountToken='',teacherAccount=null,teacherStatusLoading=false,teacherCodeReceipt=null,lastTeacherCodeShown='';
 let branchDialog=null,branchDeferredToken='';
 function handoffPersonal(r){
  if(!r.token||!r.name||r.role!=='ogrenci')throw Error('Kişisel oturum alınamadı.');
  const real=window.dmTeacherDevice?.storage||localStorage;
  if(r.branchStatus==='pending')sessionStorage.setItem('dm_teacher_branch_intent',JSON.stringify({name:r.name,at:Date.now()}));
  sessionStorage.setItem('dm_session_handoff_v1',JSON.stringify({token:r.token,name:r.name,role:'ogrenci',google:false,previous:real.getItem('ing_token')||'',at:Date.now()}));
  const old=state()?.teacherToken;if(old)window.dmTeacherDevice?.forget(old);
  window.dmTeacherDevice?.leave();location.assign('./');
 }
 function clearBranchDialog(){if(branchDialog){branchDialog.remove();branchDialog=null;}}
 function publishTeacherAccount(){document.dispatchEvent(new CustomEvent('dm:teacher-account-status'));renderTeacherSwitch();}
 function teacherAvailable(){return !mode&&teacherAccountToken===teacherToken()&&!!teacherAccount?.teacherAccount&&['pending','english'].includes(teacherAccount.branchStatus);}
 function showBranchDialog(token,explicit=false){
  if(!token||token!==teacherToken()||!teacherAvailable()||teacherAccount.branchStatus!=='pending'||branchDialog||(!explicit&&branchDeferredToken===token))return;
  if(!explicit&&[...document.querySelectorAll('#dmDiscovery,.tp-shade,[role="dialog"][aria-modal="true"]')].some(x=>x.getClientRects().length))return;
  const dialog=document.createElement('dialog');dialog.id='dmTeacherBranchDialog';dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','dmTeacherBranchTitle');
  // The app-wide margin reset also affects native dialogs; explicitly center in the viewport.
  dialog.style.cssText='position:fixed;inset:0;margin:auto;border:0;border-radius:24px;padding:clamp(16px,6vw,26px);width:min(90vw,420px);max-width:calc(100vw - 24px);height:fit-content;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow:auto;overscroll-behavior:contain;color:#233248;background:#fff;box-shadow:0 16px 64px #1a244551;text-align:center;box-sizing:border-box';
  document.body.append(dialog);branchDialog=dialog;
  dialog.addEventListener('cancel',e=>e.preventDefault());
  const render=confirmOther=>{
   dialog.innerHTML='<h2 id="dmTeacherBranchTitle" style="font-size:23px;margin:0 0 14px"></h2><p style="line-height:1.6;margin-bottom:16px"></p><div data-actions style="display:grid;gap:10px"></div><small data-note style="display:block;margin-top:15px;color:#53647a;line-height:1.5"></small><p data-error role="status" aria-live="polite" style="color:#b52b37"></p>';
   dialog.querySelector('h2').textContent=confirmOther?'Kişisel hesabınla devam et':'Öğretmen hesabını doğrula';
   dialog.querySelector('p').textContent=confirmOther?'Öğretmen panelimiz İngilizce öğretmenlerine özel olduğu için öğretmen paneli erişimin kapatılacaktır. Kişisel öğrenme hesabın, ilerlemen, XP’lerin, altınların ve varsa aboneliğin korunacaktır.':'DijiMedu öğretmen paneli İngilizce öğretmenlerine özel olarak hazırlanmıştır. Öğretmen hesabını doğru şekilde kullanmaya devam edebilmen için lütfen branşını doğrula.';
   dialog.querySelector('[data-note]').textContent=confirmOther?'':'Seçimin ne olursa olsun kişisel öğrenme hesabın, ilerlemen ve kazanımların korunacaktır.';
   const add=(label,action,primary=false)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='padding:14px;border-radius:15px;font:inherit;font-weight:700;cursor:pointer;border:1px solid '+(primary?'#ed6058':'#dce2e9')+';background:'+(primary?'#ed6058':'#fff')+';color:'+(primary?'white':'#233248');b.onclick=action;dialog.querySelector('[data-actions]').append(b);};
   const submitChoice=async choice=>{
    const buttons=[...dialog.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
    try{
     const result=await api('teacherPortalBranchDeclare',{choice},token);
     if(token!==teacherToken())return;
     teacherAccount={...teacherAccount,...result};noticeToken='';noticeResult=null;branchDeferredToken='';clearBranchDialog();publishTeacherAccount();
     let intent=null;try{intent=JSON.parse(sessionStorage.getItem('dm_teacher_branch_intent')||'null');}catch{}
     sessionStorage.removeItem('dm_teacher_branch_intent');
     if(choice==='other'){document.getElementById('dmTeacherPreview')?.remove();document.getElementById('rtProfileBackdrop')?.remove();}
     else {scheduleTeacherEmailReminder(token);if(intent?.name===localStorage.getItem('ing_aktifOgrenci')&&Date.now()-intent.at<300000&&result.state==='approved')void openPersonalTeacherPanel();}

    }catch(e){if(dialog.isConnected)dialog.querySelector('[data-error]').textContent=e.message||'Seçim kaydedilemedi. Tekrar dene.';}
    finally{buttons.forEach(b=>b.disabled=false);}
   };
   if(confirmOther){add('Kişisel hesabımla devam et',()=>submitChoice('other'),true);add('Geri dön',()=>render(false));}
   else{add('İngilizce öğretmeniyim',()=>submitChoice('english'),true);add('Farklı bir branştayım',()=>render(true));add('Daha sonra',()=>{branchDeferredToken=token;sessionStorage.removeItem('dm_teacher_branch_intent');clearBranchDialog();});}
  };
  render(false);dialog.showModal();
 }
 // An explicit in-app action must not silently fail if the guide script has not loaded.
 let teacherEmailGuideLoading=null;
 async function openTeacherEmailGuide(source,beforeOpen){
  if(typeof window.dmEmailGuide?.open!=='function'){
   teacherEmailGuideLoading ||= new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='email-guide.js?v=20261228-teacher-guide-fix';
    const timer=setTimeout(()=>{script.remove();reject(Error('Rehber yüklenemedi. Tekrar dene.'));},10000);
    script.onload=()=>{clearTimeout(timer);resolve();};
    script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Rehber yüklenemedi. Tekrar dene.'));};
    document.head.append(script);
   }).finally(()=>{teacherEmailGuideLoading=null;});
   await teacherEmailGuideLoading;
  }
  if(typeof window.dmEmailGuide?.open!=='function')throw Error('Rehber şu anda açılamadı. Tekrar dene.');
  beforeOpen?.();
  window.dmEmailGuide.open(source);
 }
 let teacherEmailReminderChecked=false,teacherEmailReminderScheduled=false;
 async function scheduleTeacherEmailReminder(token){
  if(mode||teacherEmailReminderChecked||teacherEmailReminderScheduled||!teacherAccount?.teacherAccount||teacherAccount.branchStatus!=='english'||!token)return;
  teacherEmailReminderScheduled=true;
  try{
   const account=await api('memberStatus',{},token);
   if(token!==localStorage.getItem('ing_token')||!teacherAccount?.teacherAccount)return;
   teacherEmailReminderChecked=true;
   if(account.emailVerified)return;
   let checks=0;
   const showWhenReady=()=>{
    if(token!==localStorage.getItem('ing_token')||!teacherAccount?.teacherAccount)return;
    const busy=[...document.querySelectorAll('.tp-shade,#dmTeacherPreview,#dmDiscovery,.dm-announcement-overlay,.deg-overlay,[role="dialog"][aria-modal="true"]')].some(el=>el.getClientRects().length>0);
    if(busy||!document.body||!localStorage.getItem('ing_token')){
     if(++checks<60)setTimeout(showWhenReady,1800);return;
    }
    const v=sheet('Öğretmen Hesabını Doğrula','<p>Hesabını güvenceye almak için kişisel e-posta adresini doğrula.</p><p>Öğretmen panelini kullanmaya devam edebilirsin.</p><button type="button" class="tp-primary" data-verify-guide>📨 E-postamı Doğrula</button><button type="button" data-verify-later>Parkur’u Keşfetmeye Devam Et</button>');
    v.form.querySelector('[data-verify-guide]').onclick=async e=>{const btn=e.currentTarget;btn.disabled=true;v.error('Rehber açılıyor…');try{await openTeacherEmailGuide('help',v.close);}catch(err){v.error(err.message);}finally{btn.disabled=false;}};
    v.form.querySelector('[data-verify-later]').onclick=v.close;
   };
   setTimeout(showWhenReady,7500);
  }catch(e){console.warn('[Teacher email reminder]',e?.message||e);}
  finally{teacherEmailReminderScheduled=false;}
 }

 const teacherStyle=document.createElement('style');
 teacherStyle.textContent=String.raw`
 #dmTeacherParkurSwitch,#dmTeacherBackToParkur{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:calc(82px + env(safe-area-inset-bottom));z-index:700;padding:11px 15px;border:2px solid #80bcff;border-radius:24px;background:#e5f3ff;color:#174d8c;box-shadow:0 5px 17px #11365a35;font-weight:800;font-size:13px;cursor:pointer}
 #dmTeacherBackToParkur{bottom:calc(86px + env(safe-area-inset-bottom));background:#ecfbea;border-color:#92d4a2;color:#175c2d}
 body.tp-home-active #dmTeacherBackToParkur,body.tp-league-active #dmTeacherBackToParkur{display:none!important}
 #dmTeacherPreview{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;box-sizing:border-box;background:var(--surface,#f5f8ff);overflow:auto;overscroll-behavior:contain;padding:calc(15px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));color:var(--text-color,#172a43)}
 #dmTeacherPreview .tpv-head{display:flex;align-items:center;justify-content:space-between;gap:14px;max-width:740px;margin:0 auto 16px}
 #dmTeacherPreview .tpv-hero,#dmTeacherPreview .tpv-status,#dmTeacherPreview .tpv-detail{max-width:740px;margin:0 auto 14px;padding:16px;border-radius:18px;background:rgba(134,179,241,.15)}
 #dmTeacherPreview .tpv-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:740px;margin:0 auto 16px}
 #dmTeacherPreview .tpv-tool{background:var(--card-bg,#fff);color:inherit;border:1px solid #9cbbdd66;border-radius:17px;padding:16px 9px;display:flex;flex-direction:column;gap:8px;align-items:center;cursor:pointer;text-align:center}
 #dmTeacherPreview button:focus-visible{outline:3px solid #2679cf;outline-offset:2px}
 #dmTeacherPreview .tpv-actions{display:flex;gap:8px;flex-wrap:wrap;max-width:740px;margin:0 auto}
 #dmTeacherPreview .tpv-actions button,#dmTeacherPreview .tpv-head button{padding:11px 13px;border:1px solid #7daccb;border-radius:12px;background:#e4f2ff;color:#194e83;font-weight:700;cursor:pointer}
 #dmTeacherPreview .tpv-tool strong{font-size:13px}
 #dmTeacherPreview .tpv-tool small{font-size:11px;opacity:.7}
 #dmTeacherPreview .tpv-status{line-height:1.6}
 @media(max-width:380px){#dmTeacherParkurSwitch{padding:10px;font-size:12px}#dmTeacherPreview .tpv-grid{gap:8px}}
 `;
 document.head.append(teacherStyle);
 const teacherToken=()=>localStorage.getItem('ing_token')||'';
 function shouldAutoEnterTeacherPanel(){
  if(mode||window.dmGuestMode||openingTeacher)return false;
  try{if(sessionStorage.getItem('dm_teacher_parkur_stay')==='1')return false;}catch{}
  const p=new URLSearchParams(location.search);
  if(['hesap','ogretmenGiris','baslangic','giris','kayit'].some(k=>p.has(k)))return false;
  if(document.querySelector('#dmDiscovery:not([hidden])'))return false;
  return true;
 }
 function renderTeacherSwitch(){
  if(mode)return;
  const route=document.querySelector('.rt-medal-route');
  const show=!!teacherAccount?.teacherAccount&&teacherAvailable()&&!!teacherToken()&&!!route&&route.getClientRects().length>0&&!document.getElementById('dmTeacherPreview');
  let button=document.getElementById('dmTeacherParkurSwitch');
  if(!show){button?.remove();return;}
  if(!button){button=document.createElement('button');button.id='dmTeacherParkurSwitch';button.type='button';button.textContent='🎓 Öğretmen Panelim';button.onclick=()=>openPersonalTeacherPanel();document.body.append(button);}
 }
 async function refreshTeacherAccount(force=false){
  if(mode||window.dmGuestMode||sessionStorage.getItem('ing_ogr_token'))return;
  const token=teacherToken();
  if(!token){teacherAccount=null;teacherAccountToken='';clearBranchDialog();publishTeacherAccount();return;}
  if(teacherAccountToken!==token&&branchDialog)clearBranchDialog();
  if(teacherStatusLoading||!force&&teacherAccountToken===token)return;
  if(teacherAccountToken!==token){teacherAccount=null;clearBranchDialog();branchDeferredToken='';}
  teacherAccountToken=token;teacherStatusLoading=true;
  try{const r=await api('teacherPortalStatus',{offerOnly:true},token);if(token!==teacherToken())return;teacherAccount=r;publishTeacherAccount();if(r.branchStatus==='pending')showBranchDialog(token);else{clearBranchDialog();if(r.teacherAccount&&r.state==='approved'&&r.branchStatus==='english'&&r.codeReady&&shouldAutoEnterTeacherPanel()){void openPersonalTeacherPanel();return;}if(r.teacherAccount)scheduleTeacherEmailReminder(token);}}
  catch{if(token===teacherToken()){teacherAccount=null;publishTeacherAccount();}}
  finally{teacherStatusLoading=false;}
 }
 function teacherPanelDialog(){
  const previous=document.activeElement;
  const wrap=document.createElement('dialog');wrap.id='dmTeacherPreview';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-labelledby','dmTeacherPreviewTitle');
  const head=document.createElement('header');head.className='tpv-head';
  const title=document.createElement('h2');title.id='dmTeacherPreviewTitle';title.textContent='🎓 Öğretmen Panelim';
  const back=document.createElement('button');back.type='button';back.textContent='← Parkur’a Dön';back.onclick=()=>wrap.close();
  head.append(title,back);
  const statusText=document.createElement('p');statusText.className='tpv-status';statusText.setAttribute('role','status');
  wrap.append(head,statusText);
  wrap.addEventListener('close',()=>{wrap.remove();renderTeacherSwitch();if(previous?.isConnected)previous.focus?.({preventScroll:true});},{once:true});
  document.body.append(wrap);
  wrap.showModal();
  return {wrap,statusText};
 }
 function previewTeacherPanel({wrap,statusText},status,message){
  statusText.textContent=status?.state==='approved'?'Öğretmen panelin hazır. Şu anda bağlantı kurulamadı; tekrar dene.':message||(status?.state==='pending'?(status.branchReview?'Branş bilgilerin incelemede.':'E-postanı doğruladığında öğretmen erişimin otomatik açılır. Doğruladıysan Erişimimi Kontrol Et düğmesine dokun.'):'Öğretmen erişimin şu anda etkin değil.');
  const actions=document.createElement('div');actions.className='tpv-actions';
  const check=document.createElement('button');check.type='button';check.textContent='Erişimimi Kontrol Et';check.onclick=()=>{wrap.remove();void openPersonalTeacherPanel();};
  actions.append(check);
  if(!status?.teacherAccount||status.state==='approved'){wrap.append(actions);return;}
  const hero=document.createElement('section');hero.className='tpv-hero';
  hero.textContent='DijiMedu ile sınıfını yönet, yarışmalar düzenle, konu anlat ve öğrencilerinin gelişimini takip et.';
  const grid=document.createElement('section');grid.className='tpv-grid';
  const detail=document.createElement('section');detail.className='tpv-detail';detail.setAttribute('role','status');detail.hidden=true;
  for(const [emoji,label,description] of teacherTools){
   const button=document.createElement('button');button.type='button';button.className='tpv-tool';
   const icon=document.createElement('span');icon.textContent=emoji;icon.style.fontSize='28px';
   const name=document.createElement('strong');name.textContent=label;
   const note=document.createElement('small');note.textContent='🔒 Tanıtımı gör';
   button.append(icon,name,note);
   button.onclick=()=>{detail.hidden=false;detail.textContent=description+' Bu özellik öğretmen erişimin açıldığında kullanılabilir.';detail.scrollIntoView({block:'nearest',behavior:'smooth'});};
   grid.append(button);
  }
  statusText.after(hero);
  wrap.append(actions,grid,detail);
 }
 let openingTeacher=false;
 async function openPersonalTeacherPanel(){
  const current=document.getElementById('dmTeacherPreview');
  if(openingTeacher||current?.open)return;
  current?.remove();
  const token=teacherToken();
  if(token&&teacherAvailable()&&teacherAccount.branchStatus==='pending'){showBranchDialog(token,true);return;}
  const showPreview=(status,message)=>previewTeacherPanel(teacherPanelDialog(),status,message);
  if(!token){showPreview(null,'Öğretmen panelini açmak için kişisel hesabına tekrar giriş yap.');return;}
  const active=()=>token===teacherToken();
  let status,navigating=false;
  openingTeacher=true;
  try{
   status=await api('teacherPortalStatus',{},token);
   if(!active())return;
   teacherAccount=status;teacherAccountToken=token;publishTeacherAccount();
   if(!status.teacherAccount){showPreview(status);return;}
   if(status.branchStatus==='pending'){showBranchDialog(token,true);return;}
   if(status.state!=='approved'){showPreview(status);return;}
   if(!status.codeReady){showPreview(status,'Öğretmen giriş kodun henüz hazır değil. E-posta doğrulamanı ve erişim durumunu kontrol et.');return;}
   const r=await api('teacherPortalEnter',{},token);
   if(!active())return;
   const participant=await api('teacherPortalParticipant',{self:true},r.token);
   if(!active())return;
   saveState({teacherToken:r.token,name:r.name,participant,playAsSelf:true,route:'home'});
   try{sessionStorage.removeItem('dm_teacher_parkur_stay');}catch{}
   navigating=true;
   location.assign('./?ogretmen=1');
  }catch(error){navigating=false;if(active())showPreview(status,error.message||'Öğretmen paneline ulaşılamadı.');}
  finally{if(!navigating)openingTeacher=false;}
 }
 window.addEventListener('pageshow',event=>{if(event.persisted)openingTeacher=false;});
 function queueTeacherCodeReceipt(code){
  if(!/^\d{6}$/.test(code)||lastTeacherCodeShown===code||teacherCodeReceipt===code)return;
  teacherCodeReceipt=code;
  setTimeout(()=>{if(teacherCodeReceipt===code){teacherCodeReceipt=null;lastTeacherCodeShown=code;if(!window.dmTeacherSignupCodeHandled)showSignupTeacherCode(code);}},1600);
 }
 function showSignupTeacherCode(code){
  if(!/^\d{6}$/.test(code))return;
  const v=sheet('Öğretmen Kodun Hazır!','<p>Bu 6 haneli kodu güvenli bir yere kaydet. <strong>Kişisel e-posta adresini mutlaka doğrula.</strong> Öğretmen panelini hemen kullanabilirsin. Bu kodu başka bir cihazdan Öğretmen Girişi ekranında kullanabilirsin.</p><div data-teacher-code style="font-size:30px;font-weight:800;letter-spacing:7px;text-align:center;padding:16px;border-radius:16px;background:#e5f3ff;color:#164f84"></div><button type="button" data-copy class="tp-primary">Kodu Kopyala</button><button type="button" data-confirm>Kodumu Kaydettim, Devam Et</button><small>Kodunu unutursan “Kodumu Unuttum” bağlantısından yenileyebilirsin. Öğrencilerin sınıfa katılım kodu farklıdır.</small>');
  v.shade.querySelector('[data-teacher-code]').textContent=code;
  v.shade.querySelector('[data-copy]').onclick=()=>{if(!navigator.clipboard?.writeText){v.error('Kodu elle not alabilirsin.');return;}navigator.clipboard.writeText(code).then(()=>v.error('Kod kopyalandı.')).catch(()=>v.error('Kodu elle not alabilirsin.'));};
  v.shade.querySelector('[data-confirm]').onclick=()=>{v.close();refreshTeacherAccount(true);};
 }
 // The registration code is delivered only to the original registration response;
 // never persist it in localStorage, sessionStorage, analytics or query params.
 if(!mode){
  window.addEventListener('dm:teacher-signup-code',e=>queueTeacherCodeReceipt(e.detail?.code));
  const oldFetch=window.fetch;
  window.fetch=function(url,options){
   let request=null;try{request=typeof options?.body==='string'?JSON.parse(options.body):null;}catch{}
   const result=oldFetch.apply(this,arguments);
   if(request&&['kayitOl','ogretmenKayitOl'].includes(request.islem)){
    result.then(r=>r.clone().json()).then(d=>{
     if(d?.status==='success'&&d?.teacherAccount&&/^\d{6}$/.test(d.teacherCode||'')){
      queueTeacherCodeReceipt(d.teacherCode);
     }
    }).catch(()=>{});
   }
   return result;
  };
  document.addEventListener('dm:login',()=>{branchDeferredToken='';teacherEmailReminderChecked=false;teacherEmailReminderScheduled=false;refreshTeacherAccount(true);});
  document.addEventListener('dm:logout',()=>{try{sessionStorage.removeItem('dm_teacher_parkur_stay');}catch{}teacherAccount=null;teacherAccountToken='';teacherEmailReminderChecked=false;teacherEmailReminderScheduled=false;branchDeferredToken='';clearBranchDialog();document.getElementById('dmTeacherPreview')?.remove();publishTeacherAccount();});
  setInterval(()=>{refreshTeacherAccount();renderTeacherSwitch();if(teacherAccount?.branchStatus==='pending')showBranchDialog(teacherToken());},2500);
  // Deferring is temporary only: repeat on a fresh login or foregrounded app until the server records a branch.
  const resumeBranchWarning=()=>{
   if(document.visibilityState!=='visible'||teacherAccountToken!==teacherToken()||teacherAccount?.branchStatus!=='pending')return;
   branchDeferredToken='';
   void refreshTeacherAccount(true);
  };
  document.addEventListener('visibilitychange',resumeBranchWarning);
  window.addEventListener('pageshow',event=>{if(event.persisted)resumeBranchWarning();});
  window.addEventListener('online',()=>refreshTeacherAccount(true));
 }
 if(mode&&!smartboardMode){
  const switchToParkur=()=>{
   if(document.getElementById('dmTeacherBackToParkur'))return;
   const b=document.createElement('button');b.type='button';b.id='dmTeacherBackToParkur';b.textContent='🌿 Parkur’a Geç';b.onclick=()=>window.dmTeacherPortalParkur?.();
   document.body.append(b);
  };
  if(document.body)switchToParkur();else document.addEventListener('DOMContentLoaded',switchToParkur,{once:true});

  /* Full-screen daily email verification reminder for unverified teachers inside the portal. */
  const teacherTodayStamp=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
  const teacherEmailRemindKey=()=>'dm_teacher_email_remind_v1:'+String(state()?.name||'').trim().toLocaleLowerCase('tr-TR');
  const teacherDeviceStore=()=>window.dmTeacherDevice?.storage||window.localStorage;
  let teacherPortalEmailChecked=false;
  function ensureTeacherEmailGateStyle(){
   if(document.getElementById('dmTeacherEmailGateCss'))return;
   const s=document.createElement('style');s.id='dmTeacherEmailGateCss';
   s.textContent=String.raw`
   #dmTeacherEmailGate{position:fixed;inset:0;z-index:10050;background:linear-gradient(160deg,#eef7ff 0%,#f7f3ff 52%,#fff7ed 100%);overflow:auto;overscroll-behavior:contain;display:flex;align-items:flex-start;justify-content:center;padding:calc(20px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom));box-sizing:border-box;font-family:Nunito,system-ui,-apple-system,sans-serif;color:#14253d}
   #dmTeacherEmailGate .teg-card{width:min(100%,520px);margin:auto;background:#fff;border-radius:26px;padding:24px 20px 22px;box-shadow:0 20px 60px rgba(20,37,61,.14);border:1px solid #dce8f8;box-sizing:border-box}
   #dmTeacherEmailGate .teg-top{display:flex;align-items:center;gap:14px;margin-bottom:14px}
   #dmTeacherEmailGate .teg-top img{width:64px;height:64px;flex:none}
   #dmTeacherEmailGate .teg-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:#fff3d6;color:#9a5200;font-size:12px;font-weight:900;margin-bottom:6px}
   #dmTeacherEmailGate h1{margin:0;font-size:22px;line-height:1.25;color:#102a49}
   #dmTeacherEmailGate .teg-lead{margin:0 0 14px;font-size:14.5px;line-height:1.55;color:#3d536d}
   #dmTeacherEmailGate .teg-mail{display:flex;align-items:center;gap:8px;padding:11px 14px;border-radius:14px;background:#f0f7ff;border:1px solid #cce2fb;color:#14497e;font-weight:800;font-size:14px;margin:0 0 16px;word-break:break-all}
   #dmTeacherEmailGate .teg-steps{background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:14px 14px 12px;margin:0 0 16px}
   #dmTeacherEmailGate .teg-steps strong{display:block;font-size:13.5px;color:#102a49;margin-bottom:10px}
   #dmTeacherEmailGate .teg-steps ol{margin:0;padding-left:20px;display:grid;gap:8px;font-size:13.5px;line-height:1.45;color:#334155}
   #dmTeacherEmailGate .teg-actions{display:grid;gap:10px}
   #dmTeacherEmailGate .teg-actions button{width:100%;min-height:46px;padding:12px 14px;border-radius:15px;font:800 14.5px/1.25 inherit;cursor:pointer;border:1.5px solid transparent;transition:transform .12s ease}
   #dmTeacherEmailGate .teg-actions button:active{transform:scale(.99)}
   #dmTeacherEmailGate .teg-actions button:disabled{opacity:.6;cursor:wait}
   #dmTeacherEmailGate .teg-primary{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;box-shadow:0 6px 18px rgba(37,99,235,.26)}
   #dmTeacherEmailGate .teg-secondary{background:#eff6ff;color:#1e40af;border-color:#bfdbfe}
   #dmTeacherEmailGate .teg-verify{background:#ecfdf5;color:#047857;border-color:#a7f3d0}
   #dmTeacherEmailGate .teg-later{background:transparent;color:#64748b;font-weight:700;font-size:13.5px;min-height:40px}
   #dmTeacherEmailGate .teg-status{min-height:20px;margin:12px 0 0;font-size:13.5px;font-weight:700;text-align:center;color:#1e40af}
   #dmTeacherEmailGate .teg-status[data-kind="error"]{color:#b91c1c}
   #dmTeacherEmailGate .teg-status[data-kind="success"]{color:#047857}
   `;
   document.head.append(s);
  }
  function closeTeacherEmailGate(markToday=false){
   if(markToday){try{teacherDeviceStore().setItem(teacherEmailRemindKey(),teacherTodayStamp());}catch{}}
   document.getElementById('dmTeacherEmailGate')?.remove();
  }
  function showTeacherEmailGate(email){
   if(document.getElementById('dmTeacherEmailGate')||!document.body)return;
   ensureTeacherEmailGateStyle();
   const gate=document.createElement('div');
   gate.id='dmTeacherEmailGate';
   gate.setAttribute('role','dialog');
   gate.setAttribute('aria-modal','true');
   gate.setAttribute('aria-labelledby','tegTitle');
   const safeEmail=adminEsc(email||'Kayıtlı e-posta adresin');
   gate.innerHTML=`<section class="teg-card">
    <div class="teg-top">
     <img src="holiday-splashes/papi-panel.svg" alt="Papi">
     <div>
      <span class="teg-badge">⚠️ E-posta Doğrulaması Bekliyor</span>
      <h1 id="tegTitle">Öğretmen E-postanı Doğrula</h1>
     </div>
    </div>
    <p class="teg-lead">Öğretmen panelini hemen kullanabilirsin; ancak hesabını güvende tutmak, giriş kodunu yenileyebilmek ve önemli bildirimleri alabilmek için e-posta adresini mutlaka doğrulamalısın.</p>
    <div class="teg-mail">✉️ <span>${safeEmail}</span></div>
    <div class="teg-steps">
     <strong>💡 1 dakikada nasıl doğrularsın?</strong>
     <ol>
      <li>Telefonundan veya bilgisayarından <b>Gmail / Outlook / Mail</b> uygulamanı aç.</li>
      <li><b>Gelen Kutusu</b> ile birlikte <b>Spam / Gereksiz / Tanıtımlar</b> klasöründe <b>DijiMedu</b> ara.</li>
      <li>E-postadaki <b>“Hesabımı doğrula”</b> bağlantısına dokun ve panele geri dön.</li>
     </ol>
    </div>
    <div class="teg-actions">
     <button type="button" class="teg-primary" data-teg-guide>📖 Adım Adım Görselli Rehberi Aç (Gmail / Outlook)</button>
     <button type="button" class="teg-secondary" data-teg-resend>↻ Doğrulama E-postasını Tekrar Gönder</button>
     <button type="button" class="teg-verify" data-teg-check>✅ Doğruladım, Kontrol Et</button>
     <button type="button" class="teg-later" data-teg-later>Şimdilik Panele Devam Et (yarın tekrar hatırlat)</button>
    </div>
    <p class="teg-status" role="status" aria-live="polite" data-teg-status></p>
   </section>`;
   const statusEl=gate.querySelector('[data-teg-status]');
   const setStatus=(msg,kind='')=>{statusEl.textContent=msg||'';statusEl.dataset.kind=kind;};
   gate.querySelector('[data-teg-guide]').onclick=async e=>{
    const btn=e.currentTarget;btn.disabled=true;setStatus('Rehber açılıyor…','info');
    try{await openTeacherEmailGuide('teacher');setStatus('','info');}catch(err){setStatus(err.message,'error');}finally{btn.disabled=false;}
   };
   gate.querySelector('[data-teg-resend]').onclick=async e=>{
    const btn=e.currentTarget;btn.disabled=true;setStatus('Doğrulama bağlantısı gönderiliyor…','info');
    try{
     const res=await api('teacherPortalEmailResend',{},state()?.teacherToken);
     if(res.verified){setStatus('Harika! E-posta adresin zaten doğrulanmış. 🎉','success');setTimeout(()=>closeTeacherEmailGate(false),1000);return;}
     setStatus(res.mesaj||'Doğrulama bağlantısı gönderildi. Gelen kutusu ve spam klasörünü kontrol et.','success');
    }catch(err){setStatus(err.message||'E-posta gönderilemedi.','error');}
    finally{if(btn.isConnected)btn.disabled=false;}
   };
   gate.querySelector('[data-teg-check]').onclick=async e=>{
    const btn=e.currentTarget;btn.disabled=true;setStatus('Doğrulama durumu kontrol ediliyor…','info');
    try{
     const res=await api('teacherPortalEmailStatus',{},state()?.teacherToken);
     if(res.emailVerified){setStatus('Tebrikler! E-posta adresin doğrulandı. 🎉','success');window.yoToast?.('E-posta adresin doğrulandı!');setTimeout(()=>closeTeacherEmailGate(false),1000);return;}
     setStatus('Henüz doğrulanmadı. E-postadaki bağlantıya dokunduktan sonra tekrar dene.','info');
    }catch(err){setStatus(err.message||'Kontrol şu an yapılamıyor.','error');}
    finally{if(btn.isConnected)btn.disabled=false;}
   };
   gate.querySelector('[data-teg-later]').onclick=()=>closeTeacherEmailGate(true);
   document.body.append(gate);
   gate.querySelector('[data-teg-guide]')?.focus({preventScroll:true});
  }
  async function checkTeacherPortalEmailDaily(){
   if(teacherPortalEmailChecked||!state()?.teacherToken)return;
   teacherPortalEmailChecked=true;
   try{
    const res=await api('teacherPortalEmailStatus',{},state().teacherToken);
    if(res.emailVerified)return;
    let dismissed='';
    try{dismissed=teacherDeviceStore().getItem(teacherEmailRemindKey())||'';}catch{}
    if(dismissed===teacherTodayStamp())return;
    showTeacherEmailGate(res.email||'');
   }catch(err){console.warn('[Teacher daily email reminder]',err?.message||err);}
  }
  document.addEventListener('dm:teacher-email-verified',()=>closeTeacherEmailGate(false));
  setTimeout(()=>{void checkTeacherPortalEmailDaily();},900);
 }

 async function runHomeAction(action){
  if(!mode)return;
  if(action!=='copyCode'&&action!=='invite')return teacherDashboardAction(action);
  const teacherToken=state()?.teacherToken;
  const controlId=action==='copyCode'?'cogK1':'cogK2';
  try{
   // Use the account-scoped identity and the original QR/clipboard handlers.
   if(!teacherToken||window.dmTeacherVerifiedAdminToken!==teacherToken||!document.getElementById(controlId)){
    await prepareTeacherTools();
   }
   if(teacherToken!==state()?.teacherToken)return;
   const control=document.getElementById(controlId);
   if(!control)throw Error('Öğretmen kodu alınamadı.');
   if(action==='invite'){control.click();return;}
   const code=control.closest('#cogOgretmenKart')?.querySelector('.kod')?.textContent?.trim();
   if(!code||code==='—')throw Error('Öğretmen kodu alınamadı.');
   try{
    await navigator.clipboard.writeText(code);
    window.yoToast?.('Öğretmen kodu kopyalandı.');
   }catch{
    if(teacherToken===state()?.teacherToken)window.prompt('Öğretmen kodunu kopyala',code);
   }
  }catch(error){showTeacherToolError(error);}
 }
 window.dmTeacherPortal={canOpenBoard,runHomeAction,addStudents:openBulkStudents,teacherAvailable,openPersonalTeacherPanel,openSmartboardHub,openLogin,openProfile,beforeGame,management,prepareTools:prepareTeacherTools,returnToGames:()=>{if(!mode||state()?.route!=='games'||document.querySelector('dialog.teacher-board[open]'))return;window.dmViewHistory?.clear?.();teacherDestination('games');}};
 if(document.body.dataset.teacherReset==='1'){resetPage();return;}
 if(mode){
  document.title='Öğretmen Paneli · DijiMedu';
  document.body.classList.add('dm-teacher-portal');document.documentElement.classList.add('dm-teacher-portal');document.documentElement.classList.add('tp-home-starting');window.cikisYap=window.dmTeacherPortalExit;window.siniftaOyunModuAc=()=>{document.getElementById('ogretmenMenuModal')?.style.setProperty('display','none');teacherDestination('games');};
  // D-06: Teachers presenting lessons should not be blocked by the 30-second student reading timer.
  const unlockTeacherStudy=()=>{
   if(!window.dmTeacherPortalMode||window.dmDersOdevModu?.active?.())return;
   try{if(typeof dcAnlatimTimerInterval!=='undefined'&&dcAnlatimTimerInterval)clearInterval(dcAnlatimTimerInterval);}catch{}
   try{dcAnlatimOnaylandiMi=true;}catch{}
   const okBtn=document.getElementById('dcOkudumBtn');
   if(okBtn){okBtn.disabled=false;okBtn.classList.remove('dz-bekliyor');okBtn.style.cursor='pointer';okBtn.textContent='✅ Örneklere / Teste geçebilirsin (Öğretmen modu)';}
   const studyRoot=document.getElementById('tab-derscalis');
   if(studyRoot){
    studyRoot.querySelectorAll('.dc-tab-btn[data-tab="ornek"],.dc-tab-btn[data-tab="test"]').forEach(b=>{b.disabled=false;b.setAttribute('aria-disabled','false');b.classList.remove('kilitli','su-locked');});
    const exNext=document.getElementById('suExampleNext');
    if(exNext){exNext.disabled=false;exNext.textContent='Testi aç →';}
    const exHint=document.getElementById('suExampleHint');
    if(exHint)exHint.hidden=true;
   }
  };
  const installStudyUnlock=()=>{
   if(typeof window.dcKonuDetayiCiz==='function'&&!window.dcKonuDetayiCiz.__tpUnlock){
    const orig=window.dcKonuDetayiCiz;
    const wrapped=function(){const res=orig.apply(this,arguments);unlockTeacherStudy();setTimeout(unlockTeacherStudy,60);return res;};
    wrapped.__tpUnlock=true;window.dcKonuDetayiCiz=wrapped;
   }
   if(typeof window.dcSekmeSec==='function'&&!window.dcSekmeSec.__tpUnlock){
    const orig=window.dcSekmeSec;
    const wrapped=function(){unlockTeacherStudy();return orig.apply(this,arguments);};
    wrapped.__tpUnlock=true;window.dcSekmeSec=wrapped;
   }
  };
  installStudyUnlock();
  window.addEventListener('load',installStudyUnlock,{once:true});
  setInterval(()=>{if(document.getElementById('dcScreenDetail')?.offsetParent){installStudyUnlock();unlockTeacherStudy();}},600);
 }
 let scheduled=false;const observe=records=>{
  if(scheduled||pauseTeacherUpdates())return;
  if(records && !records.some(r=>r.target.closest?.('#bottomNavMobile,#ogretmenMenuModal,#rtProfileBackdrop,[role="dialog"]')||
    Array.from(r.addedNodes).some(n=>n.nodeType===1||mode&&n.nodeType===3&&/öğretmen modu|çıkış|karakterini seç/i.test(n.data))))return;
  scheduled=true;requestAnimationFrame(()=>{scheduled=false;if(pauseTeacherUpdates())return;decorate();if(mode){suppressPreviewPrompts();hideTeacherHeader();const n=document.getElementById('bottomNavMobile');n?.querySelectorAll('.bn-item').forEach(i=>{if((i.dataset.ekran==='tab-profil'||/^(profil|profilim)$/i.test((i.textContent||'').trim())))i.remove();});}});};new MutationObserver(observe).observe(document.body,{childList:true,subtree:true});decorate();wrapGames();
 document.addEventListener('dm:game-playing',event=>{if(!event.detail.playing)observe();});
 document.addEventListener('dm:state',wrapGames);document.addEventListener('dm:login',wrapGames);if(mode)document.addEventListener('click',()=>{if(window.tpHomeInitialized&&!pauseTeacherUpdates()){teacherHome();suppressPreviewPrompts();}}, {capture:false});
 // First paint must be the private teacher home even if the learner route fails.
 if(mode){
  const bootHome=()=>{try{teacherHome();if(!window.tpHomeInitialized)throw Error('Öğretmen sayfası başlatılamadı.');}catch(err){
   console.error('[Teacher home]',err);
  }};
  if(document.body)bootHome();else document.addEventListener('DOMContentLoaded',bootHome,{once:true});
 }
 let opened=false;const timer=setInterval(()=>{wrapGames();if(mode&&!opened&&document.body){opened=true;teacherHome();teacherDock();suppressPreviewPrompts();prepareTeacherAppearance();sessionStorage.removeItem('dm_tp_pending');if(canOpenBoard()){const target=consumePublicBoard();if(target)void openTeacherBoard(target);}}if(opened)clearInterval(timer);},500);setTimeout(()=>clearInterval(timer),30000);
 if(!mode&&(publicBoardParams.get('ogretmenGiris')==='1'||validPublicBoard(publicBoardTarget))){if(!window.dmDiscoveryContext?.member)window.dmFirstDiscovery?.openLogin?.();openLogin();}
})();
