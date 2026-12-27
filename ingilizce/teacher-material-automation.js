/* Teacher-only automation. No credentials/snapshots stored in browser storage. */
(()=>{
 'use strict';
 const labels={'worksheet':'Çalışma Kâğıdı','lesson-book':'Ders Anlatım Föyü','theme-pack':'Görselli Tema Föyü'};
 const statuses={queued:'Sırada',running:'Hazırlanıyor',ready:'Hazır',failed:'Hata',cancelled:'Durduruldu'};
 const errors={premium:'Öğretmen Premium Pro üyeliği gerekli.',limit:'En fazla 20 program eklenebilir.',invalid_template:'Arşivden geçerli ve aynı türde çalışmalar seçin.',invalid:'Ayarları kontrol edin.',busy:'Bu program zaten işleniyor.',cooldown:'Yeni işlem için 15 dakika bekleyin.',not_ready:'Dosya henüz hazır değil.'};
 function mount(root,{request,archive,onBack,isOwner,renderJob,openGenerator,openArchive}){
  let disposed=false,busy=false,state=null,templates=[],kind='worksheet',selection=[],name='',date='',time='07:00',cadence=7,notice='',poll;
  let annual='',slots=[],view='home',grade='',advancedOpen=false;
  let days=[1,2,3,4,5,6,7],holidays='',identity=false,mail=false,push=false,themes=[],theme='';
  const valid=()=>!disposed&&isOwner();
  const el=(tag,cls,content)=>{const n=document.createElement(tag);n.className=cls||'';if(content!=null)n.textContent=content;return n};
  const button=(label,fn,cls='')=>{const b=el('button',cls,label);b.type='button';b.disabled=busy;b.onclick=fn;return b};
  const fmt=t=>new Date(t).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
  function field(label,input){const n=el('label','dm-ws-field');input.setAttribute('aria-label',label);n.append(el('span','',label),input);return n}
  function input(type,value,change){const n=el('input');n.type=type;n.value=value;n.oninput=()=>change(n.value);n.disabled=busy;return n}
  function select(values,current,change){const n=el('select');for(const [val,label] of values)n.add(new Option(label,val));n.value=current;n.onchange=()=>change(n.value);n.disabled=busy;return n}
  function render(){
   if(!valid())return;
   const old=root.querySelector('.dm-ws-content')?.scrollTop||0;
   const previous=root.firstElementChild?.dataset.materialView;
   const section=el('section','dm-worksheet dm-material-assistant');section.dataset.materialView=view;
   const header=el('header','dm-ws-head');
   const back=button('‹',()=>{if(view!=='home'){go('home');return}dispose();onBack()},'dm-ws-back');back.setAttribute('aria-label',view==='home'?'İçerik oluştur ekranına dön':'Materyal asistanına dön');
   const heading=el('div','dm-ma-heading');heading.append(el('h1','','Akıllı Materyal Asistanı'),el('p','','Ders materyallerini hazırla, planla ve indir.'));header.append(back,heading);
   const body=el('div','dm-ws-content');
   const footer=el('footer','dm-ws-footer dm-ma-footer');
   const status=el('p','dm-ws-status',notice);status.setAttribute('role','status');body.append(status);
   const panel=(title,desc)=>{const n=el('section','dm-ma-panel');n.append(el('h2','',title));if(desc)n.append(el('p','dm-ma-muted',desc));return n};
   function card(icon,title,desc,fn,extra=''){
    const n=button('',fn,'dm-ma-card '+extra);const symbol=el('span','dm-ma-icon',icon);symbol.setAttribute('aria-hidden','true');
    const copy=el('span','dm-ma-card-copy');copy.append(el('strong','',title),el('small','',desc));const arrow=el('span','dm-ma-arrow','›');arrow.setAttribute('aria-hidden','true');n.append(symbol,copy,arrow);return n;
   }
   function toggle(parent,title,value,fn){const c=input('checkbox','',()=>{});c.checked=value;c.onchange=()=>fn(c.checked);const row=el('label','dm-ma-check');row.append(c,el('span','',title));parent.append(row)}
   function finish(){section.append(header,body,footer);root.replaceChildren(section);body.scrollTop=previous===view?old:0}
   if(!state){if(!notice)status.textContent='Materyaller yükleniyor…';if(!busy)body.append(button('Yenile',refresh));finish();return}
   if(view==='home'){
    const hero=el('div','dm-ma-hero');hero.append(el('span','dm-ma-hero-icon','✦'),el('h2','','Bugün ne hazırlayalım?'),el('p','','İngilizce dersin için bir materyal seç veya haftalık çalışma planını düzenle.'));body.append(hero);
    const grid=el('div','dm-ma-grid');
    grid.append(card('📝','Hemen materyal hazırla','Sınıf veya seviye seç, önizle ve PDF indir.',()=>go('now'),'dm-ma-lavender'),
     card('🗓️','Haftalık plan','Tekrarlanan materyal programı oluştur ve yönet.',()=>go('plans'),'dm-ma-mint'),
     card('📁','Materyallerim',state.jobs.filter(j=>j.state==='ready').length+' hazır PDF · arşiv ve indirme',()=>go('files'),'dm-ma-peach'));
    body.append(grid);
    const today=panel('Planlama durumu',renderJob?'Planlayıcı yaklaşık 15 dakikada bir üretim kuyruğunu kontrol eder. PDF hazır olduğunda Materyallerim ekranında görünür. Beklemek istemezsen “Şimdi PDF oluştur” seçeneğini kullan. Bildirimler henüz etkin değil.':'Planlanan materyallerin durumunu Materyallerim ekranında takip et.');
    body.append(today);
   }else if(view==='now'){
    const intro=panel('Materyal türünü seç','Arşive bir çalışma eklemeden doğrudan hazırlayabilirsin.');body.append(intro);
    const grid=el('div','dm-ma-grid');
    grid.append(card('📝','Çalışma kâğıdı','Sınıf, ünite, soru türü ve soru sayısını seç.',()=>void generate('worksheet'),'dm-ma-lavender'),
      card('📚','Ders anlatım föyü','Seviye ve konu seç; anlatım, örnek ve test hazırla.',()=>void generate('lesson-book'),'dm-ma-peach'),
      card('🎨','Görselli tema föyü','2–8. sınıf, üniteye uygun görseller ve etkinlikler.',()=>void generate('theme-pack'),'dm-ma-mint'));body.append(grid);
    body.append(panel('PDF nasıl hazırlanır?','Seçtiğin üreticide içeriği düzenle, önizle ve indir. İstersen daha sonra haftalık planında kullan.'));
   }else if(view==='plans'){
    const intro=panel('Haftalık materyal planım',renderJob?'Programlarını kaydet, planlanan zamanı takip et. İstersen beklemeden “Şimdi PDF oluştur” ile hazırla.':'Materyal üretim zamanlarını yönet.');body.append(intro);
    if(state.premium)footer.append(button('＋ Yeni plan oluştur',()=>go('create'),'dm-ws-primary'));
    else intro.append(el('p','dm-ma-muted','Yeni planlar için Öğretmen Premium Pro gerekli.'));
    if(!state.schedules.length)body.append(panel('Henüz plan yok','Yeni plan oluştur ile çalışma günlerini ve materyalini seç.'));
    for(const s of state.schedules){
     const item=panel(s.title,labels[s.kind]+' · '+(s.annual?'Yıllık plan · ':'')+s.count+' şablon');
     item.append(el('p','dm-ma-muted',s.enabled?'Sonraki planlanan tarih: '+fmt(s.nextAt):'Duraklatıldı'));
     const actions=el('div','dm-ma-actions');
     actions.append(button(renderJob?'Şimdi PDF oluştur':'Şimdi sıraya al',()=>void action('run',{id:s.id}),'dm-ws-primary'),button(s.enabled?'Duraklat':'Devam et',()=>void action(s.enabled?'pause':'resume',{id:s.id})),button('Sil',()=>{if(confirm('Program ve bu programa ait hazırlanmış dosyalar kaldırılsın mı?'))void action('remove',{id:s.id})},'dm-ma-danger'));if(!state.premium)for(const b of actions.children)b.disabled=true;
     item.append(actions);body.append(item);
    }
   }else if(view==='create'&&state.premium){
    const config=panel('Yeni materyal planı','Önce hangi materyali hazırlayacağını seç.');body.append(config);
    config.append(field('Materyal türü',select(Object.entries(labels),kind,v=>{kind=v;theme='';slots=[];selection=[];annual='';grade='';render()})));
    if(kind==='theme-pack'&&themes.length){
     config.append(field('Sınıf',select([['','Sınıf seç / arşiv kullan'],...[...new Set(themes.map(t=>t.grade))].sort((a,b)=>a-b).map(g=>[g,g+'. sınıf'])],grade,v=>{grade=v;theme='';selection=[];slots=[];render()})));
     if(grade)config.append(field('Ünite',select([['','Ünite seç'],...themes.filter(t=>String(t.grade)===String(grade)).map(t=>[t.grade+'-'+t.unit,t.unit+'. '+t.title])],theme,v=>{theme=v;slots=[];selection=[];if(v&&!name.trim())name=themes.find(t=>t.grade+'-'+t.unit===v)?.title+' · Haftalık plan';render()})));
    }
    if(!grade||kind!=='theme-pack'){
     const options=templates.filter(t=>t.kind===kind);
     config.append(el('h3','','Arşivden materyal seç'),el('p','dm-ma-muted','Seçtiğin çalışmalar sırayla kullanılır; en fazla 12 çalışma seçebilirsin.'));
     const choices=el('div','dm-ma-options');
     for(const t of options){
      const c=input('checkbox','',()=>{});c.checked=selection.includes(t.id);c.onchange=()=>{if(c.checked){if(selection.length>=12){c.checked=false;return}selection.push(t.id)}else selection=selection.filter(id=>id!==t.id);slots=[];render()};
      const label=el('label','dm-ma-check');label.append(c,el('span','',(c.checked?selection.indexOf(t.id)+1+'. ':'')+t.title));choices.append(label);
     }
     if(!options.length){choices.append(el('p','dm-ma-muted','Bu türde arşivlenmiş çalışma yok.'));if(openGenerator)choices.append(button('Önce bir materyal hazırla',()=>void generate(kind)))}
     config.append(choices);
    }
    config.append(field('Plan adı',input('text',name,v=>name=v)));
    const timing=panel('Ne zaman hazırlansın?',renderJob?'Türkiye saati kullanılır. Arka plan kontrolü yaklaşık 15 dakikada bir yapılır; hazır PDF Materyallerim ekranına gelir.':'Türkiye saati kullanılır.');
    timing.append(field('Başlangıç günü',input('date',date,v=>date=v)),field('Saat',input('time',time,v=>time=v)),field('Tekrar sıklığı',select(annual?[[7,'Yıllık plan · haftalık']]:[[1,'Seçtiğim günlerde'],[7,'Her hafta'],[14,'İki haftada bir'],[28,'Dört haftada bir']],cadence,v=>{cadence=+v;render()})));
    if(cadence===1){const weekday=el('div','dm-ma-days');'Pzt Sal Çar Per Cum Cmt Paz'.split(' ').forEach((d,i)=>toggle(weekday,d,days.includes(i+1),v=>{days=days.filter(n=>n!==i+1);if(v)days.push(i+1)}));timing.append(weekday)}
    body.append(timing);
    const advanced=el('details','dm-ma-panel dm-ma-advanced');advanced.open=advancedOpen;advanced.ontoggle=()=>advancedOpen=advanced.open;advanced.append(el('summary','','Gelişmiş ayarlar'));
    toggle(advanced,'PDF’lere materyal kimliğimi ekle',identity,v=>identity=v);
    advanced.append(field('Tatil günleri (YYYY-AA-GG, virgülle ayır)',input('text',holidays,v=>holidays=v)));
    if(state.annual?.length){
     advanced.append(field('Yıllık plan',select([['','Seçili materyalleri sırayla tekrarla'],...state.annual.map(a=>[a.code,a.code])],annual,v=>{annual=v;slots=[];if(v)cadence=7;render()})));
     const chosen=state.annual.find(a=>a.code===annual);
     if(chosen){
      const items=theme?[[1,name||'Tema föyü']]:selection.map((id,i)=>[i+1,templates.find(t=>t.id===id)?.title||'Şablon '+(i+1)]);
      advanced.append(el('p','dm-ma-muted','Her hafta için bir çalışma seç. Boş haftalar atlanır; yeni konu otomatik hazırlanmaz.'));
      const weeks=el('div','dm-ma-weeks');for(const w of chosen.weeks){const i=+w.hafta-1;weeks.append(field(w.hafta+'. hafta · '+w.aciklama,select([[0,'Atla'],...items],slots[i]||0,v=>slots[i]=+v)))}advanced.append(weeks);
     }
    }
    if(!renderJob){toggle(advanced,'PDF hazır olduğunda e-posta ile haber ver',mail,v=>mail=v);toggle(advanced,'Cihaz bildirimi gönder',push,v=>push=v);}
    body.append(advanced);
    footer.append(button('Planı kaydet',()=>{if(!name.trim()||(!theme&&!selection.length)||!date||!time||(cadence===1&&!days.length)||(annual&&!slots.some(Boolean))){notice='Plan adı, materyal, tarih ve gerekli gün/hafta seçimlerini tamamla.';render();root.querySelector('.dm-ws-content').scrollTop=0;return}const dt=new Date(date+'T'+time+':00+03:00');if(!Number.isFinite(+dt)){notice='Geçerli tarih ve saat seç.';render();return}void action('create',{title:name.trim(),ids:selection,annual,slots:state.annual?.find(a=>a.code===annual)?.weeks.map(w=>slots[w.hafta-1]||0),identity,mail,push,days:cadence===1?days:[1,2,3,4,5,6,7],holidays:holidays.split(',').map(x=>x.trim()).filter(Boolean),...(theme?{theme:{grade:+theme.split('-')[0],unit:+theme.split('-')[1]}}:{}),cadence,startAt:dt.toISOString()})},'dm-ws-primary'));
   }else if(view==='files'){
    const intro=panel('Hazırlanan materyaller','Programlardan üretilen PDF’leri burada bulabilir ve indirebilirsin.');intro.append(button('Güncelle',refresh));body.append(intro);
    for(const j of state.jobs){
     const item=panel(j.title,fmt(j.due_at)+' · '+(statuses[j.state]||j.state)+(j.state==='ready'&&!j.seen_at?' · Yeni':''));
     if(j.error&&j.state!=='ready')item.append(el('small','dm-ma-muted',j.error));
     if(j.state==='ready')item.append(button('PDF indir',()=>void download(j.id),'dm-ws-primary'));
     if(j.state==='queued'&&state.premium&&renderJob)item.append(button('PDF üret',()=>void produce(j.id),'dm-ws-primary'));
     if(j.state==='failed'&&state.premium)item.append(button('Yeniden dene',()=>void action('retry',{id:j.id})));
     body.append(item);
    }
    if(!state.jobs.length)body.append(panel('Henüz PDF yok','Haftalık planından PDF oluşturabilir veya Hemen materyal hazırla bölümünü kullanabilirsin.'));
    const library=panel('Çalışma arşivi','Önceden oluşturulan çalışmalarını aç ve yeniden düzenle.');if(openArchive)library.append(button('Çalışma arşivini aç',()=>{dispose();openArchive()}));body.append(library);
   }
   finish();
  }
  function go(next){if(busy)return;view=next;notice='';render()}
  async function generate(type){if(busy||!valid()||!openGenerator)return;busy=true;notice='Materyal üreticisi açılıyor…';render();try{await openGenerator(type);dispose()}catch(e){fail(e);busy=false;render()}}
  function fail(e){notice=errors[e.message]||e.message||'İşlem tamamlanamadı.'}
  async function action(op,payload){
   if(busy||!valid())return;busy=true;notice='İşleniyor…';render();
   try{
    const before=new Set(state?.jobs?.map(j=>j.id)||[]);
    state=await request(op,payload);
    notice=op==='create'?'Program kaydedildi.':op==='run'||op==='retry'?'İş üretim kuyruğuna alındı. PDF hazır olduğunda burada görünecek.':'Güncellendi.';
    if(op==='create'){selection=[];name='';theme='';grade='';slots=[];annual='';view='plans'}
    const job=op==='run'?state.jobs?.find(j=>j.state==='queued'&&!before.has(j.id)):op==='retry'?state.jobs?.find(j=>j.id===payload.id&&j.state==='queued'):null;
    if(renderJob&&job&&valid()){view='files';notice='PDF hazırlanıyor. Bu işlem birkaç dakika sürebilir.';render();await renderJob(job.id);state=await request('list');notice='PDF hazır. Hazırlanan materyallerden indirebilirsiniz.';}
   }catch(e){fail(e);try{state=await request('list')}catch{}}finally{busy=false;render()}
  }
  async function produce(id){
   if(busy||!valid()||!renderJob)return;busy=true;notice='PDF hazırlanıyor…';render();
   try{await renderJob(id);state=await request('list');notice='PDF hazır.';}catch(e){fail(e);try{state=await request('list')}catch{}}finally{busy=false;render()}
  }
  async function refresh(){
   if(busy||!valid())return;busy=true;
   try{const [s,t]=await Promise.allSettled([request('list'),archive()]);if(s.status==='rejected')throw s.reason;state=s.value;if(t.status==='fulfilled'){templates=t.value.items||[];notice=''}else{notice='Programlar alındı; çalışma arşivi okunamadı. Arşivi yenileyerek yeniden deneyin.'}}catch(e){fail(e)}finally{busy=false;render()}
  }
  async function download(id){
   if(busy||!valid())return;busy=true;notice='PDF alınıyor…';render();
   try{const r=await request('download',{id});for(const f of r.files){if(!valid())return;const b=Uint8Array.from(atob(f.data),c=>c.charCodeAt(0));await window.DMTeacherWorksheet.exportBlob(new Blob([b],{type:'application/pdf'}),f.name,valid)}notice='PDF indirildi.';state=await request('list')}catch(e){fail(e)}finally{busy=false;render()}
  }
  function dispose(){disposed=true;clearInterval(poll)}
  date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date(Date.now()+86400000));
  fetch('theme-pack/catalog-v1.json').then(r=>r.json()).then(c=>{themes=c.themes.filter(t=>t.grade>=2&&t.grade<=8);if(view==='create'&&kind==='theme-pack')render()}).catch(()=>{});
  busy=true;render();busy=false;void refresh();poll=setInterval(()=>{if(valid()&&!busy&&!root.contains(document.activeElement))void refresh()},60000);return dispose;
 }
 window.DMMaterialAutomation={mount};
})();

