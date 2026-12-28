import {writtenTag,customTag} from './exam-outcomes.mjs';
// Styled OOXML Word (.docx) builders matching exam-rich-pdf.mjs A4 visual layout.
import {selectBooklet,studentProjection,bookletScopeLabel,bookletSetLabel,scoringLines,scoringIntro,readingWritingSheet,writtenScoreLabel,writtenResponseMode,writtenAnswerLines,writtenFormRows,writtenVisualSource,writtenRuleRows} from './exam-rich-core.mjs?v=31';
import {validateAtlas} from './exam-rich-ui.mjs?v=32';
import {EXAM_FOOTER_TEXT,examPapiBytes,EXAM_PAPI_WIDTH,EXAM_PAPI_HEIGHT} from './exam-rich-brand.mjs?v=24';

const enc=new TextEncoder();
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\x00-\x08\x0b-\x1f]/g,'');

const INK='202F38',HEAD='172D46',BRAND='37555C',LINE='9DAEB0',TINT='EEF3F3',SOFT='F7F9F9';
const PAGE_W=10000;

function run(text,{size=21,bold=false,color=INK}={}){
 return `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${bold?'<w:b/>':''}<w:color w:val="${color}"/></w:rPr><w:t xml:space="preserve">${e(text).replaceAll('\n','</w:t><w:br/><w:t xml:space="preserve">')}</w:t></w:r>`;
}

function p(text,{size=21,bold=false,color=INK,after=80,before=0,align='left',keepNext=false,borderBottom=null,line=260}={}){
 const bdr=borderBottom?`<w:pBdr><w:bottom w:val="single" w:sz="${borderBottom.sz||8}" w:space="${borderBottom.space||3}" w:color="${borderBottom.color||LINE}"/></w:pBdr>`:'';
 return `<w:p><w:pPr>${keepNext?'<w:keepNext/>':''}<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>${align!=='left'?`<w:jc w:val="${align}"/>`:''}${bdr}</w:pPr>${run(text,{size,bold,color})}</w:p>`;
}

function spacer(after=70){
 return `<w:p><w:pPr><w:spacing w:before="0" w:after="${after}" w:line="40" w:lineRule="exact"/></w:pPr></w:p>`;
}

function borders(color=LINE,sz=6){
 return `<w:tblBorders><w:top w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:left w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:bottom w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:right w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:insideH w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:insideV w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/></w:tblBorders>`;
}

function cellMar(v=70,h=110){
 return `<w:tblCellMar><w:top w:w="${v}" w:type="dxa"/><w:left w:w="${h}" w:type="dxa"/><w:bottom w:w="${v}" w:type="dxa"/><w:right w:w="${h}" w:type="dxa"/></w:tblCellMar>`;
}

function blankLines(count=1,reading=false){
 return Array.from({length:count},()=>`<w:p><w:pPr><w:spacing w:before="140" w:after="60" w:line="240" w:lineRule="auto"/><w:pBdr><w:bottom w:val="${reading?'dotted':'single'}" w:sz="4" w:space="1" w:color="${LINE}"/>${reading?'<w:between w:val="dotted" w:sz="4" w:space="1" w:color="9DAEB0"/>':''}</w:pBdr></w:pPr><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve"> </w:t></w:r></w:p>`).join('');
}

function noticeBox(text,{fill=TINT,color=BRAND}={}){
 return `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(LINE,6)}${cellMar(75,115)}</w:tblPr>`+
  `<w:tblGrid><w:gridCol w:w="${PAGE_W}"/></w:tblGrid>`+
  `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${PAGE_W}" w:type="dxa"/><w:shd w:fill="${fill}"/></w:tcPr>${p(text,{size:19,color,after:0})}</w:tc></w:tr></w:tbl>`+
  spacer(70);
}

