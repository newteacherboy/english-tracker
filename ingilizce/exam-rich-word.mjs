import {selectBooklet,studentProjection,bookletScopeLabel,bookletSetLabel,scoringLines,scoringIntro} from './exam-rich-core.mjs?v=27';
import {validateAtlas} from './exam-rich-ui.mjs?v=27';
import {EXAM_FOOTER_TEXT,examPapiBytes,EXAM_PAPI_WIDTH,EXAM_PAPI_HEIGHT} from './exam-rich-brand.mjs?v=24';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\x00-\x08\x0b-\x1f]/g,'');
const enc=new TextEncoder();
const p=(s,b=false)=>'<w:p><w:pPr><w:spacing w:after="70"/>'+''+'</w:pPr><w:r>'+(b?'<w:rPr><w:b/></w:rPr>':'')+'<w:t xml:space="preserve">'+e(s).replaceAll('\n','</w:t><w:br/><w:t xml:space="preserve">')+'</w:t></w:r></w:p>';
function tableLayout(count,width=9700){
 const w=Math.floor(width/count);
 return '<w:tblPr><w:tblW w:w="'+width+'" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="45" w:type="dxa"/><w:left w:w="75" w:type="dxa"/><w:bottom w:w="45" w:type="dxa"/><w:right w:w="75" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+Array(count).fill('<w:gridCol w:w="'+w+'"/>').join('')+'</w:tblGrid>';
}
function tbl(rows){
 const width=9700,w=Math.floor(width/rows[0].length);
 return '<w:tbl>'+tableLayout(rows[0].length,width)+rows.map((r,i)=>'<w:tr><w:trPr><w:cantSplit/></w:trPr>'+r.map(v=>'<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(i===0?'<w:shd w:fill="EDF1F1"/>':'')+'</w:tcPr>'+p(v)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';
}
function pic(bank,id,n,large=false){
 const [x,y,w,h]=bank.imageSheet.assets[id].rect,W=bank.imageSheet.width,H=bank.imageSheet.height;
 const cx=large?2600000:900000,cy=Math.round(cx*h/w),pr=(v,d)=>Math.round(v/d*100000);
 return '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+n+'" name="Picture '+n+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+n+'" name="Picture '+n+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:srcRect l="'+pr(x,W)+'" t="'+pr(y,H)+'" r="'+pr(W-x-w,W)+'" b="'+pr(H-y-h,H)+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
}
const sep='<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="40" w:lineRule="exact"/></w:pPr></w:p>';
const keep=html=>'<w:tbl>'+tableLayout(1,10000)+'<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10000" w:type="dxa"/></w:tcPr>'+html+'<w:p/></w:tc></w:tr></w:tbl>'+sep;
function zip(files){
 const chunks=[],dir=[],u=n=>[n&255,n>>>8&255],d=n=>[...u(n),...u(n>>>16)];let offset=0;
 for(const [name,value] of Object.entries(files)){
  const data=typeof value==='string'?enc.encode(value):value,path=enc.encode(name);let crc=-1;
  for(const ch of data){crc^=ch;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const hdr=[...u(20),...d(0),...u(0),...u(33),...d(~crc),...d(data.length),...d(data.length),...u(path.length),...u(0)];
  dir.push(new Uint8Array([...d(0x02014b50),...u(20),...hdr,...d(0),...u(0),...d(0),...d(offset),...path]));
  const prefix=new Uint8Array([...d(0x04034b50),...hdr,...path]);chunks.push(prefix,data);offset+=prefix.length+data.length;
 }
 const length=dir.reduce((a,b)=>a+b.length,0),count=dir.length;return new Blob([...chunks,...dir,new Uint8Array([...d(0x06054b50),...d(0),...u(count),...u(count),...d(length),...d(offset),...u(0)])],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
export function buildRichDocx(bank,selection,identity={},key=false){
 const compact=bank.scenarioSpecificGrades?.includes(selection.grade);
 let rows=selectBooklet(bank,selection);if(!key)rows=rows.map(studentProjection);
 const hasImages=!key&&rows.some(r=>r.source.type==='images'),bytes=hasImages?validateAtlas(bank):null;
 let n=0;
 function source(s){
  if(s.type==='text')return p(s.text);
  if(s.type==='table')return tbl([s.head,...s.rows]);
  if(s.type==='cards')return s.cards.map(([h,...rest])=>p(h,true)+p(rest.join('\n'))).join('');
  return p(s.context,true)+'<w:tbl>'+tableLayout(s.ids.length)+'<w:tr><w:trPr><w:cantSplit/></w:trPr>'+s.ids.map((id,i)=>'<w:tc><w:tcPr><w:tcW w:w="'+Math.floor(9700/s.ids.length)+'" w:type="dxa"/></w:tcPr>'+pic(bank,id,++n,s.ids.length===1)+p(String.fromCharCode(65+i),true)+'</w:tc>').join('')+'</w:tr></w:tbl>';
 }
 let content=p(selection.grade+'. SINIF İNGİLİZCE DERSİ'+(selection.program==='cyd'?' · ÇYD':'')+(key?(selection.keyLanguage==='en'?' • ANSWER KEY':' • CEVAP ANAHTARI'):''),true)+p('2026–2027 · 1. Dönem 2. Yazılı · '+bookletScopeLabel(bank,selection)+' · Kitapçık '+selection.version+bookletSetLabel(selection),true)+p(identity.school||'Okul: ...................................................................')+(identity.author?p('Öğretmen: '+identity.author):'');
 content+=key?p(scoringIntro(selection.keyLanguage)):p('Adı Soyadı: ................................................... Sınıf / Şube: ............. No: .............')+p('Toplam: ___ / 100',true)+sep;
 content+=rows.map((g,i)=>(key?html=>html+sep:keep)(p((i+1)+'. '+g.title+'    '+(key?'':'___ / ')+g.points+' pt',true)+(key?p(g.code)+(g.teacherScript?p((selection.keyLanguage==='en'?'Teacher script (do not distribute): ':'Öğretmen okuma metni (öğrenciye verilmez): ')+g.teacherScript):'')+scoringLines(g,selection.keyLanguage).map(t=>p(t)).join('')+(g.model?p((selection.keyLanguage==='en'?'Sample response: ':'Örnek yanıt: ')+g.model):''):source(g.source)+(g.kind==='write'?g.items.map(a=>p('• '+a.prompt+' ['+a.points+' pt]')).join('')+p('........................................................................................................................').repeat(g.responseLines||5):g.kind==='tablefill'?tbl([['Lesson time','Subject'],...g.items.map(a=>[a.prompt,'................................................'])]):g.items.map((a,j)=>p((g.items.length>1?String.fromCharCode(97+j)+') ':'')+a.prompt.replace(/_{5,}/g,'_______________')+' ['+a.points+' pt]')+(!a.prompt.includes('_____')?p('........................................................................................................................'):'')).join(''))))).join('');
 if(compact)content=content.replaceAll('<w:spacing w:after="70"/>','<w:spacing w:after="90" w:line="290" w:lineRule="auto"/>').replaceAll('<w:r><w:rPr><w:b/></w:rPr>','<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="22"/><w:b/></w:rPr>').replaceAll('<w:r><w:t','<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="22"/></w:rPr><w:t');
 return brandedPackage(content,bytes);
}
// The existing custom written and speaking editor uses the same footer packaging.
export function buildLegacyExamDocx(blocks){return brandedPackage(blocks.map(([text,bold])=>p(text,bold)).join(''),null);}
function brandedPackage(content,bytes){
 const ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
 const files={'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':'<w:document '+ns+'><w:body>'+content+'<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:bottom="1050" w:left="850" w:right="850" w:footer="220"/></w:sectPr></w:body></w:document>'};
 const relns='http://schemas.openxmlformats.org/package/2006/relationships',reltype='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
 files['word/_rels/document.xml.rels']='<Relationships xmlns="'+relns+'"><Relationship Id="rIdFooter" Type="'+reltype+'footer" Target="footer1.xml"/>'+(bytes?'<Relationship Id="rId1" Type="'+reltype+'image" Target="media/atlas.png"/>':'')+'</Relationships>';
 const cy=320000,cx=Math.round(cy*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT);
 const icon='<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="1" name="Papi"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Papi"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPapi"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
 files['word/footer1.xml']='<w:ftr '+ns+'><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/><w:pBdr><w:top w:val="single" w:sz="4" w:color="9DAEB0" w:space="3"/></w:pBdr></w:pPr>'+icon+'<w:r><w:rPr><w:sz w:val="18"/><w:color w:val="37555C"/></w:rPr><w:t xml:space="preserve">  '+e(EXAM_FOOTER_TEXT)+'</w:t></w:r></w:p></w:ftr>';
 files['word/_rels/footer1.xml.rels']='<Relationships xmlns="'+relns+'"><Relationship Id="rIdPapi" Type="'+reltype+'image" Target="media/papi.png"/></Relationships>';
 files['word/media/papi.png']=examPapiBytes();
 if(bytes)files['word/media/atlas.png']=bytes;
 return zip(files);
}


