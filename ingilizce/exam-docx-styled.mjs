// Rich-styled OOXML Word (.docx) builder matching DijiMedu A4 PDF visual layout (shaded banners, bordered cards, tables, score boxes, Papi footer).
import {EXAM_FOOTER_TEXT,examPapiBytes,EXAM_PAPI_WIDTH,EXAM_PAPI_HEIGHT} from './exam-rich-brand.mjs?v=24';

const enc=new TextEncoder();
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\x00-\x08\x0b-\x1f]/g,'');

export function run(text,{size=21,bold=false,color='202F38'}={}){
 const rPr=`<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>${bold?'<w:b/>':''}<w:color w:val="${color}"/></w:rPr>`;
 return `<w:r>${rPr}<w:t xml:space="preserve">${esc(text).replaceAll('\n','</w:t><w:br/><w:t xml:space="preserve">')}</w:t></w:r>`;
}

export function para(text,{size=21,bold=false,color='202F38',after=80,before=0,align='left',borderBottom=null}={}){
 const bdr=borderBottom?`<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="${borderBottom}"/></w:pBdr>`:'';
 return `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}" w:line="260" w:lineRule="auto"/>${align!=='left'?`<w:jc w:val="${align}"/>`:''}${bdr}</w:pPr>${run(text,{size,bold,color})}</w:p>`;
}

function tblBorders(color='B2C2CA',sz=6){
 return `<w:tblBorders><w:top w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:left w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:bottom w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:right w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:insideH w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/><w:insideV w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/></w:tblBorders>`;
}

function cellMar(v=75,h=115){
 return `<w:tblCellMar><w:top w:w="${v}" w:type="dxa"/><w:left w:w="${h}" w:type="dxa"/><w:bottom w:w="${v}" w:type="dxa"/><w:right w:w="${h}" w:type="dxa"/></w:tblCellMar>`;
}

export function docHeader({title,subtitle,school,author,accent='1B6A6C'}){
 return [
  para(title,{size:28,bold:true,color:'172D46',after:40}),
  para(subtitle,{size:20,bold:true,color:accent,after:70}),
  para(school||'Okul: ...................................................................',{size:20,color:'202F38',after:40}),
  ...(author?[para(`Öğretmen: ${author}`,{size:19,color:'476273',after:50})]:[]),
  para('',{size:8,after:100,borderBottom:accent})
 ].join('');
}

export function studentMetaBar(note,{accent='1B6A6C',tint='EAF4F3',soft='F7FAFA'}={}){
 const w1=7400,w2=2600;
 return para('Adı Soyadı: ..............................................   Sınıf / Şube: .............   No: .............',{size:20,color:'202F38',after:90})+
 `<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblLayout w:type="fixed"/>${tblBorders('9DAEB0',6)}${cellMar(70,110)}</w:tblPr>`+
 `<w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${w2}"/></w:tblGrid>`+
 `<w:tr><w:trPr><w:cantSplit/></w:trPr>`+
 `<w:tc><w:tcPr><w:tcW w:w="${w1}" w:type="dxa"/><w:shd w:fill="${soft}"/></w:tcPr>${para(note,{size:18,color:accent,after:0})}</w:tc>`+
 `<w:tc><w:tcPr><w:tcW w:w="${w2}" w:type="dxa"/><w:shd w:fill="${tint}"/></w:tcPr>${para('Toplam: ___ / 100',{size:20,bold:true,color:'172D46',align:'center',after:0})}</w:tc>`+
 `</w:tr></w:tbl>`+para('',{size:8,after:90});
}

export function noticeBox(text,{accent='1B6A6C',tint='EAF4F3'}={}){
 return `<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblLayout w:type="fixed"/>${tblBorders('9DAEB0',6)}${cellMar(80,120)}</w:tblPr>`+
 `<w:tblGrid><w:gridCol w:w="10000"/></w:tblGrid>`+
 `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10000" w:type="dxa"/><w:shd w:fill="${tint}"/></w:tcPr>${para(text,{size:18,color:accent,after:0})}</w:tc></w:tr></w:tbl>`+
 para('',{size:8,after:80});
}

