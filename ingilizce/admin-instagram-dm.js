(()=>{'use strict';
const ENDPOINT='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/instagram-material-dm';
const token=()=>{try{return JSON.parse(sessionStorage.getItem('dm_tp_session')||'null')?.teacherToken||'';}catch{return '';}};
const permitted=()=>!!window.dmTeacherPortalMode&&window.dmTeacherVerifiedAdmin===true&&!!token()&&window.dmTeacherVerifiedAdminToken===token()&&!window.dmSmartboardMode;
const css='dialog.dm-ig-panel{position:fixed;inset:0;margin:auto;width:min(850px,calc(100% - 24px));max-height:calc(100dvh - 24px);overflow:auto;border:0;border-radius:24px;padding:24px;color:#271b3b;background:#fff;font:15px/1.45 system-ui,sans-serif;box-shadow:0 24px 80px #22183d55}.dm-ig-panel::backdrop{background:#28174499}.dm-ig-panel header{display:flex;align-items:center;justify-content:space-between;gap:12px}.dm-ig-panel h2{font-size:clamp(22px,4vw,30px);margin:0}.dm-ig-panel h3{margin:20px 0 9px}.dm-ig-panel label{display:grid;gap:5px;font-weight:650}.dm-ig-panel input,.dm-ig-panel textarea,.dm-ig-panel select{width:100%;font:inherit;border:1px solid #ded7ea;border-radius:11px;padding:10px;box-sizing:border-box;background:white;color:#271b3b}.dm-ig-panel .ig-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.dm-ig-panel .ig-full{grid-column:1/-1}.dm-ig-panel button{font:inherit;font-weight:700;padding:9px 13px;border:1px solid #cfc3e8;color:#5829a8;background:#f6f0ff;border-radius:11px;cursor:pointer}.dm-ig-panel button.primary{background:#642fbd;color:white;border-color:#642fbd}.dm-ig-panel button:disabled{opacity:.5;cursor:default}.dm-ig-panel .ig-state{background:#f3eefb;padding:13px;border-radius:12px;margin:14px 0}.dm-ig-panel .ig-error{color:#b42318}.dm-ig-panel .ig-row{border:1px solid #e6dfef;border-radius:12px;padding:14px;margin:9px 0}.dm-ig-panel .ig-row p{margin:6px 0;overflow-wrap:anywhere}.dm-ig-panel .ig-controls{display:flex;gap:8px;flex-wrap:wrap}.dm-ig-panel .ig-check{display:flex;align-items:center;gap:8px}.dm-ig-panel .ig-check input{width:auto}.dm-ig-panel .ig-note{font-size:13px;color:#70637f}@media(max-width:600px){.dm-ig-panel{padding:15px}.dm-ig-panel .ig-grid{grid-template-columns:1fr}}';
let panel=null;let routes=[];let version=0;
function close(){version++;panel?.remove();panel=null;}
async function call(op,params={}){
 if(!permitted())throw Error('Yalnızca yönetici hesabına açık.');
 const t=token(),r=await fetch(ENDPOINT,{method:'POST',cache:'no-store',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({op,t,...params})});
 const data=await r.json();if(!permitted()||token()!==t)throw Error('Oturum değişti.');
 if(!r.ok||!data.ok)throw Error(data.message||'Instagram işlemi tamamlanamadı.');return data;
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function paint(d,p){
 p.querySelector('[data-state]').textContent=d.configured?(d.enabled?'Mesaj gönderimi etkin. Yalnızca etkin eşleştirmeler yanıtlanır.':'API ayarları mevcut. Genel mesaj gönderimi kapalı.'):'Meta bağlantısı bekleniyor. Şu anda otomatik DM gönderilmez.';
 for(const el of p.querySelectorAll('fieldset, [data-media-load]'))el.disabled=!d.configured;
 routes=d.routes||[];const list=p.querySelector('[data-routes]');list.replaceChildren();
 if(!routes.length){list.append(node('p','Henüz gönderi eşleştirilmedi.'));return;}
 for(const r of routes){
  const row=node('section','');row.className='ig-row';
  row.append(node('strong',r.label),node('p','Kelime: '+r.keyword+' · '+(r.enabled?'Etkin':'Kapalı')),node('p',r.material_url),node('p','Gönderilen: '+r.sent+' · Başarısız/belirsiz: '+r.failed+' · İşleniyor: '+r.pending));
  const controls=node('div','');controls.className='ig-controls';
  const edit=node('button','Düzenle');edit.type='button';edit.onclick=()=>{const form=p.querySelector('form');const opt=Array.from(form.media.options).find(o=>o.value===r.media_id);if(!opt)form.media.add(new Option(r.label,r.media_id));form.media.value=r.media_id;form.label.value=r.label;form.keyword.value=r.keyword;form.url.value=r.material_url;form.message.value=r.message;form.enabled.checked=r.enabled;form.scrollIntoView({block:'start'});};
  const off=node('button','Durdur');off.type='button';off.disabled=!r.enabled;off.onclick=()=>run(async()=>paint(await call('disable',{media:r.media_id}),p));controls.append(edit,off);row.append(controls);list.append(row);
 }
}
async function run(job){const p=panel;if(!p)return;const epoch=version;const err=p.querySelector('[data-error]');err.textContent='';try{await job();}catch(e){if(panel===p&&version===epoch)err.textContent=e.message||'İşlem başarısız.';}}
function open(){
 if(!permitted()||panel)return;
 if(!document.getElementById('dm-ig-style')){const s=node('style',css);s.id='dm-ig-style';document.head.append(s);}
 const p=panel=document.createElement('dialog');p.className='dm-ig-panel';p.setAttribute('aria-labelledby','dm-ig-title');
 p.innerHTML='<header><div><h2 id="dm-ig-title">Instagram Otomatik DM</h2><div class="ig-note">Materyal isteyen yorumculara ilgili indirme bağlantısı.</div></div><button type="button" data-close aria-label="Kapat">✕</button></header><div class="ig-state" data-state role="status">Bağlantı kontrol ediliyor…</div><div class="ig-controls"><button type="button" data-refresh>Yenile</button><button type="button" data-media-load disabled>Instagram gönderilerini getir</button></div><h3>Gönderi eşleştir</h3><form><fieldset disabled style="border:0;padding:0;margin:0"><div class="ig-grid"><label class="ig-full">Instagram gönderisi<select name="media" required><option value="">Önce gönderileri getir</option></select></label><label>Materyal adı<input name="label" maxlength="150" required placeholder="5. sınıf Senaryo 1"></label><label>Yorum kelimesi<input name="keyword" maxlength="60" required value="YAZILI"></label><label class="ig-full">İndirme sayfası<input name="url" type="url" maxlength="300" required placeholder="https://dijimedu.com/blog/…/"></label><label class="ig-full">Otomatik DM mesajı<textarea name="message" rows="3" maxlength="600" required>Merhaba hocam! 💜 İstediğiniz materyali aşağıdaki bağlantıdan indirebilirsiniz. İyi dersler!</textarea></label><label class="ig-full ig-check"><input name="enabled" type="checkbox"> Bu gönderi için otomatik DM etkin</label><div class="ig-full"><button class="primary" type="submit">Eşleştirmeyi kaydet</button></div></div></fieldset></form><p class="ig-note">Yalnızca belirtilen kelimeyi yorumlayan kişilere tek DM gönderilir. Mesaj veya kullanıcı adı kaydedilmez.</p><p class="ig-error" data-error role="alert"></p><h3>Mevcut eşleştirmeler</h3><div data-routes></div>';
 document.body.append(p);p.showModal();
 const refresh=()=>run(async()=>paint(await call('list'),p));
 p.querySelector('[data-close]').onclick=close;p.addEventListener('cancel',e=>{e.preventDefault();close();});p.querySelector('[data-refresh]').onclick=refresh;
 p.querySelector('[data-media-load]').onclick=()=>run(async()=>{const d=await call('media');if(panel!==p)return;const select=p.querySelector('select[name=media]');select.replaceChildren(new Option('Gönderi seç',''));for(const m of d.media)select.add(new Option(m.caption||'Gönderi '+m.id,m.id));if(!d.media.length)throw Error('Henüz Instagram gönderisi bulunamadı.');});
 const form=p.querySelector('form');form.onsubmit=e=>{e.preventDefault();run(async()=>{const result=await call('save',{media:form.media.value,label:form.label.value,keyword:form.keyword.value,url:form.url.value,message:form.message.value,enabled:form.enabled.checked});if(panel!==p)return;paint(result,p);});};
 refresh();
}
window.dmAdminInstagramDmOpen=open;
document.addEventListener('dm:logout',close);window.addEventListener('dm:teacher-admin-role-verified',()=>{if(!permitted())close();});
})();
