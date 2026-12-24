/* Worksheet authoring in the teacher content dialog. */
(() => {
 'use strict';
 const quickCounts=[10,15,20];
 const maximum=50;
 const mixedTypes=['enTr','trEn','matchText','picture','matchImage','missing','scramble','sentence','blank'];
 const {types,makeTypedPool,takeTyped,assignmentDeck,levels,levelThemes,levelWords}=window.DMTeacherWorksheetQuestions;
 const pdf=window.DMTeacherWorksheetPDF;

 async function openImage(src,signal){
  const image=new Image();
  image.crossOrigin='anonymous';
  const stop=()=>image.removeAttribute('src');
  signal.throwIfAborted();
  signal.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(stop,6500);
  try{
   image.src=src;
   await image.decode();
   signal.throwIfAborted();
   if(!image.naturalWidth||!image.naturalHeight)throw Error('Görsel yüklenemedi.');
   return image;
  }finally{
   clearTimeout(timer);
   signal.removeEventListener('abort',stop);
  }
 }

 function printableImage(image){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,420/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const context=canvas.getContext('2d');
  context.fillStyle='#fff';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
  return {value:canvas.toDataURL('image/jpeg',.83),width:canvas.width,height:canvas.height};
 }

 async function officialPapi(signal,{transparent=false}={}){
  const markup=window.dmPapiSplash?.characterMarkup?.();
  if(!markup)throw Error('Giriş Papi görseli yüklenemedi. İçerik Oluştur’u yeniden aç.');
  // Parse with the SVG namespace, then remove alternative animated facial layers.
  const parsed=new DOMParser().parseFromString(markup.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '),'image/svg+xml');
  const svg=parsed.documentElement;
  if(svg.localName!=='svg')throw Error('Papi görseli hazırlanamadı.');
  svg.setAttribute('viewBox','70 30 260 360');
  svg.setAttribute('width','520');svg.setAttribute('height','720');
  for(const el of svg.querySelectorAll('.p-lid,.p-eyeHappy,.p-eyeClosed,.p-fx,.p-glasses,.p-mouth'))el.remove();
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
  try{
   const image=await openImage(url,signal);
   if(!transparent)return printableImage(image);
   const canvas=document.createElement('canvas');
   canvas.width=260;canvas.height=360;
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
   return {value:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height};
  }finally{URL.revokeObjectURL(url);}
 }

 function addFullScreen(pager,edition,start,onReturn){
  const make=(text,action,label=text)=>{
   const b=document.createElement('button');
   b.type='button';b.textContent=text;b.onclick=action;b.setAttribute('aria-label',label);return b;
  };
  pager.append(make('Tam ekran',()=>{
   const host=pager.closest('#dmWorksheetDialog');
   const dialog=document.createElement('dialog');
   dialog.className='dm-ws-full';
   dialog.setAttribute('aria-label',edition.title);
   dialog.innerHTML='<div><div class="dm-full-body"></div><div class="dm-full-tools"></div></div>';
   const screen=dialog.firstChild,body=screen.firstChild,tools=screen.lastChild;
   let current=start,scale=1;
   const counter=document.createElement('span');
   const prev=make('‹',()=>move(-1),'Önceki sayfa'),next=make('›',()=>move(1),'Sonraki sayfa');
   const zoom=n=>{scale=Math.min(4,Math.max(1,scale+n));body.style.setProperty('--paper-scale',scale);};
   function move(delta){
    current=Math.max(0,Math.min(current+delta,edition.pages.length-1));
    body.replaceChildren(pdf.pageElement(edition.pages[current],edition.title+' · '+(current+1)));
    body.scrollTop=0;body.scrollLeft=0;
    prev.disabled=current===0;next.disabled=current===edition.pages.length-1;
    counter.textContent=(current+1)+' / '+edition.pages.length;
   }
   const exit=()=>dialog.close();
   tools.append(prev,counter,next,make('−',()=>zoom(-.5),'Uzaklaştır'),make('+',()=>zoom(.5),'Yakınlaştır'),make('Kapat ×',exit));
   dialog.onkeydown=e=>{
    e.stopPropagation();
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
   };
   dialog.onclose=()=>{
    host.removeEventListener('close',exit);
    dialog.remove();
    if(host.open&&pager.isConnected)onReturn(current);
   };
   host.addEventListener('close',exit,{once:true});
   host.append(dialog);dialog.showModal();move(0);
   screen.requestFullscreen?.().catch(()=>{});
  }));
 }

 function mount(root,{rows,isOwner,onBack,assignmentApi,classes,archive,saved,materialIdentity}){
  if(!isOwner())return ()=>{};
  const vocab=window.DMTeacherActivityVocabulary;
  const catalog=vocab.catalog(rows);
  let curriculum=null,curriculumRequest=null,levelLoading=false,levelError='';
  const titles=new Map();
  for(const row of rows){
   const name=String(row.unit_name||row.unit_title||'').trim();
   if(name)titles.set(Number(row.sinif)+':'+Number(row.unite),name);
  }
  let grade=catalog[0]?.grade,units=[],count=10,custom=false;
  const book=root.closest('#dmWorksheetDialog')?.dataset;
  const preset=catalog.find(item=>item.grade===Number(book?.bookGrade));
  if(preset?.units.includes(Number(book.bookUnit))){
   grade=preset.grade;
   units=[Number(book.bookUnit)];
  }
  let openingBook=!!units.length;
  if(openingBook)count=20;
  let selectedTypes=units.length?[...mixedTypes]:['enTr','trEn','matchText','picture','matchImage'];
  let view='setup',tab='student',page=0,issue=null,notice='',operation=null,disposed=false;
  let questions=[],pool=[],images=new Map(),layout,createPDF,brandImage;
  const valid=()=>!disposed&&isOwner();
  const isLevel=()=>levels.includes(grade);
  const label=()=>isLevel()?grade+' seviyesi':grade+'. sınıf';
  const unitList=()=>isLevel()?levelThemes(curriculum,grade).map(t=>t.id):catalog.find(item=>item.grade===grade)?.units||[];
  const title=unit=>isLevel()?(levelThemes(curriculum,grade).find(t=>t.id===unit)?.title||'Tema '+unit):(titles.get(grade+':'+unit)||unit+'. Ünite');
  async function loadLevels(){
   if(curriculum||!valid())return;
   levelLoading=true;levelError='';render();
   try{
    curriculumRequest??=fetch('thematic-curriculum.json',{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error('Seviye havuzu yüklenemedi.');return r.json();}).then(data=>{if(!Array.isArray(data.themes)||!Array.isArray(data.chapters))throw Error('Seviye havuzu okunamadı.');return data;}).catch(e=>{curriculumRequest=null;throw e;});
    curriculum=await curriculumRequest;
   }catch(e){levelError=e.message||'Seviye havuzu yüklenemedi.';}
   finally{levelLoading=false;if(valid())render();}
  }
  const refreshLayout=()=>{layout=pdf.compose({grade,selectedUnits:units,unitTitle:title,questions,images,brandImage,materialIdentity},createPDF);};
  const cancelled=()=>{operation?.abort();operation=null;};
  const close=()=>{disposed=true;cancelled();root.replaceChildren();};
  const back=()=>{close();onBack();};
  const reset=()=>{cancelled();issue=null;notice='';layout=null;questions=[];pool=[];images=new Map();};
  const node=(tag,className,text)=>{
   const el=document.createElement(tag);
   if(className)el.className=className;
   if(text!=null)el.textContent=text;
   return el;
  };
  const button=(label,action,style='')=>{
   const el=node('button',style,label);
   el.type='button';
   el.onclick=()=>{if(valid())action();};
   return el;
  };
  function sheet(title,build){
   const dialog=node('dialog','dm-ws-sheet');
   dialog.setAttribute('aria-label',title);
   const heading=node('header');
   const close=button('Kapat',()=>dialog.close());
   heading.append(node('h2','',title),close);
   dialog.append(heading);
   build(dialog);
   dialog.addEventListener('close',()=>dialog.remove(),{once:true});
   root.append(dialog);
   dialog.showModal();
   return dialog;
  }
  function chooseUnits(){
   const pending=new Set(units);
   sheet(isLevel()?'Temaları Seç':'Üniteleri Seç',dialog=>{
    const list=node('fieldset','dm-ws-unit-list');
    list.append(node('legend','',label()));
    const apply=button('',()=>{
     units=[...pending].sort((a,b)=>a-b);
     dialog.close();reset();render(true);
    },'dm-ws-primary');
    const update=()=>{
     apply.textContent=pending.size?pending.size+(isLevel()?' Temayı Onayla':' Üniteyi Onayla'):'Seçimi Kaydet';
    };
    for(const unit of unitList()){
     const label=node('label','',!isLevel()&&titles.has(grade+':'+unit)?unit+'. '+title(unit):title(unit));
     const check=node('input');check.type='checkbox';check.checked=pending.has(unit);
     check.onchange=()=>{if(check.checked)pending.add(unit);else pending.delete(unit);update();};
     label.append(check);
     list.append(label);
    }
    update();
    dialog.append(list,apply);
   });
  }
  const historyKey='dm_worksheet_recent_v1';
  function recentSets(){
   try{
    const sets=JSON.parse(sessionStorage.getItem(historyKey));
    if(Array.isArray(sets)&&sets.every(set=>Array.isArray(set)&&set.every(Array.isArray)))return sets;
   }catch{}
   return [];
  }
  async function prepare(available,amount,signal){
   const history=recentSets();
   const variants=window.DMTeacherWorksheetQuestions.freshSets(available,units,amount,selectedTypes,history);
   if(!variants.length)variants.push({set:takeTyped(available,units,amount,selectedTypes),score:0});
   const fonts=await pdf.engine();
   signal.throwIfAborted();
   // Measure equally fresh alternatives before downloading the full artwork.
   const placeholder=new Map(available.filter(q=>q.src).map(q=>[q.src,{width:1,height:1}]));
   let selected,lowest=Infinity;
   for(const {set,score} of variants){
    if(score>variants[0].score)break;
    const proof=pdf.compose({grade,selectedUnits:units,unitTitle:title,questions:set,images:placeholder},fonts);
    if(proof.cost<lowest){lowest=proof.cost;selected=set;}
   }
   const selectedImages=new Map();
   for(let offset=0;offset<selected.length;offset+=8){
    await Promise.all(selected.slice(offset,offset+8).map(async q=>{
     if(q.src){
      const image=await openImage(q.src,signal);
      selectedImages.set(q.src,printableImage(image));
     }
    }));
   }
   const brand=await officialPapi(signal);
   signal.throwIfAborted();
   if(!valid())return;
   brandImage=brand;
   questions=selected;images=selectedImages;pool=available;createPDF=fonts;
   refreshLayout();
   history.push(selected.map(q=>[q.targetId,q.type]));
   try{sessionStorage.setItem(historyKey,JSON.stringify(history.slice(-4)));}catch{}
   const missing=selectedTypes.filter(type=>!selected.some(q=>q.type===type));
   if(missing.length)notice='Bu sette yer almayan seçili türler: '+types.filter(t=>missing.includes(t.id)).map(t=>t.label).join(', ')+'. Soru sayısını veya konuları artırarak tekrar deneyebilirsin.';
   view='preview';tab='student';page=0;issue=null;
  }
  async function saveWork(newWork=false){
   if(!archive||!valid())return;
   try{await archive(label()+' · Çalışma Kâğıdı · '+questions.length+' soru',{grade,units,count,selectedTypes,questions,pool:[...new Map(questions.flatMap(q=>pool.filter(x=>x.unit===q.unit&&x.type===q.type).slice(0,12)).map(q=>[q.type+':'+q.targetId,q])).values()].slice(0,300)},newWork);}
   catch(e){notice=(notice?notice+' ':'')+'Arşive kaydedilemedi: '+e.message;}
  }
  async function restoreWork(snapshot){
   if(!snapshot||!Array.isArray(snapshot.questions)||!snapshot.questions.length)return;
   const request=new AbortController();operation=request;openingBook=true;
   try{
    grade=snapshot.grade;units=snapshot.units;count=snapshot.count;selectedTypes=snapshot.selectedTypes;
    if(isLevel())await loadLevels();
    questions=snapshot.questions;pool=Array.isArray(snapshot.pool)?snapshot.pool:questions;
    createPDF=await pdf.engine();brandImage=await officialPapi(request.signal);images=new Map();
    for(const q of questions)if(q.src&&!images.has(q.src))images.set(q.src,printableImage(await openImage(q.src,request.signal)));
    if(!valid()||request.signal.aborted)return;
    refreshLayout();view='preview';tab='student';page=0;
   }catch(e){notice=e.message||'Arşivdeki çalışma açılamadı.';}finally{operation=null;openingBook=false;if(valid())render(true);}
  }
  async function create(reuse){
   if(operation||!valid()||!units.length||!selectedTypes.length||!Number.isInteger(count)||count<1||count>maximum)return;
   const request=new AbortController();
   operation=request;notice='';issue=null;render();
   try{
    const {signal}=request;
    let available=reuse?.available;
    if(!available){
     const options={rows,grade,units};
     const words=(isLevel()?levelWords(curriculum,grade,units):await vocab.loadWords(options)).filter(q=>q.en.length<=180&&q.tr.length<=180);
     if(types.some(t=>t.visual&&selectedTypes.includes(t.id))){
      const resolver=window.DMWordImagePool;
      if(!resolver?.resolve)throw Error('Görsel havuzu yüklenemedi. Tekrar dene.');
      for(let start=0;start<words.length;start+=12){
       signal.throwIfAborted();
       await Promise.all(words.slice(start,start+12).map(async word=>{
        try{
         const src=await resolver.resolve(word.en,word.tr,256);
         if(!src)return;
         await openImage(src,signal);
         word.src=src;
        }catch{signal.throwIfAborted();}
       }));
      }
     }
     let blanks=[];
     try{if(selectedTypes.includes('blank'))blanks=await window.DMTeacherActivityContent.pool({type:'blank',...(isLevel()?{rows:words.map(w=>({sinif:1,unite:w.unit,ingilizce:w.en,turkce:w.tr})),grade:1,units}:options)});}
     catch(error){if(!openingBook)throw error;}
     signal.throwIfAborted();
     available=makeTypedPool(words,{grade,selectedTypes,blanks});
    }
    if(!valid()||request!==operation)return;
    const possible=takeTyped(available,units,count,selectedTypes).length;
    if(possible<count)issue={available,possible};
    else {await prepare(available,count,signal);if(valid()&&!signal.aborted)await saveWork(true);}
   }catch(error){
    if(!request.signal.aborted&&valid())notice=error.message||'Önizleme hazırlanamadı. Tekrar dene.';
   }finally{
    if(request===operation){
     operation=null;openingBook=false;
     if(valid())render(true);
    }
   }
  }
  async function replace(index,alternative){
   if(operation||!valid())return;
   const request=new AbortController();
   operation=request;notice='';render();
   try{
    const updated=[...questions];
    updated[index]=alternative;
    const nextImages=new Map(images);
    const previous=questions[index];
    if(alternative.src){
     const image=await openImage(alternative.src,request.signal);
     nextImages.set(alternative.src,printableImage(image));
    }
    if(previous.src&&!updated.some(q=>q.src===previous.src))nextImages.delete(previous.src);
    if(!valid()||request.signal.aborted)return;
    const nextLayout=pdf.compose({grade,selectedUnits:units,unitTitle:title,questions:updated,images:nextImages,brandImage,materialIdentity},createPDF);
    questions=updated;images=nextImages;layout=nextLayout;
    notice=(index+1)+'. soru değiştirildi.';await saveWork();
   }catch(error){
    if(!request.signal.aborted&&valid())notice='Soru değiştirilemedi. Mevcut soru korunuyor.';
   }finally{
    if(request===operation){
     operation=null;
     if(valid())render(true);
    }
   }
  }
  let exporting=false;
  async function download(kind,status){
   if(!valid()||!layout||exporting)return;
   exporting=true;
   status.textContent='';
   try{
    const blob=layout.blob(layout[kind]);
    const filename='Diji-Medu-'+grade+(isLevel()?'-Seviye-':'-Sinif-')+(kind==='key'?'Cevap-Anahtari':'Calisma-Kagidi')+'.pdf';
    const capacitor=window.Capacitor;
    if(capacitor?.isNativePlatform?.()){
     if(capacitor.isPluginAvailable?.('DmPdfExport')){
      const data=await new Promise((resolve,reject)=>{
       const reader=new FileReader();
       reader.onload=()=>resolve(reader.result.split(',')[1]);
       reader.onerror=()=>reject(reader.error);
       reader.readAsDataURL(blob);
      });
      if(!valid())return;
      const result=await capacitor.Plugins.DmPdfExport.save({filename,data});
      status.textContent=result.saved?'PDF kaydedildi.':
       result.cancelled?'':'PDF dışa aktarıldı.';
      return;
     }
     const file=new File([blob],filename,{type:'application/pdf'});
     if(navigator.share&&navigator.canShare?.({files:[file]})){
      status.textContent='Açılan menüden PDF’yi dosyalarına kaydedebilirsin.';
      await navigator.share({files:[file]});
      return;
     }
     status.textContent='PDF’yi indirmek için öğretmen panelini cihazının tarayıcısında aç.';
     return;
    }
    const url=URL.createObjectURL(blob);
    const link=node('a');
    link.href=url;link.download=filename;link.hidden=true;
    root.append(link);link.click();
    setTimeout(()=>{link.remove();URL.revokeObjectURL(url);},60000);
    status.textContent='PDF tarayıcının indirmelerine gönderildi.';
   }catch(error){
    status.textContent=error.name==='AbortError'?'':'PDF kaydedilemedi. Tekrar dene.';
   }finally{
    exporting=false;
   }
  }
  function chooseTypes(){
   const pending=new Set(selectedTypes);
   sheet('Soru türlerini seç',dialog=>{
    const body=node('div','dm-lesson-picker-body dm-ws-type-body'),tools=node('div','dm-lesson-picker-tools'),list=node('fieldset','dm-ws-unit-list dm-ws-type-list'),summary=node('p','dm-ws-summary');
    const apply=button('',()=>{selectedTypes=types.filter(t=>pending.has(t.id)).map(t=>t.id);dialog.close();reset();render(true);},'dm-ws-primary');
    const update=()=>{summary.textContent=pending.size+' / '+types.length+' tür seçili';apply.textContent=pending.size+' türü onayla';apply.disabled=!pending.size;};
    const draw=()=>{list.replaceChildren();for(const type of types){
     const label=node('label','dm-ws-type-row'),copy=node('span'),name=node('strong','',type.label),desc=node('small','',type.description),check=node('input');
     copy.append(name,desc);check.type='checkbox';check.checked=pending.has(type.id);check.onchange=()=>{check.checked?pending.add(type.id):pending.delete(type.id);update();};label.append(copy,check);list.append(label);
    }update();};
    tools.append(button('Tümünü seç',()=>{types.forEach(t=>pending.add(t.id));draw();}),button('Temizle',()=>{pending.clear();draw();}));body.append(tools,summary,list);dialog.append(body,apply);draw();
   }).classList.add('dm-lesson-picker');
  }
  function inlineChoices(items,values,change,group){
   const list=node('div','dm-page-options '+group);
   for(const [index,[value,label]] of items.entries()){
    const row=node('label','dm-page-choice');
    const input=node('input');input.type='checkbox';input.checked=values.includes(value);input.disabled=!!operation;
    input.id='dm-ws-'+group+'-'+index;
    input.onchange=()=>{
     change(value,input.checked);reset();render();
     root.querySelector('#'+input.id)?.focus({preventScroll:true});
    };
    row.append(input,node('span','',label));list.append(row);
   }
   return list;
  }
  function setup(content,footer){
   const gradeLabel=node('label','dm-ws-field','Sınıf veya İngilizce seviyesi');
   const select=node('select');
   const school=node('optgroup');school.label='Okul Yolum · Sınıflar';
   for(const {grade} of catalog){const item=node('option','',grade+'. sınıf');item.value=grade;school.append(item);}
   const learning=node('optgroup');learning.label='Öğrenme Yolum · CEFR';
   for(const level of levels){const item=node('option','',level+' seviyesi');item.value=level;learning.append(item);}
   select.append(school,learning);
   if(!grade)grade=levels[0];
   select.value=grade;
   select.onchange=()=>{grade=levels.includes(select.value)?select.value:Number(select.value);units=[];reset();render(true);if(isLevel())void loadLevels();};
   gradeLabel.append(select);
   const unitField=node('div','dm-ws-field');
   const choose=button(units.length?units.length+(isLevel()?' tema seçili':' ünite seçili'):(isLevel()?'Tema seç':'Ünite seç'),chooseUnits,'dm-ws-unit-trigger');
   choose.classList.add('dm-page-mobile-picker');
   choose.setAttribute('aria-haspopup','dialog');
   choose.disabled=!grade||isLevel()&&!curriculum;
   const unitHeading=node('div','dm-page-unit-heading');
   unitHeading.append(node('span','',isLevel()?'Temalar':'Üniteler'));
   unitField.append(unitHeading,choose);
   if(isLevel()&&levelLoading)unitField.append(node('p','dm-ws-status','Temalar yükleniyor…'));
   if(isLevel()&&levelError)unitField.append(node('p','dm-ws-status',levelError),button('Tekrar dene',()=>void loadLevels()));
   if(isLevel()&&!levelLoading&&!levelError&&!curriculum)queueMicrotask(()=>{if(valid()&&isLevel()&&!levelLoading&&!curriculum)void loadLevels();});
   const availableUnits=unitList();
   if(availableUnits.length){
    const all=button(isLevel()?'Tüm temaları seç':'Tümünü seç',()=>{units=availableUnits;reset();render(true);},'dm-page-text-button');
    all.disabled=!!operation||units.length===availableUnits.length;
    unitHeading.append(all);
    unitField.append(inlineChoices(availableUnits.map(unit=>[unit,title(unit)]),units,(unit,checked)=>{
     units=checked?[...units,unit]:units.filter(value=>value!==unit);
    },'unit'));
   }
   const counts=node('fieldset'),options=node('div','dm-ws-choices');
   counts.append(node('legend','','Soru sayısı'),options);
   for(const value of [...quickCounts,'Özel']){
    const pressed=value==='Özel'?custom:!custom&&value===count;
    const choice=button(String(value),()=>{
     custom=value==='Özel';
     if(!custom)count=value;
     reset();render();
     if(custom)root.querySelector('.dm-ws-custom input')?.focus();
    });
    choice.setAttribute('aria-pressed',String(pressed));options.append(choice);
   }
   if(custom){
    const label=node('label','dm-ws-custom','Özel soru sayısı (1–50)');
    const input=node('input');input.type='number';input.inputMode='numeric';
    input.min=1;input.max=maximum;input.step=1;input.value=count||'';
    input.oninput=()=>{
     count=input.valueAsNumber;reset();
     const action=footer.querySelector('[data-generate]');
     if(action)action.disabled=!units.length||!input.validity.valid||!Number.isInteger(count)||count<1;
     const summary=footer.querySelector('.dm-page-summary');
     if(summary)summary.textContent=selectionSummary();
     content.querySelector('.dm-ws-issue')?.remove();
     if(action)action.hidden=false;
    };
    label.append(input);counts.append(label);
   }
   const visuals=node('fieldset'),visualOptions=node('div','dm-ws-choices');
   visuals.append(node('legend','','Soru türü hazır seçimleri'),visualOptions);
   const presets=[['Karma',mixedTypes],['Görselsiz',types.filter(t=>!t.visual).map(t=>t.id)],['Görselli',types.filter(t=>t.visual).map(t=>t.id)]];
   for(const [name,preset] of presets){
    const control=button(name,()=>{selectedTypes=[...preset];reset();render();});
    control.setAttribute('aria-pressed',String(preset.length===selectedTypes.length&&preset.every(t=>selectedTypes.includes(t))));visualOptions.append(control);
   }
   const typeField=node('div','dm-ws-field'),chooseType=button(selectedTypes.length+' soru türü seçili',chooseTypes,'dm-ws-unit-trigger dm-lesson-trigger');
   chooseType.setAttribute('aria-haspopup','dialog');typeField.append(node('span','','Soru çeşitleri'),chooseType);
   typeField.append(inlineChoices(types.map(type=>[type.id,type.label]),selectedTypes,(value,checked)=>{
    selectedTypes=checked?[...selectedTypes,value]:selectedTypes.filter(type=>type!==value);
   },'type'));
   if(operation)for(const control of [select,choose,chooseType,...counts.querySelectorAll('input,button'),...visualOptions.children])control.disabled=true;
   const grid=node('div','dm-page-columns'),source=node('section','dm-page-card'),questions=node('section','dm-page-card');
   source.append(node('h2','',isLevel()?'Seviye ve temalar':'Sınıf ve üniteler'),gradeLabel,unitField);
   questions.append(node('h2','','Soru ayarları'),counts,visuals,typeField,node('p','dm-ws-summary','Her eşleştirme çifti bir soru sayılır.'));
   grid.append(source,questions);content.append(grid);
   if(!catalog.length&&!isLevel())content.append(node('p','dm-ws-status','Kelime havuzu yüklenemedi. İçerik Oluştur’u yeniden aç.'));
   if(issue){
    const {available,possible}=issue;
    const box=node('section','dm-ws-issue'),alternatives=node('div','dm-ws-options');
    box.append(node('h2','',possible?possible+' uygun soru hazırlanabiliyor':'Seçilen türlerde yeterli soru yok'),node('p','','Konu/tema ekle, soru türlerini değiştir veya soru sayısını azalt. Eşleştirmeler en az iki çift gerektirir.'));
    if(possible)alternatives.append(button(possible+' Soruyla Devam Et',()=>{const previous=issue;count=possible;custom=!quickCounts.includes(count);void create(previous);},'dm-ws-primary'));
    alternatives.append(button(isLevel()?'Tema Ekle':'Ünite Ekle',chooseUnits),button('Soru Türlerini Değiştir',chooseTypes));
    box.append(alternatives);
    content.append(box);
   }
   const generate=button(operation?'Hazırlanıyor…':'Önizleme Oluştur',()=>void create(),'dm-ws-primary');
   generate.dataset.generate='';
   generate.hidden=!!issue;
   generate.disabled=!!operation||!units.length||!selectedTypes.length||!Number.isInteger(count)||count<1||count>maximum;
   footer.append(node('p','dm-page-summary',selectionSummary()),generate);
  }
  function selectionSummary(){
   const amount=Number.isInteger(count)&&count>0&&count<=maximum?count+' soru':'1–50 soru seç';
   return [grade&&label(),units.length+(isLevel()?' tema':' ünite'),amount].filter(Boolean).join(' · ');
  }
  function assignWorksheet(){
   const deck=assignmentDeck(questions);
   const dialog=sheet('Ödev Olarak Gönder',d=>{
    const form=node('div','dm-ws-assignment-form');
    const status=node('p','dm-ws-status','Sınıflar yükleniyor…');status.setAttribute('role','status');
    const label=node('label','dm-ws-field','Bağlı sınıf / şube'),select=node('select');label.append(select);
    const dueLabel=node('label','dm-ws-field','Son teslim tarihi (isteğe bağlı)'),due=node('input');due.type='date';dueLabel.append(due);
    const noteLabel=node('label','dm-ws-field','Öğretmen notu'),note=node('input');note.maxLength=300;note.placeholder='İsteğe bağlı';noteLabel.append(note);
    const audience=node('fieldset','dm-ws-audience'),pupils=node('div','dm-ws-pupils'),mode=node('select');
    for(const value of ['Sınıfın tamamı','Öğrenci seç'])mode.append(node('option','',value));
    const who=node('label','dm-ws-field','Kimler çözecek?');who.append(mode);audience.append(who,pupils);
    const ids=()=>Array.from(pupils.querySelectorAll('input:checked'),el=>el.value);
    const refresh=()=>{
     pupils.hidden=mode.selectedIndex!==1;
     const count=pupils.hidden?Number(select.selectedOptions[0]?.dataset.count||0):ids().length;
     send.disabled=!count;send.textContent=count?count+' öğrenciye gönder':'Öğrenci seç';
    };
    audience.disabled=true;mode.onchange=refresh;pupils.onchange=refresh;
    const send=button('Ödevi Gönder',async()=>{
     if(send.disabled||!valid()||!d.open)return;
     const targeted=mode.selectedIndex===1,recipientIds=ids();
     if(targeted&&!recipientIds.length)return;
     audience.disabled=true;d.querySelector('header button').disabled=true;
     send.disabled=true;select.disabled=true;due.disabled=true;note.disabled=true;
     status.textContent='Gönderiliyor…';send.textContent='Gönderiliyor…';
     try{
      const targetGrade=Number(select.selectedOptions[0]?.dataset.grade);
      const result=await assignmentApi('teacherPortalAssignment',{classId:select.value,kind:targeted?'worksheetSelected':'worksheet',...(targeted?{recipientIds}:{}),topic:units.map(title).join(' / '),grade:targetGrade,...(isLevel()?{level:grade}:{}),questions:deck,dueDate:due.value,note:note.value});
      if(!valid()||!d.open)return;
      status.textContent='✓ '+result.studentCount+' öğrenciye gönderildi. Öğrenciler Benim Merkezim → Ödevlerim’den çözebilir. Takip: Ödev Ver/Verilenler → Verilen ödevler.';
      send.textContent='Gönderildi';document.dispatchEvent(new Event('dm:teacher-classroom-changed'));
     }catch(e){if(valid()&&d.open){status.textContent=e.message||'Ödev gönderilemedi.';send.disabled=false;send.textContent='Ödevi Gönder';select.disabled=false;due.disabled=false;note.disabled=false;audience.disabled=false;refresh();}}finally{d.querySelector('header button').disabled=false;}
    },'dm-ws-primary');
    send.disabled=true;select.disabled=true;
    form.append(node('p','',deck.length+' soru · Tam ekran etkileşimli çalışma'),label,audience,dueLabel,noteLabel,status);
    d.append(form,send);
    void Promise.resolve().then(()=>classes()).then(list=>{
     if(!valid()||!d.open)return;
     const eligible=list.filter(c=>(isLevel()||Number(c.classNo)===grade)&&(c.students||[]).length&&Number(c.classNo)>=1&&Number(c.classNo)<=8);
     for(const c of eligible){const option=node('option','',c.classNo+'-'+c.branch+' · '+c.students.length+' öğrenci');option.value=c.id;option.dataset.grade=String(c.classNo);option.dataset.count=c.students.length;select.append(option);}
     select.disabled=audience.disabled=!eligible.length;
     select.onchange=()=>{
      pupils.replaceChildren();
      for(const p of eligible[select.selectedIndex]?.students||[]){
       if(!p.id)continue;
       const line=node('label'),check=node('input');check.type='checkbox';check.value=p.id;
       line.append(check,document.createTextNode(p.fullName?p.fullName+' · '+p.username:p.username));pupils.append(line);
      }
      refresh();
     };
     select.onchange();
     status.textContent=eligible.length?(isLevel()?grade+' içeriğini göndermek istediğin bağlı sınıfı seç.':''):'Öğrenci bulunan uygun bağlı sınıf yok.';
    }).catch(e=>{if(d.open)status.textContent=e.message||'Sınıflar yüklenemedi.';});
   });
   dialog.addEventListener('cancel',e=>{if(dialog.querySelector('.dm-ws-primary')?.textContent==='Gönderiliyor…')e.preventDefault();});
  }
  function preview(content,footer){
   const buttons=node('div','dm-ws-choices');
   for(const [kind,label] of [['student','Öğrenci PDF’si'],['key','Cevap Anahtarı']]){
    const choice=button(label,()=>{tab=kind;page=0;render();});
    choice.setAttribute('aria-pressed',String(tab===kind));buttons.append(choice);
   }
   const edition=layout[tab];
   const viewer=node('div','dm-ws-viewer');
   const total=edition.pages.length;
   page=Math.min(page,total-1);
   const paper=node('div','dm-ws-viewport');
   paper.append(pdf.pageElement(edition.pages[page],edition.title+' · '+(page+1)+'. sayfa'));
   const pager=node('div','dm-ws-pager');
   const previous=button('‹',()=>{page--;render();}),next=button('›',()=>{page++;render();});
   previous.setAttribute('aria-label','Önceki sayfa');next.setAttribute('aria-label','Sonraki sayfa');
   previous.disabled=page===0;next.disabled=page===total-1;
   pager.append(previous,node('span','',(page+1)+' / '+total),next);
   addFullScreen(pager,edition,page,k=>{page=k;render();});
   viewer.append(paper,pager);
   const status=node('p','dm-ws-status');
   status.setAttribute('role','status');
   footer.append(button('Soruları Düzenle',()=>{view='edit';notice='';render(true);},'dm-ws-secondary'),
    button(tab==='key'?'Cevap Anahtarını İndir':'PDF’yi İndir',()=>void download(tab,status),'dm-ws-primary'));
   if(assignmentApi&&classes)footer.append(button('Ödev Olarak Gönder',assignWorksheet,'dm-ws-secondary dm-ws-send'));
   const distribution=types.map(t=>({label:t.label,n:questions.filter(q=>q.type===t.id).length})).filter(t=>t.n).map(t=>t.n+' '+t.label).join(' · ');
   buttons.append(node('span','dm-ws-type-distribution',distribution));
   content.append(buttons,viewer,status);
  }
  function edit(content,footer){
   const used=new Set(questions.map(q=>q.targetId));
   for(const [index,item] of questions.entries()){
    const card=node('article','dm-ws-edit-item');
    card.append(node('h2','',(index+1)+'. '+item.en),node('p','',title(item.unit)+' · '+(types.find(t=>t.id===item.type)?.label||'')));
    if(item.src){
     const image=node('img');image.alt='Soru görseli';image.src=images.get(item.src).value;card.append(image);
    }
    const alternative=pool.find(q=>q.unit===item.unit&&q.type===item.type&&!used.has(q.targetId)&&(!types.find(t=>t.id===item.type)?.matching||!questions.some(other=>other!==item&&other.type===item.type&&other.answer.toLocaleLowerCase('tr')===q.answer.toLocaleLowerCase('tr'))));
    const control=button('Soruyu Değiştir',()=>void replace(index,alternative));
    control.disabled=!alternative||!!operation;
    card.append(control);
    if(!alternative)card.append(node('small','','Bu ünitede kullanılmamış uygun soru yok.'));
    content.append(card);
   }
   const done=button('Önizlemeye Dön',()=>{view='preview';page=0;notice='';render(true);},'dm-ws-primary');
   done.disabled=!!operation;footer.append(done);
  }
  function render(focus=false){
   if(!valid())return;
   const previousContent=root.querySelector('.dm-ws-content');
   const scrollTop=root.firstElementChild?.dataset.view===view?previousContent?.scrollTop??0:0;
   const section=node('section','dm-worksheet');
   section.dataset.view=view;
   const content=node('div','dm-ws-content');
   const footer=node('footer','dm-ws-footer');
   const header=node('header','dm-ws-head');
   const exit=button('',()=>{
    if(view==='setup'){back();return;}
    cancelled();notice='';view=view==='edit'?'preview':'setup';render(true);
   },'dm-ws-back');
   exit.setAttribute('aria-label','Geri');
   const heading=node('h1','',view==='setup'?'İçerik Oluştur':view==='edit'?'Soruları Düzenle':'PDF Önizleme');
   heading.tabIndex=-1;
   const titles=node('div','dm-page-heading');titles.append(heading);
   if(view==='setup')titles.append(node('p','','Sınıfını, üniteleri ve soru türlerini seç.'));
   header.append(exit,titles);
   const status=node('p','dm-ws-status',operation?'İçerik hazırlanıyor…':notice);
   status.setAttribute('role','status');content.append(status);
   if(openingBook&&operation){
    content.append(node('h2','dm-ws-tool-heading',title(units[0])+' · 20 karma soru'));
   }else if(view==='setup'){
    setup(content,footer);
   }
   else if(view==='preview')preview(content,footer);
   else edit(content,footer);
   section.append(header,content,footer);
   root.replaceChildren(section);
   content.scrollTop=scrollTop;
   if(issue&&view==='setup')content.scrollTop=content.scrollHeight;
   if(focus)heading.focus({preventScroll:true});
  }
  if(saved){render(true);void restoreWork(saved);}else if(units.length)void create();else render(true);
  return close;
 }
 async function exportBlob(blob,filename,valid){
  if(!valid())throw Error('Oturum değişti.');
  const capacitor=window.Capacitor;
  if(capacitor?.isNativePlatform?.()){
   if(capacitor.isPluginAvailable?.('DmPdfExport')){
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
    if(!valid())throw Error('Oturum değişti.');
    const result=await capacitor.Plugins.DmPdfExport.save({filename,data});if(result.cancelled)throw Error('PDF kaydetme iptal edildi.');return;
   }
   const file=new File([blob],filename,{type:'application/pdf'});if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return;}
   throw Error('PDF’yi indirmek için öğretmen panelini tarayıcıda aç.');
  }
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.hidden=true;document.body.append(link);link.click();setTimeout(()=>{link.remove();URL.revokeObjectURL(url);},60000);
 }
 window.DMTeacherWorksheet={mount,addFullScreen,officialPapi,exportBlob,openImage,printableImage};
})();