function docHeader({title,subtitle,school,author,key,keyNote,compact=false,reading=false}){
 const parts=[
  ...(reading?[p('2026–2027 ACADEMIC YEAR',{size:20,bold:true,color:BRAND,after:40}),p(school||'................................................................. SECONDARY SCHOOL',{size:20,after:65})]:[]),
  p(title,{size:compact?26:28,bold:true,color:HEAD,after:40}),
  p(subtitle,{size:20,bold:true,color:BRAND,after:65}),
  ...(reading?[]:[p(school||'Okul: ...................................................................',{size:20,color:INK,after:40})]),
  ...(author?[p((reading?'Teacher: ':'Öğretmen: ')+author,{size:19,color:BRAND,after:45})]:[])
 ];
 if(key){
  parts.push(noticeBox(keyNote||'Eşdeğer doğru cevaplar kabul edilir. Alt madde puanları belirtilmiştir.'));
 }else{
  parts.push(p(reading?'Name / Surname: ..............................................   Class: .............   Number: .............':'Adı Soyadı: ..............................................   Sınıf / Şube: .............   No: .............',{size:20,color:INK,after:70}));
  const w1=7500,w2=2500;
  parts.push(
   `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>${cellMar(55,100)}</w:tblPr>`+
   `<w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${w2}"/></w:tblGrid>`+
   `<w:tr><w:trPr><w:cantSplit/></w:trPr>`+
   `<w:tc><w:tcPr><w:tcW w:w="${w1}" w:type="dxa"/></w:tcPr>${p('',{size:8,after:0})}</w:tc>`+
   `<w:tc><w:tcPr><w:tcW w:w="${w2}" w:type="dxa"/><w:shd w:fill="${TINT}"/><w:tcBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="${LINE}"/><w:left w:val="single" w:sz="6" w:space="0" w:color="${LINE}"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="${LINE}"/><w:right w:val="single" w:sz="6" w:space="0" w:color="${LINE}"/></w:tcBorders></w:tcPr>${p(reading?'TOTAL: ___ / 100':'Toplam: ___ / 100',{size:20,bold:true,color:HEAD,align:'center',after:0})}</w:tc>`+
   `</w:tr></w:tbl>`
  );
 }
 parts.push(p('',{size:6,after:110,borderBottom:{sz:10,space:3,color:BRAND}}));
 return parts.join('');
}

function questionBanner(leftText,rightText){
 const w1=8300,w2=1700;
 return `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(LINE,6)}${cellMar(70,115)}</w:tblPr>`+
  `<w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${w2}"/></w:tblGrid>`+
  `<w:tr><w:trPr><w:cantSplit/></w:trPr>`+
  `<w:tc><w:tcPr><w:tcW w:w="${w1}" w:type="dxa"/><w:shd w:fill="${TINT}"/></w:tcPr>${p(leftText,{size:22,bold:true,color:HEAD,after:0,keepNext:true})}</w:tc>`+
  `<w:tc><w:tcPr><w:tcW w:w="${w2}" w:type="dxa"/><w:shd w:fill="${TINT}"/></w:tcPr>${p(rightText,{size:20,bold:true,color:BRAND,align:'right',after:0,keepNext:true})}</w:tc>`+
  `</w:tr></w:tbl>`+spacer(55);
}

function boxCard(innerXml,{fill=SOFT,border=LINE}={}){
 return `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(border,6)}${cellMar(80,120)}</w:tblPr>`+
  `<w:tblGrid><w:gridCol w:w="${PAGE_W}"/></w:tblGrid>`+
  `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${PAGE_W}" w:type="dxa"/><w:shd w:fill="${fill}"/></w:tcPr>${innerXml}</w:tc></w:tr></w:tbl>`+
  spacer(60);
}

function styledTbl(rows,{widths=null,minRowH=0,cellSize=19}={}){
 if(!rows.length)return '';
 const cols=rows[0].length;
 const colW=widths||Array(cols).fill(Math.floor(PAGE_W/cols));
 const grid=colW.map(w=>`<w:gridCol w:w="${w}"/>`).join('');
 const body=rows.map((r,ri)=>{
  const isHead=ri===0;
  const hPr=minRowH&&!isHead?`<w:trHeight w:val="${minRowH}" w:hRule="atLeast"/>`:'';
  return `<w:tr><w:trPr><w:cantSplit/>${isHead?'<w:tblHeader/>':''}${hPr}</w:trPr>`+
   r.map((val,ci)=>`<w:tc><w:tcPr><w:tcW w:w="${colW[ci]}" w:type="dxa"/>${isHead?`<w:shd w:fill="${TINT}"/>`:''}</w:tcPr>${p(val,{size:cellSize,bold:isHead,color:isHead?HEAD:INK,after:0})}</w:tc>`).join('')+
   `</w:tr>`;
 }).join('');
 return `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(LINE,6)}${cellMar(65,95)}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`+spacer(70);
}