export function sectionBanner(leftText,rightText='',{tint='EAF4F3',accent='1B6A6C'}={}){
 const w1=rightText?8200:10000,w2=1800;
 return `<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblLayout w:type="fixed"/>${tblBorders('9DAEB0',6)}${cellMar(75,115)}</w:tblPr>`+
 `<w:tblGrid><w:gridCol w:w="${w1}"/>${rightText?`<w:gridCol w:w="${w2}"/>`:''}</w:tblGrid>`+
 `<w:tr><w:trPr><w:cantSplit/></w:trPr>`+
 `<w:tc><w:tcPr><w:tcW w:w="${w1}" w:type="dxa"/><w:shd w:fill="${tint}"/></w:tcPr>${para(leftText,{size:20,bold:true,color:'172D46',after:0})}</w:tc>`+
 (rightText?`<w:tc><w:tcPr><w:tcW w:w="${w2}" w:type="dxa"/><w:shd w:fill="${tint}"/></w:tcPr>${para(rightText,{size:19,bold:true,color:accent,align:'right',after:0})}</w:tc>`:'')+
 `</w:tr></w:tbl>`+para('',{size:6,after:50});
}

export function cardBox(innerXml,{fill='F7FAFA',border='D5E2E4'}={}){
 return `<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblLayout w:type="fixed"/>${tblBorders(border,6)}${cellMar(80,125)}</w:tblPr>`+
 `<w:tblGrid><w:gridCol w:w="10000"/></w:tblGrid>`+
 `<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="10000" w:type="dxa"/><w:shd w:fill="${fill}"/></w:tcPr>${innerXml}</w:tc></w:tr></w:tbl>`+
 para('',{size:6,after:60});
}

export function styledTable(headers,rows,widths,{headerFill='1B6A6C',headerColor='FFFFFF',altFill='F7FAFA',border='B2C2CA',cellSize=19}={}){
 const grid=widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('');
 const headRow=`<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>`+headers.map((h,i)=>
  `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/><w:shd w:fill="${headerFill}"/></w:tcPr>${para(h,{size:cellSize,bold:true,color:headerColor,after:0})}</w:tc>`
 ).join('')+'</w:tr>';
 const bodyRows=rows.map((r,ri)=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>`+r.map((val,ci)=>{
  const fill=ri%2===1?altFill:'FFFFFF';
  const isObj=val&&typeof val==='object';
  const text=isObj?val.text:val;
  const align=isObj&&val.align?val.align:'left';
  const bold=isObj&&val.bold?true:false;
  const color=isObj&&val.color?val.color:'202F38';
  return `<w:tc><w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/><w:shd w:fill="${fill}"/></w:tcPr>${para(text,{size:cellSize,bold,color,align,after:0})}</w:tc>`;
 }).join('')+'</w:tr>').join('');
 return `<w:tbl><w:tblPr><w:tblW w:w="10000" w:type="dxa"/><w:tblLayout w:type="fixed"/>${tblBorders(border,6)}${cellMar(65,95)}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${headRow}${bodyRows}</w:tbl>`+para('',{size:6,after:90});
}

function zipDocx(files){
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

export function packStyledDocx(bodyXml){
 const ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
 const relns='http://schemas.openxmlformats.org/package/2006/relationships',reltype='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
 const cy=300000,cx=Math.round(cy*EXAM_PAPI_WIDTH/EXAM_PAPI_HEIGHT);
 const icon=`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Papi"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Papi"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPapi"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
 const files={
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
  '_rels/.rels':`<Relationships xmlns="${relns}"><Relationship Id="rId1" Type="${reltype}officeDocument" Target="word/document.xml"/></Relationships>`,
  'word/document.xml':`<w:document ${ns}><w:body>${bodyXml}<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:bottom="920" w:left="720" w:right="720" w:footer="220"/></w:sectPr></w:body></w:document>`,
  'word/_rels/document.xml.rels':`<Relationships xmlns="${relns}"><Relationship Id="rIdFooter" Type="${reltype}footer" Target="footer1.xml"/></Relationships>`,
  'word/footer1.xml':`<w:ftr ${ns}><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="9DAEB0"/></w:pBdr><w:jc w:val="center"/></w:pPr>${icon}<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="17"/><w:color w:val="37555C"/></w:rPr><w:t xml:space="preserve">  ${esc(EXAM_FOOTER_TEXT)}</w:t></w:r></w:p></w:ftr>`,
  'word/_rels/footer1.xml.rels':`<Relationships xmlns="${relns}"><Relationship Id="rIdPapi" Type="${reltype}image" Target="media/papi.png"/></Relationships>`,
  'word/media/papi.png':examPapiBytes()
 };
 return zipDocx(files);
}
