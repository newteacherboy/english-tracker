/* Ready written library. The session-bound RPC returns only published files. */
(function(global){
 const programOf=item=>{const title=String(item.title||'');return title.includes('BEP')?'bep':title.includes('ÇYD')?'cyd':title.includes('Seçmeli')?'elective':'standard';};
 const programLabels={standard:'Standart',bep:'BEP',elective:'Seçmeli',cyd:'ÇYD'};
 const formats={student_pdf:['Yazılı PDF','application/pdf'],key_pdf:['Cevap anahtarı PDF','application/pdf'],student_docx:['Yazılı Word','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],key_docx:['Cevap anahtarı Word','application/vnd.openxmlformats-officedocument.wordprocessingml.document']};
 function mount(root,{authorized,request}){
  let disposed=false,epoch=0,items=[],cache=new Map(),loaded=false;
  const active=()=>!disposed&&authorized();
  root.innerHTML='<section class="ready-panel"><div class="ready-intro"><div><h2>Yazılını seç, hemen kullan</h2><p>DijiMedu İngilizce yazılı arşivi</p></div><span class="ready-mark" aria-hidden="true">▤</span></div><div class="ready-filters"><label>Sınıf<select data-grade></select></label><label>Program<select data-program><option value="">Tüm programlar</option><option value="standard">Standart</option><option value="bep">BEP</option><option value="elective">Seçmeli İngilizce</option><option value="cyd">ÇYD</option></select></label><label>Dönem<select data-term><option value="">Tüm dönemler</option><option value="1">1. Dönem</option><option value="2">2. Dönem</option></select></label><label>Yazılı<select data-exam><option value="">Tüm yazılılar</option><option value="1">1. Yazılı</option><option value="2">2. Yazılı</option></select></label></div></section><div class="ready-results-head"><strong data-count></strong><button type="button" data-reload>Yenile</button></div><p class="ready-status" role="status" aria-live="polite"></p><div class="ready-grid"></div>';
  const $=s=>root.querySelector(s),grade=$('[data-grade]'),program=$('[data-program]'),term=$('[data-term]'),exam=$('[data-exam]'),reload=$('[data-reload]'),grid=$('.ready-grid'),status=$('.ready-status'),count=$('[data-count]');
  grade.add(new Option('Tüm sınıflar',''));
  for(let i=2;i<=12;i++)grade.add(new Option(i+'. Sınıf',String(i)));
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const parentHost=()=>{try{return parent.document?parent:window;}catch{return window;}};
  const deliver=(rec,button,label)=>{
   if(!active())return;
   const host=parentHost(),nav=host.navigator;
   let shareFile=null;try{if(/iPhone|iPad|iPod|Android/i.test(nav.userAgent)||nav.platform==='MacIntel'&&nav.maxTouchPoints>1){const file=new host.File([rec.blob],rec.name,{type:rec.blob.type});if(nav.canShare?.({files:[file]})&&typeof nav.share==='function')shareFile=file;}}catch{}
   if(shareFile){try{Promise.resolve(nav.share({files:[shareFile],title:rec.name})).catch(e=>{if(active()&&e.name!=='AbortError')status.textContent='Paylaşım yapılamadı. Tekrar deneyin.';});}catch{status.textContent='Paylaşım açılamadı. Tekrar deneyin.';}return;}
   const url=host.URL.createObjectURL(rec.blob),a=host.document.createElement('a');a.href=url;a.download=rec.name;host.document.body.append(a);a.click();a.remove();host.setTimeout(()=>host.URL.revokeObjectURL(url),60000);button.textContent=label+' indir';status.textContent='İndirme başlatıldı.';
  };
  async function getFile(item,kind,button){
   if(!active())return;
   const key=item.id+':'+kind,[label,mime]=formats[kind];
   if(cache.has(key)){deliver(cache.get(key),button,label);return;}
   const ticket=epoch;
   button.disabled=true;button.textContent='Hazırlanıyor…';status.textContent='';
   try{
    const data=await request('file',{id:item.id,kind});if(!active()||ticket!==epoch)return;
    if(!data?.ok||typeof data.content!=='string'||data.content.length>12000000||typeof data.filename!=='string')throw Error('invalid');
    const bytes=Uint8Array.from(atob(data.content),c=>c.charCodeAt(0));
    const record={name:data.filename,blob:new Blob([bytes],{type:mime})};cache.set(key,record);
    const nav=parentHost().navigator;
    if(!(/iPhone|iPad|iPod|Android/i.test(nav.userAgent)||nav.platform==='MacIntel'&&nav.maxTouchPoints>1)){deliver(record,button,label);return;}
    button.textContent=label+' · Kaydet';
    // A second deliberate click preserves mobile share-sheet activation after an asynchronous RPC.
    status.textContent='Dosya hazır. Kaydetmek veya paylaşmak için tekrar dokun.';
   }catch{if(active()&&ticket===epoch){button.textContent=label+' indir';status.textContent='Dosya alınamadı. Lütfen tekrar deneyin.';}}
   finally{if(active()&&ticket===epoch)button.disabled=false;}
  }
  function render(){
   if(!active())return;
   const filtered=items.filter(i=>(!grade.value||+grade.value===+i.grade)&&(!program.value||program.value===programOf(i))&&(!term.value||+term.value===+i.term)&&(!exam.value||+exam.value===+i.exam));
   count.textContent=filtered.length+' yazılı';grid.replaceChildren();
   if(!filtered.length){const empty=el('div','','ready-empty');empty.append(el('span','▤','ready-empty-icon'),el('h3',items.length?'Bu seçimde yazılı bulunamadı':'Henüz hazır yazılı eklenmedi'),el('p',items.length?'Başka bir sınıf, dönem veya yazılı seç.':'Yeni yazılılar yayımlandıkça burada görünecek.'));grid.append(empty);return;}
   for(const item of filtered){
    const card=el('article','','ready-item');const meta=el('div','','ready-item-meta');meta.append(el('span',item.grade+'. Sınıf'),el('span',programLabels[programOf(item)]),el('span',item.term+'. Dönem · '+item.exam+'. Yazılı'));
    card.append(meta,el('h3',item.title),el('p',[item.year,item.scenario].filter(Boolean).join(' · '),'ready-muted'));if(item.description)card.append(el('p',item.description));
    const actions=el('div','','ready-actions');for(const [kind,[label]] of Object.entries(formats)){if(!item.files?.includes(kind))continue;const b=el('button',label+(cache.has(item.id+':'+kind)?' · Kaydet':' indir'));b.type='button';if(kind==='student_pdf')b.className='primary';b.onclick=()=>getFile(item,kind,b);actions.append(b);}
    card.append(actions);grid.append(card);
   }
  }
  async function load(){
   if(!active())return;
   const ticket=++epoch;loaded=false;cache.clear();reload.disabled=true;grid.replaceChildren();count.textContent='';status.textContent='Hazır yazılılar yükleniyor…';
   try{const data=await request('list',{});if(!active()||ticket!==epoch)return;if(!data?.ok||!Array.isArray(data.items))throw Error('invalid');items=data.items;loaded=true;status.textContent='';render();}
   catch{if(active()&&ticket===epoch){items=[];status.textContent='Yazılı arşivi açılamadı. Yenile ile tekrar deneyin.';}}
   finally{if(active()&&ticket===epoch)reload.disabled=false;}
  }
  for(const filter of [grade,program,term,exam])filter.onchange=()=>{if(loaded&&!reload.disabled){status.textContent='';render();}};
  reload.onclick=load;void load();
  return {clear(){disposed=true;epoch++;cache.clear();items=[];root.replaceChildren();}};
 }
 global.DMReadyExams={mount};
})(globalThis);
