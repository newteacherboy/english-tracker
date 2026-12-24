/* Teacher-only automation. No credentials/snapshots stored in browser storage. */
(()=>{
 'use strict';
 const labels={'worksheet':'Çalışma Kâğıdı','lesson-book':'Ders Anlatım Föyü','theme-pack':'Görselli Tema Föyü'};
 const statuses={queued:'Sırada',running:'Hazırlanıyor',ready:'Hazır',failed:'Hata',cancelled:'Durduruldu'};
 const errors={premium:'Öğretmen Premium Pro üyeliği gerekli.',limit:'En fazla 20 program eklenebilir.',invalid_template:'Arşivden geçerli ve aynı türde çalışmalar seçin.',invalid:'Ayarları kontrol edin.',busy:'Bu program zaten işleniyor.',cooldown:'Yeni işlem için 15 dakika bekleyin.',not_ready:'Dosya henüz hazır değil.'};
 function mount(root,{request,archive,onBack,isOwner,renderJob}){
  let disposed=false,busy=false,state=null,templates=[],kind='worksheet',selection=[],name='',date='',time='07:00',cadence=7,notice='',poll;
  let annual='',slots=[];
  let days=[1,2,3,4,5,6,7],holidays='',identity=false,mail=false,push=false,themes=[],theme='';
  const valid=()=>!disposed&&isOwner();
  const el=(tag,cls,content)=>{const n=document.createElement(tag);n.className=cls||'';if(content!=null)n.textContent=content;return n};
  const button=(label,fn,cls='')=>{const b=el('button',cls,label);b.type='button';b.disabled=busy;b.onclick=fn;return b};
  const fmt=t=>new Date(t).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
  function field(label,input){const n=el('label','dm-ws-field');n.append(el('span','',label),input);return n}
  function input(type,value,change){const n=el('input');n.type=type;n.value=value;n.oninput=()=>change(n.value);n.disabled=busy;return n}
  function select(values,current,change){const n=el('select');for(const [val,label] of values)n.add(new Option(label,val));n.value=current;n.onchange=()=>change(n.value);n.disabled=busy;return n}
  function render(){
   if(!valid())return;
   const section=el('section','dm-worksheet');const header=el('header','dm-ws-head');
   header.append(button('‹',()=>{dispose();onBack()},'dm-ws-back'),el('h1','','Otomatik Materyaller'));
   const body=el('div','dm-ws-content');body.append(el('p','dm-ws-status',notice||(renderJob?'Pilot sürüm: Şimdi PDF oluştur ile cihazınızda üretim yapabilirsiniz. Arka plan zamanlaması henüz etkin değil. Saatler Türkiye saatidir.':'Planlanan PDF çalışmalarının kuyruk ve teslim durumunu burada takip edebilirsiniz. Saatler Türkiye saatidir.')));
   if(!state){body.append(button('Yenile',refresh));section.append(header,body);root.replaceChildren(section);return}
   if(state.premium){
    const config=el('section','dm-page-panel');config.append(el('h2','','Yeni program'),field('Program adı',input('text',name,v=>name=v)),field('PDF türü',select(Object.entries(labels),kind,v=>{kind=v;theme='';slots=[];selection=[];render()})));
    config.append(el('p','','Mevcut üreticiden hazırladığınız çalışmaları sırayla seçin. Her çalışmanın sınıfı, temaları ve içerik ayarları korunur.'));
    if(kind==='theme-pack'&&themes.length)config.append(field('Doğrudan sınıf ve tema',select([['','Arşivden seç'],...themes.map(t=>[t.grade+'-'+t.unit,t.grade+'. sınıf · '+t.unit+'. '+t.title])],theme,v=>{theme=v;slots=[];selection=[];render()})));
    const choices=el('div','dm-ws-unit-list');for(const t of templates.filter(t=>t.kind===kind)){
     const c=input('checkbox','',()=>{});c.checked=selection.includes(t.id);c.onchange=()=>{if(c.checked){if(selection.length>=12){c.checked=false;return}selection.push(t.id)}else selection=selection.filter(id=>id!==t.id);slots=[];render()};
     const label=el('label','');label.append(c,document.createTextNode((c.checked?selection.indexOf(t.id)+1+'. ':'')+t.title));choices.append(label);
    }
    if(!choices.children.length)choices.append(el('p','','Bu türde arşivlenmiş çalışma yok. İçerik Oluştur ekranında bir çalışma hazırlayın.'));
    if(!theme)config.append(choices);
    if(state.annual?.length){
     config.append(field('Yıllık plan',select([['','Sırayla tekrarla'],...state.annual.map(a=>[a.code,a.code])],annual,v=>{annual=v;slots=[];if(v)cadence=7;render()})));
     const chosen=state.annual.find(a=>a.code===annual);
     if(chosen){
      const items=theme?[[1,name||'Tema föyü']]:selection.map((id,i)=>[i+1,templates.find(t=>t.id===id)?.title||'Şablon '+(i+1)]);
      config.append(el('p','','Başlangıç tarihi ilk haftanın üretim günüdür. Her hafta için bir çalışma seçin. Boş haftalar atlanır.'));
      const weeks=el('div','');weeks.style='max-height:320px;overflow:auto';
      for(const w of chosen.weeks){
       const i=+w.hafta-1;
       weeks.append(field(w.hafta+'. hafta · '+w.aciklama,select([[0,'Atla'],...items],slots[i]||0,v=>slots[i]=+v)));
      }
      config.append(weeks);
     }
    }
    function toggle(title,value,fn){const c=input('checkbox','',()=>{});c.checked=value;c.onchange=()=>fn(c.checked);config.append(field(title,c))}
    toggle('Otomatik PDF’lere materyal kimliğimi ekle',identity,v=>identity=v);
    if(!renderJob){toggle('PDF hazır olduğunda e-posta ile haber ver',mail,v=>mail=v);toggle('Cihaz bildirimi gönder',push,v=>push=v);}else config.append(el('small','','E-posta ve cihaz bildirimi arka plan işçisi etkinleştirildikten sonra kullanılabilir.'));
    config.append(field('Tatil günleri (YYYY-AA-GG, virgülle ayır)',input('text',holidays,v=>holidays=v)));
    if(cadence===1)'Pzt Sal Çar Per Cum Cmt Paz'.split(' ').forEach((d,i)=>toggle(d,days.includes(i+1),v=>{days=days.filter(n=>n!==i+1);if(v)days.push(i+1)}));
    config.append(field('Başlangıç tarihi',input('date',date,v=>date=v)),field('Saat',input('time',time,v=>time=v)),field('Sıklık',select(annual?[[7,'Yıllık plan · haftalık']]:[[1,'Seçili günler'],[7,'Her hafta'],[14,'İki haftada bir'],[28,'Dört haftada bir']],cadence,v=>{cadence=+v;render()})),
     button('Programı oluştur',()=>{if(!name.trim()||(!theme&&!selection.length)||!date||!time){notice='Program adı, çalışma ve tarih seçin.';render();return}const dt=new Date(date+'T'+time+':00+03:00');if(!Number.isFinite(+dt)){notice='Geçerli tarih ve saat seçin.';render();return}void action('create',{title:name.trim(),ids:selection,annual,slots:state.annual?.find(a=>a.code===annual)?.weeks.map(w=>slots[w.hafta-1]||0),identity,mail,push,days:cadence===1?days:[1,2,3,4,5,6,7],holidays:holidays.split(',').map(x=>x.trim()).filter(Boolean),...(theme?{theme:{grade:+theme.split('-')[0],unit:+theme.split('-')[1]}}:{}),cadence,startAt:dt.toISOString()})},'dm-ws-primary'));
    body.append(config);
   }else body.append(el('p','','Yeni otomasyonlar için Öğretmen Premium Pro gerekli. Daha önce hazırlanan çalışmalarınızı indirebilirsiniz.'));
   const list=el('section','dm-page-panel');list.append(el('h2','','Programlarım'));
   for(const s of state.schedules){
    const card=el('article','dm-work-list');card.append(el('strong','',s.title),el('p','',labels[s.kind]+' · '+(s.annual?s.annual+' · ':'')+s.count+' şablon · '+(s.enabled?fmt(s.nextAt):'Duraklatıldı')));
    card.append(button(s.enabled?'Duraklat':'Devam et',()=>void action(s.enabled?'pause':'resume',{id:s.id})),button(renderJob?'Şimdi PDF oluştur':'Şimdi sıraya al',()=>void action('run',{id:s.id})),button('Sil',()=>{if(confirm('Program ve bu programa ait hazırlanmış dosyalar kaldırılsın mı?'))void action('remove',{id:s.id})}));list.append(card);
   }
   if(!state.schedules.length)list.append(el('p','','Henüz otomatik program yok.'));
   const jobs=el('section','dm-page-panel');jobs.append(el('h2','','Hazırlanan materyaller'),button('Güncelle',refresh));
   for(const j of state.jobs){
    const item=el('article','dm-work-list');item.append(el('strong','',j.title),el('p','',fmt(j.due_at)+' · '+statuses[j.state]+(j.state==='ready'&&!j.seen_at?' · Yeni':'')));
    if(j.error&&j.state!=='ready')item.append(el('small','',j.error));
    if(j.state==='ready')item.append(button('PDF indir',()=>void download(j.id),'dm-ws-primary'));
    if(j.state==='queued'&&state.premium&&renderJob)item.append(button('PDF üret',()=>void produce(j.id)));
    if(j.state==='failed'&&state.premium)item.append(button('Yeniden dene',()=>void action('retry',{id:j.id})));
    jobs.append(item);
   }
   if(!state.jobs.length)jobs.append(el('p','','Hazırlanan çalışma yok.'));body.append(list,jobs);
   section.append(header,body);const old=root.querySelector('.dm-ws-content')?.scrollTop||0;root.replaceChildren(section);body.scrollTop=old;
  }
  function fail(e){notice=errors[e.message]||e.message||'İşlem tamamlanamadı.'}
  async function action(op,payload){
   if(busy||!valid())return;busy=true;notice='İşleniyor…';render();
   try{
    const before=new Set(state?.jobs?.map(j=>j.id)||[]);
    state=await request(op,payload);
    notice=op==='create'?'Program kaydedildi.':op==='run'||op==='retry'?'İş üretim kuyruğuna alındı. PDF hazır olduğunda burada görünecek.':'Güncellendi.';
    if(op==='create'){selection=[];name='';theme='';slots=[];annual=''}
    const job=op==='run'?state.jobs?.find(j=>j.state==='queued'&&!before.has(j.id)):op==='retry'?state.jobs?.find(j=>j.id===payload.id&&j.state==='queued'):null;
    if(renderJob&&job&&valid()){notice='PDF hazırlanıyor. Bu işlem birkaç dakika sürebilir.';render();await renderJob(job.id);state=await request('list');notice='PDF hazır. Hazırlanan materyallerden indirebilirsiniz.';}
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
  fetch('theme-pack/catalog-v1.json').then(r=>r.json()).then(c=>{themes=c.themes.filter(t=>t.grade>=2&&t.grade<=8);if(kind==='theme-pack')render()}).catch(()=>{});
  render();void refresh();poll=setInterval(()=>{if(valid()&&!busy&&!root.contains(document.activeElement))void refresh()},60000);return dispose;
 }
 window.DMMaterialAutomation={mount};
})();
