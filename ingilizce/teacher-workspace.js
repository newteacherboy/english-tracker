/* Keep the teacher workspace open while child screens come and go. */
(()=>{'use strict';
function loadStyle(href){
 const link=document.createElement('link');link.rel='stylesheet';link.href=href;
 return new Promise(resolve=>{
  link.onload=()=>resolve(true);
  link.onerror=()=>{link.remove();resolve(false);};
  document.head.append(link);
 });
}
const homeStylesReady=Promise.all([
 loadStyle('teacher-workspace.css?v=20261110-spacious-home-3'),
 loadStyle('teacher-dashboard-selected.css?v=20261212-board-dock'),
 loadStyle('teacher-dynamic.css?v=20261221-collapse-archive')
]).then(styles=>styles.every(Boolean));
const $=id=>document.getElementById(id),token=()=>{try{return JSON.parse(sessionStorage.getItem('dm_tp_session')||'null')?.teacherToken||sessionStorage.getItem('ing_ogr_token')||'';}catch{return sessionStorage.getItem('ing_ogr_token')||'';}};
const ownedToolReady=new Promise(resolve=>{
 const script=document.createElement('script');script.src='teacher-owned-tools.js?v=20261214-teacher-grid';
 script.onload=()=>resolve(true);script.onerror=()=>resolve(false);document.head.append(script);
});
async function openOwnedTool(key,options){
 const teacherToken=token();
 if(!teacherToken){window.yoToast?.('Öğretmen hesabınla giriş yapmalısın.');return;}
 if(!window.dmTeacherOwnedTools)await ownedToolReady;
 if(teacherToken!==token())return;
 if(typeof window.dmTeacherOwnedTools?.[key]!=='function'){window.yoToast?.('Sınıf araçları yüklenemedi. Sayfayı yenile.');return;}
 try{await window.dmTeacherOwnedTools[key](options);}catch(e){window.yoToast?.(e.message||'Sınıf aracı açılamadı.');}
}

let active=false,total=0,registrations=0,messages=0,reading=false,lastRead=0,menuSeen=false;
async function api(op,data={}){const r=await fetch(apiURL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:op,t:token(),...data})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.mesaj||'Bildirimler alınamadı.');return d;}
function paintBadge(){for(const b of document.querySelectorAll('[data-profile="teacher"]')){let badge=b.querySelector('.dm-teacher-count');if(!badge){badge=document.createElement('span');badge.className='dm-teacher-count';b.append(badge);}badge.textContent=String(total);badge.hidden=total===0;b.setAttribute('aria-label','Öğretmen Paneli'+(total?' · '+total+' bildirim':''));}}
async function refresh(force=false){if(!token()||reading||document.hidden||!force&&Date.now()-lastRead<60000)return;reading=true;try{const d=await api('teacherNotificationSummary');total=d.total||0;registrations=d.registrations||0;messages=d.messages||0;lastRead=Date.now();paintBadge();const board=$('dmTeacherDesignV2');if(board){const badge=board.querySelector('[data-v2-chat-count]');if(badge){badge.textContent=String(messages);badge.hidden=!messages;}}}catch(e){console.warn('[Öğretmen bildirimleri]',e.message);}finally{reading=false;}}
function visible(el){return !!el&&el.getClientRects().length>0&&(el.checkVisibility?el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}):getComputedStyle(el).visibility!=='hidden');}
const childSelector='.rubric-modal,.cog-perde,.sm-overlay,.dm-member-overlay,.dm-account-overlay,.dm-perde,.yo-modal,.yo-perde,#yoModalPerde,#omSifreModal,#odModal,.game-modal-overlay,.seviye-harita-overlay,#rallyGame,#wordWheel,#papiCards,#dmTeacherOral,#mlThemeList,#dmStoryLesson,.gso-overlay';
function children(){return [...document.querySelectorAll(childSelector)].filter(x=>x.id!=='ogretmenMenuModal'&&x.id!=='sifreModal'&&(visible(x)||x.closest('#ogretmenMenuModal')&&['flex','block','grid'].includes(x.style.display)));}
const original=window.ogretmenPaneliAc;window.ogretmenPaneliAc=function(){active=true;const r=original?.apply(this,arguments);refresh(true);return r;};
document.addEventListener('click',e=>{
 const menu=$('ogretmenMenuModal');if(!menu)return;
 if(menu.contains(e.target)){
  if(e.target.closest('.game-close-btn')){active=false;menuSeen=false;menu.classList.remove('dm-teacher-open');return;}
  if(e.target.closest('button')){active=true;setTimeout(maintain,0);}
 }else if(active&&e.target.closest('.dm-teacher-child'))setTimeout(()=>{maintain();refresh(true);},0);
},true);
document.addEventListener('keydown',e=>{if(document.querySelector('#dmListenPick[open],#dmOralChoice[open],[data-store-choice][open]')||!active||e.key!=='Escape'||document.querySelector('#dmGamePublisher[open],.dm-game-notice[open]'))return;if(visible($('dmTeacherOral'))){e.preventDefault();e.stopImmediatePropagation();window.dmTeacherOral?.close();return;}if(visible($('rallyGame')))return;const list=children();if(list.length){e.preventDefault();e.stopImmediatePropagation();const top=list.at(-1);const close=top.querySelector('.game-close-btn,.yo-kapat,.cog-x,.dm-x,.dm-account-close,.dm-member-close,[aria-label="Kapat"],[data-close]');if(close)close.click();else top.style.display='none';setTimeout(maintain,0);}else{active=false;menuSeen=false;$('ogretmenMenuModal').style.display='none';}},true);
async function teacherPlacements(){const v=window.dmMemberUI.sheet('Seviye sınavı sonuçları','<p>Yükleniyor…</p>','dmTeacherPlacements');v.el.classList.add('dm-teacher-child');try{const d=await api('teacherPlacementResults');v.body.replaceChildren();for(const item of d.results){const box=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=item.student+' · '+item.result.level;p.textContent='Yazma: '+(item.result.writing||'Örnek bırakılmadı')+'\n\nKonuşma dökümü: '+(item.result.speaking||'Örnek bırakılmadı');p.style.whiteSpace='pre-wrap';box.append(h,p);v.body.append(box);}if(!d.results.length)v.body.textContent='Henüz tamamlanmış sınav yok.';}catch(e){v.body.textContent=e.message;}}
function decorateWorkspace(menu){
 const content=menu.querySelector('.rubric-content');if(!content)return;
 let hero=$('dmTeacherHero');if(!hero){hero=document.createElement('section');hero.id='dmTeacherHero';hero.className='dm-teacher-hero';hero.innerHTML='<div class="dm-teacher-hero-top"><img src="papi-variants-v1/teacher.svg" alt="Papi"><div><small>SINIFININ ÖĞRENME MERKEZİ</small><h2>Öğretmen Paneli</h2><p>Planla, öğrencilerini destekle, gelişimi takip et.</p></div></div><div class="dm-teacher-stats"><span>🆕 <b data-teacher-registrations>0</b> kayıt</span><span>💬 <b data-teacher-messages>0</b> mesaj</span></div><label class="dm-teacher-search">🔎 <input type="search" placeholder="Ödev, rapor, oyun…" aria-label="Öğretmen panelinde araç ara"></label><p class="dm-teacher-no-results" hidden>Bu aramaya uygun araç bulunamadı.</p>';content.prepend(hero);hero.querySelector('input').addEventListener('input',()=>decorateWorkspace(menu));}
 hero.querySelector('[data-teacher-registrations]').textContent=registrations;hero.querySelector('[data-teacher-messages]').textContent=messages;
 const query=hero.querySelector('input').value.toLocaleLowerCase('tr').trim();let count=0;
 const tools=[
  [/ödev ver|ödev/i,'📝','Ödev ve etkinlikleri düzenle'],
  [/rubrik/i,'📊','Öğrencilerin becerilerini değerlendir'],
  [/ders içi performans/i,'📈','Ders içindeki gelişimi takip et'],
  [/sınıf oyun/i,'🎮','Oyunları sınıfınla birlikte oyna'],
  [/duyuru/i,'📣','Sınıfına duyuru gönder'],
  [/bekleyen kayıt/i,'📥','Yeni öğrenci başvurularını incele'],
  [/öğrenci sohbet/i,'💬','Öğrenci mesajlarını yanıtla'],
  [/öğretmen hesabımı sil/i,'🛡️','Hesap ayarlarını yönet'],
  [/gizlilik|kvkk/i,'🔒','Gizlilik ve veri ayarlarını incele'],
  [/zayıf nokta/i,'🎯','Sınıfının gelişime açık konularını gör'],
  [/veli özet/i,'👨‍👩‍👧','Öğrenci gelişimini velilerle paylaş'],
  [/öğrenci şifresi/i,'🔑','Öğrenci erişim sorunlarını çöz'],
  [/seviye sınav/i,'📑','Dil seviyelerini ve sonuçları incele'],
  [/sözlü yap/i,'🎤','Kelime bilgisi için sözlü uygula']
 ];
 const fallbackIcons=['🧑‍🏫','📘','🏫','🗓️','📝','📈','🗂️','🏅','🧠','🧮','📌','🎨','📎','🔔'];
 let cardIndex=0;
 for(const b of [...content.querySelectorAll('.ogretmen-menu-btn')]){
  const raw=(b.dataset.dmTeacherTitle||b.textContent||'').trim();
  // The teacher practice entry is a real tool and must remain visible.
  if(!b.dataset.dmTeacherCard){
   const entry=tools.find(([re])=>re.test(raw));
   const title=raw.replace(/^[^\p{L}\p{N}]+/u,'').trim();
   const old=b.querySelector('span:not(.ogretmen-menu-rozet)');
   if(old){old.textContent=title;old.classList.add('dm-teacher-card-title');}
   else{const label=document.createElement('span');label.className='dm-teacher-card-title';label.textContent=title;b.prepend(label);}
   const mark=document.createElement('span');mark.className='dm-teacher-card-icon';mark.setAttribute('aria-hidden','true');mark.textContent=entry?.[1]||fallbackIcons[cardIndex%fallbackIcons.length];b.prepend(mark);
   const description=entry?.[2]||'';
   // Do not repeat the title as a subtitle or add generic filler under every card.
   if(description&&description.toLocaleLowerCase('tr')!==title.toLocaleLowerCase('tr')){const note=document.createElement('small');note.textContent=description;b.append(note);}
   // Older cards may contain the title a second time as their own text node.
   [...b.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()===title).forEach(n=>n.remove());
   b.dataset.dmTeacherTitle=title;b.dataset.dmTeacherCard='1';
  }
  cardIndex++;
  const show=!query||b.dataset.dmTeacherTitle.toLocaleLowerCase('tr').includes(query);
  const shouldHide=!show||b.dataset.dmHomeRelocated==='1';if(b.hidden!==shouldHide)b.hidden=shouldHide;if(show&&!b.hidden)count++;
 }
 const empty=hero.querySelector('.dm-teacher-no-results');if(empty.hidden===(count>0))empty.hidden=!(count>0);
}

