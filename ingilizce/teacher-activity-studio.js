/* Teacher-only activity authoring. Persistence and delivery are supplied by the portal. */
(() => {
 'use strict';
 const art={picture:'🔎',pairs:'🧩',listen:'🎧',letters:'🔤',groups:'🧺',sentence:'💬',blank:'✏️',quiz:'❓',odd:'🍐',scene:'🖼️',bingo:'🎯'};
 function mount(root,{rows,scenes,isOwner,list,save,launch,assign,initialWorksheet=false}){
  if(!isOwner())return;
  const {types,create}=window.DMTeacherActivityGenerator;
  const vocab=window.DMTeacherActivityVocabulary;
  const content=window.DMTeacherActivityContent;
  const document=root.ownerDocument;
  let disposeWorksheet;
  const plan=vocab.catalog(rows);
  let revision=0,notice='',mode='catalog',chosen='picture',grade=plan[0]?.grade,units=[],draft,available=[],count=0,busy=false,records=[];
  const node=(tag,className,text)=>{
   const el=document.createElement(tag);
   if(className)el.className=className;
   if(text!=null)el.textContent=text;
   return el;
  };
  const button=(text,action,style='')=>{
   const el=node('button',style,text);
   el.type='button';el.onclick=action;
   return el;
  };
  const open=(type,view='builder')=>{
   revision++;chosen=type;mode=view;available=[];draft=null;notice='';busy=false;
   render();
   if(mode==='builder'&&units.length)void refresh();
  };
  const message=(error,fallback)=>{notice=error?.message||fallback;};
  async function refresh(){
   const current=++revision;
   busy=true;available=[];draft=null;notice='';
   render();
   try{
    const result=await content.pool({type:chosen,grade,units,rows,scenes,
     resolveImage:(en,tr,size)=>window.DMWordImagePool?.resolve(en,tr,size),
     verifyImage:vocab.verifyBrowserImage,
     resolveAudio:en=>window.dmSharedVoice?.urlFor(en,'en-US'),
     verifyAudio:content.verifyBrowserAudio});
    if(current!==revision||!isOwner())return;
    available=result;
    count=Math.min(10,available.length);
    if(!count)notice='Seçili ünitelerde bu etkinlik için yeterli doğrulanmış içerik yok.';
   }catch(error){if(current===revision)message(error,'İçerik havuzu alınamadı.');}
   finally{if(current===revision){busy=false;render();}}
  }
  async function saved(){
   const current=++revision;
   mode='saved';busy=true;notice='';render();
   try{const result=await list();if(current===revision&&isOwner())records=result;}
   catch(error){if(current===revision)message(error,'Etkinlikler alınamadı.');}
   finally{if(current===revision){busy=false;render();}}
  }
  async function generate(){
   if(busy||!available.length||!isOwner())return;
   const current=++revision;
   busy=true;notice='';render();
   try{
    const previous=await list();
    if(current!==revision||!isOwner())return;
    const activity=create({type:chosen,count,pool:available,history:previous.filter(item=>item.type===chosen).map(item=>item.signature)});
    // Saving the snapshot also claims its signature. A concurrent creation can fail
    // here and should be retried against freshly loaded history.
    const savedActivity=await save({...activity,grade,units:[...units],title:types[chosen].label});
    if(current===revision&&isOwner()){draft=savedActivity;mode='preview';}
    if(savedActivity?.unsaved)notice='Tarayıcı kayıt alanı dolu. Bu tur açıldı ancak kalıcı olarak kaydedilemedi.';
   }catch(error){if(current===revision)message(error,'Etkinlik oluşturulamadı.');}
   finally{if(current===revision){busy=false;if(mode==='preview'&&draft)preview();else render();}}
  }
  function basicControls(section){
   const gradeLabel=node('label','','Sınıf');
   const selection=node('select');
   for(const entry of plan){
    const option=node('option','',entry.grade+'. Sınıf');
    option.value=entry.grade;
    selection.append(option);
   }
   selection.value=grade??'';
   selection.onchange=()=>{
    grade=Number(selection.value);
    units=[];
    open(chosen);
   };
   gradeLabel.append(selection);
   const group=node('fieldset','dm-activity-studio-units');
   group.append(node('legend','','Üniteler'));
   const options=plan.find(item=>item.grade===grade)?.units||[];
   const controls=node('div','dm-activity-unit-toolbar');
   const update=value=>{revision++;units=value;available=[];count=0;busy=false;notice='';render();};
   controls.append(node('span','',units.length+' ünite seçili'),
    button(units.length===options.length?'Seçimi Temizle':'Tümünü Seç',()=>update(units.length===options.length?[]:[...options])));
   const grid=node('div','dm-activity-unit-grid');
   group.append(controls,grid);
   options.forEach(unit=>{
    const label=node('label','',unit+'. Ünite');
    const check=node('input');
    check.type='checkbox';check.checked=units.includes(unit);
    check.onchange=()=>{
     update(check.checked?[...units,unit]:units.filter(value=>value!==unit));
    };
    label.prepend(check);grid.append(label);
   });
   const apply=button('İçeriği Hazırla',refresh,'dm-activity-studio-primary');
   apply.disabled=busy||!units.length;
   group.append(apply);
   section.append(gradeLabel,group);
  }
  function preview(){
   if(!isOwner()||!draft)return;
   window.DMTeacherActivityPlayer.play(root,draft,{onClose:render,onFinish:({correct,total})=>{
    notice=correct+'/'+total+' doğru'+(draft.unsaved?' · Bu tur kalıcı olarak kaydedilemedi.':'');
    render();
   }});
  }
  async function deliver(run){
   if(busy||!draft||!isOwner())return;
   const current=++revision;
   busy=true;notice='';render();
   try{const report=await run(draft);if(current===revision&&typeof report==='string')notice=report;}
   catch(error){if(current===revision)message(error,'İşlem tamamlanamadı.');}
   finally{if(current===revision){busy=false;render();}}
  }
  function openWorksheet(){
   if(!isOwner())return;
   revision++;
   disposeWorksheet=window.DMTeacherWorksheet.mount(root,{rows,isOwner,onBack(){
    disposeWorksheet=null;
    render();
   }});
  }
  function render(){
   if(!isOwner()){root.replaceChildren();return;}
   const page=node('section','dm-activity-studio');
   const heading=node('header','dm-activity-studio-head');
   heading.append(node('h1','',mode==='builder'?'Özel Etkinlik Oluştur':mode==='preview'?'Önizleme':'Etkinlikler'));
   if(mode==='catalog'||mode==='saved')heading.append(button('+ Özel Etkinlik Oluştur',()=>open(chosen),'dm-activity-studio-primary'));
   else heading.prepend(button('‹ Geri',()=>open(chosen,mode==='preview'?'builder':'catalog')));
   page.append(heading,node('small','dm-activity-studio-preview','Öğretmen hesabına kaydedilir.'));
   if(mode==='catalog'||mode==='saved'){
    const worksheet=node('section','dm-ws-entry');
    const startWorksheet=button('Hazırla',openWorksheet);
    startWorksheet.setAttribute('aria-label','Çalışma Kâğıdı Hazırla');
    worksheet.append(node('h2','','Çalışma Kâğıdı Oluştur'),
     node('p','','Sınıfına uygun, yazdırılabilir PDF hazırla.'),startWorksheet);
    page.append(worksheet);
    const tabs=node('div','dm-activity-studio-tabs');
    const ready=button('Hazır Etkinlikler',()=>open(chosen,'catalog'));
    const own=button('Etkinliklerim',saved);
    ready.setAttribute('aria-pressed',String(mode==='catalog'));own.setAttribute('aria-pressed',String(mode==='saved'));
    tabs.append(ready,own);page.append(tabs);
    const tiles=node('div','dm-activity-studio-tiles');
    if(mode==='catalog'){
     for(const [key,{label}] of Object.entries(types)){
      const tile=button(label,()=>open(key));
      tile.prepend(node('i','',art[key]));
      if(key==='scene'&&!scenes?.length){tile.disabled=true;tile.append(node('small','','Hazırlanıyor'));}
      tiles.append(tile);
     }
    }else for(const item of records){
     tiles.append(button(item.title||types[item.type].label,()=>{draft=item;mode='preview';notice='';render();}));
    }
    page.append(tiles);
   }else if(mode==='builder'){
    const type=node('select');
    type.setAttribute('aria-label','Etkinlik türü');
    for(const [key,{label}] of Object.entries(types)){
     const option=node('option','',label);option.value=key;type.append(option);
    }
    type.value=chosen;type.onchange=()=>open(type.value);
    page.append(node('p','dm-activity-studio-steps','Tür → İçerik → Önizleme'),type);
    basicControls(page);
    const countPanel=node('section','dm-activity-count-panel');
    const label=node('label','','Soru sayısı');
    const amount=node('input');
    amount.type='number';amount.min=1;amount.max=Math.min(50,available.length);
    amount.value=count||'';amount.disabled=busy||!available.length;
    amount.oninput=()=>{count=Number(amount.value);};
    label.append(amount);
    countPanel.append(label,node('small','',available.length+' kullanılabilir soru'));
    page.append(countPanel);
    const createButton=button('Yeni Oluştur',generate,'dm-activity-studio-primary');
    createButton.disabled=busy||!available.length;
    page.append(createButton);
   }else if(draft){
    page.append(node('h2','',draft.title),node('p','',draft.questions.length+' soru'));
    const footer=node('div','dm-activity-studio-tabs');
    const actions=[['Önizle',preview],...typeof launch==='function'?[['Tahtada Başlat',()=>deliver(launch)]]:[],...typeof assign==='function'?[['Ödev Ver',()=>deliver(assign)]]:[]];
    for(const [label,action] of actions){
     const el=button(label,action,label==='Önizle'?'':'dm-activity-studio-primary');el.disabled=busy;footer.append(el);
    }
    page.append(footer);
   }
   const status=node('p','dm-activity-studio-status',busy?'Yükleniyor…':notice);
   status.setAttribute('role','status');
   page.append(status);
   root.replaceChildren(page);
  }
  if(initialWorksheet)openWorksheet();else render();
  return ()=>{revision++;disposeWorksheet?.();root.replaceChildren();};
 }
 window.DMTeacherActivityStudio={mount};
})();
