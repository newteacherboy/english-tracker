/* Opt-in teacher identity; roster and certificate PDFs remain in the browser. */
(()=>{
'use strict';
const defaults={school:'',teacher:'',group:'',logo:'',enabled:false,showSchool:true,showTeacher:true,showGroup:false,showLogo:true,mono:false};
const clean=(s,max)=>String(s??'').replace(/[\r\n\t]+/g,' ').trim().slice(0,max);
const normalize=p=>({...defaults,...p,school:clean(p?.school,100),teacher:clean(p?.teacher,70),group:clean(p?.group,30),logo:/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p?.logo||'')&&p.logo.length<=135000?p.logo:''});
const names=p=>[p.showSchool&&p.school,p.showTeacher&&p.teacher,p.showGroup&&p.group].filter(Boolean);
const fit=(pdf,value,max)=>{let s=value;while(s.length&&pdf.getTextWidth(s+(s===value?'':'…'))>max)s=s.slice(0,-1);return s+(s===value?'':'…');};
// Existing footer branding is kept, with an additional opt-in second line.
function footer(items,profile,pdf,kind='worksheet'){
 const p=normalize(profile);if(!p.enabled)return;
 const label=names(p).join(' · '),logo=p.showLogo&&p.logo;
 if(!label&&!logo)return;
 const theme=kind==='theme',baseline=theme?293:291.5,x=theme?24:26;
 for(const item of items)if(item.type==='text'&&Math.abs(item.y-(theme?290.5:287))<.01)item.y=theme?286.5:284.8;
 let start=x;
 if(logo){items.push({type:'image',value:logo,x,y:baseline-4.8,width:5,height:5});start+=7;}
 if(label){
  pdf.setFont('WorksheetNoto','normal').setFontSize(2.8*72/25.4);
  items.push({type:'text',value:fit(pdf,label,181-start),x:start,y:baseline,size:2.8,style:'normal',color:p.mono?'#333333':'#224e57'});
 }
}
async function readLogo(file){
 if(!file||!['image/png','image/jpeg'].includes(file.type)||file.size>5*1024*1024)throw Error('En fazla 5 MB PNG veya JPEG yükleyin.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(img.naturalWidth*img.naturalHeight>24000000)throw Error('Logo çok büyük.');
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
  const scale=Math.min(256/img.naturalWidth,256/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.drawImage(img,(256-w)/2,(256-h)/2,w,h);
  const result=cv.toDataURL('image/jpeg',.78);if(result.length>135000)throw Error('Logo çok büyük.');return result;
 }finally{URL.revokeObjectURL(url);}
}
const certificateTypes={achievement:['Başarı Belgesi','Certificate of Achievement'],participation:['Katılım Belgesi','Certificate of Participation'],progress:['Gelişim Belgesi','Certificate of Progress'],vocabulary:['Kelime Şampiyonu','Vocabulary Champion']};
function certificate(factory,profile,students,settings,papi){
 const p=normalize(profile),s=settings||{},list=students.map(x=>clean(x,100)).filter(Boolean);
 if(!list.length||list.length>100)throw Error('1–100 öğrenci seçin.');
 const pdf=factory(),en=s.language==='en',mono=p.mono||s.mono,ink=mono?'#222222':'#25366c',accent=mono?'#555555':'#16796e',gold=mono?'#666666':'#bd8c36';
 pdf.deletePage(1);
 function text(value,y,size,color,style='normal',max=245){
  pdf.setFont('WorksheetNoto',style).setFontSize(size).setTextColor(color);
  let lines=pdf.splitTextToSize(value,max);while(lines.length>2&&size>10){pdf.setFontSize(--size);lines=pdf.splitTextToSize(value,max)}pdf.text(lines,148.5,y,{align:'center'});return lines.length;
 }
 for(const name of list){
  pdf.addPage('a4','landscape');
  pdf.setDrawColor(ink).setLineWidth(.8).roundedRect(10,10,277,190,4,4,'S');
  pdf.setDrawColor(gold).setLineWidth(.35).roundedRect(14,14,269,182,3,3,'S');
  for(const [x,y] of [[22,22],[275,22],[22,188],[275,188]])pdf.setFillColor(gold).circle(x,y,1.6,'F');
  if(p.showLogo&&p.logo)pdf.addImage(p.logo,'JPEG',24,24,26,26);
  if(papi&&!mono){const h=25,w=h*papi.width/papi.height;pdf.addImage(papi.value,papi.value.startsWith('data:image/png')?'PNG':'JPEG',260-w,23,w,h);}
  text(p.showSchool?p.school:'',32,15,ink,'bold',182);
  text('DIJI-MEDU',48,11,accent,'bold');
  text(certificateTypes[s.type]?.[en?1:0]||certificateTypes.achievement[en?1:0],66,28,ink,'bold');
  text(en?'Proudly presented to':'Bu belge',82,14,accent);
  const lines=text(name,103,29,ink,'bold',240);
  pdf.setDrawColor(gold).setLineWidth(.4).line(53,112+(lines-1)*10,244,112+(lines-1)*10);
  const message=clean(s.message,180)||(en?'For dedication and progress in English learning.':'İngilizce öğrenme sürecindeki çabası ve başarısı için verilmiştir.');
  text(message,130+(lines-1)*6,13,ink,'normal',230);
  pdf.setFont('WorksheetNoto','normal').setFontSize(10).setTextColor(ink);
  pdf.text(clean(s.date,20),30,174);
  const group=clean(s.group||((p.showGroup&&p.group)||''),30);if(group)pdf.text(group,148.5,174,{align:'center'});
  pdf.setDrawColor(gold).line(213,166,266,166);
  pdf.text(fit(pdf,p.showTeacher?p.teacher:'',60),239.5,174,{align:'center'});
  text(en?'English Learning • Diji-Medu':'İngilizce Öğreniyorum • Diji-Medu',188,9,accent);
 }
 pdf.setProperties({title:'Diji-Medu '+(en?'Certificates':'Belgeler'),author:'Diji-Medu'});
 return pdf.output('blob');
}
// PDFs are already compressed. Store entries sequentially with neutral filenames.
async function zipCertificates(factory,profile,all,settings,papi,valid){
 const chunks=[],central=[],u=n=>[n&255,n>>>8&255],d=n=>[...u(n),...u(n>>>16)];
 let offset=0;
 for(const [i,name] of all.entries()){
  if(!valid())throw Error('Oturum değişti.');
  const bytes=new Uint8Array(await certificate(factory,profile,[name],settings,papi).arrayBuffer());
  const path=new TextEncoder().encode('DijiMedu-'+String(i+1).padStart(3,'0')+'.pdf');
  let crc=-1;
  for(const ch of bytes){crc^=ch;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const header=[...u(20),...d(0),...u(0),...u(33),...d(~crc),...d(bytes.length),...d(bytes.length),...u(path.length),...u(0)];
  const block=new Uint8Array([...d(0x04034b50),...header,...path]);
  central.push(...d(0x02014b50),...u(20),...header,...d(0),...u(0),...d(0),...d(offset),...path);
  chunks.push(block,bytes);offset+=block.length+bytes.length;
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 const end=new Uint8Array([...d(0x06054b50),...d(0),...u(all.length),...u(all.length),...d(central.length),...d(offset),...u(0)]);
 return new Blob([...chunks,new Uint8Array(central),end],{type:'application/zip'});
}
function mount(root,{request,classes,isOwner,onBack}){
 let previewURL=null;
 const clearPreview=()=>{if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null};
 let disposed=false,busy=false,profile=normalize(),roster=[],selected=new Set(),papi=null,scope='',state='Yükleniyor…';
 const valid=()=>!disposed&&isOwner();
 const section=document.createElement('section');section.className='dm-worksheet';
 const head=document.createElement('header');head.className='dm-ws-head';
 const back=button('‹',()=>{disposed=true;root.replaceChildren();onBack();});back.className='dm-ws-back';back.setAttribute('aria-label','Geri');
 const title=document.createElement('h1');title.textContent='Materyal Kimliğim';head.append(back,title);
 const body=document.createElement('div');body.className='dm-ws-content';
 const note=document.createElement('p');note.setAttribute('role','status');note.textContent=state;
 const style=document.createElement('style');style.textContent='.dm-identity{display:grid;gap:12px;padding:14px;border:1px solid #d8e3ed;border-radius:16px;background:white}.dm-identity label{display:grid;gap:5px;font-weight:600;color:#24334b}.dm-identity input:not([type=checkbox]),.dm-identity select,.dm-identity textarea{width:100%;min-height:41px;border:1px solid #c9d5e4;border-radius:9px;padding:8px;box-sizing:border-box;font:inherit;color:#24334b;background:white}.dm-identity .dm-id-check{display:flex;align-items:center;gap:8px}.dm-id-actions{display:flex;flex-wrap:wrap;gap:8px}.dm-identity button{border:1px solid #b6cfcb;border-radius:10px;padding:10px 14px;font-weight:700;color:#17685d;background:#effaf7}.dm-identity button:disabled{opacity:.5}.dm-id-roster{max-height:220px;overflow:auto;display:grid;gap:8px}.dm-id-preview{background:#f5f8fb;border:1px solid #d8e3ed;padding:12px;border-radius:12px;overflow-wrap:anywhere}';
 section.append(head,body,style);root.replaceChildren(section);body.append(note);
 function el(tag,txt,cls){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;}
 function button(txt,fn){const b=el('button',txt);b.type='button';b.onclick=()=>{if(valid()&&!busy)fn();};return b;}
 function report(t){if(valid())note.textContent=t;}
 function lock(on){busy=on;for(const b of body.querySelectorAll('button'))b.disabled=on;}
 const box=()=>el('article',null,'dm-identity');
 function input(parent,label,value,max,changed,type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value;i.maxLength=max;i.oninput=()=>changed(i.value);l.append(i);parent.append(l);return i;}
 function check(parent,label,value,changed){const l=el('label',null,'dm-id-check'),i=el('input');i.type='checkbox';i.checked=value;i.onchange=()=>changed(i.checked);l.append(i,document.createTextNode(label));parent.append(l);return i;}
 function select(parent,label,choices,value,changed){const l=el('label',label),i=el('select');for(const [v,t] of choices){const o=el('option',t);o.value=v;i.append(o);}i.value=value;i.onchange=()=>changed(i.value);l.append(i);parent.append(l);return i;}
 function render(){clearPreview();
  if(!valid())return;
  const identity=box(),cert=box(),preview=el('div','','dm-id-preview'),logo=el('img');
  identity.append(el('h2','PDF kimliğin'));
  function show(){preview.replaceChildren();if(profile.showLogo&&profile.logo){logo.src=profile.logo;logo.alt='Okul logosu';logo.style.cssText='width:48px;height:48px;object-fit:contain;vertical-align:middle;margin-right:8px';preview.append(logo);}preview.append(document.createTextNode(names(profile).join(' · ')||'Henüz bilgi eklenmedi.'));}
  input(identity,'Okul adı',profile.school,100,v=>{profile.school=v;show();});
  input(identity,'Öğretmen adı',profile.teacher,70,v=>{profile.teacher=v;show();});
  input(identity,'Belge sınıf etiketi (isteğe bağlı)',profile.group,30,v=>{profile.group=v;show();});
  for(const [key,label] of [['enabled','Manuel PDF’lerde kimliği göster'],['showSchool','Okul adını göster'],['showTeacher','Öğretmen adını göster'],['showGroup','Sınıf etiketini göster'],['showLogo','Okul logosunu göster'],['mono','Kimlik ve belgeler için ekonomik renkler']])check(identity,label,profile[key],v=>{profile[key]=v;show();});
  const f=el('input');f.type='file';f.accept='image/png,image/jpeg';f.setAttribute('aria-label','Okul logosu yükle');
  f.onchange=async()=>{if(busy||!valid())return;lock(true);try{const data=await readLogo(f.files[0]);if(valid()){profile.logo=data;show();report('Logo hazır. Kaydetmeyi unutmayın.');}}catch(e){report(e.message);}finally{if(valid())lock(false);}};
  identity.append(f,button('Logoyu kaldır',()=>{profile.logo='';f.value='';show();}),preview);
  show();
  identity.append(button('Kimliği kaydet',async()=>{lock(true);try{const result=await request('save',normalize(profile));if(valid()){profile=normalize(result.profile);show();report('Kimlik kaydedildi.');}}catch(e){report(e.message);}finally{if(valid())lock(false);}}),
   button('Kayıtlı kimliği sil',async()=>{if(!confirm('Kayıtlı kimlik ve logo silinsin mi?'))return;lock(true);try{await request('delete');profile=normalize();report('Kimlik silindi.');render();}catch(e){report(e.message);}finally{if(valid())lock(false);}}));
  const s={type:'achievement',language:'tr',date:new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul'}).format(new Date()),group:'',message:''};
  cert.append(el('h2','Toplu başarı belgeleri'),el('p','Bağlı sınıfından öğrenci seç veya isimleri elle ekle. İsimler yalnızca bu ekranda işlenir.'));
  select(cert,'Belge türü',Object.entries(certificateTypes).map(([k,v])=>[k,v[0]]),s.type,v=>s.type=v);
  select(cert,'Dil',[['tr','Türkçe'],['en','İngilizce']],s.language,v=>s.language=v);
  input(cert,'Belge tarihi',s.date,20,v=>s.date=v);
  input(cert,'Belge mesajı (isteğe bağlı)','',180,v=>s.message=v);
  const list=el('div',null,'dm-id-roster');
  const classSelect=select(cert,'Bağlı sınıf',[['','Sınıf seç / elle ekle']],'',()=>{});
  const manual=el('textarea');manual.rows=3;manual.maxLength=11000;manual.placeholder='Her satıra bir öğrenci adı';manual.setAttribute('aria-label','Elle öğrenci adları');
  function drawRoster(){list.replaceChildren();for(const [i,p] of roster.entries())check(list,p.name,selected.has(i),on=>{if(on)selected.add(i);else selected.delete(i);});}
  cert.append(button('Tümünü seç',()=>{selected=new Set(roster.map((_,i)=>i));drawRoster();}),button('Seçimi temizle',()=>{selected.clear();drawRoster();}),list,manual);
  (async()=>{try{const cs=await classes();if(!valid()||!classSelect.isConnected)return;const eligible=cs.filter(c=>c.students?.length);for(const c of eligible){const o=el('option',c.classNo+'-'+c.branch+' · '+c.students.length+' öğrenci');o.value=c.id;classSelect.append(o);}
   classSelect.onchange=()=>{const c=eligible.find(x=>String(x.id)===classSelect.value);scope=c?c.classNo+'-'+c.branch:'';s.group=scope;roster=(c?.students||[]).filter(p=>p.id&&(p.fullName||p.username)).map(p=>({name:p.fullName||p.username}));selected=new Set(roster.map((_,i)=>i));drawRoster();};
  }catch(e){if(valid())report('Sınıflar yüklenemedi; elle isim ekleyebilirsiniz.');}})();
  const actions=el('div',null,'dm-id-actions');
  function students(){return [...roster.filter((_,i)=>selected.has(i)).map(p=>p.name),...manual.value.split(/\r?\n/)].map(x=>clean(x,100)).filter(Boolean);}
  const individual=el('select');individual.setAttribute('aria-label','Tek belge için öğrenci');const option=el('option','Önce isimleri listele');option.value='';individual.append(option);
  const refresh=button('Tek tek indirme listesini hazırla',()=>{individual.replaceChildren();const all=students();if(!all.length){report('Öğrenci seçin.');return;}for(const [i,n] of all.entries()){const o=el('option',n);o.value=String(i);individual.append(o);}individual._names=all;report(all.length+' belge seçilebilir.');});
  const frame=el('iframe');frame.title='Belge önizlemesi';frame.hidden=true;frame.style='width:100%;height:50vh;border:0';
  async function download(single,mode='pdf'){
   lock(true);try{
    await request('get');if(!valid())return;
    const all=single?(individual._names&&individual.value!==''?[individual._names[Number(individual.value)]]:[]):students();
    if(!all.length||all.length>100)throw Error('1–100 öğrenci seçin.');
    const factory=await window.DMTeacherWorksheetPDF.engine();if(!papi&&!profile.mono){try{papi=await window.DMTeacherWorksheet.officialPapi(AbortSignal.timeout(10000),{transparent:true});}catch{}}
    if(!valid())return;
    if(mode==='zip'){
     const zip=await zipCertificates(factory,profile,all,s,papi,valid);
     if(!valid())return;
     const a=el('a');a.href=URL.createObjectURL(zip);a.download='DijiMedu-Belgeler.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
     report(all.length+' ayrı PDF hazır.');return;
    }
    const blob=certificate(factory,profile,all,s,papi);
    if(mode==='preview'){clearPreview();previewURL=URL.createObjectURL(blob);frame.src=previewURL;frame.hidden=false;report('PDF önizlemesi · '+all.length+' belge');return;}
    await window.DMTeacherWorksheet.exportBlob(blob,single?'DijiMedu-Belge-'+(Number(individual.value)+1)+'.pdf':'DijiMedu-Toplu-Belgeler.pdf',valid);
    report(all.length+' belge hazır.');
   }catch(e){report(e.message||'Belge hazırlanamadı.');}finally{if(valid())lock(false);}
  }
  actions.append(button('Seçilenleri tek PDF indir',()=>download(false)),refresh,individual,button('Seçili öğrencinin PDF’sini indir',()=>download(true)));
  actions.prepend(button('Belgeleri önizle',()=>download(false,'preview')));
  actions.append(button('Ayrı PDF’leri ZIP indir',()=>download(false,'zip')));
  cert.append(actions,frame);body.replaceChildren(note,identity,cert);
 }
 request('get').then(d=>{if(valid()){profile=normalize(d.profile);report('');render();}}).catch(e=>report(e.message));
 return ()=>{disposed=true;clearPreview();roster=[];selected.clear();root.replaceChildren();};
}
window.DMMaterialIdentity={normalize,footer,certificate,zipCertificates,mount,readLogo};
})();
