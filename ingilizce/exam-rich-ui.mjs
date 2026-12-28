import {writtenTag,customTag} from './exam-outcomes.mjs';
import {createRichLoadGate} from './exam-rich-transport.mjs';
import {selectBooklet,studentProjection,cydCapacity,cydScope,bookletScopeLabel,bookletMixCapacity,nextBookletMix,bookletSetLabel,slotOptions,scoringLines,scoringIntro,templateLabel,authoringTemplates,readingWritingSheet,writtenScoreLabel,writtenResponseMode,writtenAnswerLines,writtenFormRows,writtenVisualSource,writtenRuleRows} from './exam-rich-core.mjs?v=31';
import {EXAM_FOOTER_TEXT,EXAM_PAPI_DATA} from './exam-rich-brand.mjs?v=24';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LEVELS=['Kolay','Orta','Zor'];
const scopeLabel=b=>b.program==='cyd'&&b.profileType==='practice'?'Çalışma seti':'Senaryo';
const label=i=>String.fromCharCode(65+i);
const table=(head,rows)=>'<table style="border-collapse:collapse;width:100%"><thead><tr>'+head.map(x=>'<th style="border:1px solid #9daeb0;padding:5px;text-align:left;background:#edf1f1;color:#202f38">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td style="border:1px solid #9daeb0;padding:5px;text-align:left">'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
export function validateAtlas(bank){
 const atlas=bank.imageSheet;
 if(!atlas||!Number.isInteger(atlas.width)||!Number.isInteger(atlas.height)||atlas.width<1||atlas.height<1||atlas.width>4096||atlas.height>4096||typeof bank.imageData!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(bank.imageData)||bank.imageData.length>5_000_000)throw Error('Görsel atlası geçersiz');
 const bytes=Uint8Array.from(atob(bank.imageData.split(',')[1]),s=>s.charCodeAt(0));
 if(bytes.length<24||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))throw Error('PNG atlası geçersiz');
 const dv=new DataView(bytes.buffer);
 if(dv.getUint32(16)!==atlas.width||dv.getUint32(20)!==atlas.height)throw Error('Atlas boyutu uyuşmuyor');
 for(const [id,a] of Object.entries(atlas.assets||{})){
  const r=a.rect;if(!/^img-\d{3,6}$/.test(id)||!Array.isArray(r)||r.length!==4||r.some(n=>!Number.isInteger(n))||r[0]<0||r[1]<0||r[2]<1||r[3]<1||r[0]+r[2]>atlas.width||r[1]+r[3]>atlas.height)throw Error('Görsel konumu geçersiz');
 }
 return bytes;
}
function pictures(bank,s){
 const a=bank.imageSheet;return '<div class="picture-grid'+(s.ids.length===1?' single':'')+'">'+s.ids.map((id,j)=>{
 const [x,y,w,h]=a.assets[id].rect;
 return '<div><div class="crop" role="img" aria-label="Picture '+label(j)+'" style="aspect-ratio:'+w+'/'+h+';background-image:var(--sprite);background-size:'+a.width/w*100+'% '+a.height/h*100+'%;background-position:'+(a.width===w?0:x/(a.width-w)*100)+'% '+(a.height===h?0:y/(a.height-h)*100)+'%"></div><b>'+label(j)+'</b></div>'}).join('')+'</div>';
}
function source(bank,s){
 if(s.type==='text')return '<div class="stimulus">'+esc(s.text)+'</div>';
 if(s.type==='table')return table(s.head,s.rows);
 if(s.type==='images')return '<p><b>'+esc(s.context)+'</b></p>'+pictures(bank,s);
 return '<div class="cards'+(s.layout==='timeline'?' timeline':s.layout==='step-strip'?' steps':'')+'">'+s.cards.map(([heading,...rest])=>'<div><b>'+esc(heading)+'</b><p>'+esc(rest.join('\n'))+'</p></div>').join('')+'</div>';
}
export function renderRichDocument(bank,selection,identity={},key=false){
 let rows=selectBooklet(bank,selection);if(!key)rows=rows.map(studentProjection);
 if(rows.some(r=>r.source.type==='images'))validateAtlas(bank);
 const reading=readingWritingSheet(bank,selection,key);
 const title=reading?'GRADE '+selection.grade+' / TERM 1 – EXAM 2 / READING & WRITING':selection.grade+'. SINIF İNGİLİZCE DERSİ'+(selection.program==='cyd'?' · ÇYD':'')+(key?(selection.keyLanguage==='en'?' — ANSWER KEY':' — CEVAP ANAHTARI'):'');
 return '<!doctype html><html lang="tr"><meta charset="utf-8"><title>'+esc(title)+'</title><style>*{box-sizing:border-box}body{font:11pt/1.36 Arial,sans-serif;color:#202f38;background:#fff;max-width:800px;margin:20px auto;padding:0 18px}header{border-bottom:2px solid #37555c;padding-bottom:10px;text-align:center}h1{font-size:15pt;margin:3px 0}p{margin:6px 0;white-space:pre-line}h2{font-size:11pt;margin:0 0 7px}section{break-inside:avoid;margin:13px 0 16px}.stimulus,.cards>div{border:1px solid #9daeb0;background:#f6f8f8;padding:8px}.cards{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}.cards>div:only-child{grid-column:1/-1}.cards p{margin:4px 0}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #9daeb0;padding:5px;text-align:left;font-size:10pt}th{background:#edf1f1}.picture-grid{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;gap:7px}.picture-grid.single{grid-template-columns:1fr}.picture-grid.single .crop{width:250px}.crop{width:84px;max-width:100%;margin:auto;background-repeat:no-repeat}.item{display:grid;grid-template-columns:1fr auto;gap:5px 12px;margin:8px 0;align-items:start;overflow-wrap:anywhere}.blank{grid-column:1/-1;min-height:19px;border-bottom:1px solid #687b80}.prompt{white-space:pre-line}.qhead{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:start;border:1px solid #a5b0b5;background:#edf1f1;padding:7px;margin-bottom:8px;border-radius:3px}.qscore{font-size:10pt;white-space:nowrap;font-weight:bold}.criteria{margin:8px 0 4px;padding-left:20px}.criteria li{margin:3px 0}.stimulus{white-space:pre-line;line-height:1.42;overflow-wrap:anywhere} @media(max-width:460px){body{padding:0 10px}.qhead{grid-template-columns:1fr}.qscore{justify-self:start}th,td{font-size:9pt;padding:3px;overflow-wrap:anywhere}.cards{grid-template-columns:1fr}}.lines div{height:23px;border-bottom:1px dotted #687b80}.weight{font-size:9pt;margin-left:auto}.meta{font-size:10pt}.total-score{width:max-content;margin:6px 0 12px auto;border:1px solid #a5b0b5;padding:5px 12px;background:#edf1f1;font-weight:bold}.score td{height:23px}.score th{text-align:center;font-size:9pt}.score table{table-layout:fixed}footer{font-size:9pt;border-top:1px solid #9daeb0;display:flex;align-items:center;justify-content:center;gap:7px;padding-top:6px;color:#37555c;break-inside:avoid}footer img{width:21px;height:30px;object-fit:contain}@page{size:A4;margin:13mm}@media print{body{margin:0;padding:0;max-width:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}section{break-inside:avoid}}</style>'+(bank.scenarioSpecificGrades?.includes(selection.grade)?'<style>body{line-height:1.25}header{padding-bottom:5px}h1{font-size:13pt}p{margin:3px 0}h2{margin:0}section{margin:12px 0 16px}.stimulus,.cards>div{padding:9px}.lines div{height:24px}</style>':'')+(reading?'<style>header{text-align:left;background:#fff;border-bottom:2px solid #37555c}header h1{font-size:15pt}section{margin:18px 0 20px}.qhead{border:0;border-radius:0;border-bottom:1px solid #9daeb0;background:transparent;padding:3px 0}.blank{min-height:21px;border-bottom:1px dotted #687b80}.cards>div{background:#f9fafb;border-color:#9daeb0;border-radius:4px;padding:10px}.cards>div>b{display:block;background:#e9eff2;margin:-10px -10px 7px;padding:7px 10px}.cards.timeline,.cards.steps{grid-template-columns:repeat(4,minmax(0,1fr))}.cards.steps>div:first-child{grid-column:1/-1}.criteria{display:flex;flex-wrap:wrap;gap:2px 12px;list-style:none;padding-left:0;font-size:10pt}.criteria li{margin:0}.item{margin:7px 0 10px}.lines div{height:23px}table th{background:#e9eff2}table td{height:29px}</style>':'')+'<body'+(!key&&rows.some(r=>r.source.type==='images')?' style="--sprite:url('+bank.imageData+')"':'')+'><header><h1>'+esc(title)+'</h1><p>'+(reading?'2026–2027 ACADEMIC YEAR · ':'2026–2027 · 1. Dönem 2. Yazılı · ')+esc(bookletScopeLabel(bank,selection))+(reading?' · BOOKLET ':' · ')+selection.version+bookletSetLabel(selection)+'</p><p>'+esc(identity.school||(reading?'.................................................................... SECONDARY SCHOOL':'Okul: ...................................................................'))+'</p>'+(identity.author?'<p class="meta">Öğretmen: '+esc(identity.author)+'</p>':'')+'</header>'+
 (key?'<p class="meta">'+esc(scoringIntro(selection.keyLanguage))+'</p>':(reading?'<p class="meta">Name / Surname: .............................................. Class: ............. Number: .............</p><div class="total-score">TOTAL: ___ / 100</div>':'<p class="meta">Adı Soyadı: ................................................... Sınıf / Şube: ................. No: ...........</p><div class="total-score">Toplam: ___ / 100</div>'))+
 rows.map((r,i)=>'<section><div class="qhead"><h2>'+(i+1)+'. '+esc(r.title)+'</h2><span class="qscore">'+(reading?writtenScoreLabel(r):(key?'':'___ / ')+r.points+' pt')+'</span></div>'+ (key?'<p class="meta">'+esc(r.code)+'</p>'+(r.teacherScript?'<p><b>'+(selection.keyLanguage==='en'?'Teacher script (do not distribute):':'Öğretmen okuma metni (öğrenciye verilmez):')+'</b> '+esc(r.teacherScript)+'</p>':'')+scoringLines(r,selection.keyLanguage).map(t=>'<p>'+esc(t)+'</p>').join('')+(r.model?'<p><b>'+(selection.keyLanguage==='en'?'Sample response:':'Örnek yanıt:')+'</b> '+esc(r.model)+'</p>':''):writtenRuleRows(r)?table(writtenRuleRows(r).head,writtenRuleRows(r).rows):source(bank,reading?writtenVisualSource(r):r.source)+(r.kind==='write'?'<ul class="criteria">'+r.items.map(a=>'<li>'+esc(a.prompt)+' ['+a.points+' pt]</li>').join('')+'</ul><div class="lines">'+ '<div></div>'.repeat(reading?writtenAnswerLines(r):r.responseLines||5)+'</div>':reading&&writtenResponseMode(r)==='form'?table(['Information','Your answer'],writtenFormRows(r)):r.kind==='tablefill'?table(['Lesson time','Subject'],r.items.map(a=>[a.prompt,'................................................'])):r.items.map((a,j)=>'<div class="item"><span class="prompt">'+(r.items.length>1?String.fromCharCode(97+j)+') ':'')+esc(a.prompt.replace(/_{5,}/g,'_______________'))+'</span><span class="weight">['+a.points+' pt]</span>'+(!a.prompt.includes('_____')?'<span class="blank"></span>':'')+'</div>').join('')))+'<div style="font-size:9pt;color:#17665d;background:#edf6f5;padding:4px">'+esc(writtenTag(bank,selection,r,i))+'</div></section>').join('')+'<footer><img alt="Papi" src="'+EXAM_PAPI_DATA+'"><span>'+EXAM_FOOTER_TEXT+'</span></footer></body></html>';
}
// Output readiness is computed from actual selected groups, not a decorative label.
export function inspectRichSelection(bank,selection){
 const rows=selectBooklet(bank,selection),other=selectBooklet(bank,{...selection,version:selection.version==='A'?'B':'A'});
 const signature=groups=>JSON.stringify(groups.map(g=>[g.code,g.points,g.items.map(i=>i.points)]));
 const total=rows.reduce((n,g)=>n+g.points,0);
 if(total!==100||other.reduce((n,g)=>n+g.points,0)!==100||signature(rows)!==signature(other))throw Error('A/B kazanım ve puan denkliği doğrulanamadı.');
 return {groups:rows.length,items:rows.reduce((n,g)=>n+g.items.length,0),total,listening:rows.some(g=>g.kind==='listen')};
}
// Deliver pre-generated files synchronously on a real user click.
 // The parent document owns the link, so a mobile browser cannot replace the exam iframe.
 export function deliverRichFile(host,blob,name,method='download',schedule=setTimeout){
  if(!blob?.size||!/^DijiMedu-[\w-]+\.(?:pdf|docx)$/.test(name))throw Error('Belge geçersiz.');
  if(method==='share'){
   const file=new host.File([blob],name,{type:blob.type});
   if(!host.navigator?.canShare?.({files:[file]})||typeof host.navigator.share!=='function')throw Error('Paylaşım desteklenmiyor. PDF indir düğmesini kullanın.');
   return host.navigator.share({files:[file],title:name});
  }
  if(!['download','open'].includes(method)||method==='open'&&!name.endsWith('.pdf'))throw Error('İşlem geçersiz.');
  const url=host.URL.createObjectURL(blob),link=host.document.createElement('a');
  try{
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';
   if(method==='download')link.download=name;
   link.style.display='none';host.document.body.append(link);link.click();
  }finally{link.remove();schedule(()=>host.URL.revokeObjectURL(url),300000);}
 }