function openNoticeMailCenter(){
 if(!token()){window.yoToast?.('Bu alan için öğretmen oturumu gerekiyor.');return;}
 const existing=document.getElementById('dmNoticeMailCenter');if(existing){existing.remove();return;}
 const shade=document.createElement('div');shade.id='dmNoticeMailCenter';shade.className='dm-teacher-child';shade.setAttribute('role','dialog');shade.setAttribute('aria-modal','true');shade.setAttribute('aria-label','Duyuru ve Mail Yönetim Merkezi');
 shade.style.cssText='position:fixed;inset:0;z-index:2147483620;background:#133044b8;display:flex;align-items:center;justify-content:center;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));box-sizing:border-box';
 const panel=document.createElement('section');panel.style.cssText='background:#f8fcfd;color:#153e53;border-radius:20px;width:min(900px,100%);height:min(850px,100%);max-height:100%;min-width:0;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;padding:14px;font:inherit;box-shadow:0 18px 70px #09293555';
 const rules=[
 ['Öğretmen uyarısı / cezası','1 · Kritik','İlgili öğrenci; okunma veya itiraz kaydı tutulur','Öncelikli; güvenli ilk ekran'],
 ['E-posta doğrulama','2 · Hesap','Doğrulanmamış öğrenci','Oyunlar sekmesinde ilk giriş; kapanırsa 10 dakika sonra uygun ekran'],
 ['Başlangıç ve seviye tespiti','3 · Tanıtım','Yeni veya uygun öğrenci','Uygun giriş / ilk yönlendirme'],
 ['Lig değişikliği','4 · Sosyal','Sırası değişen öğrenci','Arkadaşlar sekmesine girişte; yalnızca yeni değişiklik'],
 ['Haftalık sınav ve diğer hatırlatmalar','5 · Normal','Koşullara uyan öğrenci','İlk 5 aktif dakika sonrası; arada 5 dakika; oturumda en çok 3']
 ];
 const mails=[
 ['Pazar lig özeti','Pazar 19.00','Planlanan saat; sunucu görevinin aktifliği ayrıca doğrulanmalı'],
 ['Haftalık lig hatırlatması','Pazartesi öğlen','Sunucu çalışması ayrıca doğrulanmalı'],
 ['Üç günde bir otomatik ileti','3 günde bir','Sunucu çalışması ayrıca doğrulanmalı'],
 ['Öğrenci hatırlatma grupları','Günlük, tekrarsız hedefleme','Günlük kota 240; sunucu çalışması ayrıca doğrulanmalı']
 ];
 const h=document.createElement('header');h.style.cssText='display:flex;align-items:flex-start;justify-content:space-between;gap:12px';h.innerHTML='<div><small>ÖĞRETMEN ARAÇLARI</small><h2 style="margin:4px 0">📣 Duyuru ve Mail Yönetim Merkezi</h2><p style="margin:4px 0;color:#537385">Kural envanteri ve kontrol ekranı</p></div>';
 const close=document.createElement('button');close.type='button';close.textContent='✕ Kapat';close.style.cssText='border:0;border-radius:12px;padding:12px;background:#e4f1f3;color:#13465b;font-weight:700';close.onclick=()=>shade.remove();h.append(close);panel.append(h);
 const nav=document.createElement('nav');nav.style.cssText='display:flex;flex:0 0 auto;overflow-x:auto;gap:8px;margin:10px 0;padding-bottom:4px';panel.append(nav);
 const content=document.createElement('div');content.style.cssText='flex:1;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere';panel.append(content);
 function table(headers,rows){const t=document.createElement('table');t.style.cssText='width:100%;border-collapse:collapse;font-size:13px';const tr=document.createElement('tr');for(const x of headers){const th=document.createElement('th');th.textContent=x;th.style.cssText='text-align:left;border-bottom:2px solid #c7e0e7;padding:10px 6px';tr.append(th)}t.append(tr);for(const row of rows){const r=document.createElement('tr');for(const x of row){const td=document.createElement('td');td.textContent=x;td.style.cssText='border-bottom:1px solid #dde9ed;padding:10px 6px;vertical-align:top';r.append(td)}t.append(r)}return t;}
 async function editRemoteRules(){
  content.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='Merkezi Kural Ayarları';content.append(heading);
  const notice=document.createElement('p');notice.textContent='Kurallar yönetici veritabanına kaydedilir. Henüz eski duyuru ve mail zamanlayıcılarına otomatik uygulanmaz.';content.append(notice);
  const holder=document.createElement('div');holder.textContent='Kurallar yükleniyor…';content.append(holder);
  try{
    const response=await api('communicationRulesList');
    holder.replaceChildren();
    for(const rule of response.rules||[]){
      const card=document.createElement('article');card.style.cssText='margin:12px 0;padding:14px;border:1px solid #c6dfe5;border-radius:14px;background:white';
      const label=document.createElement('strong');label.textContent=rule.title;
      const status=document.createElement('label');status.style.cssText='display:flex;align-items:center;gap:8px;margin:10px 0';
      const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=rule.enabled;status.append(enabled,document.createTextNode('Etkin'));
      const caption=document.createElement('small');caption.textContent=rule.category==='mail'?'Mail kuralı':'Duyuru kuralı';
      const area=document.createElement('textarea');area.value=JSON.stringify(rule.settings,null,2);area.setAttribute('aria-label',rule.title+' JSON ayarları');area.rows=4;area.style.cssText='width:100%;font:12px monospace;padding:9px;border:1px solid #bfd5dc;border-radius:10px';
      const save=document.createElement('button');save.type='button';save.textContent='Değişiklikleri kaydet';save.style.cssText='margin:8px 0;border:0;background:#087c78;color:white;padding:10px;border-radius:10px;cursor:pointer';
      const feedback=document.createElement('p');feedback.setAttribute('role','status');
      save.onclick=async()=>{save.disabled=true;feedback.textContent='Kaydediliyor…';try{
        const settings=JSON.parse(area.value);
        const result=await api('communicationRulesSave',{key:rule.key,enabled:enabled.checked,settings});
        feedback.textContent=result.notice||'Kaydedildi.';rule.settings=result.rule.settings;
      }catch(e){feedback.textContent='Kaydedilemedi: '+e.message;}finally{save.disabled=false;}};
      card.append(label,caption,status,area,save,feedback);holder.append(card);
    }
    if(!response.rules?.length)holder.textContent='Kural kaydı bulunamadı.';
  }catch(e){holder.textContent='Ayarlar yüklenemedi: '+e.message;}
 }
 function emailCenter(){
  content.innerHTML=`<style>
  #dmNoticeMailCenter [data-mail-form]{display:grid;gap:12px;min-width:0;font-size:14px}
  #dmNoticeMailCenter [data-mail-form] *{box-sizing:border-box;min-width:0}
  #dmNoticeMailCenter [data-mail-form] [hidden]{display:none!important}
  #dmNoticeMailCenter .mail-card{padding:14px;border:1px solid #cfe3e6;border-radius:16px;background:#fff;display:grid;gap:12px}
  #dmNoticeMailCenter .mail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px}
  #dmNoticeMailCenter [data-mail-form] label{display:grid;gap:5px;font-weight:650}
  #dmNoticeMailCenter [data-mail-form] input:not([type=checkbox]),#dmNoticeMailCenter [data-mail-form] select,#dmNoticeMailCenter [data-mail-form] textarea{width:100%;max-width:100%;padding:11px;border:1px solid #bed5db;border-radius:10px;background:#f8fcfd;color:#153e53;font:inherit}
  #dmNoticeMailCenter [data-mail-form] button{padding:11px;border:1px solid #c9e0e4;border-radius:11px;background:#eaf5f5;color:#15515c;font:inherit;font-weight:700;white-space:normal}
  #dmNoticeMailCenter [data-mail-form] button:disabled{opacity:.5;cursor:not-allowed}
  #dmNoticeMailCenter [data-mail-form] [data-queue],#dmNoticeMailCenter [data-mail-form] [data-preview]{background:#087d78;color:white;border:0}
  #dmNoticeMailCenter [data-mail-form] [data-recipients]{max-height:240px;overflow:auto;overflow-wrap:anywhere}
  #dmNoticeMailCenter [data-mail-form] input[type=checkbox]{width:20px;height:20px;flex:0 0 20px;appearance:auto;accent-color:#087d78}
  </style><div data-mail-form><div><h3 style="margin:0">E-posta merkezi</h3><small>Brevo · Yalnızca yönetici</small></div>
  <section class="mail-card"><strong>1 · Alıcılar</strong><div class="mail-grid"><label>Gönderim türü<select data-mode><option value="news">İzinli Papi haberleri</option><option value="verify">Doğrulama hatırlatması</option></select></label><label>Hesap türü<select data-role><option value="all">Tümü</option><option value="student">Öğrenciler</option><option value="teacher">Öğretmenler</option></select></label><label>Üyelik<select data-plan><option value="all">Tümü</option><option value="free">Free</option><option value="pro">Pro</option><option value="premium_pro">Premium Pro</option></select></label><label>E-posta onayı<select data-verification><option value="all">Tümü</option><option value="yes">Onaylayanlar</option><option value="no">Onaylamayanlar</option></select></label></div><input data-search placeholder="Kullanıcı adı veya e-posta ara" maxlength="100"><button type="button" data-preview>Alıcıları getir</button><div data-result role="status">Önce alıcıları getir.</div><button type="button" data-all disabled>Uygun alıcıları seç (en fazla 200)</button><div data-recipients></div></section>
  <section class="mail-card"><strong>2 · Mesaj</strong><label>Hazır şablon<select data-template><option value="">Serbest yaz</option><option value="news">Yeni gelişmeler</option><option value="welcome">Hoş geldin</option><option value="event">Etkinlik duyurusu</option></select></label><input data-subject placeholder="Mail konusu" maxlength="120"><textarea data-message rows="5" maxlength="5000" placeholder="Mesajını yaz… {{username}} ile kişiselleştir."></textarea><details><summary>İsteğe bağlı ayarlar</summary><div class="mail-grid"><label>Görsel adresi<input data-image type="url" placeholder="https://app.dijimedu.com/…"></label><label>Buton bağlantısı<input data-link type="url" placeholder="https://app.dijimedu.com/…"></label><label>Gönderim zamanı<input data-schedule type="datetime-local"></label></div></details><button type="button" data-test>Yönetici adresime test gönder</button><div data-test-result role="status"></div></section>
  <section class="mail-card"><strong>3 · Gönderim</strong><div data-summary role="status"></div><label style="display:flex;align-items:center"><input type="checkbox" data-confirm> Seçili alıcılara gönderimi onaylıyorum.</label><button type="button" data-queue disabled>Gönder</button><div data-send-result role="status"></div></section>
  <details class="mail-card"><summary>Kota ve gönderim geçmişi</summary><button type="button" data-stats>Brevo istatistikleri</button><div data-stats-list role="status"></div><button type="button" data-history>Gönderim geçmişi</button><div data-history-list></div></details></div>`;

  const form=content.querySelector('[data-mail-form]'),get=k=>form.querySelector('[data-'+k+']'),status=get('result'),list=get('recipients'),send=get('queue'),all=get('all');
  let current=[],signature='',busy=false,epoch=0;
  const values=()=>({...Object.fromEntries(['mode','role','plan','verification','search','subject','message','image','link'].map(k=>[k,get(k).value])),sendAfter:get('schedule').value?new Date(get('schedule').value).toISOString():''});
  const selected=()=>[...list.querySelectorAll('input:checked')].map(x=>x.value);
  const audienceKey=()=>JSON.stringify(Object.fromEntries(['mode','role','plan','verification','search'].map(k=>[k,get(k).value])));
  const renderStatus=()=>{const n=selected().length,verify=get('mode').value==='verify',ready=verify||!!(get('subject').value.trim()&&get('message').value.trim());const reason=busy?'Gönderiliyor…':signature!==audienceKey()?'Önce alıcıları getir.':!n?'En az bir uygun alıcı seç.':n>200?'En fazla 200 alıcı seç.':!ready?'Konu ve mesajı doldur.':!get('confirm').checked?'Gönderim onayını işaretle.':'';send.disabled=!!reason;send.textContent=busy?'Gönderiliyor…':n+' kişiye gönder';get('summary').textContent=n+' alıcı seçildi'+(reason?' · '+reason:' · Gönderime hazır');};
  const invalidate=()=>{epoch++;signature='';current=[];list.replaceChildren();get('confirm').checked=false;send.disabled=true;all.disabled=true;status.textContent='Alıcıları yeniden getir.';renderStatus();};
  ['mode','role','plan','verification','search'].forEach(k=>get(k).addEventListener('input',()=>{invalidate();const verify=get('mode').value==='verify';for(const k of ['subject','message','image','link','schedule','test','template'])get(k).disabled=verify;if(verify){get('schedule').value='';get('verification').value='no';}else if(k==='mode')get('verification').value='all';}));
  ['subject','message','image','link','schedule'].forEach(k=>get(k).addEventListener('input',()=>{get('confirm').checked=false;renderStatus();}));
  get('template').onchange=()=>{const t={news:['DijiMedu’dan yeni haberler','Merhaba {{username}}, yeni öğrenme etkinliklerimizi keşfet!'],welcome:['DijiMedu’ya hoş geldin','Merhaba {{username}}, İngilizce macerana Papi ile devam et!'],event:['DijiMedu etkinliği','Merhaba {{username}}, yeni etkinliğimizi uygulama üzerinden inceleyebilirsin.']}[get('template').value];if(t){get('subject').value=t[0];get('message').value=t[1];get('confirm').checked=false;renderStatus();}};
  get('test').onclick=async()=>{if(!window.confirm('Yalnızca kayıtlı yönetici adresine test maili gönderilsin mi?'))return;const button=get('test');button.disabled=true;try{await api('adminEmailTest',{...values(),confirm:true});get('test-result').textContent='Test maili kuyruğa alındı.';}catch(e){get('test-result').textContent=e.message;}finally{button.disabled=get('mode').value==='verify';}};
  get('confirm').onchange=renderStatus;list.onchange=renderStatus;
  get('preview').onclick=async()=>{invalidate();const seq=epoch,params=values();get('preview').disabled=true;try{const d=await api('adminEmailPreview',params);if(!form.isConnected||seq!==epoch)return;signature=audienceKey();current=d.items||[];status.textContent=d.total+' eşleşen hesap · '+d.eligible+' uygun alıcı'+(d.truncated?' · İlk 500 gösteriliyor; aramayı daralt.':'');for(const u of current){const line=document.createElement('label');line.style.cssText='display:flex;gap:8px;align-items:center;padding:8px;border-bottom:1px solid #dbe4e7';const c=document.createElement('input');c.type='checkbox';c.value=u.id;c.disabled=!u.eligible;const info=document.createElement('span');info.style.cssText='overflow-wrap:anywhere;flex:1';info.textContent=u.username+' · '+u.email+' · '+(u.role==='teacher'?'Öğretmen':'Öğrenci')+' · '+u.plan+' · '+(u.eligible?'Uygun':'Gönderilemez');line.append(c,info);list.append(line);}all.disabled=!current.some(u=>u.eligible);}catch(e){status.textContent=e.message;}finally{get('preview').disabled=false;renderStatus();}};
  all.onclick=()=>{let n=0;for(const c of list.querySelectorAll('input'))c.checked=!c.disabled&&n++<200;renderStatus();};
  send.onclick=async()=>{if(busy||send.disabled)return;busy=true;renderStatus();try{const d=await api('adminEmailQueue',{...values(),ids:selected(),confirm:true});invalidate();get('send-result').textContent='Kuyruğa alınan: '+d.queued+' · Atlanan: '+d.skipped+' · Hatalı: '+d.failed+' (teslimat onayı değildir).';}catch(e){get('send-result').textContent=e.message;}finally{busy=false;get('confirm').checked=false;renderStatus();}};renderStatus();
  get('stats').onclick=async()=>{const host=get('stats-list');host.textContent='Yükleniyor…';try{const d=await api('adminEmailStats');if(!host.isConnected)return;host.replaceChildren();const p=document.createElement('p');p.textContent='Bugünkü gönderim denemesi (UTC): '+d.attemptsToday;host.append(p);if(d.provider){const v=d.provider;host.append(table(['Brevo · '+v.period,'Değer'],[['Gönderim isteği',v.requests??'—'],['Teslim',v.delivered??'—'],['Tekil açılma',v.uniqueOpens??'—'],['Tekil tıklama',v.uniqueClicks??'—'],['Kalıcı hata',v.hardBounces??'—'],['Geçici hata',v.softBounces??'—'],...(v.plans||[]).map(x=>['Kredi · '+x.type,String(x.credits??'—')+' '+(x.creditsType||'')])]));}else{const e=document.createElement('p');e.textContent=d.providerError;host.append(e);}}catch(e){host.textContent=e.message;}};
  get('history').onclick=async()=>{const host=get('history-list');host.textContent='Yükleniyor…';try{const d=await api('adminEmailHistory');if(!host.isConnected)return;host.replaceChildren(table(['Konu','Alıcı','Durum'],(d.items||[]).map(x=>[x.subject,x.to_email,x.sent_at?'Gönderildi':x.attempts>=5?'Başarısız':'Kuyrukta'])));}catch(e){host.textContent=e.message;}};
 }
 const pages={
 'Merkezi Ayarlar':editRemoteRules,
 'E-posta Gönder':emailCenter,
 'Genel Bakış':async()=>{content.innerHTML='<h3>Genel Bakış</h3><p>5 duyuru kuralı · 4 mail kuralı</p><p role="status">Mail kuyruğu ve günlük kullanım yükleniyor…</p>';const el=content.querySelector('[role="status"]');try{const d=await api('communicationStats');if(!el.isConnected)return;const s=d.summary;el.textContent='Bugün gönderilen: '+s.sentToday+' · Gönderim denemesi: '+s.attemptsToday+' · Kuyrukta: '+s.queued+' · Hata kaydı bulunan bekleyen: '+s.failedPending;}catch(e){el.textContent='Canlı sayılar henüz okunamıyor: '+e.message;}},
 'Duyurular':()=>{content.innerHTML='<h3>Uygulama içi duyurular</h3>';content.append(table(['Duyuru','Öncelik','Hedef','Gösterim kuralı'],rules));},
 'Mailler':()=>{content.innerHTML='<h3>Otomatik e-postalar</h3><p>Mail teslim raporları ve kota kullanımının sunucudan okunması henüz gerekli.</p>';content.append(table(['Görev','Planlanan zaman','Kontrol'],mails));},
 'Ekran Kuralları':()=>{content.innerHTML='<h3>Gösterim kuralları</h3><p><b>Kesinti yasak:</b> Oyun, test, Ders Çalış konusu veya sorusu, parkur soru alanı, sonuç ve ödül aşamaları.</p><p><b>Uygun yüzeyler:</b> Parkur, Oyunlar, Arkadaşlar, Ders Çalış, Mağaza ve Profil ana ekranları.</p><p><b>Öncelik:</b> Öğretmen uyarısı → hesap doğrulama → başlangıç / seviye → lig → normal hatırlatmalar.</p><p><b>Özel:</b> Enerji bitişi kendi zorunlu akışını korur.</p>';},
 'Kayıtlar ve Taslaklar':()=>{content.innerHTML='<h3>Kayıtlar ve taslaklar</h3><p>Öğrenci bazlı gösterim geçmişi, mail teslim raporu, taslak düzenleyici ve güvenli önizleme için sunucu uç noktaları henüz bağlanmadı. Bu bölüm hazır olmayan işlemleri yapılmış gibi göstermez.</p>';}
 };
 for(const [name,render] of Object.entries(pages)){const b=document.createElement('button');b.type='button';b.textContent=name;b.style.cssText='flex:0 0 auto;white-space:nowrap;border:1px solid #bad9de;border-radius:12px;background:white;color:#175363;padding:9px 12px;font-weight:700';b.onclick=()=>{for(const x of nav.children)x.style.background='white';b.style.background='#c6f3e6';render()};nav.append(b)}
 nav.firstElementChild.click();shade.append(panel);document.body.append(shade);shade.addEventListener('click',e=>{if(e.target===shade)shade.remove()});
}



