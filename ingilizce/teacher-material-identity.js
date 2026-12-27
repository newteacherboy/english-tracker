/* Opt-in teacher identity; roster and certificate PDFs remain in the browser. */
(()=>{
'use strict';
const defaults={school:'',teacher:'',group:'',logo:'',enabled:false,showSchool:true,showTeacher:true,showGroup:false,showLogo:false,mono:false};
const clean=(s,max)=>String(s??'').replace(/[\r\n\t]+/g,' ').trim().slice(0,max);
const normalize=p=>({...defaults,...p,school:clean(p?.school,100),teacher:clean(p?.teacher,70),group:clean(p?.group,30),logo:'',showLogo:false});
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
 let disposed=false,busy=false,profile=normalize(),roster=[],selected=new Set(),papi=null,scope='',state='Yükleniyor…',tab='identity';
 const valid=()=>!disposed&&isOwner();
 const section=document.createElement('section');section.className='dm-worksheet dm-id-screen';
 const head=document.createElement('header');head.className='dm-ws-head';
 const back=button('‹',()=>{disposed=true;clearPreview();root.replaceChildren();onBack();});back.className='dm-ws-back';back.setAttribute('aria-label','Geri');
 const title=document.createElement('h1');title.textContent='Materyal Kimliğim';head.append(back,title);
 const body=document.createElement('div');body.className='dm-ws-content';
 const note=document.createElement('p');note.setAttribute('role','status');note.className='dm-id-status';note.textContent=state;
 const style=document.createElement('style');style.textContent=".dm-id-layout{display:grid;gap:16px;width:100%;max-width:980px;margin:0 auto;min-width:0;color:#24334b}.dm-id-layout [hidden]{display:none!important}.dm-id-intro{margin:0;color:#50647a;font-size:14px;line-height:1.5}.dm-id-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.dm-id-tabs button{display:grid;gap:4px;text-align:left;min-width:0;padding:14px;border-radius:14px;border:1px solid #d5e0ea;background:#fff;color:#24334b;font:inherit;cursor:pointer}.dm-id-tabs button strong{font-size:16px}.dm-id-tabs button span{font-size:12px;color:#50647a}.dm-id-tabs button[aria-pressed=true]{border-color:#16796e;box-shadow:0 0 0 1px #16796e;background:#edf8f5}.dm-identity{display:grid;gap:14px;padding:18px;border:1px solid #d8e3ed;border-radius:16px;background:white;min-width:0}.dm-identity h2,.dm-identity h3,.dm-identity p{margin:0}.dm-identity h2{font-size:20px}.dm-identity h3{font-size:15px}.dm-identity p,.dm-id-help{color:#50647a;font-size:13px;line-height:1.5}.dm-identity label{display:grid;gap:6px;font-weight:600;color:#24334b;min-width:0}.dm-identity input:not([type=checkbox]),.dm-identity select,.dm-identity textarea{width:100%;min-height:42px;border:1px solid #c9d5e4;border-radius:9px;padding:9px;box-sizing:border-box;font:inherit;color:#24334b;background:white;min-width:0}.dm-identity .dm-id-check{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:500}.dm-id-check input{flex:none;accent-color:#16796e}.dm-id-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.dm-identity button{border:1px solid #b6cfcb;border-radius:10px;padding:11px 14px;font-weight:700;color:#17685d;background:#effaf7;cursor:pointer;min-height:42px}.dm-identity button.dm-id-primary{background:#116d62;color:white;border-color:#116d62}.dm-identity button.dm-id-quiet{background:white;color:#50647a;border-color:#d8e3ed}.dm-identity button:disabled,.dm-id-tabs button:disabled{opacity:.5;cursor:not-allowed}.dm-id-roster{max-height:220px;overflow:auto;display:grid;gap:8px}.dm-id-preview{background:#f5f8fb;border:1px solid #d8e3ed;padding:14px;border-radius:12px;overflow-wrap:anywhere}.dm-id-paper{background:white;border:1px solid #d8e3ed;border-radius:8px;min-height:96px;display:grid;align-content:end;padding:12px;gap:7px}.dm-id-paper-line{border-top:1px solid #d8e3ed;padding-top:8px;display:flex;align-items:center;gap:8px;font-size:13px}.dm-id-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dm-id-group{display:grid;gap:12px;padding-top:14px;border-top:1px solid #e3eaf1}.dm-id-settings{border:1px solid #d8e3ed;border-radius:10px;padding:12px}.dm-id-settings summary{font-weight:600;cursor:pointer}.dm-id-settings>div{display:grid;gap:10px;margin-top:12px}.dm-id-status{margin:0;min-height:0;font-size:13px;color:#17685d}.dm-id-status:empty{display:none}.dm-id-download{display:grid;gap:10px;background:#f5f8fb;border-radius:12px;padding:14px}.dm-id-download .dm-id-actions>*{flex:1 1 140px}.dm-id-download select{flex:1 1 160px}@media(max-width:600px){.dm-id-grid{grid-template-columns:1fr}.dm-identity{padding:14px}.dm-id-tabs button{padding:10px}.dm-id-tabs button strong{font-size:14px}}#dmWorksheetDialog .dm-worksheet.dm-id-screen{width:min(100%,980px)}#dmWorksheetDialog .dm-id-screen .dm-id-tabs button{display:grid;gap:4px;text-align:left;padding:14px;border-radius:14px;border:1px solid #d5e0ea;background:#fff;color:#24334b;font:inherit}#dmWorksheetDialog .dm-id-screen .dm-id-tabs button[aria-pressed=true]{border-color:#16796e;box-shadow:0 0 0 1px #16796e;background:#edf8f5;color:#24334b}#dmWorksheetDialog .dm-id-screen .dm-identity button{border:1px solid #b6cfcb;padding:11px 14px;color:#17685d;background:#effaf7;white-space:normal}#dmWorksheetDialog .dm-id-screen .dm-identity button.dm-id-primary{background:#116d62;color:white;border-color:#116d62}#dmWorksheetDialog .dm-id-screen .dm-identity button.dm-id-quiet{background:white;color:#50647a;border-color:#d8e3ed}#dmWorksheetDialog .dm-id-screen input[type=checkbox]{min-height:0;width:18px;height:18px;padding:0}#dmWorksheetDialog .dm-id-screen .dm-identity :is(input:not([type=checkbox]),select,textarea){font:inherit;color:#24334b}#dmWorksheetDialog .dm-id-screen .dm-id-status:not(:empty){position:sticky;top:0;z-index:1;background:#edf8f5;padding:10px;border-radius:10px}";
 section.append(head,body,style);root.replaceChildren(section);body.append(note);
 function el(tag,txt,cls){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;}
 function button(txt,fn){const b=el('button',txt);b.type='button';b.onclick=()=>{if(valid()&&!busy)fn();};return b;}
 function report(t){if(valid())note.textContent=t;}
 function lock(on){busy=on;for(const b of body.querySelectorAll('button'))b.disabled=on;}
 const box=()=>el('article',null,'dm-identity');
 function input(parent,label,value,max,changed,type='text'){const l=el('label',label),i=el('input');i.type=type;i.value=value;i.maxLength=max;i.oninput=()=>changed(i.value);l.append(i);parent.append(l);return i;}
 function check(parent,label,value,changed){const l=el('label',null,'dm-id-check'),i=el('input');i.type='checkbox';i.checked=value;i.onchange=()=>changed(i.checked);l.append(i,document.createTextNode(label));parent.append(l);return i;}
 function select(parent,label,choices,value,changed){const l=el('label',label),i=el('select');for(const [v,t] of choices){const o=el('option',t);o.value=v;i.append(o);}i.value=value;i.onchange=()=>changed(i.value);l.append(i);parent.append(l);return i;}
 function render(){clearPreview();roster=[];selected.clear();scope='';
  if(!valid())return;
  const identity=box(),cert=box(),preview=el('div','','dm-id-preview');
  const layout=el('div',null,'dm-id-layout'),tabs=el('nav',null,'dm-id-tabs');tabs.setAttribute('aria-label','Materyal araçları');
  const intro=el('p','Okul ve öğretmen bilgilerinle PDF’lerini kişiselleştir veya öğrencilerine özel belgeler hazırla.','dm-id-intro');
  function tabButton(key,label,detail){const b=button('',()=>switchTab(key));b.append(el('strong',label),el('span',detail));b.dataset.tab=key;tabs.append(b);return b;}
  const profileTab=tabButton('identity','PDF Kimliğim','PDF’lere okul ve öğretmen adını ekle');
  const certTab=tabButton('cert','Öğrenci Belgeleri','Başarı ve katılım belgeleri hazırla');
  function switchTab(key){tab=key;body.scrollTop=0;identity.hidden=key!=='identity';cert.hidden=key!=='cert';profileTab.setAttribute('aria-pressed',String(key==='identity'));certTab.setAttribute('aria-pressed',String(key==='cert'));}
  identity.append(el('h2','PDF kimliğini oluştur'),el('p','Bilgilerini bir kez kaydet. Kimliğin açık olduğunda desteklenen manuel PDF’lerin alt kısmına eklenir. Otomatik PDF’ler için Otomatik Materyaller bölümünde kimlik seçeneğini aç.'));
  function show(){preview.replaceChildren(el('h3','PDF’de nasıl görünecek?'));const paper=el('div',null,'dm-id-paper'),line=el('div',null,'dm-id-paper-line');paper.append(el('small','Diji-Medu • Örnek çalışma kâğıdı','dm-id-help'),line);line.append(document.createTextNode(names(profile).join(' · ')||'Henüz bilgi eklenmedi.'));preview.append(paper,el('small',profile.enabled?'Manuel PDF’lere kimlik eklenecek.':'Manuel PDF kimliği şu anda kapalı.','dm-id-help'));}
  const fields=el('div',null,'dm-id-grid');identity.append(fields);
  input(fields,'Okul adı',profile.school,100,v=>{profile.school=v;show();});
  input(fields,'Öğretmen adı',profile.teacher,70,v=>{profile.teacher=v;show();});
  check(identity,'Manuel PDF’lere kimliğimi ekle',profile.enabled,v=>{profile.enabled=v;show();});
  const settings=el('details',null,'dm-id-settings'),settingBody=el('div');settings.append(el('summary','Gelişmiş görünüm ayarları'),settingBody);
  input(settingBody,'Belge sınıf etiketi (isteğe bağlı)',profile.group,30,v=>{profile.group=v;show();});
  for(const [key,label] of [['showSchool','Okul adını göster'],['showTeacher','Öğretmen adını göster'],['showGroup','Sınıf etiketini göster'],['mono','Siyah-beyaz / ekonomik renkler']])check(settingBody,label,profile[key],v=>{profile[key]=v;show();});
  identity.append(settings,preview);
  show();
  const saveActions=el('div',null,'dm-id-actions');identity.append(saveActions);saveActions.append(button('Kimliği kaydet',async()=>{lock(true);try{const result=await request('save',normalize(profile));if(valid()){profile=normalize(result.profile);show();report('Kimlik kaydedildi.');}}catch(e){report(e.message);}finally{if(valid())lock(false);}}),
   button('Kayıtlı kimliği sil',async()=>{if(!confirm('Kayıtlı kimlik silinsin mi?'))return;lock(true);try{await request('delete');profile=normalize();report('Kimlik silindi.');render();}catch(e){report(e.message);}finally{if(valid())lock(false);}}));
  saveActions.firstElementChild.className='dm-id-primary';saveActions.lastElementChild.className='dm-id-quiet';
  const s={type:'achievement',language:'tr',date:new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul'}).format(new Date()),group:'',message:''};
  cert.append(el('h2','Öğrenci belgesi hazırla'),el('p','Belge türünü belirle, öğrencilerini seç ve PDF olarak indir. İsimler yalnızca bu ekranda işlenir.'));
  const certFields=el('div',null,'dm-id-grid');cert.append(certFields);
  select(certFields,'Belge türü',Object.entries(certificateTypes).map(([k,v])=>[k,v[0]]),s.type,v=>s.type=v);
  select(certFields,'Dil',[['tr','Türkçe'],['en','İngilizce']],s.language,v=>s.language=v);
  input(certFields,'Belge tarihi',s.date,20,v=>s.date=v);
  input(cert,'Belge mesajı (isteğe bağlı)','',180,v=>s.message=v);
  const choose=el('div',null,'dm-id-group');choose.append(el('h3','Öğrencileri seç'));cert.append(choose);
  const list=el('div',null,'dm-id-roster');
  const classSelect=select(choose,'Bağlı sınıf',[['','Sınıf seç / elle ekle']],'',()=>{});
  const manual=el('textarea');manual.rows=3;manual.maxLength=11000;manual.placeholder='Her satıra bir öğrenci adı';manual.setAttribute('aria-label','Elle öğrenci adları');
  function drawRoster(){list.replaceChildren();for(const [i,p] of roster.entries())check(list,p.name,selected.has(i),on=>{if(on)selected.add(i);else selected.delete(i);refreshStudents();});list.hidden=!roster.length;rosterActions.hidden=!roster.length;refreshStudents();}
  const rosterActions=el('div',null,'dm-id-actions');rosterActions.hidden=true;list.hidden=true;rosterActions.append(button('Tümünü seç',()=>{selected=new Set(roster.map((_,i)=>i));drawRoster();}),button('Seçimi temizle',()=>{selected.clear();drawRoster();}));
  const manualLabel=el('label','Elle öğrenci ekle (isteğe bağlı)');manualLabel.append(manual);manual.oninput=()=>refreshStudents();choose.append(rosterActions,list,manualLabel);
  (async()=>{try{const cs=await classes();if(!valid()||!classSelect.isConnected)return;const eligible=cs.filter(c=>c.students?.length);for(const c of eligible){const o=el('option',c.classNo+'-'+c.branch+' · '+c.students.length+' öğrenci');o.value=c.id;classSelect.append(o);}
   classSelect.onchange=()=>{const c=eligible.find(x=>String(x.id)===classSelect.value);scope=c?c.classNo+'-'+c.branch:'';s.group=scope;roster=(c?.students||[]).filter(p=>p.id&&(p.fullName||p.username)).map(p=>({name:p.fullName||p.username}));selected=new Set(roster.map((_,i)=>i));drawRoster();};
  }catch(e){if(valid())report('Sınıflar yüklenemedi; elle isim ekleyebilirsiniz.');}})();
  const actions=el('div',null,'dm-id-download'),count=el('h3'),bulk=el('div',null,'dm-id-actions'),singleActions=el('div',null,'dm-id-actions');
  function students(){return [...roster.filter((_,i)=>selected.has(i)).map(p=>p.name),...manual.value.split(/\r?\n/)].map(x=>clean(x,100)).filter(Boolean);}
  const individual=el('select');individual.setAttribute('aria-label','Tek belge için öğrenci');const option=el('option','Önce isimleri listele');option.value='';individual.append(option);
  function refreshStudents(){const all=students(),prior=individual.value!==''?individual._names?.[Number(individual.value)]:null;individual.replaceChildren();const placeholder=el('option','Öğrenci seç');placeholder.value='';individual.append(placeholder);for(const [i,n] of all.entries()){const o=el('option',n);o.value=String(i);individual.append(o);}individual._names=all;const idx=all.indexOf(prior);individual.value=idx<0?'':String(idx);count.textContent=all.length+' öğrenci seçildi'+(all.length>100?' (en fazla 100)':'');}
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
  const pdfButton=button('Tümünü tek PDF indir',()=>download(false));pdfButton.className='dm-id-primary';bulk.append(pdfButton,button('Önizle',()=>download(false,'preview')),button('Ayrı PDF’ler (ZIP)',()=>download(false,'zip')));
  singleActions.append(individual,button('Tek belge indir',()=>download(true)));
  actions.append(count,el('p','Tüm belgeleri bir dosyada veya ayrı ayrı indirebilirsin.'),bulk,el('h3','Yalnızca bir öğrenci için'),singleActions);
  cert.append(actions,frame);layout.append(intro,tabs,note,identity,cert);body.replaceChildren(layout);refreshStudents();switchTab(tab);
 }
 request('get').then(d=>{if(valid()){profile=normalize(d.profile);report('');render();}}).catch(e=>report(e.message));
 return ()=>{disposed=true;clearPreview();roster=[];selected.clear();root.replaceChildren();};
}
window.DMMaterialIdentity={normalize,footer,certificate,zipCertificates,mount,readLogo};
})();