// iPhone/iPad often ignore a blob download even on the parent document.
// Prefer the very same native file sharing route that already works on those devices.
export function pdfDownloadMethod(host,blob,name){
 const nav=host.navigator;
 const mobile=/iPad|iPhone|iPod|Android/i.test(nav?.userAgent||'')||(nav?.platform==='MacIntel'&&nav?.maxTouchPoints>1);
 if(mobile&&typeof nav?.share==='function'){
  try{if(nav.canShare?.({files:[new host.File([blob],name,{type:blob.type})]}))return 'share';}catch{}
 }
 return 'download';
}
// The source data are provided only through an already-authorized teacher session,
// through the secure server transport. No public bank is embedded.
export function mountRichPilot(root,{isAuthorized,catalog,identity,initialBank=null,availablePrograms=[],requestBank=null}){
 if(!isAuthorized()||!root)return;
 root.hidden=false;root.innerHTML='<div class="rich-wizard-top"><div><h2 class="rich-wizard-title">Sınavı hazırla</h2><p class="rich-subtitle">1. Dönem · 2. Yazılı</p></div><div class="rich-steps" aria-label="Sınav oluşturma adımları"><span class="step-program" aria-current="step">1 · Sınav bilgileri</span><span class="step-questions">2 · Soruları düzenle</span><span class="step-preview">3 · Önizle ve indir</span></div></div><p class="state" role="status"></p>'+ (availablePrograms.length&&requestBank?'<div class="rich-source"><label>Ders programı<select class="remote-program"></select></label><button type="button" class="remote-load rich-primary">Programı aç</button></div>':'')+'<div class="rich-controls" data-stage="program" hidden><div class="rich-settings" hidden><div class="rich-settings-head"><h3>Sınav bilgileri</h3><button type="button" class="change-program" hidden>Programı değiştir</button></div><div class="rich-form-grid"><label>Sınıf<select class="grade"></select></label><label class="mode-label" hidden>Dağılım türü<select class="mode"><option value="common">Türkiye geneli – öneri setleri</option><option value="custom">Kazanımları kendim seçeyim</option><option value="official">Resmî il senaryosu</option></select></label><label class="province-label" hidden>İl<select class="province"></select></label><label class="scenario-label">Set / Senaryo<select class="scenario"></select></label><fieldset class="custom" hidden><legend>Kazanım dağılımı</legend><p>Her kod için soru grubu sayısını seçin (4–20 grup, A/B eş kapasite).</p><div class="counts"></div><p class="count-status" role="status"></p></fieldset><div class="rich-level-field"><label for="rich-level">Sınav zorluk düzeyi</label><select id="rich-level" class="level" aria-describedby="rich-level-help"><option value="Kolay">Kolay</option><option value="Orta" selected>Orta</option><option value="Zor">Zor</option></select><p id="rich-level-help" class="level-help" role="status"></p></div><label>Kitapçık<select class="version"><option>A</option><option>B</option></select></label><button type="button" class="show-preview rich-primary" disabled>Soruları incele →</button></div></div><div class="rich-summary" hidden aria-live="polite"><h3 class="summary-title">Sınav özeti</h3><div><span>Soru grubu</span><strong class="summary-groups">—</strong></div><div><span>Alt madde / ölçüt</span><strong class="summary-items">—</strong></div><div><span>Toplam puan</span><strong class="summary-points">—</strong></div><div><span>A/B denkliği</span><strong class="summary-equivalent">—</strong></div></div><section class="rich-question-stage" hidden><div class="rich-settings-head"><h3>Soru atölyesi</h3><button type="button" class="back-settings">← Ayarlar</button></div><p class="rich-question-note">Kazanım ve puan ağırlıkları korunur. Bir kalıp veya düzey değişikliği A/B çiftini birlikte değiştirir. Hazır olmayan seçenekler gösterilmez. Elle düzenlenen soruları zümreniz kontrol etmelidir.</p><div class="rich-slot-options"><label>Kitapçık düzenle<select class="editor-version"><option>A</option><option>B</option></select></label><label>Puanlama açıklaması dili<select class="editor-language"><option value="tr">Türkçe</option><option value="en">English</option></select></label></div><div class="rich-question-list"></div><button type="button" class="continue-preview rich-primary">Önizle ve indir →</button></section><div class="rich-preview-box" hidden><div class="rich-preview-head"><h3>Belge önizlemesi</h3><div class="rich-variant-actions"><button type="button" class="edit-settings">← Ayarları değiştir</button><button type="button" class="back-questions">Soruları düzenle</button><button type="button" class="new-set">↻ Yeni soru seti</button></div><div class="rich-set-info"><strong class="set-number"></strong><div role="group" aria-label="Kitapçık"><button type="button" data-version="A" aria-pressed="true">A</button><button type="button" data-version="B" aria-pressed="false">B</button></div></div><div class="rich-doc-switch" role="group" aria-label="Belge türü"><button type="button" data-doc="student" aria-pressed="true">Öğrenci kâğıdı</button><button type="button" data-doc="key" aria-pressed="false">Cevap anahtarı</button></div><label class="key-language-label" hidden>Puanlama açıklaması dili (cevaplar özgün kalır)<select class="key-language"><option value="tr">Türkçe</option><option value="en">English</option></select></label><select class="kind" hidden aria-label="Belge türü"><option value="student">Öğrenci</option><option value="key">Cevap anahtarı</option></select></div><div class="rich-output"><h3 class="output-title">Belge işlemleri</h3><div class="rich-output-actions"><button type="button" class="pdf rich-primary" disabled>PDF indir</button><button type="button" class="print" disabled>Yazdır</button><button type="button" class="word" disabled>Word indir</button><button type="button" class="pdf-share" hidden disabled>PDF paylaş</button></div><p class="output-status" role="status" aria-live="polite"></p></div><iframe class="preview" title="Sınav önizlemesi" style="width:100%;height:850px;border:1px solid #b8c8c9" sandbox="allow-same-origin allow-modals"></iframe></div></div>';
 const $=s=>root.querySelector(s),grade=$('.grade'),scenario=$('.scenario'),version=$('.version'),level=$('.level'),kind=$('.kind'),frame=$('.preview'),status=$('.state'),ctrl=$('.rich-controls'),print=$('.print'),pdf=$('.pdf'),word=$('.word'),mode=$('.mode'),province=$('.province'),custom=$('.custom'),counts=$('.counts');let stage='program',bank=null,revision=0,valid=false,activeMix=undefined,cache=new Map(),warmTimer=null,slotChoices={},slotEdits={};const share=$('.pdf-share'),outputStatus=$('.output-status'),cycles=new Map();const gate=createRichLoadGate(isAuthorized);
 function setStage(next){stage=next;ctrl.setAttribute('data-stage',next);const source=$('.rich-source');if(source)source.hidden=next==='preview'||next==='questions';const loadButton=$('.remote-load'),programField=$('.remote-program');if(loadButton){const loaded=next==='settings'&&bank&&(bank.program??'standard')===programField?.value;loadButton.disabled=Boolean(loaded);loadButton.textContent=loaded?'✓ Açık':'Programı aç';}$('.rich-settings').hidden=next!=='settings';$('.rich-preview-box').hidden=next!=='preview';$('.rich-question-stage').hidden=next!=='questions';$('.rich-summary').hidden=true;$('.rich-wizard-title').textContent=next==='preview'?'Sınav belgen hazır':next==='questions'?'Soruları incele':'Sınavı hazırla';for(const name of ['program','questions','preview']){const step=$('.step-'+name);step.setAttribute('aria-current',(name===(next==='settings'?'program':next))?'step':'false');}$('.change-program').hidden=!$('.remote-program');}
 $('.show-preview').onclick=()=>{if(bank&&stage==='settings'&&valid&&(!Object.keys(slotEdits).length||window.confirm('Yeni sınav ayarları elle yapılan düzenlemeleri kaldıracak. Devam edilsin mi?'))){chooseNewSet();setStage('questions');render();}};
 $('.new-set').onclick=()=>{if(bank&&stage==='preview'&&valid&&(!Object.keys(slotEdits).length||window.confirm('Yeni set elle yapılan düzenlemeleri kaldıracak. Devam edilsin mi?'))){chooseNewSet();render();}};
 $('.back-settings').onclick=()=>{if(!Object.keys(slotEdits).length||window.confirm('Ayar değişikliği düzenlemeleri sıfırlayabilir. Devam edilsin mi?')){setStage('settings');render();}};
 $('.back-questions').onclick=()=>{if(bank&&valid){setStage('questions');render();}};
 $('.continue-preview').onclick=()=>{if(bank&&valid){setStage('preview');render();}};
 $('.editor-version').onchange=()=>{version.value=$('.editor-version').value;render();};
 $('.key-language').onchange=()=>render();$('.editor-language').onchange=()=>{$('.key-language').value=$('.editor-language').value;render();};
 for(const b of root.querySelectorAll('[data-version]'))b.onclick=()=>{if(stage==='preview'&&bank&&valid){version.value=b.dataset.version;render();}};
 $('.edit-settings').onclick=()=>{if(bank&&(!Object.keys(slotEdits).length||window.confirm('Ayar değişikliği düzenlemeleri sıfırlayabilir. Devam edilsin mi?'))){setStage('settings');render();}};
 $('.change-program').onclick=()=>{gate.invalidate();clear();status.textContent='Ders programını seçin.';};
 const national=()=>bank?.program==='cyd'&&bank.profileType==='national';
 function selection(includeMix=stage==='preview'||stage==='questions',chosenLevel=level.value,overrideDistribution){
  const g=+grade.value,program=bank.program??'standard';
  const m=national()?mode.value:undefined,profile= m==='official'?province.value:undefined;
  const s=m==='custom'?'custom':+scenario.value;
  const distribution=overrideDistribution??(m==='custom'?Object.fromEntries([...counts.querySelectorAll('input')].map(x=>[x.dataset.code,Number(x.value)]).filter(([,n])=>n!==0)):
    program==='cyd'?cydScope(bank,{grade:g,scenario:s,mode:m,provinceProfileId:profile}):
    Object.fromEntries(Object.entries(catalog[g]).map(([code,[,n]])=>[code,n[5+s-1]]).filter(([,n])=>n>0)));
  return {grade:g,exam:2,scenario:s,version:version.value,level:chosenLevel,distribution,program,profileId:bank.profileId,mode:m,provinceProfileId:profile,...(includeMix&&activeMix!==undefined?{mix:activeMix}:{}),...(includeMix&&Object.keys(slotChoices).length?{slotChoices:{...slotChoices}}:{}),...(includeMix&&Object.keys(slotEdits).length?{slotEdits:{...slotEdits}}:{}),keyLanguage:$('.key-language').value==='en'?'en':'tr'};
 }
 function chooseNewSet(){
  slotChoices={};slotEdits={};
  const selected=selection(false),capacity=bookletMixCapacity(bank,selected);
  const scope=JSON.stringify([bank.revision??'',selected.program,selected.profileId,selected.grade,selected.scenario,selected.level,selected.mode,selected.provinceProfileId,Object.entries(selected.distribution).sort()]);
  const slot='dm-exam-mix-v25:'+scope;let previous=cycles.get(slot);
  try{if(!previous)previous=JSON.parse(window.sessionStorage.getItem(slot)||'null');}catch{}
  const cycle=nextBookletMix(capacity,previous);cycles.set(slot,cycle);activeMix=cycle.cursor;
  try{window.sessionStorage.setItem(slot,JSON.stringify(cycle));}catch{}
 }
 function clearDownload(){if(warmTimer!==null)clearTimeout(warmTimer);warmTimer=null;cache=new Map();share.hidden=share.disabled=true;outputStatus.textContent='';}
 function outputHost(){return window.parent!==window?window.parent:window;}
 function canShareFile(blob,name){try{const h=outputHost();return typeof h.navigator.share==='function'&&!!h.navigator.canShare?.({files:[new h.File([blob],name,{type:blob.type})]});}catch{return false;}}
 function deliver(record,method){
  if(!isAuthorized()||!valid||!record||record.ticket!==revision){clearDownload();return;}
  const {blob,name,ticket}=record;
  // Deliver synchronously within this click; no intermediate ready-file panel.
  try{
   if(window.DMTeacherFiles){
    const validFile=()=>ticket===revision&&isAuthorized();
    outputStatus.textContent='Kaydetme başlatılıyor…';
    window.DMTeacherFiles.save(blob,name,{share:method==='share',valid:validFile}).then(msg=>{if(validFile())outputStatus.textContent=msg},e=>{if(validFile())outputStatus.textContent=e.message});
    return;
   }
   if(method==='download'&&name.endsWith('.pdf'))method=pdfDownloadMethod(outputHost(),blob,name);
   const result=deliverRichFile(outputHost(),blob,name,method);
   outputStatus.textContent=method==='share'?'PDF hazır. Açılan cihaz menüsünden kaydedebilir veya paylaşabilirsiniz.':'İndirme başlatıldı.';
   if(result?.catch)result.catch(e=>{if(ticket===revision&&isAuthorized())outputStatus.textContent=e?.name==='AbortError'?'Paylaşım iptal edildi. PDF hazır.':'Paylaşım açılamadı. Tekrar deneyin.';});
  }catch(e){if(ticket===revision&&isAuthorized())outputStatus.textContent=e.message||'İndirme açılamadı.';}
 }
 async function render(){
  clearDownload();revision++;valid=false;print.disabled=pdf.disabled=word.disabled=true;$('.rich-summary').hidden=true;$('.show-preview').disabled=true;
  const isKey=kind.value==='key',docName=isKey?'Cevap anahtarı':'Öğrenci';
  for(const b of root.querySelectorAll('[data-doc]'))b.setAttribute('aria-pressed',String(b.dataset.doc===kind.value));
  $('.key-language-label').hidden=!isKey;pdf.textContent='PDF indir';print.textContent='Yazdır';word.textContent='Word indir';
  if(!isAuthorized()||!bank){frame.removeAttribute('srcdoc');$('.rich-question-list').replaceChildren();return}
  try{const selected=selection(),summary=inspectRichSelection(bank,selected);
   valid=true;$('.show-preview').disabled=false;$('.continue-preview').disabled=false;if(stage==='preview'){$('.rich-question-list').replaceChildren();const capacity=bookletMixCapacity(bank,selected);$('.set-number').textContent='Set '+(activeMix+1)+' · '+selected.version+' kitapçığı · '+(Object.keys(slotChoices).length?'Soru bazlı düzey':selected.level);$('.new-set').disabled=capacity<2;for(const b of root.querySelectorAll('[data-version]'))b.setAttribute('aria-pressed',String(b.dataset.version===selected.version));const html=renderRichDocument(bank,selected,identity(),isKey);
   const ticket=revision;
   frame.removeAttribute('srcdoc');
   try{
    const {keyLanguage,...paper}=selected;
    if(window.dmExamUse)await window.dmExamUse('written',paper);
   }catch(e){
    if(ticket===revision){setStage('questions');render();status.textContent=e.message;}
    return;
   }
   if(ticket!==revision||!isAuthorized())return;
   frame.srcdoc=html;queueDocuments(selected,isKey);}else{frame.removeAttribute('srcdoc');if(stage==='questions')renderQuestions(selected);}
   $('.summary-groups').textContent=summary.groups;$('.summary-items').textContent=summary.items;$('.summary-points').textContent=summary.total+'/100';$('.summary-equivalent').textContent=Object.keys(slotEdits).length?'Yapısal denk · inceleyin':'Denk';$('.rich-summary').hidden=stage==='program';
   status.textContent=(bank.program==='cyd'?'ÇYD · '+bookletScopeLabel(bank,selected)+' · ':'Standart İngilizce · ')+selected.grade+'. sınıf · '+selected.level+' düzey · '+selected.version+' kitapçığı · Öğretmen incelemesi gerekli.';
  }catch(e){valid=false;$('.show-preview').disabled=true;$('.continue-preview').disabled=true;print.disabled=pdf.disabled=word.disabled=true;status.textContent='Seçili senaryo hazırlanamadı: '+e.message;frame.removeAttribute('srcdoc')}
 }
 function renderQuestions(selected){
  const list=$('.rich-question-list'),rows=selectBooklet(bank,selected);
  $('.editor-version').value=selected.version;$('.editor-language').value=selected.keyLanguage;
  list.innerHTML=rows.map((g,i)=>{
   const options=slotOptions(bank,selected,i),levels=[...new Set(options.map(o=>o.level))],styles=options.filter(o=>o.level===g.level),active=options.find(o=>o.active);
   const alternatives=options.filter(o=>o.level===g.level&&o.label===active?.label&&o.id!==active?.id);
   return '<article class="rich-slot" data-slot="'+i+'"><div class="rich-slot-heading"><div><strong>'+ (i+1)+'. '+esc(g.title)+'</strong><small>'+esc(g.code)+' · '+g.points+' puan'+(slotEdits[selected.version+':'+i]?' · Elle düzenlendi':'')+'</small></div><button type="button" data-action="regenerate" '+(alternatives.length?'':'disabled')+'>↻ Başka soru</button></div><div class="rich-slot-options"><label>Zorluk<select data-action="level">'+LEVELS.map(l=>'<option '+(l===g.level?'selected ':'')+(!levels.includes(l)?'disabled ':'')+'value="'+esc(l)+'">'+esc(l)+(!levels.includes(l)?' · Hazır değil':'')+'</option>').join('')+'</select></label><label>Soru kalıbı<select data-action="template">'+styles.map((o,j)=>'<option '+(o.active?'selected ':'')+'value="'+esc(o.id)+'">'+esc(o.label+' · '+o.title+' ('+(j+1)+')')+'</option>').join('')+'</select></label></div><div class="rich-slot-preview" style="white-space:pre-line;overflow:auto">'+(g.source.type==='images'?esc(g.source.context):source(bank,g.source))+'</div><ol>'+g.items.map(a=>'<li>'+esc(a.prompt)+' <small>('+a.points+' p)</small></li>').join('')+'</ol><details><summary>Metin ve cevapları düzenle</summary><label>Özgün taslak kalıbı<select data-action="author-template"><option value="">Kalıp seç (isteğe bağlı)</option>'+authoringTemplates(g).map(t=>'<option value="'+t.id+'">'+esc(t.label)+'</option>').join('')+'</select></label><p class="rich-question-note">Taslak kalıbı seçersen ilk alt maddeyi kendi içerik ve cevabınla tamamla. Henüz hazır bir soru değildir.</p><label>Soru başlığı<input data-edit="title" maxlength="300" value="'+esc(g.title)+'"></label>'+(g.source.type==='text'?'<label>Kaynak metin<textarea data-edit="text" maxlength="2500">'+esc(g.source.text)+'</textarea></label>':'')+g.items.map((a,j)=>'<fieldset><legend>Alt madde '+(j+1)+' · '+a.points+' puan</legend><label>Soru / ölçüt<textarea data-prompt="'+j+'" maxlength="500">'+esc(a.prompt)+'</textarea></label><label>Beklenen cevap / ölçüt<textarea data-answer="'+j+'" maxlength="1500">'+esc(a.answer)+'</textarea></label></fieldset>').join('')+(g.kind==='write'?'<label>Örnek yanıt<textarea data-edit="model" maxlength="2500">'+esc(g.model)+'</textarea></label>':'')+'<div class="rich-slot-actions"><button type="button" data-action="save">Düzenlemeyi uygula</button><button type="button" data-action="reset" '+(slotEdits[selected.version+':'+i]?'':'disabled')+'>Aslına dön</button></div></details><details><summary>Puanlama ölçütü</summary>'+scoringLines(g,selected.keyLanguage).map(t=>'<p class="rich-slot-preview">'+esc(t)+'</p>').join('')+'</details></article>';
  }).join('');
  for(const card of list.querySelectorAll('[data-slot]')){
   const i=+card.dataset.slot,g=rows[i],options=slotOptions(bank,selected,i),active=options.find(o=>o.active);
   const replace=choice=>{
    if(!choice||choice.id===active?.id)return;
    if((slotEdits['A:'+i]||slotEdits['B:'+i])&&!window.confirm('Bu sorunun A/B düzenlemeleri kaldırılacak. Devam edilsin mi?')){renderQuestions(selected);return;}
    const next={...slotChoices,[i]:choice.id},edits={...slotEdits};delete edits['A:'+i];delete edits['B:'+i];
    try{inspectRichSelection(bank,{...selected,slotChoices:next,slotEdits:edits});slotChoices=next;slotEdits=edits;render();}catch(e){status.textContent=e.message;renderQuestions(selected);}
   };
   card.querySelector('[data-action="level"]').onchange=e=>replace(options.find(o=>o.level===e.target.value&&o.label===active?.label)||options.find(o=>o.level===e.target.value));
   card.querySelector('[data-action="template"]').onchange=e=>replace(options.find(o=>o.level===g.level&&o.id===e.target.value));
   card.querySelector('[data-action="regenerate"]').onclick=()=>{const cycle=options.filter(o=>o.level===g.level&&o.label===active?.label);replace(cycle[(cycle.findIndex(o=>o.active)+1)%cycle.length]);};
   card.querySelector('[data-action="author-template"]').onchange=e=>{
    const template=authoringTemplates(g).find(t=>t.id===e.target.value);
    if(template){card.querySelector('[data-prompt="0"]').value=template.stem;card.querySelector('[data-answer="0"]').value='';}
   };
   const key=selected.version+':'+i;
   card.querySelector('[data-action="save"]').onclick=()=>{
    const val=s=>card.querySelector(s)?.value;
    const edit={id:g.id,title:val('[data-edit="title"]'),text:val('[data-edit="text"]'),model:val('[data-edit="model"]'),items:g.items.map((_,j)=>({prompt:val('[data-prompt="'+j+'"]'),answer:val('[data-answer="'+j+'"]')}))};
    const next={...slotEdits,[key]:edit};
    if(val('[data-action="author-template"]')&&edit.items.some(x=>/\[[^\]]+\]/.test(x.prompt))){status.textContent='Özgün taslaktaki köşeli ayraçlı alanları tamamlayın.';return;}
    try{inspectRichSelection(bank,{...selected,slotEdits:next});slotEdits=next;render();}catch(e){status.textContent=e.message;}
   };
   card.querySelector('[data-action="reset"]').onclick=()=>{delete slotEdits[key];render();};
  }
 }
 function supportsDifficulty(candidate,distribution){
   try{const selected=selection(false,candidate,distribution);inspectRichSelection(bank,selected);bookletMixCapacity(bank,selected);return true;}catch{return false;}
 }
 function customDefault(candidate){return Object.values(bank.scenarios[grade.value]||{}).find(d=>supportsDifficulty(candidate,d));}
 function updateDifficulties(){
   const previous=level.value||'Orta',isCustom=national()&&mode.value==='custom';
   const available=LEVELS.filter(l=>isCustom?Boolean(customDefault(l)):supportsDifficulty(l));
   level.replaceChildren(...LEVELS.map(l=>{const o=new Option(l+(available.includes(l)?'':' · Hazırlanıyor'),l);o.disabled=!available.includes(l);return o;}));
   level.value=available.includes(previous)?previous:available.includes('Orta')?'Orta':available[0]||'';
   level.disabled=available.length===0;
   const message=available.length===3?'Her düzey için ayrı soru havuzu kullanılır.':available.length?'Bu senaryoda hazır düzey: '+available.join(', ')+'. Diğer düzeyler hazırlanmaktadır.':'Bu senaryo için kullanılabilir soru havuzu yok.';
   $('.level-help').textContent=message;
   $('.rich-subtitle').textContent='1. Dönem · 2. Yazılı'+(level.value?' · '+level.value+' düzey':'');
 }
 function configureCustom(){
   counts.replaceChildren(...Object.entries(cydCapacity(bank,+grade.value,level.value)).map(([code,max])=>{
     const label=document.createElement('label'),input=document.createElement('input');
     label.textContent=code+' (en çok '+max+') ';input.type='number';input.min='0';input.max=String(max);input.step='1';input.value='0';input.dataset.code=code;
     input.addEventListener('input',()=>{const n=[...counts.querySelectorAll('input')].reduce((a,x)=>a+(Number(x.value)||0),0);$('.count-status').textContent=n+' grup seçildi (4–20).';render()});
     label.append(input);return label;
   }));
   const first=customDefault(level.value)||{};
   for(const input of counts.querySelectorAll('input'))input.value=String(first[input.dataset.code]||0);
   $('.count-status').textContent=Object.values(first).reduce((a,n)=>a+n,0)+' grup seçildi (4–20).';
 }
 function configure(){
  activeMix=undefined;slotChoices={};slotEdits={};$('.rich-question-list').replaceChildren();
  const g=grade.value,isNational=national();
  $('.mode-label').hidden=!isNational;
  if(isNational){
   const profiles=Object.entries(bank.provincialProfiles||{}).filter(([,p])=>p.scenarios?.[g]);
   const prev=province.value;
   province.replaceChildren(...profiles.map(([id,p])=>new Option(p.province,id)));
   if(profiles.some(([id])=>id===prev))province.value=prev;
   mode.querySelector('option[value="official"]').disabled=!profiles.length;
   if(mode.value==='official'&&!profiles.length)mode.value='common';
   $('.province-label').hidden=mode.value!=='official';custom.hidden=mode.value!=='custom';$('.scenario-label').hidden=mode.value==='custom';
   if(mode.value!=='custom'){
    const scopes=mode.value==='official'?bank.provincialProfiles[province.value]?.scenarios?.[g]:bank.scenarios[g];
    scenario.replaceChildren(...Object.keys(scopes||{}).map(s=>new Option((mode.value==='official'?'Senaryo ':'Öneri seti ')+s,s)));
   }
  }else{
   $('.province-label').hidden=true;custom.hidden=true;$('.scenario-label').hidden=false;
   scenario.replaceChildren(...Object.keys(bank.scenarios[g]||{}).map(s=>new Option(scopeLabel(bank)+' '+s,s)));
  }
  updateDifficulties();if(isNational&&mode.value==='custom')configureCustom();
  render();
 }
 function load(value){
  if(!isAuthorized()||!value||value.term!==1||value.exam!==2||value.status!=='editorial-draft'||!Array.isArray(value.groups)||value.groups.length>3000||!value.scenarios)throw Error('Pilot paketi geçersiz');
  if(!['standard','cyd'].includes(value.program??'standard'))throw Error('Program geçersiz');if(value.groups.some(g=>g.source?.type==='images'))validateAtlas(value);bank=value;mode.value='common';level.value='Orta';grade.replaceChildren(...Object.keys(bank.scenarios).filter(g=>bank.program==='cyd'?[5,6,7,8].includes(+g):catalog[g]).map(g=>new Option(g+'. sınıf',g)));if(!grade.options.length)throw Error('Sınıf bulunamadı');ctrl.hidden=false;setStage('settings');configure();
 }
 function clear(){clearDownload();revision++;valid=false;bank=null;activeMix=undefined;slotChoices={};slotEdits={};$('.rich-question-list').replaceChildren();ctrl.hidden=true;setStage('program');$('.rich-summary').hidden=true;frame.removeAttribute('srcdoc');print.disabled=pdf.disabled=word.disabled=true;}
 const remote=$('.remote-program'),remoteLoad=$('.remote-load');
 if(remote&&remoteLoad){
  remote.replaceChildren(...availablePrograms.map(p=>new Option(p==='cyd'?'Çoklu Yabancı Dil (ÇYD)':'Standart İngilizce',p)));
  remote.onchange=()=>{gate.invalidate();clear();status.textContent='Seçtiğin programı açarak devam et.'};
  remoteLoad.onclick=async()=>{
   if(remoteLoad.disabled)return;let ticket;try{ticket=gate.begin();clear();status.textContent='Sınav programı yükleniyor…';remoteLoad.disabled=true;const value=await requestBank(remote.value);if(!gate.current(ticket))return;load(value)}
   catch(e){if(ticket===undefined||gate.current(ticket)){clear();status.textContent=e.message}}
  };
 }
 frame.onload=()=>{print.disabled=!isAuthorized()||!bank||!valid||!frame.hasAttribute('srcdoc')};
 print.onclick=()=>{if(isAuthorized()&&bank&&valid&&!print.disabled&&frame.hasAttribute('srcdoc'))frame.contentWindow.print()};
 function fileRecord(blob,selected,isKey,ext,ticket){
  if(!(blob instanceof Blob)||!blob.size)throw Error('Belge oluşturulamadı.');
  const levelSuffix=selected.slotChoices?'-Ozel':selected.level==='Kolay'?'-Kolay':selected.level==='Zor'?'-Zor':'';
  const name='DijiMedu-'+(selected.program==='cyd'?'CYD-':'')+selected.grade+(selected.mode==='custom'?'-Ozel':'-S'+selected.scenario)+levelSuffix+'-'+selected.version+(selected.mix===undefined?'':'-Set'+(selected.mix+1))+(isKey?'-Anahtar':'-Ogrenci')+'.'+ext;
  return {blob,name,ticket};
 }
 function current(ticket,loaded){return isAuthorized()&&bank===loaded&&revision===ticket&&valid;}
 async function generate(ext,loaded,selected,docIdentity,isKey,ticket){
  const blob=ext==='pdf'?await (await import('./exam-rich-pdf.mjs?v=32')).buildRichPdf(loaded,selected,docIdentity,isKey):
    (await import('./exam-rich-word.mjs?v=32')).buildRichDocx(loaded,selected,docIdentity,isKey);
  return fileRecord(blob,selected,isKey,ext,ticket);
 }
 function queueDocuments(selected,isKey){
  const ticket=revision,loaded=bank,docIdentity=identity();
  outputStatus.textContent='İndirme dosyaları hazırlanıyor…';
  warmTimer=setTimeout(async()=>{
   warmTimer=null;
   for(const [ext,button] of [['pdf',pdf],['docx',word]]){
    if(!current(ticket,loaded))return;
    try{
     const record=await generate(ext,loaded,selected,docIdentity,isKey,ticket);
     if(!current(ticket,loaded))return;
     cache.set(ext,record);button.disabled=false;
     if(ext==='pdf'){share.hidden=!canShareFile(record.blob,record.name)||pdfDownloadMethod(outputHost(),record.blob,record.name)==='share';share.disabled=share.hidden;}
    }catch(e){
     if(!current(ticket,loaded))return;
     button.disabled=false; // Retry the failed format on demand.
    }
   }
   if(current(ticket,loaded))outputStatus.textContent=cache.size===2?'Belgeler hazır. Tek dokunuşla indirebilirsiniz.':'Hazırlanamayan belgeyi indirme düğmesiyle tekrar deneyebilirsiniz.';
  },100);
 }
 async function exportDocument(button,ext,method='download'){
  if(!isAuthorized()||!bank||!valid||button.disabled)return;
  const ticket=revision,loaded=bank;
  const cached=cache.get(ext);
  if(cached?.ticket===ticket){deliver(cached,method);return;}
  button.disabled=true;outputStatus.textContent='Belge hazırlanıyor…';
  try{
   const record=await generate(ext,loaded,selection(),identity(),kind.value==='key',ticket);
   if(!current(ticket,loaded))return;
   cache.set(ext,record);deliver(record,method);
  }catch(e){if(current(ticket,loaded))outputStatus.textContent='Belge hazırlanamadı: '+e.message;}
  finally{if(current(ticket,loaded))button.disabled=false;}
 }
 pdf.onclick=()=>exportDocument(pdf,'pdf');word.onclick=()=>exportDocument(word,'docx');share.onclick=()=>exportDocument(share,'pdf','share');
 for(const b of root.querySelectorAll('[data-doc]'))b.onclick=()=>{kind.value=b.dataset.doc;render()};
 grade.onchange=mode.onchange=province.onchange=configure;
 scenario.onchange=()=>{activeMix=undefined;slotChoices={};slotEdits={};updateDifficulties();render();};
 level.onchange=()=>{activeMix=undefined;slotChoices={};slotEdits={};$('.rich-subtitle').textContent='1. Dönem · 2. Yazılı · '+level.value+' düzey';if(national()&&mode.value==='custom')configureCustom();render();};
 version.onchange=kind.onchange=render;
 if(initialBank)try{load(initialBank)}catch(e){status.textContent=e.message}
 else status.textContent=remote?'Ders programını seçerek devam et.':'Bu program için henüz özel havuz yayınlanmadı.';
 const dispose=()=>{gate.dispose();clear();root.hidden=true;root.replaceChildren()};dispose.refresh=()=>{if(bank)render()};return dispose;
}