// Verify role for this teacher token, never from a possibly stale device flag.
let dmHomeOwner=false;
let dmAdminRoleToken='',dmAdminRoleVerified=false,dmAdminRolePendingToken='',dmTeacherInviteCode='';
let dmWorksheetStyle,dmWorksheetAssets,dmThemePackAssets,dmIdentityAssets,dmAdminRoleRetryAt=0;
function dmCanCreateContent(teacherToken=token()){
 return !!teacherToken&&window.dmTeacherPortalMode&&token()===teacherToken;
}
async function dmExamRequest(ownerToken,operation,payload={}){
 const publishable="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54ZnFsdXR1bHhxenFnd2V3c3NkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2ODM2MjgsImV4cCI6MjEwNjI1OTYyOH0.6WX6N5OSqtag0i5lCK_T_Pd1q8RhtqROv5HheDS4iIM";
 const response=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_exam_bank',{method:'POST',headers:{apikey:publishable,Authorization:'Bearer '+publishable,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({credential:ownerToken,operation,payload})});
 const result=await response.json();
 if(!response.ok||!result.ok)throw Error(result.error==='premium'?'Öğretmen Premium Pro üyeliği gerekli.':'Sınav havuzuna erişilemedi.');
 return result;
}
function dmStudioTimeout(ms){return typeof globalThis.AbortSignal?.timeout==='function'?AbortSignal.timeout(ms):undefined;}
async function dmMaterialRequest(ownerToken,operation,payload={},rpc){
 const publishable="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54ZnFsdXR1bHhxenFnd2V3c3NkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2ODM2MjgsImV4cCI6MjEwNjI1OTYyOH0.6WX6N5OSqtag0i5lCK_T_Pd1q8RhtqROv5HheDS4iIM";
 const response=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:publishable,Authorization:'Bearer '+publishable,'Content-Type':'application/json'},signal:rpc==="dm_teacher_daily"?dmStudioTimeout(12000):undefined,body:JSON.stringify({credential:ownerToken,operation,payload})});
 const result=await response.json();
 if(!response.ok||!result.ok)throw Error(result.error||'Otomasyon sunucusuna erişilemedi.');
 return result;
}
async function dmIdentityRequest(ownerToken,operation,payload={},signal){
 const publishable="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54ZnFsdXR1bHhxenFnd2V3c3NkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2ODM2MjgsImV4cCI6MjEwNjI1OTYyOH0.6WX6N5OSqtag0i5lCK_T_Pd1q8RhtqROv5HheDS4iIM";
 const response=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_material_identity',{method:'POST',signal,headers:{apikey:publishable,Authorization:'Bearer '+publishable,'Content-Type':'application/json'},body:JSON.stringify({credential:ownerToken,operation,payload})});
 const result=await response.json();
 if(!response.ok||!result.ok)throw Error(result.error==='premium'?'Öğretmen Premium Pro üyeliği gerekli.':result.error==='unauthorized'?'Kişisel öğretmen oturumu gerekli.':'Materyal kimliği işlemi tamamlanamadı.');
 return result;
}
async function dmGeneratedWork(ownerToken,operation,fields={}){
 const publishable="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54ZnFsdXR1bHhxenFnd2V3c3NkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2ODM2MjgsImV4cCI6MjEwNjI1OTYyOH0.6WX6N5OSqtag0i5lCK_T_Pd1q8RhtqROv5HheDS4iIM";
 const response=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/rest/v1/rpc/dm_generated_work',{method:'POST',headers:{apikey:publishable,Authorization:'Bearer '+publishable,'Content-Type':'application/json'},body:JSON.stringify({credential:ownerToken,operation,...fields})});
 const data=await response.json();
 if(!response.ok||!data?.ok)throw Error(data?.error==='expired'?'Çalışmanın 25 günlük süresi doldu.':data?.error==='unauthorized'?'Arşiv için kişisel öğretmen oturumunu aç.':'Çalışma arşivi işleminde hata oluştu. Tekrar dene.');
 return data;
}
const dailyLabels={exam:'Akıllı Sınav Üretici',homework:'Akıllı Otomatik Ödev',certificate:'Materyal Kimliğim',annual:'Yıllık Plan ve Kazanımlar',gift:'Öğrencime Premium Pro Hediye Et'};
const dailyLimits={exam:4,homework:4,certificate:2};
const dailyIntro={
 annual:'Yıllık planları ücretsiz indir ve haftalık kazanımları görüntüle. Defter özeti, kopyalama, takvim, program, bildirimler ve diğer araçlar Premium Pro ile açılır.',
 gift:'Premium Pro ile her ay bir öğrencine 5 günlük üyelik hediye edebilirsin.'
};
function dailyPanel({title,copy,left,total,action,watch,tag='ÖĞRETMEN PANELİ',valid=()=>true}){
 const d=document.createElement('dialog');
 d.className='dm-daily';d.setAttribute('aria-label',title);
 d.innerHTML=`<style>
 dialog.dm-daily{width:min(410px,92vw);box-sizing:border-box;border:0;background:white;color:#182641;border-radius:25px;margin:auto;padding:0;max-height:88dvh;overflow:auto;box-shadow:0 22px 65px #12193442;font:16px/1.45 system-ui;text-align:left}
 .dm-daily::backdrop{background:#101933a8;backdrop-filter:blur(4px)}
 .dm-daily header{position:relative;padding:25px 24px 21px;background:radial-gradient(circle at 105% 0,#7d74f7,transparent 58%),#233463;color:white}
 .dm-daily h2{font:750 24px/1.15 system-ui;letter-spacing:-.7px;margin:12px 0 0;color:white;max-width:92%}
 .dm-daily header small{color:#a4f4e2;font:bold 12px system-ui;letter-spacing:1px}
 .dm-daily section{padding:19px 23px 23px;display:grid;gap:11px}
 .dm-daily p{margin:0;color:#43516b;font:15px/1.5 system-ui;white-space:pre-line}
 .dm-daily output{color:#33557b;font-size:13px}
 .dm-daily button{min-height:46px;background:#5143ca;color:white;border:none;border-radius:14px;padding:10px;font:700 15px system-ui;cursor:pointer}
 .dm-daily button:disabled{opacity:.6}
 .dm-daily .ad{background:#087865}
 .dm-daily .x{position:absolute;right:10px;top:10px;font-size:23px;line-height:1;background:#ffffff19;width:44px}
 .dm-daily .dots{display:flex;gap:6px;margin-top:14px}.dm-daily i{background:#ffffff35;height:6px;border-radius:6px;flex:1}.dm-daily i.on{background:#72e8cc}
 </style><header><small></small><h2></h2><button class=x aria-label="Kapat">×</button></header><section><p></p><output aria-live="polite"></output><button class=ad>▶ Reklam izle, 1 hak kazan</button><button class=go></button></section>`;
 const q=s=>d.querySelector(s);
 q('small').textContent=tag;q('h2').textContent=title;q('p').textContent=copy;
 if(total){
  q('header').insertAdjacentHTML('beforeend','<div class=dots>'+Array.from({length:total},(_,i)=>'<i class="'+(i<left?'on':'')+'"></i>').join('')+'</div>');
  q('output').textContent='Haklar her gece Türkiye saatiyle 00.00’da yenilenir.'+(!left&&!watch?' Ödüllü reklam için desteklenen mobil uygulamayı kullan.':'');
 }
 document.body.append(d);d.showModal();
 const guard=setInterval(()=>{if(!document.hidden&&!valid())d.close()},500);
 d.onclose=()=>{clearInterval(guard);d.remove()};
 q('.x').onclick=()=>d.close();
 q('.go').textContent=action;q('.go').onclick=()=>d.close('go');

 if(!watch)q('.ad').remove();
 else q('.ad').onclick=async()=>{
  const b=q('.ad');b.disabled=true;q('output').textContent='Reklam hazırlanıyor…';
  try{await watch();b.remove();q('output').textContent='1 ek hakkın hazır. İşlemini tekrar deneyebilirsin.';}
  catch(e){q('output').textContent=e.message;b.disabled=false;}
 };
 return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='go'&&valid()),{once:true}));
}
let dailyAdBusy=false;
async function dailyVideo(owner,f,plugin){
 if(dailyAdBusy)throw Error('Bir reklam zaten açık.');
 dailyAdBusy=true;
 const handles=[];let timer;
 const call=op=>dmMaterialRequest(owner,op,{feature:f},'dm_teacher_daily');
 try{
  let consent=await plugin.requestConsentInfo({tagForUnderAgeOfConsent:true});
  if(consent.isConsentFormAvailable&&consent.status==='REQUIRED')consent=await plugin.showConsentForm();
  if(!consent.canRequestAds)throw Error();
  await plugin.initialize({initializeForTesting:false,tagForChildDirectedTreatment:true,tagForUnderAgeOfConsent:true,maxAdContentRating:'General'});
  const intent=await call('ad');
  if(!intent.ad||owner!==token())throw Error();
  const unit=window.Capacitor.getPlatform()==='ios'?'7162953841':'2306894202';
  await plugin.prepareRewardVideoAd({adId:'ca-app-pub-5025780881593375/'+unit,isTesting:false,ssv:{customData:intent.ad}});
  let finish,fail;
  const closed=new Promise((ok,no)=>{finish=ok;fail=no});closed.catch(()=>{});
  handles.push(await plugin.addListener('onRewardedVideoAdDismissed',finish));
  handles.push(await plugin.addListener('onRewardedVideoAdFailedToShow',()=>fail(Error())));
  if(owner!==token())throw Error();
  timer=setTimeout(()=>fail(Error()),180000);
  await Promise.race([plugin.showRewardVideoAd(),closed]);await closed;
  for(let i=0;i<12&&token()===owner;i++){
   if((await call('status')).left[f]>0)return;
   await new Promise(r=>setTimeout(r,1100));
  }
 }catch{throw Error('Reklam şu an açılamadı. Bağlantını kontrol edip tekrar dene.')}
 finally{clearTimeout(timer);await Promise.allSettled(handles.map(h=>h.remove()));dailyAdBusy=false;}
 throw Error('Ödül henüz doğrulanmadı. Tam izlediysen biraz sonra kalan hakkını kontrol et.');
}
function dailyOffer(owner,f,state){
 const left=state.left[f],total=dailyLimits[f],premium=!total;
 const cap=window.Capacitor;
 const plugin=total&&!left&&state.ads&&cap?.isNativePlatform?.()&&cap.isPluginAvailable?.('AdMob')&&(cap.Plugins?.AdMob||cap.registerPlugin?.('AdMob'));
 const valid=()=>owner===token()&&!!document.querySelector('#dmWorksheetDialog[open]');
 return dailyPanel({valid,title:dailyLabels[f],left,total,tag:premium?'PREMIUM PRO':'BUGÜN KALAN  ·  '+left+' / '+total,
 copy:total?(left?'Seçimindeki yeni belge sayısı kalan hakkını aşıyor. Daha az öğrenci seç.':'Günlük hakkın doldu. Hakların gece yenilenecek.'):dailyIntro[f],
 action:'Geri dön',watch:plugin?()=>dailyVideo(owner,f,plugin):null});
}
async function dailyDigest(value){
 const bytes=new TextEncoder().encode(JSON.stringify(value));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
function dmOpenWorksheet(fromHome=false,book=null,contentKind,verifiedAccess=false,initialPlanId){
 const ownerToken=token();
 const isOwner=()=>dmCanCreateContent(ownerToken);
 if(!isOwner()||$('dmWorksheetDialog'))return;
 const dialog=document.createElement('dialog');
 dialog.id='dmWorksheetDialog';
 if(contentKind==='exam-builder'||contentKind==='annual-plans')dialog.dataset.studioFeature=contentKind==='exam-builder'?'exams':'annual-plans';
 if(book){
  dialog.dataset.bookGrade=String(book.grade);
  dialog.dataset.bookUnit=String(book.unit);
 }
 dialog.setAttribute('aria-label','İçerik Oluştur');
 const root=document.createElement('div');
 root.className='dm-worksheet-root';
 const section=document.createElement('section');
 section.className='dm-worksheet';
 const heading=document.createElement('h1');
 heading.textContent='İçerik Oluştur';
 const close=document.createElement('button');
 close.type='button';close.textContent='‹';close.className='dm-ws-back';close.setAttribute('aria-label','Geri');close.onclick=()=>dialog.close();
 const status=document.createElement('p');
 status.setAttribute('role','status');
 status.textContent='Çalışma kâğıdı yükleniyor…';
 const header=document.createElement('header');header.className='dm-ws-head';header.append(close,heading);
 status.className='dm-ws-content';
 section.append(header,status);root.append(section);
 dialog.append(teacherPageBrand('content'),root);document.body.append(dialog);
 dialog.showModal();
 const viewport=window.visualViewport;
 const fitViewport=()=>{
  dialog.style.setProperty('--ws-viewport-top',(viewport?.offsetTop||0)+'px');
  dialog.style.setProperty('--ws-viewport-height',(viewport?.height||window.innerHeight)+'px');
 };
 fitViewport();
 viewport?.addEventListener('resize',fitViewport);
 viewport?.addEventListener('scroll',fitViewport);
 window.addEventListener('resize',fitViewport);
 const tab=$('tpTeacherDock')?.querySelector('[data-content-tab]');
 tab?.setAttribute('aria-expanded','true');
 let dispose;
 const checkAccess=setInterval(()=>{if(!isOwner())dialog.close();},500);
 dialog.addEventListener('close',()=>{
  clearInterval(checkAccess);
  viewport?.removeEventListener('resize',fitViewport);
  viewport?.removeEventListener('scroll',fitViewport);
  window.removeEventListener('resize',fitViewport);
  dispose?.();
  dialog.remove();
  tab?.setAttribute('aria-expanded','false');
  if(dialog.dataset.studioFeature)dmSelectDockFeature('');
 },{once:true});

 const load=(file,css=false)=>new Promise((resolve,reject)=>{
  const el=document.createElement(css?'link':'script');
  el.onload=()=>resolve(true);
  el.onerror=()=>{el.remove();reject(Error('Çalışma kâğıdı paneli yüklenemedi. Tekrar dene.'));};
  if(css){el.rel='stylesheet';el.href=file;}else el.src=file;
  document.head.append(el);
 });
 dmWorksheetStyle??=load('teacher-worksheet.css?v=20261228-single-scroll-1',true).catch(error=>{
  dmWorksheetStyle=null;
  if(dialog.open)status.textContent=error.message;
  return false;
 });
 async function assets(){
  if(!await dmWorksheetStyle)throw Error('Tasarım yüklenemedi. Lütfen paneli yeniden açın.');
  await Promise.all([
   load('teacher-activity-vocabulary.js?v=3'),
   load('teacher-worksheet-questions.js?v=worksheet-live-11'),
   load('teacher-worksheet-pdf.js?v=identity-1')
  ]);
  await Promise.all([
   load('teacher-activity-content.js?v=3'),
   load('teacher-worksheet.js?v=identity-1'),
   load('teacher-lesson-book.js?v=identity-1')
  ]);
 }
 {
  const prepare=()=>dmWorksheetAssets??=assets().catch(error=>{dmWorksheetAssets=null;throw error;});
  if(!dialog.open||!isOwner())return;
  const classes=async()=>{await ownedToolReady;if(!isOwner())throw Error('Oturum değişti.');return window.dmTeacherOwnedTools.classes();};
  const readLesson=async(op,args,signal)=>{
   if(!isOwner())throw Error('Oturum değişti.');
   const url=new URL(apiURL,location.href);url.searchParams.set('islem',op);for(const [k,v] of Object.entries(args))url.searchParams.set(k,v);
   const response=await fetch(url.href,{signal});const data=await response.json();if(!response.ok||data?.ok===false)throw Error(data?.mesaj||'Ders içeriği alınamadı.');return data;
  };
  const archiveEnabled=!window.dmSmartboardMode;
  let daily=verifiedAccess;
  const refreshDaily=async()=>daily=await dmMaterialRequest(ownerToken,'status',{},'dm_teacher_daily');
  async function invoke(op,data,rpc,f){
   try{
    const result=await dmMaterialRequest(ownerToken,op,data,rpc);
    if(rpc==='dm_teacher_daily')daily=result;
    else if(op==='create'||op==='file')await refreshDaily().catch(()=>{});
    return result;
   }catch(e){
    if(e.message!=='quota')throw e;
    await refreshDaily();
    if(isOwner()&&dialog.open)await dailyOffer(ownerToken,f,daily);
    throw Error('Günlük hakkını kontrol edip tekrar dene.');
   }
  }
  async function use(f,documents){
   if(!isOwner()||!dialog.open)throw Error('Oturum kapandı.');
   if(daily.paid)return;
   const items=await Promise.all(documents.map(dailyDigest));
   await invoke('use',{feature:f,items},'dm_teacher_daily',f);
   if(!isOwner()||!dialog.open)throw Error('Oturum kapandı.');
  }
  let pilotAllowed=!!verifiedAccess;
  const boardTool=window.dmSmartboardMode && !!verifiedAccess && !!dialog.dataset.studioFeature;
  const pilot=()=>archiveEnabled&&pilotAllowed&&isOwner();
  const pilotCheck=verifiedAccess?Promise.resolve(true):archiveEnabled?refreshDaily().then(d=>pilotAllowed=d.allowed===true).catch(()=>null):Promise.resolve(false);
  const identityAssets=()=>dmIdentityAssets??=load('teacher-material-identity.js?v=save6').catch(e=>{dmIdentityAssets=null;throw e;});
  const getIdentity=async()=>{
   if(!archiveEnabled||!isOwner()||!await pilotCheck)return null;
   try{
    const [data]=await Promise.all([dmIdentityRequest(ownerToken,'get',{},dmStudioTimeout(6000)),identityAssets()]);
    return isOwner()&&data.profile?.enabled?data.profile:null;
   }catch{return null;} // Ordinary free PDF tools never depend on this endpoint.
  };

  const archive=(kind,id)=>{if(!archiveEnabled)return null;const existing=!!id;let savedOnce=false;return async(title,snapshot,newWork=false)=>{if(newWork&&!existing&&savedOnce)id=null;const workId=id||=crypto.randomUUID();if(!isOwner())throw Error('Oturum değişti.');await dmGeneratedWork(ownerToken,'save',{work_id:workId,work_kind:kind,work_title:String(title).slice(0,160),work_snapshot:snapshot});savedOnce=true;};};
  async function openSaved(item){
   const record=await dmGeneratedWork(ownerToken,'get',{work_id:item.id});
   await prepare();
   if(!dialog.open||!isOwner())return;
   const materialIdentity=await getIdentity();if(!dialog.open||!isOwner())return;
   const common={isOwner,onBack:menu,archive:archive(record.kind,record.id),saved:record.snapshot,materialIdentity};
   if(record.kind==='worksheet'){
    if(!window.masterKelimeHavuzu?.length)await window.dijiKelimeHavuzunuYukle?.();
    if(!isOwner()||!dialog.open)return;
    dispose=window.DMTeacherWorksheet.mount(root,{...common,rows:window.dmTeacherWorksheetRows?.()??window.masterKelimeHavuzu??[],assignmentApi:api,classes});
   }else if(record.kind==='lesson-book')dispose=window.DMTeacherLessonBook.mount(root,{...common,assignmentApi:api,classes,readLesson});
   else if(record.kind==='theme-pack'){
    dmThemePackAssets??=Promise.all([load('teacher-theme-pack.js?v=identity-1'),load('teacher-theme-pack.css?v=20261214-theme-pack-3',true)]).catch(e=>{dmThemePackAssets=null;throw e;});
    await dmThemePackAssets;if(dialog.open&&isOwner())dispose=window.DMTeacherThemePack.mount(root,common);
   }
  }
  let archiveExpanded=false;
  const menu=(direct=false)=>{
   if(!dialog.open||!isOwner())return;
   const section=document.createElement('section');section.className='dm-worksheet';
   const head=document.createElement('header');head.className='dm-ws-head';
   const back=document.createElement('button');back.type='button';back.className='dm-ws-back';back.setAttribute('aria-label','Geri');back.onclick=()=>dialog.close();
   const title=document.createElement('h1');title.textContent='İçerik Oluştur';head.append(back,title);
   const content=document.createElement('div');content.className='dm-ws-content';
   const card=(name,desc,icon,action,needsPdf=true)=>{const b=document.createElement('button');b.type='button';b.className='dm-ws-category';const i=document.createElement('span');i.className='dm-ws-category-icon';i.textContent=icon;const t=document.createElement('span');const h=document.createElement('strong');h.textContent=name;const p=document.createElement('small');p.textContent=desc;t.append(h,p);b.append(i,t);b.onclick=async()=>{
     if(name===dailyLabels.gift&&!daily.paid){
      await dailyOffer(ownerToken,'gift',daily);
      return;
     }
     for(const btn of content.querySelectorAll('button'))btn.disabled=true;
     status.textContent='Hazırlanıyor…';content.append(status);
     try{
      if(needsPdf)await prepare();else if(!await dmWorksheetStyle)throw Error('Panel tasarımı yüklenemedi. Tekrar deneyin.');
      if(!dialog.open||!isOwner())return;
      status.remove();
      await action();
     }catch(e){
      status.textContent=e?.message||'Araç açılamadı. Tekrar deneyin.';content.append(status);
      for(const btn of content.querySelectorAll('button'))btn.disabled=false;
     }
    };return b;};
   content.append(card('Çalışma Kâğıdı','Okul sınıfları ve A1–B2 · kelime, görsel ve eşleştirme soruları','📝',async()=>{
    for(const b of content.querySelectorAll('button'))b.disabled=true;
    try{if(!window.masterKelimeHavuzu?.length)await window.dijiKelimeHavuzunuYukle?.();if(!dialog.open||!isOwner())return;
     const rows=window.dmTeacherWorksheetRows?.()??window.masterKelimeHavuzu??[];
     const materialIdentity=await getIdentity();if(!dialog.open||!isOwner())return;dispose=window.DMTeacherWorksheet.mount(root,{rows,isOwner,onBack:menu,assignmentApi:api,classes,archive:archive('worksheet'),materialIdentity});
    }catch(e){if(dialog.open){for(const b of content.querySelectorAll('button'))b.disabled=false;const p=document.createElement('p');p.textContent=e.message||'Kelime havuzu yüklenemedi.';content.append(p);}}
   }),card('Ders Anlatım Föyü','A1–B2 · konu anlatımı, örnekler, testler ve cevap anahtarı','📚',async()=>{const materialIdentity=await getIdentity();if(dialog.open&&isOwner())dispose=window.DMTeacherLessonBook.mount(root,{isOwner,onBack:menu,assignmentApi:api,classes,readLesson,archive:archive('lesson-book'),materialIdentity});}),card('Görselli Tema Föyü','2–8. sınıf · üniteye özel renkli sözlük, konu anlatımı, etkinlikler ve PDF','🎨',async()=>{
    dmThemePackAssets??=Promise.all([load('teacher-theme-pack.js?v=identity-1'),load('teacher-theme-pack.css?v=20261214-theme-pack-3',true)]).catch(e=>{dmThemePackAssets=null;throw e;});
    await dmThemePackAssets;const materialIdentity=await getIdentity();if(dialog.open&&isOwner())dispose=window.DMTeacherThemePack.mount(root,{isOwner,onBack:menu,archive:archive('theme-pack'),materialIdentity});
   }));
   if(pilot()||(boardTool&&dialog.dataset.studioFeature==='exams'))content.append(card('Akıllı Sınav Üretici','5–12. sınıf yazılı, dinleme ve konuşma','📋',async()=>{
    const [access,materialIdentity]=await Promise.all([dmExamRequest(ownerToken,'list'),getIdentity()]);
    if(!isOwner()||!dialog.open)return;
    const frame=document.createElement('iframe');
    frame.title='Akıllı Sınav Üretici';
    const url=new URL('teacher-exam.html?v=scenario-20261231',document.baseURI).href;
    const initializedDocuments=new WeakSet();
    frame.onload=async()=>{
     try{
     const child=frame.contentWindow;
     if(!isOwner()||child.location.href!==url)return;
     if(initializedDocuments.has(child.document))return;
     initializedDocuments.add(child.document);
     const examSessionActive=()=>isOwner()&&dialog.open&&frame.isConnected&&child.location.href===url;
     child.bankAuthorized=examSessionActive;
     child.dmExamUse=async(kind,value)=>{
      if(!examSessionActive())throw Error('Oturum kapandı.');
      await use('exam',[[kind,value]]);
     };
     child.bankRequest=async(operation,payload)=>{
      if(!examSessionActive())throw Error('Oturum kapandı');
      const result=await dmExamRequest(ownerToken,operation,payload);
      if(!examSessionActive())throw Error('Oturum kapandı');
      return result;
     };
     child.readyExamRequest=async(operation,payload={})=>{
      if(!examSessionActive()||!['list','file'].includes(operation))throw Error('Oturum kapandı');
      const result=await invoke(operation,payload,'dm_ready_written_exams','exam');
      if(!examSessionActive())throw Error('Oturum kapandı');
      return result;
     };
     if(materialIdentity){if(materialIdentity.showLogo&&materialIdentity.logo)child.schoolLogo=materialIdentity.logo;const fields=child.document;const school=fields.getElementById('school'),author=fields.getElementById('author');if(school&&materialIdentity.showSchool&&!school.value)school.value=materialIdentity.school.slice(0,65);if(author&&materialIdentity.showTeacher&&!author.value)author.value=materialIdentity.teacher.slice(0,48);}
     if(typeof child.sync!=='function')throw Error('Sınav modülü yüklenemedi.');
     await child.sync('list',{},access);
     }catch(e){if(dialog.open&&isOwner()&&frame.isConnected){const msg=document.createElement('p');msg.textContent=e?.message||'Sınav modülü açılamadı.';const retry=document.createElement('button');retry.type='button';retry.textContent='Araçlara dön ve yeniden dene';retry.onclick=menu;content.replaceChildren(msg,retry);}}
    };
    frame.src=url;
    frame.className='dm-exam-frame';
    title.textContent='Akıllı Sınav Üretici';
     back.onclick=()=>{if(contentKind==='exam-builder')dialog.close();else if(isOwner())menu();else dialog.close();};
     section.classList.remove('dm-create-menu');content.classList.remove('dm-create-grid');
     section.classList.add('dm-exam-embedded');
     head.querySelector('.dm-create-link')?.remove();
     content.replaceChildren(frame);
   },false));
   if(pilot())content.append(card('Öğrencime Premium Pro Hediye Et','Her ay bir öğrenciye 5 gün','🎁',async()=>{
    await load('teacher-gift.js?v=20261228-b');
    if(dialog.open&&isOwner())dispose=await window.DMTeacherGift(root,{request:(op,data)=>dmMaterialRequest(ownerToken,op,data,'dm_studio_gift'),onBack:menu,isOwner});
   },false));
   if(pilot())content.append(card('Akıllı Otomatik Ödev','Sınıf, konu ve gün seç; planın hazır','🗓️',async()=>{
    await load('teacher-homework-studio.js?v=20261227-manual-topics-3');
    if(dialog.open&&isOwner())dispose=window.DMHomeworkStudio(root,{request:(op,data)=>invoke(op,data,'dm_studio_homework','homework'),onBack:menu,isOwner});
   },false));
   if(pilot()||(boardTool&&dialog.dataset.studioFeature==='annual-plans'))content.append(card('Yıllık Plan ve Kazanımlar','2–12. sınıf MEB, Maarif, Seçmeli, DYK ve BEP','📅',async()=>{
    await Promise.all([
     window.DMTeacherWorksheetPDF?Promise.resolve():load('teacher-worksheet-pdf.js?v=identity-1'),
     load('teacher-annual-plans-export.js?v=save6'),
     load('teacher-annual-plans.js?v=planner-7'),
     load('teacher-annual-plans.css?v=planner-8',true)
    ]);
    let account=dmAdminRoleToken===ownerToken?dmProScope:'';
    if(!boardTool&&!account&&isOwner()&&dialog.open){
     const info=await api('ogretmenBilgim').catch(()=>null);
     account=String(info?.kullanici||info?.kod||'').trim();
    }
    if(dialog.open&&isOwner())dispose=await window.DMAnnualPlansStudio(root,{
     initialPlanId,account:boardTool?'':account,free:!daily.paid,upgrade:()=>dailyOffer(ownerToken,'annual',daily),
     request:daily.paid&&!boardTool?(op,data)=>dmMaterialRequest(ownerToken,op,data,'dm_studio_annual_plans'):null,
     identityRequest:boardTool?null:(op,data)=>dmMaterialRequest(ownerToken,op,data,'dm_material_identity'),
     onBack:()=>contentKind==='annual-plans'?dialog.close():menu(),isOwner
    });
   },false));
   if(pilot())content.append(card('Materyal Kimliğim','PDF’lerine okul ve öğretmen adını ekle · Öğrenci belgeleri hazırla','🏅',async()=>{
    await identityAssets();
    if(dialog.open&&isOwner())dispose=window.DMMaterialIdentity.mount(root,{consume:docs=>use('certificate',docs),request:(operation,payload={})=>dmIdentityRequest(ownerToken,operation,payload),classes,isOwner,onBack:menu});
   }));
   if(direct===true){
    const label=contentKind==='exam-builder'?'Akıllı Sınav Üretici':'Yıllık Plan ve Kazanımlar';
    const tool=Array.from(content.querySelectorAll('.dm-ws-category')).find(b=>b.querySelector('strong')?.textContent===label);
    if(tool){
     title.textContent=label;
     content.replaceChildren(tool);
     section.append(head,content,document.createElement('footer'));
     root.replaceChildren(section);
     tool.click();
     return;
    }
   }
   const library=document.createElement('details');library.className='dm-work-archive';library.open=archiveExpanded;
   const summary=document.createElement('summary');summary.className='dm-work-archive-summary';
   const libraryTitle=document.createElement('strong');libraryTitle.textContent='Oluşturulan Çalışmalar';
   const count=document.createElement('span');count.className='dm-work-archive-count';count.textContent=archiveEnabled?'Yükleniyor…':'Arşiv';
   const chevron=document.createElement('span');chevron.className='dm-work-archive-chevron';chevron.setAttribute('aria-hidden','true');
   summary.append(libraryTitle,count,chevron);library.addEventListener('toggle',()=>{if(library.isConnected)archiveExpanded=library.open;});
   const warning=document.createElement('p');warning.textContent=archiveEnabled?'Çalışmalar oluşturuldukları tarihten itibaren 25 gün saklanır. Süresi dolan çalışmalar otomatik silinir. Gönderilen ödevler ve öğrenci sonuçları korunur.':'Arşivi kişisel öğretmen oturumunda açabilirsin.';
   const items=document.createElement('div');items.className='dm-work-list';const body=document.createElement('div');body.className='dm-work-archive-body';body.append(warning,items);library.append(summary,body);content.append(library);
   if(archiveEnabled){items.textContent='Yükleniyor…';dmGeneratedWork(ownerToken,'list').then(data=>{
    if(!dialog.open||!isOwner()||!items.isConnected)return;items.replaceChildren();count.textContent=data.items.length+' çalışma';
    if(!data.items.length){items.textContent='Henüz oluşturulan çalışma yok.';return;}
    for(const item of data.items){const card=document.createElement('article'),title=document.createElement('strong'),meta=document.createElement('small'),edit=document.createElement('button');
     title.textContent=item.title;meta.textContent=Math.max(0,Math.ceil((Date.parse(item.expiresAt)-Date.now())/86400000))+' gün kaldı';edit.type='button';edit.textContent='Aç ve Düzenle';
     edit.onclick=async()=>{edit.disabled=true;try{await openSaved(item);}catch(e){if(items.isConnected){meta.textContent=e.message;edit.disabled=false;}}};
     card.append(title,meta,edit);items.append(card);
    }
   }).catch(e=>{if(items.isConnected){count.textContent='Arşiv';items.textContent=e.message;}});}

   // Reuse the actual gated tool buttons, including all existing click handlers.
   {
   const names=['Çalışma Kâğıdı','Ders Anlatım Föyü','Görselli Tema Föyü','Akıllı Sınav Üretici','Akıllı Otomatik Ödev','Yıllık Plan ve Kazanımlar','Materyal Kimliğim','Öğretmen Premium Pro','Öğrencime Premium Pro Hediye Et'],desc=['Kelime ve eşleştirme soruları','Konu özeti ve örnekler','Resimli sözlük ve etkinlikler','Yazılı, dinleme ve konuşma','Haftalık ödev planı kur','2–12. sınıf MEB, Maarif, Seçmeli, DYK ve BEP','PDF kimliği ve öğrenci belgeleri','Üyelik seçeneklerini incele','5 günlük hediye tanımla'],colors=['e8e2ff 704bdc','d7f5ed 078779','ffe4ce d95e30','dfeaff 3569d6','ffebd4 c85d17','eee5ff 7c40c9','d6f5ea 087e62','fff0c6 a36608','ffe1ec c43270'],paths=['M5 3h11l3 3v15H5z M9 9h6M9 13h6M9 17h4','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14','M3 4h18v16H3z M3 17l7-7 6 7 2-2 3 3M16 8h1','M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6','M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M9 15l2 2 4-4','M4 4h16v17H4zM4 9h16M9 2v4M15 2v4M8 13h8M8 17h5','M4 20l1-5L17 3l4 4L9 19zM14 6l4 4','M12 2l3 7 7 .5-5 5 1 7-6-3-6 3 1-7-5-5 7-.5z','M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C1 9 7-3 12 9c11 0 5-12 0 0','M9 5l7 7-7 7','M3 7h18v14H3zM2 3h20v4H2zM9 12h6','M4 4l16 16M4 20L20 4','M5 2h14v20H5zM11 18h2']
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`;
function art(n){return `<svg class=art viewBox="0 0 180 130"><circle cx="90" cy="66" r="60" fill="white" opacity=".43"/><path fill="var(--ink)" d="M21 38l3 8 8 3-8 3-3 8-3-8-8-3 8-3M147 76l3 9 9 3-9 3-3 9-3-9-9-3 9-3"/><circle cx="133" cy="23" r="5" fill="#ffb331"/><g transform="rotate(${n%2?9:-10} 90 65)" fill="var(--ink)"><rect x="49" y="16" width="80" height="102" rx="10"/><rect x="56" y="13" width="70" height="97" rx="7" fill="white"/>
${['<path stroke="#bfaaff" stroke-width="5" d="M67 32h45M67 46h27M67 72h44M67 85h32"/><g transform="rotate(43 118 65)"><rect x="111" y="20" width="15" height="67" rx="4" fill="#ffb02c"/><path d="M111 86h15l-8 16z"/><rect x="111" y="27" width="15" height="6" fill="#ff805e"/></g>','<path d="M91 40Q62 22 34 34v65q28-9 57 7 29-16 57-7V34q-28-12-57 6" fill="#fffef7" stroke="#64c8b0" stroke-width="3"/><path d="M91 40v66M44 49l36 4M44 61l36 4M44 73l24 3M102 53l34-4M102 65l34-4" stroke="#80cbbc" stroke-width="4"/><path d="M113 33v48l9-9 9 7V31" fill="#ffae26"/>','<rect x="63" y="23" width="56" height="61" rx="5" fill="#91dcff"/><circle cx="100" cy="40" r="10" fill="#ffdf5b"/><path d="M63 68l20-22 29 38H63" fill="#079e91"/><path d="M74 84l32-29 13 14v15" fill="#67ce76"/><rect x="67" y="92" width="43" height="5" rx="2"/>','<rect x="71" y="8" width="37" height="17" rx="6" fill="#294993"/><path d="M69 44h43M69 58h35M69 72h30" stroke="#a4c5ff" stroke-width="6"/><circle cx="119" cy="87" r="23" fill="#16b58e"/><path d="M108 87l8 8 14-17" fill="none" stroke="white" stroke-width="6" stroke-linecap="round"/>'][n]}</g></svg>`}

   const sheet=document.createElement('style');
   sheet.textContent=`html #dmWorksheetDialog:has(.dm-create-grid){background:#f6f7fc!important}
@keyframes dmCreateRise{from{opacity:.3;transform:translateY(10px)}}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-head,html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid{box-sizing:border-box;width:min(100%,1228px);margin:0 auto;padding-inline: min(4%,49px)!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-head{display:flex;flex-wrap:nowrap!important;align-items:center;padding-block:14px!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-head h1{font:800 32px/1.15 system-ui!important;letter-spacing:-.045em;color:#202343!important;-webkit-text-fill-color:#202343!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-link{margin-left:auto;display:flex;gap:8px;align-items:center;justify-content:center;color:#5141bb!important;background:white!important;border:1px solid #e5e6f2;border-radius:13px;padding:12px;font:650 15px system-ui;cursor:pointer}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid{display:flex!important;flex-direction:column;gap:0!important;padding-block:0 28px;overflow:auto;min-height:0}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid>*{flex:none}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid h2{font:750 20px/1.25 system-ui;letter-spacing:-.04em;color:#202343!important;-webkit-text-fill-color:#202343!important;margin:24px 0 13px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu p.dm-create-prompt{font:450 14px/1.5 system-ui;color:#676d88!important;margin:0 0 20px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main{grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:15px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row button.dm-ws-category{width:100%;box-sizing:border-box;min-width:0;min-height:0;position:relative;display:flex;align-items:center;gap:12px;padding:14px;background:white!important;border:1px solid #e5e6f2;border-radius:17px;box-shadow:none;text-align:left;cursor:pointer;white-space:normal;transition:transform .18s,box-shadow .18s}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category{display:block;padding:18px;background:var(--bg)!important;border:0;border-radius:23px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu button.dm-ws-category span{flex:1;min-width:0}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu button.dm-ws-category strong{display:block;font:650 15px/1.3 system-ui;color:#202343!important;-webkit-text-fill-color:#202343!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category strong{font-size:18px;letter-spacing:-.045em;font-weight:750}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu button.dm-ws-category small{display:block;font:450 13px/1.5 system-ui;margin:4px 0;color:#676d88!important;-webkit-text-fill-color:#676d88!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category small{font-size:14px;color:#444963!important;-webkit-text-fill-color:#444963!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row i{display:grid;place-items:center;background:var(--bg);color:var(--ink);border-radius:14px;min-width:44px;height:44px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu svg{display:block;width:23px;height:23px;flex:none}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu button.dm-ws-category>svg:last-child{width:17px;color:#8285a0}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category>svg:last-child{position:absolute;top:14px;right:14px;color:var(--ink);background:#ffffffaa;border-radius:50%;padding:5px;width:30px;height:30px;box-sizing:border-box}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu svg.art{width:100%;height:114px;margin:0 auto 12px;filter:drop-shadow(0 7px 5px #24204216)}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-work-archive{margin-top:20px;width:100%;box-sizing:border-box}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu button:focus-visible{outline:3px solid #7051da;outline-offset:2px}
@media(prefers-reduced-motion:no-preference){
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row{animation:dmCreateRise .35s ease-out}
}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row button.dm-ws-category:hover{transform:translateY(-4px);box-shadow:0 5px 15px #23255618}
}
@media(max-width:940px){
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row{grid-template-columns:repeat(2,minmax(0,1fr))}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main[style*="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:700px){
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row:not(.dm-create-main){grid-template-columns:1fr}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid .dm-create-row.dm-create-main{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main>button:last-child:nth-child(3){grid-column:1/-1}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-row button.dm-ws-category{padding:10px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category{padding:12px;border-radius:17px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu svg.art{height:88px;margin-bottom:6px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category>svg:last-child{width:23px;height:23px;right:7px;top:7px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category strong{font-size:15px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-main button.dm-ws-category small{font-size:12px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid h2{font-size:18px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-head h1{font-size:clamp(18px,5.6vw,24px)!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-link{font-size:13px;padding:9px;gap:4px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-head{gap:6px!important}
}
@media(max-width:380px){html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-link span{display:none}}
@keyframes dmCrownGlow{0%,80%,100%{transform:none;filter:none}90%{transform:rotate(-9deg) scale(1.12);filter:drop-shadow(0 0 5px #ffbc28)}}
#dmWorksheetDialog .dm-pro-crown{display:inline-block;font-size:1.2em}
#dmWorksheetDialog .dm-tools-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:20px 0 12px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-create-grid .dm-tools-head h2{margin:0;font-size:clamp(16px,2vw,23px)}
html #dmWorksheetDialog .dm-create-menu button.dm-tool-cta{background:linear-gradient(165deg,#8637f5,#5212c5)!important;color:#fff!important;-webkit-text-fill-color:white!important;font:700 15px/1.25 system-ui;border-radius:99px;padding:10px 18px;min-height:42px;border:none;cursor:pointer;white-space:nowrap}
#dmWorksheetDialog .dm-tools-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-content .dm-tools-row button.dm-tool-tile{position:relative;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;text-align:left;gap:5px;min-width:0;min-height:0;white-space:normal;cursor:pointer;border:none;border-radius:19px;padding:12px;background:var(--tile)!important;box-shadow:none;width:100%;box-sizing:border-box}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-content .dm-tools-row button.dm-tool-locked{background:linear-gradient(#ffffff38,#ffffff38),var(--tile)!important}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-content .dm-tools-row button.dm-tool-tile strong,html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-content .dm-tools-row button.dm-tool-tile small{display:block;font:750 clamp(14px,1.4vw,17px)/1.22 system-ui;color:#202343!important;-webkit-text-fill-color:currentColor!important;letter-spacing:-.035em;margin:0;overflow-wrap:anywhere}
html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-content .dm-tools-row button.dm-tool-tile small{font:450 13px/1.32 system-ui;letter-spacing:0;color:#444963!important;margin-top:auto}
html #dmWorksheetDialog .dm-create-menu .dm-tool-art{display:block;flex:none;width:min(94%,160px);aspect-ratio:222/160;margin:0 auto 5px;background:url("teacher-tools-v1.webp") no-repeat 0 0/500% 100%;clip-path:polygon(0 0,85% 0,85% 23%,100% 23%,100% 100%,0 100%);mask-image:radial-gradient(ellipse closest-side,#000 80%,transparent 124%);-webkit-mask-image:radial-gradient(ellipse closest-side,#000 80%,transparent 124%)}
#dmWorksheetDialog .dm-tool-locked .dm-tool-art{opacity:.68}
#dmWorksheetDialog .dm-tool-locked:is(:hover,:focus-visible,:active) .dm-tool-art{opacity:1}
#dmWorksheetDialog .dm-tool-lock{position:absolute;top:7px;right:7px;background:white;border-radius:50%;font:15px/30px system-ui;text-align:center;width:30px;box-shadow:0 3px 7px #39346d15}
html #dmWorksheetDialog dialog.dm-tool-preview{position:fixed;inset:0;box-sizing:border-box;margin:auto;border:none;border-radius:28px;background:radial-gradient(ellipse at 50% 16%,#f1e7ff,white 55%);width:min(530px,92vw);max-height:88%;overflow:auto;padding:26px;text-align:center;color:#6823d9;font:750 17px/1.3 system-ui;box-shadow:0 20px 50px #14103435}
#dmWorksheetDialog .dm-tool-preview::backdrop{background:#24184e99;backdrop-filter:blur(3px)}
html #dmWorksheetDialog .dm-create-menu dialog.dm-tool-preview h2{font:800 clamp(24px,3vw,35px)/1.15 system-ui;margin:12px 0;color:#171638;letter-spacing:-.04em}
html #dmWorksheetDialog .dm-create-menu dialog.dm-tool-preview p{font:500 17px/1.45 system-ui;color:#27224b;margin:0 auto 20px}
html #dmWorksheetDialog .dm-create-menu dialog.dm-tool-preview .dm-tool-art{width:min(64%,28vh,230px);margin-bottom:12px}
html #dmWorksheetDialog .dm-create-menu dialog.dm-tool-preview button{border:none;cursor:pointer;font:600 16px system-ui;color:#514081;background:transparent;min-height:42px}
html #dmWorksheetDialog .dm-create-menu dialog.dm-tool-preview .dm-tool-cta{width:100%;white-space:normal;padding:14px 10px;margin-bottom:6px}
html #dmWorksheetDialog .dm-create-menu dialog.dm-tool-preview .dm-tool-x{position:absolute;top:12px;right:12px;background:#f1ecff;border-radius:50%;width:42px;font-size:25px}
@media(prefers-reduced-motion:no-preference){
 #dmWorksheetDialog .dm-tools-head .dm-pro-crown{animation:dmCrownGlow 6s ease-in-out infinite}
 #dmWorksheetDialog .dm-tools-row,#dmWorksheetDialog .dm-tool-preview[open]{animation:dmCreateRise .26s ease-out}
 #dmWorksheetDialog .dm-tool-tile{transition:transform .18s}
 #dmWorksheetDialog .dm-tool-art{transition:opacity .18s}
}
@media(hover:hover) and (prefers-reduced-motion:no-preference){#dmWorksheetDialog .dm-tool-tile:hover{transform:translateY(-4px)}}
@media(max-width:850px){#dmWorksheetDialog .dm-tools-row{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:600px){
 #dmWorksheetDialog .dm-tools-row{grid-template-columns:repeat(2,minmax(0,1fr))}
 html #dmWorksheetDialog .dm-create-menu .dm-tools-head button.dm-tool-cta{padding:8px 10px;font-size:13px}
 html #dmWorksheetDialog .dm-worksheet.dm-create-menu .dm-ws-content .dm-tools-row button.dm-tool-tile:last-child{grid-column:1/-1;display:grid;grid-template-columns:33% 1fr;align-items:center;padding-right:35px}
 #dmWorksheetDialog .dm-tool-tile:last-child .dm-tool-art{grid-row:1/3}
}
`;
   section.append(sheet);
   section.classList.add('dm-create-menu');
   content.classList.add('dm-create-grid');
   const shortcut=document.createElement('button');
   shortcut.type='button';shortcut.className='dm-create-link';shortcut.setAttribute('aria-label','Çalışmalarım');
   shortcut.innerHTML=icon(10)+'<span>Çalışmalarım</span>';
   shortcut.onclick=()=>{
    library.open=true;
    summary.focus({preventScroll:true});
    content.scrollTop+=library.getBoundingClientRect().top-content.getBoundingClientRect().top;
   };
   head.append(shortcut);
   const prompt=document.createElement('p');prompt.className='dm-create-prompt';
   prompt.textContent='Dersin için hangi materyali hazırlamak istersin?';
   const buttons=Array.from(content.querySelectorAll('button.dm-ws-category'));
   const byName=new Map(buttons.map(b=>[b.querySelector('strong').textContent,b]));
   content.prepend(prompt);
   function group(label,ids){
    const row=document.createElement('div');
    row.className='dm-create-row'+(label?'':' dm-create-main');
    for(const n of ids){
     const b=byName.get(names[n]);if(!b)continue;
     const copy=b.lastElementChild;
     b.title=copy.querySelector('small').textContent;
     copy.querySelector('small').textContent=desc[n];
     const [bg,ink]=colors[n].split(' ');
     b.style.setProperty('--bg','#'+bg);b.style.setProperty('--ink','#'+ink);
     b.innerHTML=n<4?art(n):'<i>'+icon(n)+'</i>';
     b.append(copy);
     b.insertAdjacentHTML('beforeend',icon(9));
     for(const svg of b.querySelectorAll('svg'))svg.setAttribute('aria-hidden','true');
     row.append(b);
    }
    if(!row.childElementCount)return;
    if(label){const h=document.createElement('h2');h.textContent=label;library.before(h);}
    else row.style.setProperty('--cols',row.childElementCount);
    library.before(row);
   }
   group('',[0,1,2]);
   if(archiveEnabled){
    const tools=[
     [3,'Yazılı, dinleme ve konuşma','5–12. sınıflar için yazılı, dinleme ve konuşma sınavları hazırla.','#ede6ff'],
     [4,'Ödevlerini planla','Sınıfı, konuyu ve günü seç. Ödevlerin belirlediğin takvime göre gönderilsin.','#dcf9ee'],
     [5,'Haftalık kazanımları gör','Sınıfına uygun yıllık planı seç ve haftalık kazanımları takip et.','#e2efff'],
     [6,'PDF’lerine adını ekle','Hazırladığın PDF’lere okul ve öğretmen adını ekle, öğrencilerine özel belgeler oluştur.','#ffeadf'],
     [8,'Her ay bir öğrenciye 5 gün','Her ay seçtiğin bir öğrenciye 5 günlük Premium Pro üyeliği hediye et.','#ffe6f0']
    ];
    const plans=()=>{
     if(!isOwner()||!dialog.open||window.dmSmartboardMode)return;
     if(typeof window.DMSatis?.ogretmenPlanlari==='function')dialog.close();
     dmOpenTeacherPremiumPro('icerik-olustur');
    };
    const crown='<span aria-hidden="true" class="dm-pro-crown">👑</span>';
    function preview(n,detail,artwork){
     if(!dialog.open||!isOwner()||window.dmSmartboardMode||section.querySelector('.dm-tool-preview'))return;
     const panel=document.createElement('dialog');
     panel.className='dm-tool-preview';
     panel.setAttribute('aria-labelledby','dmToolName');
     panel.setAttribute('aria-describedby','dmToolBenefit');
     panel.innerHTML='<button type="button" aria-label="Kapat" class="dm-tool-x">×</button>'+artwork+
      '<div>'+crown+' Öğretmen Premium Pro</div><h2 id="dmToolName"></h2><p id="dmToolBenefit"></p>'+
      '<button type="button" class="dm-tool-cta">Premium Pro paketini incele ›</button><button type="button" class="dm-tool-skip">Şimdi değil</button>';
     panel.querySelector('h2').textContent=names[n];
     panel.querySelector('p').textContent=detail;
     panel.querySelector('.dm-tool-x').onclick=panel.querySelector('.dm-tool-skip').onclick=()=>panel.close();
     panel.querySelector('.dm-tool-cta').onclick=()=>{panel.close();plans();};
     panel.onclose=()=>panel.remove();
     section.append(panel);
     panel.showModal();
    }
    function shelf(unlocked){
     if(!isOwner()||window.dmSmartboardMode)return;
     const bar=document.createElement('div');
     bar.className='dm-tools-head';
     bar.innerHTML=unlocked&&!daily.paid?'<h2>Günlük ücretsiz hakların</h2>':'<h2>'+crown+' Öğretmen Premium Pro</h2>';
     if(!unlocked||!daily.paid){
      const browse=document.createElement('button');
      browse.type='button';browse.textContent='Paketi incele ›';browse.className='dm-tool-cta';browse.onclick=plans;
      bar.append(browse);
     }
     const row=document.createElement('div');
     row.className='dm-tools-row';
     tools.forEach(([n,subtitle,detail,bg],i)=>{
      const b=unlocked?byName.get(names[n]):document.createElement('button');
      const artwork='<span aria-hidden="true" class="dm-tool-art" style="background-position:'+i*25+'% center"></span>';
      b.type='button';b.classList.add('dm-tool-tile');
      b.style.setProperty('--tile',bg);
      b.innerHTML=artwork+'<strong></strong><small></small>';
      b.querySelector('strong').textContent=names[n];
      const feature=({3:'exam',4:'homework',5:'annual',6:'certificate',8:'gift'})[n];
      b.querySelector('small').textContent=unlocked&&!daily.paid?(dailyLimits[feature]?'Bugün kalan · '+daily.left[feature]+'/'+dailyLimits[feature]:n===5?'Ücretsiz · İndir ve görüntüle':'🔒 Premium Pro'):subtitle;
      if(!unlocked){
       b.classList.add('dm-tool-locked');
       b.setAttribute('aria-haspopup','dialog');
       b.setAttribute('aria-label',names[n]+' • Premium Pro ile açılır');
       b.insertAdjacentHTML('beforeend','<span class="dm-tool-lock" aria-hidden="true">🔒</span>');
       b.onclick=()=>preview(n,detail,artwork);
      }
      row.append(b);
     });
     library.before(bar,row);
    }
    if(pilot())shelf(true);
    else void pilotCheck.then(allowed=>{
     if(allowed===false&&dialog.open&&library.isConnected)shelf(false);
    });
   }

   }
   section.append(head,content,document.createElement('footer'));root.replaceChildren(section);dispose=()=>root.replaceChildren();
  };
  if(verifiedAccess&&dialog.dataset.studioFeature){menu(true);return;}
  menu();
  const categoryIndex=['worksheet','lesson-book','theme-pack'].indexOf(book?'worksheet':contentKind);
  if(categoryIndex>=0)root.querySelectorAll('.dm-ws-category')[categoryIndex]?.click();
  else void pilotCheck.then(allowed=>{if(allowed&&dialog.open&&isOwner()&&root.querySelector('.dm-ws-head h1')?.textContent==='İçerik Oluştur'&&!root.querySelector('.dm-ws-category:disabled')){
    menu();
    if(contentKind==='studio-premium'&&dmHomeOwner&&dmAdminRoleToken===ownerToken){
     dialog.close();dmOpenTeacherPremiumPro('icerik-olustur');
    }else if(contentKind==='annual-plans'){
     Array.from(root.querySelectorAll('.dm-ws-category')).find(b=>b.querySelector('strong')?.textContent==='Yıllık Plan ve Kazanımlar')?.click();
    }else if(contentKind==='exam-builder'){
     Array.from(root.querySelectorAll('.dm-ws-category')).find(b=>b.querySelector('strong')?.textContent==='Akıllı Sınav Üretici')?.click();
    }
   }});
 }
}
// Native modal dialogs make the rest of the page inert. Mirror the dock inside
// those dialogs and forward to the original controls after closing the dialog.
// Keep the canonical dock actions for existing callers. Only Studio navigation is visible.
let dmDockRequest=0,dmDockPending='';
function dmDockFeature(){
 return document.querySelector('#dmWorksheetDialog[open]')?.dataset.studioFeature||dmDockPending;
}
function dmSelectDockFeature(key){
 dmDockPending=key;
 dmStudioDockSync();
 document.getElementById('dmTeacherDesignV2')?.dmSyncStudioSelection?.();
}
async function dmOpenProDockFeature(key){
 if(!['exams','annual-plans'].includes(key))return;
 const current=token();
 if(!current){window.yoToast?.('Lütfen öğretmen hesabınızla giriş yapın.');return;}
 if(dmDockPending===key)return;
 const request=++dmDockRequest;
 const valid=()=>request===dmDockRequest&&token()===current&&window.dmTeacherPortalMode;
 dmSelectDockFeature(key);
 try{
  const st=await dmMaterialRequest(current,'status',{},'dm_teacher_daily');
  if(!valid())return;
  if(st?.allowed===true){
   dmOpenWorksheet(false,null,key==='exams'?'exam-builder':'annual-plans',st);
   return;
  }
  window.yoToast?.('Öğretmen oturumunu kontrol edip tekrar dene.');
 }catch{
  if(valid())window.yoToast?.('Panel açılamadı. Lütfen tekrar deneyin.');
 }finally{if(request===dmDockRequest)dmSelectDockFeature('');}
}
function dmStudioDockSync(dock=document.getElementById('tpTeacherDock')){
 if(!window.dmTeacherPortalMode||!dock)return;
 const labels=['Ana Sayfa','Sınıflar','Öğrenciler','Dersler','Yazılılar','Yıllık Planlar','Menü'];
 const keys=['home','classes','students','lessons','exams','annual-plans','menu'];
 const paths=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M2 8L12 2L22 8M4 8V21H20V8M10 21V15H14V21M8 10V11M16 10V11M12 6V8','M15 21V18Q15 14 8 14T1 18V21 M12 7A4 4 0 1 1 4 7A4 4 0 1 1 12 7 M16 4Q22 7 16 11 M18 14Q23 15 23 20','M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21','M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6','M4 4h16v17H4zM4 9h16M9 2v4M15 2v4M8 13h8M8 17h5','M3 6H21M3 12H21M3 18H21'];
 dock.dataset.studioDock='1';
 if(!document.getElementById('dmDockSevenStyle')){
  const st=document.createElement('style');st.id='dmDockSevenStyle';
  st.textContent='#tpTeacherDock[data-studio-dock="1"]{gap:2px!important}#tpTeacherDock[data-studio-dock="1"] button[data-studio-target]{min-width:0!important;padding-inline:4px!important}#tpTeacherDock[data-studio-dock="1"] button[data-studio-target] .tp-dock-label{font-size:clamp(9.5px,2.4vw,12px)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}';
  document.head.append(st);
 }
 const go=async key=>{
  const game=[...document.querySelectorAll('.dm-vp-root')].filter(x=>x.getClientRects().length).at(-1);
  if(game&&window.dmGameViewport?.navigate)await window.dmGameViewport.navigate(game,false);
  if($('dmTeacherOral'))window.dmTeacherOral?.close();
  for(const sel of ['.dmc-veil .dmc-x','.dm-owned-veil .dm-owned-close','.tp-shade .tp-close','.dm-ap-daily-backdrop:not(.dm-ap-app *) button'])document.querySelector(sel)?.click();

  if(key==='exams'||key==='annual-plans'){void dmOpenProDockFeature(key);return;}
  if(dmDockPending){++dmDockRequest;dmSelectDockFeature('');}
  dock.dataset.studioPending=key;
  dock.querySelector('[data-route="home"]')?.click();
  const board=document.getElementById('dmTeacherDesignV2');
  if(board?.dmStudioNavigate){board.dmStudioNavigate(key);delete dock.dataset.studioPending;}
 };
 for(let i=0;i<keys.length;i++){
  const key=keys[i];
  let b=dock.querySelector('[data-studio-target="'+key+'"]');
  if(!b){
   b=document.createElement('button');b.type='button';b.dataset.studioTarget=key;
   b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg><span class="tp-dock-label">'+labels[i]+'</span>';
   b.onclick=e=>{e.preventDefault();e.stopPropagation();go(key);};
  }
  if(!b.parentNode)dock.append(b);
 }
 for(const b of dock.querySelectorAll('button:not([data-studio-target])')){
  b.hidden=true;b.style.setProperty('display','none','important');
 }
 const route=dock.querySelector('[data-route].active')?.dataset.route;
 const active=dmDockFeature()||(route==='home'&&$('dmTeacherDesignV2')?.dataset.studioPage)||dmStudioSectionForRoute(route);
 for(const b of dock.querySelectorAll('[data-studio-target]')){
  const selected=b.dataset.studioTarget===active;
  b.classList.toggle('active',selected);
  if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
}
function dmStudioSectionForRoute(route){
 if(route==='exams'||route==='annual-plans')return route;
 return route==='home'?'home':route==='league'?'classes':['games','study','homework','presentations','content'].includes(route)?'lessons':'menu';
}
function dmInstallDock(dock){
 if(!dock||dock.dataset.dynamicDock)return;
 dock.dataset.dynamicDock='1';
 const paths={
  homework:'M8 5H5v16h14V5h-3M9 3h6v5H9ZM8 14l2 2 5-5',
  home:'M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10',
  content:'M13 21H4V3h11l4 4v4M14 3v5h5M8 11h4M8 15h2M18 14v8m-4-4h8',
  games:'M7 5h10q3 0 4 6l1 6q0 5-5 0l-2-2H9l-2 2q-5 5-5 0l1-6q1-6 4-6M8 9v4m-2-2h4m5 1h.1M18 9h.1',
  study:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9h3m-3 4h3m8-4h3m-3 4h3',
  league:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v6m-4 0h8',
  presentations:'M2 4h20v13H2ZM12 17v4m-5 0h10'
 };
 const decorate=()=>{
  for(const b of dock.querySelectorAll('button')){
   const img=b.querySelector('img.tp-dock-icon');
   const path=paths[b.dataset.route||'content'];
   if(!img||!path)continue;
   img.outerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
   if(b.dataset.route==='presentations')b.querySelector('.tp-dock-label').textContent='Akıllı Tahta Sunumları';
   if(b.dataset.route==='homework')b.querySelector('.tp-dock-label').textContent='Ödevler';
  }
 };
 decorate();
 new MutationObserver(decorate).observe(dock,{childList:true});
 const mirror=dialog=>dialog.querySelector(':scope > nav[data-dynamic-dock]')||mountTeacherPageDock(dialog,dialog.id==='dmWorksheetDialog'?(dialog.dataset.studioFeature||'content'):'presentations',()=>dialog.close());
 document.querySelectorAll('dialog.teacher-board[open],dialog#dmWorksheetDialog[open]').forEach(mirror);
 new MutationObserver(records=>{
  if(!dock.isConnected)return;
  for(const record of records)for(const el of record.addedNodes){
   if(el.matches?.('dialog.teacher-board,dialog#dmWorksheetDialog'))mirror(el);
  }
 }).observe(document.body,{childList:true});
}
function mountTeacherPageDock(dialog,selectedRoute,close){
  const dock=$('tpTeacherDock');
  if(!dock)return;
  dmStudioDockSync(dock);
  dialog.querySelector(':scope > [data-dynamic-dock]')?.remove();
  const nav=dock.cloneNode(true);
  nav.removeAttribute('id');
  nav.hidden=false;
  for(const b of nav.querySelectorAll('button')){
   const route=b.dataset.route;
   const studioTarget=b.dataset.studioTarget;
   const active=studioTarget?studioTarget===dmStudioSectionForRoute(selectedRoute):(route||'content')===selectedRoute;
   b.classList.toggle('active',active);
   b.removeAttribute('aria-expanded');
   if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
   b.onclick=event=>{
    event.stopPropagation();
    if(studioTarget){
     if(active&&dialog.dataset.studioFeature===studioTarget)return;
     const target=dock.querySelector('[data-studio-target="'+studioTarget+'"]');
     if(!target)return;
     if(dialog.id!=='dmWorksheetDialog'){if(close()!==false)target.click();return;}
     // A closing worksheet retains its id until its close handler disposes it.
     const forward=()=>target.click();
     dialog.addEventListener('close',forward,{once:true});
     if(close()===false)dialog.removeEventListener('close',forward);
     return;
    }
    if(active)return;
    const target=dock.querySelector(route?'[data-route="'+route+'"]':'[data-content-tab]');
    if(target&&close()!==false)target.click();
   };
  }
  dialog.append(nav);
}
function teacherPageBrand(kind){
 const header=document.createElement('div');
 header.className='dm-teacher-page-brand';
 header.hidden=true;
 header.style.setProperty('display','none','important');
 return header;
}
function dmSyncContentTab(){
 const dock=$('tpTeacherDock');
 dmInstallDock(dock);
 dmStudioDockSync(dock);
 if(window.dmTeacherPortalMode&&!dmStudioCSS&&Date.now()>=dmStudioRetryAt){
  dmStudioCSS=loadStyle('studio-v1/panel.css?v=20261231-dock7-3');
  dmStudioCSS.then(ok=>{if(!ok){dmStudioCSS=null;dmStudioRetryAt=Date.now()+2500;}});
 }
 const current=dock?.querySelector('[data-content-tab]');
 if(!dmCanCreateContent()){
  current?.remove();
  dock?.classList.remove('dm-has-content-tab');
  return;
 }
 const games=dock?.querySelector('[data-route="games"]');
 if(!games||current)return;
 const tab=document.createElement('button');
 tab.type='button';tab.dataset.contentTab='';
 tab.setAttribute('aria-haspopup','dialog');
 tab.setAttribute('aria-expanded','false');
 tab.innerHTML='<img class="tp-dock-icon" src="teacher-dashboard-assets/clipboard.svg" width="34" height="34" alt=""><span class="tp-dock-label">İçerik Oluştur</span>';
 tab.onclick=dmOpenWorksheet;
 games.before(tab);
 dock.classList.add('dm-has-content-tab');
 dmStudioDockSync(dock);
}
function dmOpenTeacherPremiumPro(source='ogretmen-paneli'){
 if(window.dmSmartboardMode)return;
 if(typeof window.DMSatis?.ogretmenPlanlari==='function'){
  window.DMSatis.ogretmenPlanlari(source);
  return;
 }
 window.yoToast?.('Paket ekranı yükleniyor, lütfen tekrar dene.');
}
let dmProShowcaseLoading,dmProShowcaseChecking=false,dmProShowcaseRetryAt=0;
window.dmDailyShowcase=({isValid})=>{
 dailyPanel({title:'Bugün ne hazırlayalım?',tag:'ÜCRETSİZ ÖĞRETMEN HESABI',copy:'Her gün 4 sınav, 4 otomatik ödev planı ve 2 öğrenci belgesi hazırlayabilirsin.\n\nYıllık planları indir ve haftalık kazanımları ücretsiz görüntüle. Premium Pro ile günlük üretim sınırlarını kaldır.',action:'Panele dön',valid:isValid});
 return true;
};
function dmProShowcaseAssets(){
 if(window.DMTeacherProShowcase)return Promise.resolve();
 return dmProShowcaseLoading??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.charset='utf-8';script.src='teacher-pro-showcase.js?v=daily-4';script.onload=()=>resolve();script.onerror=()=>{script.remove();reject(Error('Tanıtım vitrini yüklenemedi.'));};document.head.append(script);}).catch(e=>{dmProShowcaseLoading=null;throw e;});
}
let dmProScope='',dmProDay='';
function dmMaybeTeacherShowcase(){
 const scope=dmProScope,day=new Date().toDateString();
 if(!scope||dmAdminRoleToken!==token()||dmProDay===day||typeof window.DMSatis?.ogretmenPlanlari!=='function')return;
 const current=token(),home=$('tpTeacherHome');
 const valid=()=>!!current&&token()===current&&window.dmTeacherPortalMode&&!window.dmSmartboardMode&&visible(home)&&!document.hidden;
 if(!valid()||children().length||document.querySelector('dialog[open]')||dmProShowcaseChecking||Date.now()<dmProShowcaseRetryAt)return;
 dmProShowcaseChecking=true;dmProShowcaseRetryAt=Date.now()+30000;
 void (async()=>{
  await dmProShowcaseAssets();
  if(!valid()||children().length||document.querySelector('dialog[open]'))return;
  await window.DMTeacherProShowcase.maybeShow({credential:current,scope,isValid:()=>valid()&&!children().length,onExplore:()=>dmOpenTeacherPremiumPro('gunluk-vitrin')});
  if(token()===current)dmProDay=day;
 })().catch(()=>{}).finally(()=>{dmProShowcaseChecking=false;});
}
function dmRefreshContentAccess(){
 dmMaybeTeacherShowcase();
 if(!document.hidden)dmVerifyAdminRole();
 dmSyncContentTab();
}
function dmVerifyAdminRole(){
 const current=token();
 if(!window.dmTeacherPortalMode||window.dmSmartboardMode||!current)return;
 if(dmAdminRoleToken===current||dmAdminRolePendingToken===current||Date.now()<dmAdminRoleRetryAt)return;
 dmAdminRolePendingToken=current;
 dmTeacherInviteCode='';
 $('dmTeacherDesignV2')?.dmSyncTeacherCode?.();
 void api('ogretmenBilgim').then(info=>{
  if(token()!==current)return;
  dmProScope=String(info.kullanici||info.kod||'').trim();
  dmProDay='';dmProShowcaseRetryAt=0;
  dmTeacherInviteCode=typeof info.kod==='string'?info.kod:'';
  dmAdminRoleVerified=info.yonetici===true;dmHomeOwner=dmAdminRoleVerified&&info.kullanici==='teacher';dmAdminRoleToken=current;dmAdminRoleRetryAt=0;window.dmTeacherAnnouncementOwner=dmHomeOwner;window.dmTeacherVerifiedAdmin=dmAdminRoleVerified;window.dmTeacherVerifiedAdminToken=current;window.dispatchEvent(new Event('dm:teacher-admin-role-verified'));
  $('dmTeacherDesignV2')?.dmSyncAdminTools?.(dmAdminRoleVerified);
  $('dmTeacherDesignV2')?.dmSyncTeacherCode?.();
 }).catch(()=>{
  if(token()!==current)return;
  dmAdminRoleVerified=false;dmHomeOwner=false;dmAdminRoleToken='';dmAdminRoleRetryAt=Date.now()+12000;
  window.dmTeacherAnnouncementOwner=false;window.dmTeacherVerifiedAdmin=false;window.dmTeacherVerifiedAdminToken='';window.dispatchEvent(new Event('dm:teacher-admin-role-verified'));
  $('dmTeacherDesignV2')?.dmSyncAdminTools?.(false);
 }).finally(()=>{if(dmAdminRolePendingToken===current)dmAdminRolePendingToken='';dmSyncContentTab();});
}
const dmTeacherPremiumGames=[
 ['Kaptan Pilot Papi','✈️','premiumBulutUcusuAc']
];
function dmOpenTeacherPremium(fn){
 if(!token()){window.yoToast?.('Öğretmen oturumu gerekli.');return;}
 const open=window[fn];
 if(typeof open==='function')open();
 else window.yoToast?.('Oyun yüklenemedi. Tekrar dene.');
}

/* Teacher home shortcuts reuse the existing working panel actions. */
const dmHomeActions=[
 ['Ödev Ver/Verilenler','📝','Sınıfına ödev ve etkinlik gönder','ödev ver'],
 ['Öğrenci Sohbetleri','💬','Öğrencilerinden gelen mesajları yanıtla','öğrenci sohbetleri'],
 ['Sınıfım','📊','Sınıfın ve öğrencilerin gelişimini takip et',null]
];
const dmReportActions=[
 ['Ders İçi Performans','📈','ders içi performans'],
 ['Sınıfın Zayıf Noktaları','🎯','sınıfın zayıf noktaları'],
 ['Haftalık Veli Özetleri','👨‍👩‍👧','haftalık veli özetleri'],
 ['Seviye Sınavı Sonuçları','📑','seviye sınavı sonuçları']
];
const dmKey=x=>String(x||'').toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü]+/g,' ').trim();
function dmOriginalTool(label){
 const menu=$('ogretmenMenuModal');if(!menu)return null;
 const key=dmKey(label);
 return [...menu.querySelectorAll('.ogretmen-menu-btn')].find(b=>
   dmKey(b.dataset.dmTeacherTitle||b.textContent).includes(key));
}
function dmChooseOral({classId}={}){
 const current=token();
 if(!current||$('dmOralChoice'))return;
 const panel=document.createElement('dialog');
 panel.id='dmOralChoice';
 panel.setAttribute('aria-labelledby','dmOralHeading');
 panel.innerHTML=`<style>
 #dmOralChoice{background:#fff;color:#201843;border:none;border-radius:26px;padding:24px;box-sizing:border-box;width:min(94vw,480px);max-height:90dvh;margin:auto;box-shadow:0 20px 70px #1c134f40;font:500 16px system-ui}
 #dmOralChoice::backdrop{background:#1d154c99}
 #dmOralChoice h2{font:800 25px system-ui;margin:0 44px 20px 0}
 #dmOralChoice > button{color:#201843;cursor:pointer;border:0;border-radius:18px;font:750 18px system-ui;display:flex;align-items:center;text-align:left;gap:14px;width:100%;padding:16px;background:#eee6ff;margin-top:12px}
 #dmOralChoice > button[data-standard]{background:#ffe3f0}
 #dmOralChoice > button[data-points]{background:#d9f7ee}
 #dmOralChoice > button[data-dismiss]{position:absolute;right:16px;top:16px;justify-content:center;width:42px;height:42px;margin:0;padding:0;font-size:24px;background:#f4f1ff}
 #dmOralChoice > button:focus-visible{outline:3px solid #6e40cf}
 #dmOralChoice img{width:clamp(42px,14vw,72px)}
 #dmOralChoice small{display:block;font:500 14px/1.4 system-ui;color:#464166;margin-top:4px}
 @media(prefers-reduced-motion:no-preference){#dmOralChoice[open]{animation:oralRise .2s ease-out}@keyframes oralRise{from{transform:translateY(12px);opacity:.4}}}
 </style><h2 id="dmOralHeading">Sözlü Yap</h2>
 <button type="button" data-dismiss aria-label="Kapat">×</button>
 <button type="button" data-cards><img alt="" src="studio-v1/i0.webp"><span>Papi Kartları<small>Kart oyunuyla kelimeleri tekrar edin.</small></span></button>
 <button type="button" data-standard><img alt="" src="studio-v1/i5.webp"><span>Klasik Sözlü<small>Sınıf, öğrenci ve ünite seçerek sözlü yap.</small></span></button>
 <button type="button" data-points><img alt="" src="studio-v1/i7.webp"><span>Artı/Eksi Ver<small>Öğrencilerine tek tek veya toplu olarak artı ve eksi ver.</small></span></button>`;
 panel.onclose=()=>panel.remove();
 panel.onclick=async e=>{
  const b=e.target.closest('button');
  if(!b||!panel.open)return;
  panel.close();
  if(current!==token()||b.hasAttribute('data-dismiss'))return;
  if(b.hasAttribute('data-points'))return openOwnedTool('performance',{classId});
  if(b.hasAttribute('data-standard'))return dmOpenCanonicalOral();
  try{
   if(typeof window.dmPapiCards?.open!=='function')throw Error('Papi Kartları henüz yüklenmedi. Tekrar dene.');
   await window.dmPapiCards.open();
  }catch(error){window.yoToast?.(error?.message||'Papi Kartları açılamadı.');}
 };
 document.body.append(panel);panel.showModal();
 mountTeacherPageDock(panel,'study',()=>panel.close());
}
function dmOpenCanonicalOral(){
 if(!token()){window.yoToast?.('Sözlü yapmak için öğretmen hesabınla giriş yap.');return;}
 const oral=window.dmTeacherOral?.open;
 if(typeof oral!=='function'){window.yoToast?.('Sözlü Yap ekranı yüklenemedi. Sayfayı yenile.');return;}
 Promise.resolve(oral()).catch(e=>window.yoToast?.(e?.message||'Sözlü açılamadı.'));
}
function dmUseTool(label){
 const launch=()=>{
  const btn=dmOriginalTool(label);
  if(!btn){window.yoToast?.('Bu öğretmen aracı henüz hazır değil: '+label);return;}
  btn.click();
 };
 if(!token()){window.yoToast?.('Öğretmen oturumu gerekli.');return;}
 // The panel must be prepared first so existing handlers and teacher authorization remain intact.
 if(!dmOriginalTool(label))window.dmTeacherWorkspace?.prepare?.();
 if(!dmOriginalTool(label)&&typeof window.ogretmenPaneliAc==='function'){
  window.ogretmenPaneliAc();setTimeout(launch,100);return;
 }
 launch();
}

// Read only students scoped to the authenticated teacher portal.
let dmRosterCache=null,dmRosterAt=0;
async function dmRoster(force=false){
 if(!force&&dmRosterCache&&Date.now()-dmRosterAt<60000)return dmRosterCache;
 const result=await api('teacherPortalStudents');
 dmRosterCache=Array.isArray(result.items)?result.items:Array.isArray(result.students)?result.students:[];
 dmRosterAt=Date.now();return dmRosterCache;
}
function dmTeacherChangeInbox() {
 const owner = token();
 const view = window.dmMemberUI.sheet('Öğrenci Talepleri', '<p class="dm-request-status" role="status"></p><div class="dm-request-list"></div>', 'dmTeacherChangeInbox');
 view.el.classList.add('dm-teacher-child');
 const status = view.body.querySelector('[role="status"]');
 const list = view.body.querySelector('div');
 const current = () => view.el.isConnected && token() === owner;
 async function load() {
  status.textContent = 'İstekler yükleniyor…';
  list.replaceChildren();
  try {
   const {requests} = await api('teacherChangeInbox');
   if (!current()) return;
   status.textContent = requests.length ? '' : 'Bekleyen öğretmen değiştirme isteği yok.';
   for (const {id, student} of requests) {
    const row = document.createElement('article');
    const name = document.createElement('p');
    name.textContent = student?.full_name ? student.full_name + ' (@' + student.username + ')' : student?.username || 'Öğrenci';
    const actions=document.createElement('div');
    row.append(name,actions);
    for (const [decision, label] of [['approved', 'Kabul Et'], ['rejected', 'Reddet']]) {
     const button = document.createElement('button');
     button.type = 'button';
     button.dataset.decision=decision;
     button.textContent = label;
     button.onclick = async () => {
      if (!current()) return;
      const buttons = [...row.querySelectorAll('button')];
      buttons.forEach(control => control.disabled = true);
      try {
       await api('teacherChangeDecide', {id, decision});
       if (!current()) return;
       dmRosterAt = 0;
       const board=$('dmTeacherDesignV2');
       if(decision==='approved'&&board){delete board.dataset.rosterCheckedAt;void dmUpdateTeacherDashboard(board);}
       row.remove();
       status.textContent = decision === 'approved' ? 'Öğrenci hesabına bağlandı.' : 'İstek reddedildi.';
       if (requests.length === 100 && !list.firstElementChild) await load();
      } catch (error) {
       if (current()) status.textContent = error.message;
       buttons.forEach(control => control.disabled = false);
      }
     };
     actions.append(button);
    }
    list.append(row);
   }
  } catch (error) {
   if (current()) status.textContent = error.message;
  }
 }
 void load();
}
function dmStudentList(){
 document.getElementById('dmV2StudentsDialog')?.remove();
 const dialog=document.createElement('div');dialog.id='dmV2StudentsDialog';dialog.className='dm-teacher-child';
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label','Öğrencilerim');
 dialog.innerHTML='<section class="dm-v2-student-panel"><header><h2>👥 Öğrencilerim</h2><button type="button" aria-label="Kapat">✕</button></header><button type="button" data-teacher-change>Bağlanma istekleri</button><p data-roster-status>Öğrenciler yükleniyor…</p><div data-roster-list></div></section>';
 dialog.querySelector('header button').onclick=()=>dialog.remove();
 dialog.querySelector('[data-teacher-change]').onclick=()=>{
  dialog.remove();
  dmTeacherChangeInbox();
 };
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.remove();});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();dialog.remove();}});
 document.body.append(dialog);
 dmRoster(true).then(items=>{
  if(!dialog.isConnected)return;
  dialog.querySelector('[data-roster-status]').textContent=items.length?items.length+' bağlı öğrenci':'Henüz bağlı öğrenci bulunmuyor.';
  const list=dialog.querySelector('[data-roster-list]');
  for(const item of items){
   const row=document.createElement('article');row.className='dm-v2-student-row';
   const name=document.createElement('strong');
   const full=String(item.full_name||item.fullName||'').trim();
   const user=String(item.username||item.name||item.student||'').trim();
   name.textContent=full&&full.toLocaleLowerCase('tr-TR')!==user.toLocaleLowerCase('tr-TR')?full+' (@'+user+')':(full||user||'Öğrenci');
   const details=document.createElement('span');
   const cls=item.class_no??item.classNo??item.sinif;
   const branch=item.branch??item.sube;
   const progress=item.progress?.percent??item.progress_percent??item.progressPercent;
   details.textContent=[cls?'Sınıf: '+cls+(branch?' / '+branch:''):'Sınıf bilgisi yok',Number.isFinite(Number(progress))&&progress!==undefined&&progress!==null?'İlerleme: %'+Number(progress):'İlerleme verisi yok'].join(' · ');
   row.append(name,details);list.append(row);
  }
 }).catch(e=>{if(dialog.isConnected)dialog.querySelector('[data-roster-status]').textContent='Öğrenciler yüklenemedi: '+e.message;});
 dialog.querySelector('header button').focus();
}
function dmCountFromClassesData(d){
 const cls=Array.isArray(d?.classes)?d.classes:[];
 const ids=new Set();
 for(const c of cls){for(const s of (c?.students||[])){if(s?.id)ids.add(s.id);}}
 for(const s of (d?.unassigned||[])){if(s?.id)ids.add(s.id);}
 return {classesCount:cls.length,studentsCount:ids.size};
}
async function dmUpdateTeacherDashboard(board){
 const owner=token();
 if(!board?.isConnected||!owner)return;
 const now=Date.now();
 if(board.dmRosterOwner===owner&&now-Number(board.dataset.rosterCheckedAt||0)<60000)return;
 if(board.dmRosterOwner&&board.dmRosterOwner!==owner)board.dmSyncClassrooms?.([], '—', '—');
 board.dmRosterOwner=owner;
 board.dataset.rosterCheckedAt=String(now);
 const request=Symbol();
 board.dmRosterRequest=request;
 const current=()=>board.isConnected&&owner===token()&&board.dmRosterRequest===request;
 const show=(classrooms,studentsCount,classesCount)=>{
  if(!current())return;
  if(board.dmSyncClassrooms)board.dmSyncClassrooms(classrooms,studentsCount,classesCount);
  else{
   board.querySelector('[data-v2-students]').textContent=String(studentsCount);
   board.querySelector('[data-v2-classes]').textContent=String(classesCount);
  }
 };
 try{
  const clsData=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-classes',{method:'POST',headers:{'content-type':'application/json','x-diji-token':owner},body:JSON.stringify({action:'list'})}).then(r=>r.json()).catch(()=>null);
  if(!current())return;
  if(clsData?.ok&&Array.isArray(clsData.classes)){
   const {classesCount,studentsCount}=dmCountFromClassesData(clsData);
   show(clsData.classes,studentsCount,classesCount);
  }else{
   const items=await dmRoster();
   const classes=new Set(items.map(x=>[x.class_no??x.classNo??x.sinif,String(x.branch??x.sube??'').trim().toLocaleUpperCase('tr-TR')].join('/')).filter(x=>!x.startsWith('/')));
   show([],items.length,classes.size);
  }
 }catch{
  show([], '—', '—');
 }
 const badge=board.querySelector('[data-v2-chat-count]');
 if(current()&&badge){badge.textContent=String(messages);badge.hidden=!messages;}
}
function dmRemoveTeacherBottomTab(){
 if(!window.dmTeacherPortalMode)return;
 const nav=document.getElementById('bottomNavMobile');
 nav?.querySelectorAll('[data-ekran="tab-teacher-portal"]').forEach(x=>{x.hidden=true;x.style.display='none';});
}
// Studio is a presentation layer. Live controls retain their handlers and role checks.
function dmStudioHome(board,selectedClass,runAccountAction){
 const find=s=>board.querySelector(s);
 const root=document.createElement('div');root.className='ds-root';
 const account=find('.dm-home-account'),picker=find('select'),code=find('.dc-code'),switcher=find('[data-teacher-parkur-switch]');
 const classes=find('[data-console-classes]'),tools=find('[data-console-tools]'),admin=find('[data-console-admin]');
 const live={connect:find('[data-teacher-smartboard-open]'),play:find('[data-play]'),slides:find('[data-slides]'),create:find('[data-console-content]'),study:find('[data-study]'),tasks:find('[data-homework]'),oral:find('[data-oral]'),points:find('[data-performance]'),newClass:classes.children[0],student:classes.children[1],requests:classes.children[2],announce:tools.children[0],access:tools.children[1]};
 const pic=n=>'<img alt="" src="studio-v1/i'+n+'.webp">';
 const make=(tag,cls,parent,html='')=>{const el=document.createElement(tag);el.className=cls;el.innerHTML=html;parent.append(el);return el};
 const button=(el,label,run,cls='')=>{const b=make('button',cls,el,label);b.type='button';b.onclick=run;return b};
 const warn=t=>window.yoToast?window.yoToast(t):alert(t);
 const owner=()=>dmAdminRoleVerified&&dmHomeOwner&&dmAdminRoleToken===token();
 const openClass=(tab,roster=false)=>{
  const id=selectedClass()?.id;
  if(roster&&!id)return warn('Önce bir sınıf seç.');
  if(!window.dmTeacherClassroom)return warn('Sınıf araçları henüz yüklenmedi.');
  window.dmTeacherClassroom.open({classId:id,tab,roster});
 };
 const addPupils=bulk=>{
  const c=selectedClass();
  if(c&&Number(c.classNo)>8)return warn('Hesap oluşturma 1–8. sınıflarda kullanılabilir. Diğer sınıflar için davet bağlantısını kullan.');
  if(!window.dmTeacherPortal?.addStudents)return live.student.click();
  window.dmTeacherPortal.addStudents(c,undefined,bulk);
 };
 const action=(key)=>()=>{const el=live[key];if(!el.hidden)el.click()};
 const header=make('div','ds-header',root);
 button(header,'<svg width="33" height="28" viewBox="0 0 36 28" aria-hidden="true"><path fill="#7036e8" d="M5 12v10q13 9 26 0V12L18 18zM0 9L18 1l18 8-18 8Z"/><path stroke="#ffb31a" stroke-width="2" d="M18 9l15 1v10"/></svg>DijiMedu',()=>show('home'),'ds-brand');
 const nav=make('nav','ds-nav',header);nav.setAttribute('aria-label','Studio');
 const body=make('div','ds-body',root);
 const pages={},links={};
 const page=(id,label,n)=>{
  const box=pages[id]=make('section','ds-page',body);box.hidden=true;
  if(label)make('h2','ds-title ds-'+n,box,pic(n)+label);
  return box;
 };
 const group=(box,title)=>{const panel=make('section','ds-group',box);make('h3','',panel,title);return panel};
 const row=(box,n,label,fn)=>button(box,pic(n)+'<span>'+label+'</span><b aria-hidden="true">›</b>',fn,'ds-row');
 let currentSection='home';
 board.dmSyncStudioSelection=()=>{
  const selected=dmDockFeature()||currentSection;
  for(const [name,b] of Object.entries(links))b.setAttribute('aria-pressed',String(name===selected));
 };
 function show(id){
  for(const [name,el] of Object.entries(pages))el.hidden=name!==id;
  currentSection=links[id]?id:'menu';
  board.dataset.studioPage=currentSection;
  dmStudioDockSync();
  board.dmSyncStudioSelection();
  account.open=false;
  const home=board.closest('#tpTeacherHome');if(home)home.scrollTop=0;
 }
 const jump=id=>()=>{if(dmDockPending){++dmDockRequest;dmSelectDockFeature('');}show(id);};
  const home=page('home');
 const banner=make('div','ds-banner',home,'<div>Akıllı Tahtaya<br>Bağlan</div>');
 button(banner,'⌨ &nbsp;Kod Gir',action('connect'));
 const plan=()=>{if(!window.dmSmartboardMode)dmOpenTeacherPremiumPro('ogretmen-paneli')};
 const premium=button(home,'<b>♛</b><span><strong>Öğretmen Premium Pro</strong><small>Akıllı Sınav, Otomatik Ödev, Sınırsız Sınıf &amp; Kişisel Pro</small></span><em>İncele ›</em>',plan,'ds-pro');
 premium.hidden=!!window.dmSmartboardMode;
 const tiles=make('div','ds-tiles',home);
 const track=(b,src)=>{b.hidden=src.hidden;return b};
 const buttons={};
 ['Sınıfta Oyna','Sunumlar','İçerik Oluştur','Konu Anlat','Yazılı Hazırla','Sözlü Yap'].forEach((label,i)=>{
  const key=['play','slides','create','study','exams','oral'][i];
  const run=key==='exams'?()=>void dmOpenProDockFeature('exams'):action(key);
  const tile=buttons[key]=button(tiles,pic(i)+'<span>'+label+'</span>',run,'ds-tile ds-'+i);
  if(key==='exams')tile.dataset.boardRoute='exams';
  if(live[key])track(tile,live[key]);
 });
 const fast=make('div','ds-fast',home);
 button(fast,'<img alt="" src="school-assets/teacher-invite-class.webp">Sınıflar',jump('classes'));
 button(fast,pic(6)+'Öğrenciler',jump('students'));
 const homework=button(fast,pic(4)+'Ödevler',action('tasks'));
 const annual=button(fast,'<img alt="" src="route-assets/bilgi-icons/calendar.webp"><span>Yıllık Planlar</span>',()=>void dmOpenProDockFeature('annual-plans'));
 annual.dataset.boardRoute='annual-plans';
 const cl=page('classes','Sınıf yönetimi',1);
 const manage=group(cl,'Sınıf işlemleri');
 row(manage,1,'Sınıf oluştur',action('newClass'));
 row(manage,2,'Sınıflarım · Düzenle ve arşivle',()=>window.dmTeacherClassesOpen?.({classId:selectedClass()?.id}));
 row(manage,4,'Sınıf özeti',()=>openClass('overview'));
 const st=page('students','Öğrenci yönetimi',4);
 const reg=group(st,'Kayıt ve üyelik');
 row(reg,6,'Öğrenci ekle',()=>addPupils(false));
 row(reg,4,'Toplu üyelik aç',()=>addPupils(true));
 row(reg,9,'Öğrenci talepleri',action('requests'));
 const access=group(st,'Davet ve erişim');
 row(access,8,'Sınıf davet bağlantısı',()=>{
  const c=selectedClass();if(!c?.code)return warn('Önce davet kodu olan bir sınıf seç.');
  window.dmTeacherInvites?.open(c.code);
 });
 row(access,9,'Şifre ve hesap bilgileri',action('access'));
 const ownerAccounts=row(access,2,'Şifre değiştir / hesabı sil · Yönetici',()=>{if(owner())window.dmStudentManagement?.openAdmin()});
 const roster=group(st,'Öğrencilerim');
 row(roster,6,'Öğrenci listesi',()=>openClass('students'));
 row(roster,7,'Sınıftan çıkar',()=>openClass('students',true));
 const invite=group(st,'Davet kodum');
 const lessons=page('lessons','Dersler',3);
 const teach=group(lessons,'Ders anlatımı');
 row(teach,3,'Konu anlat',action('study')).dataset.boardRoute='study';
 const slides=row(teach,1,'Akıllı tahta sunumları',action('slides'));
 slides.dataset.boardRoute='presentations';
 row(teach,0,'Sınıfta oyna',action('play')).dataset.boardRoute='games';
 const prep=group(lessons,'Ders hazırlığı');
 const create=row(prep,2,'İçerik oluştur ve arşiv',action('create'));
 create.dataset.boardRoute='content';
 row(prep,4,'Ödev ver / verilenler',action('tasks'));
 row(prep,1,'Akıllı tahta bağlantısı',action('connect'));
 const report=page('reports','Ölçme ve raporlar',4);
 const grade=group(report,'Değerlendirme');
 row(grade,5,'Sözlü yap',action('oral'));row(grade,7,'Artı / Eksi',()=>openOwnedTool('performance',{classId:selectedClass()?.id}));
 const stats=group(report,'Raporlar');
 row(stats,4,'Sınıf raporları',()=>openClass('learning'));
 row(stats,6,'Bireysel raporlar',()=>openClass('students'));
 row(stats,8,'Veliyle paylaş',()=>openClass('share'));
 const contact=group(page('contact','İletişim',2),'Paylaşım');
 row(contact,8,'Sınıf ve veli paylaşımı',()=>openClass('share'));
 const announce=row(contact,8,'Duyuru yap',action('announce'));
 const menu=page('menu','Tüm menüler',3);
 const management=group(menu,'Yönetim');
 row(management,1,'Sınıf yönetimi',jump('classes'));row(management,6,'Öğrenci yönetimi',jump('students'));
 row(management,8,'İletişim',jump('contact'));
 const teaching=group(menu,'Ders ve içerik');
 row(teaching,3,'Dersler ve oyunlar',jump('lessons'));
 row(teaching,4,'Ödevler',action('tasks'));row(teaching,5,'Sözlü, puanlama ve raporlar',jump('reports'));
 row(teaching,1,'Akıllı tahta',action('connect'));
 const profile=group(menu,'Hesap ve üyelik');
 row(profile,9,'Hesap ayarları',()=>runAccountAction('settings'));
 const membership=row(profile,2,'Premium Pro',plan);
 const admins=group(menu,'Yönetici işlemleri');
 const topPro=button(header,'<b>♛</b><span>Pro</span>',plan,'ds-pro-top');
 topPro.setAttribute('aria-label','Öğretmen Premium Pro');
 topPro.hidden=!!window.dmSmartboardMode;
 const sync=()=>{
  const allowed=owner();
  const hidePro=!!window.dmSmartboardMode;
  links.exams.dataset.boardRoute='exams';
  links['annual-plans'].dataset.boardRoute='annual-plans';
  buttons.exams.hidden=annual.hidden=false;
  homework.hidden=live.tasks.hidden;
  premium.hidden=membership.hidden=topPro.hidden=hidePro;
  admins.hidden=ownerAccounts.hidden=!allowed;
  announce.hidden=!allowed||live.announce.hidden;
  buttons.create.hidden=create.hidden=live.create.hidden;
  buttons.slides.hidden=slides.hidden=live.slides.hidden;
 };
 for(const [i,id] of ['home','classes','students','lessons','exams','annual-plans','menu'].entries()){
  const symbols=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M2 8L12 2L22 8M4 8V21H20V8M10 21V15H14V21M8 10V11M16 10V11M12 6V8','M15 21V18Q15 14 8 14T1 18V21 M12 7A4 4 0 1 1 4 7A4 4 0 1 1 12 7 M16 4Q22 7 16 11 M18 14Q23 15 23 20','M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21','M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6','M4 4h16v17H4zM4 9h16M9 2v4M15 2v4M8 13h8M8 17h5','M3 6H21M3 12H21M3 18H21'];
  const labels=['Ana Sayfa','Sınıflar','Öğrenciler','Dersler','Yazılılar','Yıllık Plan','Menü'];
  const action=(id==='exams'||id==='annual-plans')?()=>void dmOpenProDockFeature(id):jump(id);
  links[id]=button(nav,'<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[i]+'"/></svg><span>'+labels[i]+'</span>',action);
 }
 // Keep the original controls (and delegated listeners) available to remote and legacy routes.
 sync();
 const original=make('div','ds-legacy',board);original.hidden=true;
 while(board.firstChild!==original)original.append(board.firstChild);
 switcher.classList.add("ds-parkur");
 header.append(topPro,switcher,picker,account);
 invite.append(code);
 for(const child of [...admin.children])admins.append(child);
 board.append(root);board.className='dm-studio';
 const before=board.dmSyncAdminTools;
 board.dmSyncAdminTools=verified=>{before(verified);sync()};
 board.dmStudioNavigate=show;
 const dock=document.getElementById('tpTeacherDock');
 show(dock?.dataset.studioPending||'home');
 if(dock)delete dock.dataset.studioPending;
}

let dmStudioCSS,dmStudioRetryAt=0;
function dmEnsureStudio(board){
 if(!board?.isConnected||!board.activateStudio||board.classList.contains('dm-studio')||board.dmStudioPending||Date.now()<dmStudioRetryAt)return;
 board.dmStudioPending=true;
 dmStudioCSS??=loadStyle('studio-v1/panel.css?v=20261231-dock7-3');
 dmStudioCSS.then(ok=>{
  if(!ok){dmStudioCSS=null;dmStudioRetryAt=Date.now()+2500;return;}
  if(board.isConnected&&!board.classList.contains('dm-studio'))board.activateStudio();
 }).catch(error=>{console.warn('[Studio panel]',error);dmStudioCSS=null;dmStudioRetryAt=Date.now()+2500;}).finally(()=>{board.dmStudioPending=false;});
}
function dmMidnightHome(board,openOriginal){
 const art=i=>`<i class="dc-art" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*50}%"></i>`;
 const group=(id,title,i,owner=false)=>`
  <section class="dc-group" ${owner?'data-owner-group hidden':''}>
   <button type="button" aria-expanded="${id==='classes'}" aria-controls="dc-${id}">${art(i)}${title}</button>
   <div id="dc-${id}" data-console-${id} ${id==='classes'?'':'hidden'}></div>
  </section>`;
 board.className='dc-home';
 board.innerHTML=`
  <header>
   <strong>${art(10)}DijiMedu${art(11)}</strong><b>Öğretmen Paneli</b>
   <select aria-label="Sınıf seç" hidden></select>
   <details class="dm-home-account">
     <summary aria-label="Hesap Ayarları" title="Hesap Ayarları"><span aria-hidden="true">⚙</span></summary>
     <div class="dm-home-account-menu">
      <button type="button" data-account-action="gift" data-owner-only hidden>Hediye Üyelik</button>
      <button type="button" data-account-action="push" data-owner-only hidden>Bildirim Gönder</button>
      <button type="button" data-account-action="switchAccount">Hesap Değiştir</button>
      <button type="button" data-account-action="code">Giriş Kodunu Değiştir</button>
      <button type="button" data-account-action="settings">Ayarlar</button>
      <button type="button" data-account-action="logout">Çıkış Yap</button>
     </div>
    </details>
  </header>
  <div class="dc-code">
   <span>Öğretmen Kodu</span><strong data-home-teacher-code>—</strong>
   <button type="button">Kopyala</button>
   <button type="button" data-invite-teacher>Davet Et</button>
   <button type="button" class="dm-midnight-parkur-switch" data-teacher-parkur-switch aria-label="Kişisel Parkur’a Geç">Kişisel Parkura Geç</button>
  </div>
  <div class="dc-cards">
   <button type="button" data-teacher-smartboard-open><strong>Akıllı Tahta<br>Bağlantısı</strong>${art(0)}</button>
   <button type="button" data-slides hidden><strong>Akıllı Tahta<br>Sunumları</strong>${art(1)}</button>
   <button type="button" data-play><strong>Oyun<br>Oynat</strong>${art(2)}</button>
   <button type="button" data-console-content hidden><strong>İçerik<br>Oluştur</strong>${art(3)}</button>
   <button type="button" data-study><strong>Ders Anlat</strong>${art(4)}</button>
   <button type="button" data-oral>${art(5)}Sözlü Yap</button>
   <button type="button" data-performance><img src="teacher-dashboard-assets/plus-minus.svg" alt="">Artı / Eksi</button>
   <button type="button" data-homework>${art(6)}<span>Ödev Ver /<br>Verilenler</span></button>
  </div>
  <div class="dc-groups">
   ${group('classes','Sınıf İşlemleri',7)}
   ${group('tools','Ders ve İletişim',8)}
   ${group('admin','Yönetici İşlemleri',9,true)}
  </div>`;
 const triggers=board.querySelectorAll('.dc-group>button');
 const expand=selected=>{
  for(const button of triggers){
   const active=button===selected;
   button.setAttribute('aria-expanded',String(active));
   button.nextElementSibling.hidden=!active;
  }
 };
 for(const button of triggers)button.onclick=()=>expand(button);
 const runAccountAction=action=>{
  if(action==='gift'||action==='push'){
   if(dmAdminRoleToken===token()&&dmHomeOwner){
    if(action==='gift')window.dmAdminGiftOpen?.();
    else window.dmAdminPushOpen?.();
   }
   return;
  }
  window.dmTeacherPortal?.runHomeAction?.(action);
 };
 const account=board.querySelector('.dm-home-account');
 const accountButton=account.querySelector('summary');
 account.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&account.open){
   event.stopPropagation();
   account.open=false;
   accountButton.focus();
  }
 });
 board.addEventListener('click',event=>{
  if(!account.contains(event.target))account.open=false;
 });
 account.querySelectorAll('[data-account-action]').forEach(button=>{
  button.onclick=()=>{
   account.open=false;
   accountButton.focus();
   runAccountAction(button.dataset.accountAction);
  };
 });
 const code=board.querySelector('[data-home-teacher-code]');
 board.dmSyncTeacherCode=()=>{
  code.textContent=dmAdminRoleToken===token()&&dmTeacherInviteCode?dmTeacherInviteCode:'—';
 };
 board.dmSyncTeacherCode();
 board.querySelector('.dc-code button').onclick=()=>runAccountAction('copyCode');
 // The active V2 homepage replaces the legacy teacher home, so its own
 // switch is needed. The boot layer restores the real personal learner session.
 const personalParkur=board.querySelector('[data-teacher-parkur-switch]');
 personalParkur.onclick=()=>window.dmTeacherPortalParkur?.();
 board.querySelector('[data-teacher-smartboard-open]').onclick=()=>window.dmTeacherPortal?.openSmartboardHub?.();
 const content=board.querySelector('[data-console-content]');
 content.onclick=()=>dmOpenWorksheet(true);
 const pick=board.querySelector('select');
 let classrooms=[];
 board.dmSyncClassrooms=next=>{
  const previous=pick.value;
  classrooms=next;
  pick.replaceChildren(...next.map(c=>new Option([c.classNo,c.branch].filter(Boolean).join('/')||c.name||'Sınıf',c.id??[c.classNo,c.branch].join('/'))));
  if(previous&&Array.from(pick.options).some(o=>o.value===previous))pick.value=previous;
  pick.hidden=!next.length;
 };
 const selectedClass=()=>classrooms[Math.max(0,pick.selectedIndex)];
 board.activateStudio=()=>dmStudioHome(board,selectedClass,runAccountAction);
 board.querySelector('[data-slides]').onclick=()=>{
  const tab=document.getElementById('tpTeacherDock')?.querySelector('[data-route="presentations"]');
  if(tab)tab.click();else window.yoToast?.('Sunumlar henüz hazır değil.');
 };
 board.querySelector('[data-oral]').onclick=()=>dmChooseOral({classId:selectedClass()?.id});
 board.querySelector('[data-homework]').onclick=()=>openOwnedTool('legacyHomework',selectedClass());
 board.querySelector('[data-study]').onclick=()=>runAccountAction('library');
 board.querySelector('[data-play]').onclick=()=>runAccountAction('games');
 const add=(target,label,run)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.onclick=run;
  target.append(button);
  return button;
 };
 const classes=board.querySelector('[data-console-classes]');
 add(classes,'Sınıf Oluştur',()=>{
  if(window.dmTeacherClassesOpen)window.dmTeacherClassesOpen({create:true});
  else openOriginal('classroom');
 });
 add(classes,'Öğrenci Ekle',()=>{
  if(window.dmTeacherPortal?.addStudents)window.dmTeacherPortal.addStudents(selectedClass());
  else runAccountAction('students');
 });
 board.querySelector('[data-invite-teacher]').onclick=()=>{
  if(dmAdminRoleToken===token()&&dmTeacherInviteCode&&window.dmTeacherInvites){
   window.dmTeacherInvites.open(dmTeacherInviteCode);
  }else runAccountAction('invite');
 };
 add(classes,'Öğrenci Talepleri',dmTeacherChangeInbox);
 const tools=board.querySelector('[data-console-tools]');
 board.querySelector('[data-performance]').onclick=()=>openOwnedTool('performance');
 const announcement=add(tools,'Duyuru Yap',()=>runAccountAction('announcements'));
 announcement.hidden=true;
 add(tools,'Öğrenci Şifresi',()=>runAccountAction('studentDetails'));
 const admin=board.querySelector('[data-console-admin]');
 add(admin,'👑 Üyelik Kutlaması',()=>{
  if(!dmAdminRoleVerified||!dmHomeOwner||dmAdminRoleToken!==token()||window.dmSmartboardMode)return;
  if(window.dmGameNotices?.canPublish?.()&&window.dmGameNotices?.openMembership)window.dmGameNotices.openMembership();
  else window.yoToast?.('Üyelik kutlaması yüklenemedi. Sayfayı yenileyip tekrar dene.');
 });
 add(admin,'Öğrenciler',dmStudentList);
 add(admin,'Öğretmenler',()=>runAccountAction('teacherApprovals'));
 add(admin,'Öğretmen–Öğrenci Bağlantıları',()=>runAccountAction('teacherConnections'));
 add(admin,'Üye İletişim Listesi',()=>runAccountAction('contacts'));
 add(admin,'Site İstatistikleri',()=>{
  if(!window.dmTeacherPortalMode||!dmAdminRoleVerified||!dmHomeOwner||dmAdminRoleToken!==token())return;
  if(typeof window.dmAdminSiteStatsOpen==='function')window.dmAdminSiteStatsOpen();
  else window.yoToast?.('Site istatistikleri yüklenemedi. Sayfayı yenileyip tekrar dene.');
 });
 add(admin,'Instagram Otomatik DM',()=>{
  if(!window.dmTeacherPortalMode||!dmAdminRoleVerified||!dmHomeOwner||dmAdminRoleToken!==token()||window.dmSmartboardMode)return;
  window.dmAdminInstagramDmOpen?.();
 });
 for(const action of admin.children)action.dataset.ownerOnly='';
 const codeChange=account.querySelector('[data-account-action="code"]');
 board.dmSyncAdminTools=verified=>{
  const owner=verified&&dmAdminRoleToken===token()&&dmHomeOwner;
  announcement.hidden=!owner;
  content.hidden=!dmCanCreateContent();
  board.querySelector('[data-slides]').hidden=!window.dmTeacherPortal?.canOpenBoard?.();
  const role=owner?'1':'0';
  if(board.dataset.teacherHomeOwner===role)return;
  board.dataset.teacherHomeOwner=role;
  board.querySelectorAll('[data-owner-only],[data-owner-group]').forEach(button=>{button.hidden=!owner;});
  if(!owner&&!admin.hidden)expand(triggers[0]);
  codeChange.hidden=owner;
 };
 board.dmSyncAdminTools(dmAdminRoleToken===token()&&dmAdminRoleVerified);
}
function dmHome(){
 const portal=$('tpTeacherHome');
 const current=portal?.querySelector('#dmTeacherDesignV2');
 if(current){current.dmSyncAdminTools?.(dmAdminRoleToken===token()&&dmAdminRoleVerified);if(visible(current)){dmEnsureStudio(current);dmUpdateTeacherDashboard(current);}return;}
 const heading=[...(portal||document).querySelectorAll('h1,h2,h3')].find(h=>dmKey(h.textContent).includes('merhaba öğretmenim')&&visible(h));
 if(!heading)return;
 const originalCards=[...(portal||document).querySelectorAll('button,a,[role="button"],article,div')]
  .filter(el=>el.children.length<12&&dmKey(el.textContent).includes('yeni bir konu anlat')&&dmKey(el.textContent).length<180)
  .sort((a,b)=>a.querySelectorAll('*').length-b.querySelectorAll('*').length);
 const sample=originalCards[0];if(!sample)return;
 const oldGrid=sample.parentElement;
 if(!oldGrid||oldGrid.closest('#ogretmenMenuModal'))return;
 // Find only the shared home content container, never the full document or mobile dock.
 let container=heading.parentElement;
 while(container&&!container.contains(oldGrid))container=container.parentElement;
 if(!container||container===document.body||container===document.documentElement||container.contains(document.getElementById('bottomNavMobile')))return;
 if(container.querySelector(':scope > #dmTeacherDesignV2')){dmUpdateTeacherDashboard(container.querySelector('#dmTeacherDesignV2'));dmRemoveTeacherBottomTab();return;}
 const findCard=term=>[...oldGrid.querySelectorAll('button,a,[role="button"]')].find(x=>dmKey(x.textContent).includes(dmKey(term)));
 const original={study:findCard('yeni bir konu anlat'),game:findCard('öğrencilerle oyun oyna'),oral:findCard('sözlü yap'),teacher:findCard('öğretmen paneline git'),classroom:findCard('sınıf oluştur')};
 const openOriginal=key=>{const card=original[key];if(card)card.click();else if(key==='teacher')window.ogretmenPaneliAc?.();else if(key==='oral')dmOpenCanonicalOral();};
 const board=document.createElement('section');board.id='dmTeacherDesignV2';board.className='dm-v2-dashboard';
 if(container.closest('#tpTeacherHome')){
  dmMidnightHome(board,openOriginal);

 }
 else{
 board.innerHTML=`<nav class="dm-v2-sidebar" aria-label="Öğretmen araçları">
  <strong class="dm-v2-logo">🎓<span>DijiMedu</span></strong>
  <div data-v2-nav></div>
 </nav><div class="dm-v2-content">
  <header class="dm-v2-banner"><div><small>DİJİMEDU · ÖĞRETMEN PANELİ</small><h2>Sınıfın kontrolünde,<br>gelişim hep takibinde! 🚀</h2><p>Ödev, duyuru ve raporlar tek bir yerde.</p></div><img src="papi-variants-v1/teacher.svg" alt="Papi"></header>
  <div class="dm-v2-stats" aria-label="Öğretmen özeti">
    <div>👥 <b data-v2-students>—</b><small>Öğrenci</small></div>
    <div>🏫 <b data-v2-classes>—</b><small>Sınıf</small></div>
    <div>🎮 <b>Oyunlar</b><small>Sınıf etkinlikleri</small></div>
    <div>📝 <b>Ödevler</b><small>Öğrenci çalışmaları</small></div>
  </div>
  <h3>⚡ Hızlı İşlemler</h3>
  <div class="dm-v2-actions" data-v2-actions></div>
  <div class="dm-v2-secondary" data-v2-secondary></div>
  <h3>✨ Hızlı Erişim</h3>
  <div class="dm-v2-quick" data-v2-quick></div>
 </div>`;
 const add=(target,label,emoji,description,run,cls='')=>{
  const button=document.createElement('button');button.type='button';button.className='dm-v2-action '+cls;
  button.innerHTML='<span aria-hidden="true">'+emoji+'</span><strong>'+label+'</strong><small>'+description+'</small><i aria-hidden="true">›</i>';
  button.addEventListener('click',run);target.append(button);
 };
 const actions=board.querySelector('[data-v2-actions]');
 add(actions,'Ödev Ver/Verilenler','📋','Sınıfına yeni ödev gönder',()=>openOwnedTool('legacyHomework'),'v2-mint');
 add(actions,'Öğrenci Sohbetleri','💬','Mesajları oku ve yanıtla',()=>dmUseTool('öğrenci sohbetleri'),'v2-pink');
 const chatBadge=document.createElement('span');chatBadge.className='dm-v2-chat-badge';chatBadge.dataset.v2ChatCount='';chatBadge.hidden=true;actions.lastElementChild.append(chatBadge);
 const secondary=board.querySelector('[data-v2-secondary]');
 add(secondary,'Yarışma Yaptır','🎮','Oyunlar sekmesine geç ve sınıfınla eğlen',()=>openOriginal('game'),'v2-green v2-feature');
 add(secondary,'Konu Anlat','📚','Yeni konuyu anlat, birlikte öğren',()=>openOriginal('study'),'v2-feature v2-peach');
 const quick=board.querySelector('[data-v2-quick]');
 add(quick,'Artı Eksi Ver','➕','Ders içi performans puanları',()=>openOwnedTool('performance'));

 
 add(quick,'Sınıf Oluştur','🏫','Yeni sınıf oluştur',()=>openOriginal('classroom'));
 add(quick,'Sözlü Yap','🎤','Sözlü değerlendirme',dmChooseOral);
 // Çoklu sınıf ve sınıf raporları (4 Kas 2026); yönetici için hediye üyelik.
 add(quick,'Sınıfım','🏆','Sınıf ligi ve öğrenci sıralaması',()=>window.dmTeacherLeagueOpen?window.dmTeacherLeagueOpen():window.yoToast?.('Sınıfım yüklenemedi. Sayfayı yenile.'));
 try{if(window.dmAdminGiftOpen&&sessionStorage.getItem('ing_ogr_yonetici')==='1')add(quick,'Hediye Üyelik','🎁','Plan hediye et',()=>window.dmAdminGiftOpen());}catch{}
 try{if(window.dmAdminAdsOpen&&sessionStorage.getItem('ing_ogr_yonetici')==='1')add(quick,'Reklam Ayarları','📺','Tek tuşla kapat',()=>window.dmAdminAdsOpen());}catch{}
 try{if(window.dmAdminPushOpen&&sessionStorage.getItem('ing_ogr_yonetici')==='1')add(quick,'Bildirim Gönder','🔔','Android ve iPhone',()=>window.dmAdminPushOpen());}catch{}
 const nav=board.querySelector('[data-v2-nav]');
 for(const [icon,title,run] of [['⌂','Ana Sayfa',()=>board.scrollIntoView({behavior:'smooth'})],['👥','Öğrenciler',dmStudentList],['🏆','Sınıfım',()=>window.dmTeacherLeagueOpen?.()],['📋','Ödevler',()=>dmUseTool('ödev ver')],['⚙','Öğretmen Paneli',()=>openOriginal('teacher')]]){
  const button=document.createElement('button');button.type='button';button.innerHTML='<span>'+icon+'</span>'+title;button.addEventListener('click',run);nav.append(button);
 }
 }
 const dashboardText=container.textContent||'';
 const students=dashboardText.match(/(\\d+)\\s*öğrenci/i);const classes=dashboardText.match(/(\\d+)\\s*sınıf/i);
 if(students)board.querySelector('[data-v2-students]').textContent=students[1];
 if(classes)board.querySelector('[data-v2-classes]').textContent=classes[1];
 // Preserve original live handlers and content in the DOM, but remove it from layout.
 const shell=document.createElement('div');shell.className='dm-v2-legacy';shell.hidden=true;
 while(container.firstChild)shell.append(container.firstChild);
 container.append(board,shell);container.classList.add('dm-v2-host');dmEnsureStudio(board);dmUpdateTeacherDashboard(board);dmRemoveTeacherBottomTab();
}
function dmHideOldActions(menu){
 if(!document.querySelector('[data-dm-home-action="raporlar"]'))return;
 // Show relocated actions only on the teacher home page, not as duplicates in the tools grid.
 for(const [title,, ,target] of dmHomeActions){
  if(!target)continue;
  const b=dmOriginalTool(target);if(b){b.dataset.dmHomeRelocated='1';b.hidden=true;}
 }
 for(const [title,,target] of dmReportActions){
  const b=dmOriginalTool(target);if(b){b.dataset.dmHomeRelocated='1';b.hidden=true;}
 }
 $('dmTeacherRallyButton')?.remove();
}

function installWorkspaceTools(menu){
 if(!$('dmPlacementTeacherButton')){const b=document.createElement('button');b.id='dmPlacementTeacherButton';b.className='ogretmen-menu-btn';b.textContent='📋 Seviye sınavı sonuçları ve örnekler';b.onclick=teacherPlacements;menu.querySelector('.rubric-content').append(b);}

 if(!$('dmNoticeMailCenterButton')){const b=document.createElement('button');b.id='dmNoticeMailCenterButton';b.className='ogretmen-menu-btn';b.textContent='📣 Duyuru ve Mail Yönetim Merkezi';b.onclick=openNoticeMailCenter;menu.querySelector('.rubric-content').append(b);}
 if(!$('dmTeacherOralButton')){const b=document.createElement('button');b.id='dmTeacherOralButton';b.className='ogretmen-menu-btn';b.textContent='🎙️ Sözlü Yap · Kelime sor, ±20 XP değerlendir';b.onclick=dmChooseOral;menu.querySelector('.rubric-content').append(b);}
 const content=menu.querySelector('.rubric-content');
 const firstTool=content.querySelector('.ogretmen-menu-btn');
 for(const [title,emoji,fn] of dmTeacherPremiumGames){
   const id='dmTeacherPremium'+fn;
   if($(id))continue;
   const b=document.createElement('button');b.id=id;b.type='button';b.className='ogretmen-menu-btn';
   b.textContent=emoji+' '+title;
   b.onclick=()=>dmOpenTeacherPremium(fn);
   content.insertBefore(b,firstTool);
 }
}
function maintain(){
 const menu=$('ogretmenMenuModal');if(!menu)return;if(!token()){active=false;menuSeen=false;return;}
 if(visible(menu))active=true;
 // Move child dialogs out of hidden legacy containers and above every workspace layer.
 if(!active)return;
 if(menu.parentElement!==document.body)document.body.append(menu);menu.classList.add('dm-teacher-open');installWorkspaceTools(menu);const dialogs=children();menu.classList.toggle('dm-teacher-obscured',dialogs.length>0);const display=window.dmTeacherPortalMode?'none':dialogs.length?'none':'flex';if(menu.style.display!==display)menu.style.display=display;
 for(const el of dialogs){if(el.parentElement!==document.body)document.body.append(el);if(!el.classList.contains('dm-teacher-child'))el.classList.add('dm-teacher-child');const front=el.id==='odModal';const layer=front?'2147483646':'2147483620';if(el.style.getPropertyValue('z-index')!==layer||el.style.getPropertyPriority('z-index')!=='important')el.style.setProperty('z-index',layer,'important');}



 if(!menuSeen){menuSeen=true;api('teacherNotificationRead').then(()=>refresh(true)).catch(()=>{});}
 decorateWorkspace(menu);dmHideOldActions(menu);paintBadge();
}
window.dmOpenWordWheel=()=>window.dmWordWheel?.open();window.dmOpenPapiCards=()=>window.dmPapiCards?.open();
// One catalog drives help, study practice links and teacher assignments.
const keyByFunction={kelimeYarismasiAc:'ky',jpOyunAc:'jp',boslukOyunAc:'bosluk',hafizaOyunAc:'hafiza',yagmurOyunAc:'yagmur',asmacaOyunAc:'asmaca',kelimebulOyunAc:'kelimebul',esOyunAc:'eslestirme',trenOyunAc:'tren',dikteAc:'dikte',cumleAc:'cumle',harfBahcesiAc:'harfbahcesi',kelimeCarkiAc:'kelimecarki',papiKartlariAc:'papi_kartlari'};
function catalog(){return (window.DM_FEATURE_CATALOG||[]).filter(f=>f.code&&f.name);}
window.dmAssignmentGames=function(fallback=[]){const items=new Map(fallback.map(x=>[x[0],x]));for(const f of catalog().filter(x=>x.group==='Oyunlar')){const fn=(f.functions||[]).find(x=>typeof window[x]==='function');const key=f.assignmentKey||keyByFunction[fn]||(f.code.startsWith('oyun_')?f.code.slice(5):null);if(key&&fn&&!['aktiviteler','tek_kisilik','iki_kisilik'].includes(f.code))items.set(key,[key,f.icon||'🎮',f.name,fn]);}return [...items.values()];};
const guide={parkur:'Profilim → Parkur Değiştir ile 1–8. sınıf veya A1–B2 yolunu seç. İlerlemen korunur.',ders:'Seviyeni ve konunu seç; açıklama, kelime ve testlerle çalış. Arama alanıyla konuları bul.',zor_kelimeler:'Yanlış cevapladığın kelimeler hesabına kaydedilir. İki seçenekli tekrar sorusunda doğru bilince listeden silinir.',seviye_tespit:'40 soruluk CEFR odaklı ön değerlendirmede okuma, dinleme ve dil kullanımını ölç. Yazma ve konuşma örneklerini öğretmenine bırak.',ogretmen_sohbet:'Profilim → Öğretmene Mesaj Gönder. Öğretmen koduna bağlıysan kendi öğretmenine, bağımsızsan DijiMedu öğretmen hesabına ulaşır.',odevler:'Öğretmen panelinde sınıf ve şube seçerek konu veya oyun ödevi ver. Ders konularını arayabilirsin.'};
// D-10: Enforce minimum 6 characters and align wording in legacy student password reset modal.
function hardenStudentPasswordModal(){
 const modal=$('omSifreModal');if(!modal||modal.dataset.dmMin6Hardened)return;
 modal.dataset.dmMin6Hardened='1';
 const title=$('omSifreBaslik');if(title)title.textContent='🔑 Öğrenci Şifresi Değiştir';
 const lbl=modal.querySelector('label[for="omYeni"]');if(lbl)lbl.textContent='Yeni şifre (en az 6 karakter)';
 const inp=$('omYeni');if(inp){inp.minLength=6;inp.placeholder='ör. elma4242';}
 const btn=$('omKaydet');
 if(btn){
  btn.addEventListener('click',e=>{
   const val=String($('omYeni')?.value||'').trim();
   if(val.length<6){
    e.preventDefault();e.stopImmediatePropagation();
    const sonuc=$('omSonuc');
    if(sonuc){sonuc.className='om-sonuc kotu';sonuc.textContent='Yeni şifre en az 6 karakter olmalı.';}
    $('omYeni')?.focus();
   }
  },true);
 }
}
hardenStudentPasswordModal();
document.addEventListener('DOMContentLoaded',hardenStudentPasswordModal,{once:true});
let studySignature='',helpSignature='';
function installCatalog(){
 const items=catalog();if(!items.length)return;
 $('dmStudyPracticeCatalog')?.remove();
 const help=$('yardimIcerikAlani');if(visible($('yardimModal'))&&help){const sig=items.map(x=>x.code+'|'+x.name+'|'+x.description).join(';');let box=$('dmFeatureHelp');if(!box){box=document.createElement('section');box.id='dmFeatureHelp';box.className='dm-catalog-help';help.prepend(box);helpSignature='';}if(sig!==helpSignature){helpSignature=sig;box.replaceChildren();for(const f of items){const a=document.createElement('article'),h=document.createElement('strong'),p=document.createElement('p');h.textContent=f.name;p.textContent=f.description||f.howTo||guide[f.code]||(f.group==='Oyunlar'?'Oyunlar sekmesinden '+f.name+' oyununu aç; varsa sınıf ve ünite seçip başlat.':f.group+' bölümündeki '+f.name+' özelliğini kullan.');a.append(h,p);box.append(a);}}const q=String($('yardimAramaInput')?.value||'').toLocaleLowerCase('tr');for(const a of box.children)a.hidden=!!q&&!a.textContent.toLocaleLowerCase('tr').includes(q);}
}
window.dmOpenAnnualPlans=initialPlanId=>dmOpenWorksheet(false,null,'annual-plans',false,initialPlanId);
document.dispatchEvent(new Event('dm:annual-ready'));
let annualCheck=null;
async function dmCheckAnnualPlansDailyPopup(){
 const owner=token(),scope=dmProScope;
 if(!owner||!scope||dmAdminRoleToken!==owner||!window.dmTeacherPortalMode||window.dmSmartboardMode||document.hidden)return;
 const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});
 if(annualCheck?.owner===owner&&annualCheck.day===day&&Date.now()-annualCheck.at<300000)return;
 const check=annualCheck={owner,day,at:Date.now()};
 const valid=()=>annualCheck===check&&owner===token()&&window.dmTeacherPortalMode&&!window.dmSmartboardMode&&!document.hidden;
 try{
  if(localStorage.getItem('dm_annual_daily_seen_'+day+':'+scope)==='1')return;
  if(!(await dmMaterialRequest(owner,'status',{},'dm_teacher_daily')).paid||!valid())return;
  const {prefs}=await dmMaterialRequest(owner,'get',{},'dm_studio_annual_plans');
  if(!valid()||!prefs?.popup_enabled||!prefs.schedule?.length)return;
  const loadAsset=(src,css)=>new Promise((res,rej)=>{
   const el=document.createElement(css?'link':'script');
   if(css){el.rel='stylesheet';el.href=src;}else{el.src=src;el.defer=true;}
   el.onload=res;el.onerror=rej;document.head.append(el);
  });
  await Promise.all([
   document.querySelector('link[href^="teacher-annual-plans.css"]')?Promise.resolve():loadAsset('teacher-annual-plans.css?v=planner-8',true),
   window.DMAnnualPlansDailyCheck?Promise.resolve():loadAsset('teacher-annual-plans.js?v=planner-7',false)
  ]);
  if(valid()&&!document.querySelector('dialog[open]'))await window.DMAnnualPlansDailyCheck?.(prefs,scope,()=>valid()&&!document.querySelector('dialog[open]'));
  else if(annualCheck===check)annualCheck=null;
 }catch{if(annualCheck===check)annualCheck=null;}
}
window.addEventListener('dm:teacher-admin-role-verified',dmCheckAnnualPlansDailyPopup);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dmCheckAnnualPlansDailyPopup()});
document.addEventListener('dm:logout',()=>{annualCheck=null;document.querySelector('.dm-ap-daily-backdrop')?.remove()});
window.dmTeacherWorkspace={openStudioFeature:dmOpenProDockFeature,openContent:kind=>dmOpenWorksheet(false,null,kind),mountTeacherPageDock,dmStudioDockSync,teacherPageBrand,openBookWorksheet:book=>dmOpenWorksheet(false,book),paintBadge,refresh,homeStylesReady,openOwnedTool,prepare(){const menu=$('ogretmenMenuModal');if(menu){installWorkspaceTools(menu);decorateWorkspace(menu);}}};
const watcher=new MutationObserver(()=>{if(active)maintain();});for(const el of document.querySelectorAll('.rubric-modal,.sm-overlay,.yo-modal,.yo-perde,#yoModalPerde,#odModal,#omSifreModal'))watcher.observe(el,{attributes:true,attributeFilter:['style']});
new MutationObserver(ms=>{if(active&&ms.some(m=>[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches?.(childSelector)||n.querySelector?.(childSelector)))))maintain();}).observe(document.body,{childList:true});
const report=$('yoModal');if(report)watcher.observe(report,{attributes:true,attributeFilter:['class','style']});
document.addEventListener('dm:teacher-home-visible',()=>{dmHome();dmRefreshContentAccess();dmCheckAnnualPlansDailyPopup();});
window.addEventListener('pageshow',dmRefreshContentAccess);
window.addEventListener('online',()=>{dmAdminRoleRetryAt=0;dmRefreshContentAccess();});
document.addEventListener('dm:teacher-classroom-changed',()=>{
 const board=$('tpTeacherHome')?.querySelector('#dmTeacherDesignV2');
 if(!board)return;
 delete board.dataset.rosterCheckedAt;
 if(visible(board))void dmUpdateTeacherDashboard(board);
});
if(window.dmTeacherPortalMode){dmHome();dmRefreshContentAccess();dmCheckAnnualPlansDailyPopup();}
setInterval(()=>{if(document.hidden)return;if(window.dmTeacherPortalMode)dmRefreshContentAccess();if(window.dmPerf?.pausePortalUpdates?.())return;maintain();dmHome();if(window.dmTeacherPortalMode)window.dmDayNightTheme?.updateHint();dmRemoveTeacherBottomTab();refresh();installCatalog();},1200);
document.addEventListener('dm:login',()=>{total=0;lastRead=0;active=false;menuSeen=false;dmAdminRoleToken='';dmAdminRoleVerified=false;dmAdminRolePendingToken='';dmAdminRoleRetryAt=0;dmHomeOwner=false;dmSyncContentTab();window.dmTeacherAnnouncementOwner=false;window.dmTeacherVerifiedAdmin=false;window.dmTeacherVerifiedAdminToken='';window.dispatchEvent(new Event('dm:teacher-admin-role-verified'));$('dmTeacherDesignV2')?.dmSyncAdminTools?.(false);refresh(true);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){dmRefreshContentAccess();refresh(true);}});
refresh(true);
})();





