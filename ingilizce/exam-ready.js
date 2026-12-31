/* Ready written library. The session-bound RPC returns only published files. */
(function(global){
 const programOf=item=>{const title=String(item.title||'');return title.includes('BEP')?'bep':title.includes('ÇYD')?'cyd':title.includes('Seçmeli')?'elective':'standard';};
 const scenarioOf=item=>String(item.scenario||'').match(/^Senaryo\s+(\d+)$/i)?.[1]||'';
 const programLabels={standard:'Standart',bep:'BEP',elective:'Seçmeli',cyd:'ÇYD'};
 const formats={student_pdf:['Yazılı PDF','application/pdf'],key_pdf:['Cevap anahtarı PDF','application/pdf'],student_docx:['Yazılı Word','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],key_docx:['Cevap anahtarı Word','application/vnd.openxmlformats-officedocument.wordprocessingml.document']};
 function mount(root,{authorized,request}){
  let disposed=false,epoch=0,items=[],cache=new Map(),loaded=false;
  const active=()=>!disposed&&authorized();
  root.innerHTML='<section class="ready-panel"><div class="ready-intro"><div><h2>Yazılını seç, hemen kullan</h2><p>DijiMedu İngilizce yazılı arşivi</p></div><span class="ready-mark" aria-hidden="true">▤</span></div><div class="ready-filters"><label>Sınıf<select data-grade></select></label><label>Program<select data-program><option value="">Tüm programlar</option><option value="standard">Standart</option><option value="bep">BEP</option><option value="elective">Seçmeli İngilizce</option><option value="cyd">ÇYD</option></select></label><label>Dönem<select data-term><option value="">Tüm dönemler</option><option value="1">1. Dönem</option><option value="2">2. Dönem</option></select></label><label>Yazılı<select data-exam><option value="">Tüm yazılılar</option><option value="1">1. Yazılı</option><option value="2">2. Yazılı</option></select></label><label>Senaryo<select data-scenario><option value="">Tüm senaryolar</option><option value="1">Senaryo 1</option><option value="2">Senaryo 2</option><option value="3">Senaryo 3</option><option value="4">Senaryo 4</option><option value="5">Senaryo 5</option><option value="none">Senaryosuz setler</option></select></label></div></section><div class="ready-results-head"><strong data-count></strong><button type="button" data-reload>Yenile</button></div><p class="ready-status" role="status" aria-live="polite"></p><div class="ready-grid"></div>';
  const $=s=>root.querySelector(s),grade=$('[data-grade]'),program=$('[data-program]'),term=$('[data-term]'),exam=$('[data-exam]'),scenario=$('[data-scenario]'),reload=$('[data-reload]'),grid=$('.ready-grid'),status=$('.ready-status'),count=$('[data-count]');
  grade.add(new Option('Tüm sınıflar',''));
  for(let i=2;i<=12;i++)grade.add(new Option(i+'. Sınıf',String(i)));
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const deliver=async(rec,button,label,ticket)=>{
   const valid=()=>active()&&ticket===epoch;
   const message=await global.DMTeacherFiles.save(rec.blob,rec.name,{valid});
   if(valid())status.textContent=message;
  };
  async function getFile(item,kind,button){
   if(!active())return;
   const key=item.id+':'+kind,[label,mime]=formats[kind];

   const ticket=epoch;
   button.disabled=true;button.textContent='Hazırlanıyor…';status.textContent='';
   try{
    if(cache.has(key))return await deliver(cache.get(key),button,label,ticket);
    const data=await request('file',{id:item.id,kind});if(!active()||ticket!==epoch)return;
    if(!data?.ok||typeof data.content!=='string'||data.content.length>12000000||typeof data.filename!=='string')throw Error('invalid');
    const bytes=Uint8Array.from(atob(data.content),c=>c.charCodeAt(0));
    const record={name:data.filename,blob:new Blob([bytes],{type:mime})};cache.set(key,record);
    await deliver(record,button,label,ticket);
   }catch(e){if(active()&&ticket===epoch)status.textContent=e.message==='invalid'?'Dosya alınamadı.':e.message;}
   finally{if(active()&&ticket===epoch){button.disabled=false;button.textContent=label+' indir';}}
  }
  function render(){
   if(!active())return;
   const filtered=items.filter(i=>(!grade.value||+grade.value===+i.grade)&&(!program.value||program.value===programOf(i))&&(!term.value||+term.value===+i.term)&&(!exam.value||+exam.value===+i.exam)&&(!scenario.value||(scenario.value==='none'?!scenarioOf(i):scenario.value===scenarioOf(i))));
   filtered.sort((a,b)=>+a.grade-+b.grade||+a.term-+b.term||+a.exam-+b.exam||(+scenarioOf(a)||Infinity)-(+scenarioOf(b)||Infinity));
   count.textContent=filtered.length+' yazılı';grid.replaceChildren();
   if(!filtered.length){const empty=el('div','','ready-empty');empty.append(el('span','▤','ready-empty-icon'),el('h3',items.length?'Bu seçimde yazılı bulunamadı':'Henüz hazır yazılı eklenmedi'),el('p',items.length?'Başka bir sınıf, program, dönem, yazılı veya senaryo seç.':'Yeni yazılılar yayımlandıkça burada görünecek.'));grid.append(empty);return;}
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
  for(const filter of [grade,program,term,exam,scenario])filter.onchange=()=>{if(loaded&&!reload.disabled){status.textContent='';render();}};
  reload.onclick=load;void load();
  return {clear(){disposed=true;epoch++;cache.clear();items=[];root.replaceChildren();}};
 }
 global.DMReadyExams={mount};
})(globalThis);