function pic(bank,id,n,large=false){
 const [x,y,w,h]=bank.imageSheet.assets[id].rect,W=bank.imageSheet.width,H=bank.imageSheet.height;
 const cx=large?2600000:1150000,cy=Math.round(cx*h/w),pr=(v,d)=>Math.round(v/d*100000);
 return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="40" w:after="40"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Picture ${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="Picture ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:srcRect l="${pr(x,W)}" t="${pr(y,H)}" r="${pr(W-x-w,W)}" b="${pr(H-y-h,H)}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function zip(files){
 const chunks=[],dir=[],u=n=>[n&255,n>>>8&255],d=n=>[...u(n),...u(n>>>16)];let offset=0;
 for(const [name,value] of Object.entries(files)){
  const data=typeof value==='string'?enc.encode(value):value,path=enc.encode(name);let crc=-1;
  for(const ch of data){crc^=ch;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const hdr=[...u(20),...d(0),...u(0),...u(33),...d(~crc),...d(data.length),...d(data.length),...u(path.length),...u(0)];
  dir.push(new Uint8Array([...d(0x02014b50),...u(20),...hdr,...d(0),...u(0),...d(0),...d(offset),...path]));
  const prefix=new Uint8Array([...d(0x04034b50),...hdr,...path]);chunks.push(prefix,data);offset+=prefix.length+data.length;
 }
 const length=dir.reduce((a,b)=>a+b.length,0),count=dir.length;
 return new Blob([...chunks,...dir,new Uint8Array([...d(0x06054b50),...d(0),...u(count),...u(count),...d(length),...d(offset),...u(0)])],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}

export function buildRichDocx(bank,selection,identity={},key=false){
 const compact=bank.scenarioSpecificGrades?.includes(selection.grade),reading=readingWritingSheet(bank,selection,key);
 let rows=selectBooklet(bank,selection);if(!key)rows=rows.map(studentProjection);
 const hasImages=!key&&rows.some(r=>r.source.type==='images'),bytes=hasImages?validateAtlas(bank):null;
 let n=0;
 function source(s){
  if(s.type==='text')return boxCard(p(s.text,{size:20,after:0}));
  if(s.type==='table')return styledTbl([s.head,...s.rows],{cellSize:s.head.length>8?17:19});
  if(s.type==='cards'&&reading){
   let out='';
   for(let i=0;i<s.cards.length;){
    const cols=s.layout==='step-strip'&&i===0?1:s.layout==='step-strip'||s.layout==='timeline'?4:2;
    const cards=s.cards.slice(i,i+cols),cw=Math.floor(PAGE_W/cards.length);i+=cols;
    out+=`<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(LINE,5)}${cellMar(90,130)}</w:tblPr><w:tblGrid>${cards.map(()=>`<w:gridCol w:w="${cw}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${cards.map(([title,...rest])=>`<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:shd w:fill="${SOFT}"/></w:tcPr>${p(title,{size:20,bold:true,color:HEAD,after:80})}${rest.map(t=>p(t,{size:20,after:55})).join('')}</w:tc>`).join('')}</w:tr></w:tbl>`+spacer(70);
   }
   return out;
  }
  if(s.type==='cards'){
   return s.cards.map(([title,...rest])=>
    `<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(LINE,6)}${cellMar(65,110)}</w:tblPr>`+
    `<w:tblGrid><w:gridCol w:w="${PAGE_W}"/></w:tblGrid>`+
    `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${PAGE_W}" w:type="dxa"/><w:shd w:fill="${TINT}"/></w:tcPr>${p(title,{size:20,bold:true,color:HEAD,after:0})}</w:tc></w:tr>`+
    `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${PAGE_W}" w:type="dxa"/><w:shd w:fill="${SOFT}"/></w:tcPr>${p(rest.join('\n'),{size:20,after:0})}</w:tc></w:tr>`+
    `</w:tbl>`+spacer(55)
   ).join('');
  }
  let out=p(s.context,{size:21,bold:true,color:HEAD,after:60});
  for(let start=0;start<s.ids.length;start+=4){
   const chunk=s.ids.slice(start,start+4),cw=Math.floor(PAGE_W/chunk.length);
   out+=`<w:tbl><w:tblPr><w:tblW w:w="${PAGE_W}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${borders(LINE,4)}${cellMar(50,70)}</w:tblPr>`+
    `<w:tblGrid>${chunk.map(()=>`<w:gridCol w:w="${cw}"/>`).join('')}</w:tblGrid>`+
    `<w:tr><w:trPr><w:cantSplit/></w:trPr>`+
    chunk.map((id,j)=>`<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${pic(bank,id,++n,s.ids.length===1)}${p(String.fromCharCode(65+start+j),{size:20,bold:true,color:HEAD,align:'center',after:20})}</w:tc>`).join('')+
    `</w:tr></w:tbl>`+spacer(65);
  }
  return out;
 }

 let content=docHeader({
  title:reading?'GRADE '+selection.grade+' / TERM 1 – EXAM 2 / READING & WRITING':selection.grade+'. SINIF İNGİLİZCE DERSİ'+(selection.program==='cyd'?' · ÇYD':'')+(key?(selection.keyLanguage==='en'?' — ANSWER KEY':' — CEVAP ANAHTARI'):''),
  subtitle:(reading?'':'2026–2027 · 1. Dönem 2. Yazılı · ')+bookletScopeLabel(bank,selection)+(reading?' · BOOKLET ':' · Kitapçık ')+selection.version+bookletSetLabel(selection),
  school:identity.school,
  author:identity.author,
  key,
  keyNote:scoringIntro(selection.keyLanguage),
  compact,reading
 });

 const itemSz=compact?22:21;
 content+=rows.map((g,i)=>{
  let body=reading?p((i+1)+'. '+g.title+'  '+writtenScoreLabel(g),{size:23,bold:true,color:HEAD,after:95,keepNext:true,borderBottom:{sz:4,space:3,color:LINE}}):questionBanner((i+1)+'. '+g.title,(key?'':'___ / ')+g.points+' pt');
  if(key){
   body+=p(g.code,{size:18,bold:true,color:BRAND,after:55});
   if(g.teacherScript)body+=boxCard(p((selection.keyLanguage==='en'?'Teacher script (do not distribute): ':'Öğretmen okuma metni (öğrenciye verilmez): ')+g.teacherScript,{size:19,color:INK,after:0}));
   body+=scoringLines(g,selection.keyLanguage).map(t=>p(t,{size:itemSz,after:55})).join('');
   if(g.model)body+=boxCard(p((selection.keyLanguage==='en'?'Sample response: ':'Örnek yanıt: ')+g.model,{size:20,color:INK,after:0}),{fill:TINT});
  }else{
   const rules=writtenRuleRows(g);
   if(rules)body+=styledTbl([rules.head,...rules.rows],{widths:[3400,1900,4700],minRowH:680,cellSize:20});
   else body+=source(reading?writtenVisualSource(g):g.source);
   if(rules){}
   else if(g.kind==='write'){
    body+=reading?p(g.items.map(a=>a.prompt+' ['+a.points+' pt]').join('  ·  '),{size:20,after:70}):g.items.map(a=>p('• '+a.prompt+' ['+a.points+' pt]',{size:20,after:35})).join('');
    body+=blankLines(reading?writtenAnswerLines(g):g.responseLines||5,reading);
   }else if(reading&&writtenResponseMode(g)==='form'){
    body+=styledTbl([['Information','Your answer'],...writtenFormRows(g)],{widths:[4600,5400],minRowH:580,cellSize:20});
   }else if(g.kind==='tablefill'){
    body+=styledTbl([['Lesson time','Subject'],...g.items.map(a=>[a.prompt+' ['+a.points+']',''])],{widths:[4600,5400],minRowH:440,cellSize:19});
   }else{
    body+=g.items.map((a,j)=>{
     const qText=(g.items.length>1?String.fromCharCode(97+j)+') ':'')+a.prompt.replace(/_{5,}/g,'_______________')+' ['+a.points+' pt]';
     return p(qText,{size:itemSz,after:a.prompt.includes('_____')?85:30})+(!a.prompt.includes('_____')?blankLines(1,reading):'');
    }).join('');
   }
  }
  body+=p(writtenTag(bank,selection,g,i),{size:17,color:BRAND,after:35});
  if(reading)return '<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>'+cellMar(0,0)+'</w:tblPr><w:tblGrid><w:gridCol w:w="10000"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10000" w:type="dxa"/></w:tcPr>'+body+spacer(40)+'</w:tc></w:tr></w:tbl>'+spacer(45);
  return body+spacer(110);
 }).join('');

 return brandedPackage(content,bytes);
}

export function buildCustomWrittenDocx(spec){
 const key=!!spec.key,rows=Array.isArray(spec.rows)?spec.rows:[];
 if(!rows.length)throw Error('Yazdırılacak soru bulunamadı.');
 const scopeLabel=spec.customCounts?'Zümre Dağılımı':'Senaryo '+spec.scenario;
 const purposeLabel=spec.purpose&&spec.purpose!=='Yazılı provası'?' · '+spec.purpose:'';

 let content=docHeader({
  title:spec.grade+'. SINIF İNGİLİZCE DERSİ'+(key?' — CEVAP ANAHTARI':''),
  subtitle:'2026–2027 · 1. Dönem '+spec.exam+'. Yazılı · '+scopeLabel+purposeLabel+' · Kitapçık '+spec.version,
  school:spec.school,
  author:spec.author,
  key,
  keyNote:'Öğretmen cevap anahtarı · Eşdeğer doğru cevaplar kabul edilir. Ölçüt başına tam puan, kısmi karşılıkta yarım puan verilir.'
 });

 function promptXml(promptText){
  const text=String(promptText??'').trim(),lines=text.split('\n');
  const tableLines=lines.filter(x=>x.includes(' | '));
  let out='';
  if(text.startsWith('Survey of 20 students')){
   out+=styledTbl([['Class Music Survey (20 students)','Students'],['Pop','9'],['Rock','7'],['Jazz','4']],{widths:[7600,2400],cellSize:19});
  }
  if(tableLines.length){
   const parsed=tableLines.map(x=>x.split(' | ').map(y=>y.trim()));
   const colCount=Math.max(...parsed.map(r=>r.length));
   const normalized=parsed.map(r=>Array.from({length:colCount},(_,i)=>r[i]||''));
   out+=styledTbl(normalized,{cellSize:colCount>6?17:19});
   const rest=lines.filter(x=>!tableLines.includes(x)).join('\n').trim();
   if(rest)out+=p(rest,{size:21,after:60});
  }else{
   out+=boxCard(p(text,{size:21,after:0}));
  }
  return out;
 }

 content+=rows.map((r,i)=>{
  const headLabel=(i+1)+'. '+(r.theme?r.theme:'Soru '+(i+1))+(key&&r.code?' · '+r.code:'');
  let body=questionBanner(headLabel,(key?'':'___ / ')+r.points+' pt');
  if(key){
   const [c1='',c2='']=String(r.criteria||'').split(';').map(s=>s.trim());
   body+=boxCard(p('Örnek yanıt: '+r.answer,{size:20,after:0}));
   body+=styledTbl(
    [['Değerlendirme ölçütü','Puan'],[c1||'İçerik ve doğruluk',Math.ceil(r.points/2)+' pt'],[c2||'Dil kullanımı ve ifade',Math.floor(r.points/2)+' pt']],
    {widths:[8200,1800],cellSize:19}
   );
  }else{
   body+=promptXml(r.prompt)+blankLines(r.lines||3);
  }
  if(r.code)body+=p(customTag(spec,r),{size:17,color:BRAND,after:35});
  return body+spacer(100);
 }).join('');

 return brandedPackage(content,null);
}

// Fallback styled builder for legacy block arrays.
export function buildLegacyExamDocx(blocks){
 return brandedPackage(blocks.map(([text,bold])=>p(text,{size:21,bold,color:bold?HEAD:INK,after:75})).join(''),null);
}

function brandedPackage(content,bytes){
 const ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
 const files={
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
  '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':`<w:document ${ns}><w:body>${content}<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:bottom="920" w:left="720" w:right="720" w:footer="220"/></w:sectPr></w:body></w:document>`
 };
 const relns='http://schemas.openxmlformats.org/package/2006/relationships',reltype='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
 files['word/_rels/document.xml.rels']='<Relationships xmlns="'+relns+'"><Relationship Id="rIdFooter" Type="'+reltype+'footer" Target="footer1.xml"/>'+(bytes?'<Relationship Id="rId1" Type="'+reltype+'image" Target="media/atlas.png"/>':'')+'</Relationships>';
 const cy=300000,cx=Math.round(cy*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT);
 const icon=`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Papi"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Papi"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPapi"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
 files['word/footer1.xml']=`<w:ftr ${ns}><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/><w:pBdr><w:top w:val="single" w:sz="6" w:color="${LINE}" w:space="4"/></w:pBdr></w:pPr>${icon}<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="17"/><w:color w:val="${BRAND}"/></w:rPr><w:t xml:space="preserve">  ${e(EXAM_FOOTER_TEXT)}</w:t></w:r></w:p></w:ftr>`;
 files['word/_rels/footer1.xml.rels']='<Relationships xmlns="'+relns+'"><Relationship Id="rIdPapi" Type="'+reltype+'image" Target="media/papi.png"/></Relationships>';
 files['word/media/papi.png']=examPapiBytes();
 if(bytes)files['word/media/atlas.png']=bytes;
 return zip(files);
}


