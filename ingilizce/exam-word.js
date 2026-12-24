function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
// Uncompressed Open Packaging Convention archive.
function docx(blocks){
 const enc=new TextEncoder(),files={
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+blocks.map(([s,b])=>'<w:p><w:pPr>'+(b?'<w:keepNext/>':'')+'<w:spacing w:after="100"/></w:pPr><w:r>'+(b?'<w:rPr><w:b/></w:rPr>':'')+'<w:t>'+esc(s).replace(/[\x00-\x08\x0b-\x1f]/g,'').replaceAll('\n','</w:t><w:br/><w:t>')+'</w:t></w:r></w:p>').join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:bottom="850" w:left="850" w:right="850"/></w:sectPr></w:body></w:document>'
 };
 const body=[],dir=[],u=n=>[n&255,n>>>8&255],d=n=>[...u(n),...u(n>>>16)];
 for(const [name,s] of Object.entries(files)){
 const data=enc.encode(s),path=enc.encode(name);let crc=-1;
 for(const ch of data){crc^=ch;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const header=[...u(20),...d(0),...u(0),...u(33),...d(~crc),...d(data.length),...d(data.length),...u(path.length),...u(0)];
 dir.push(...d(0x02014b50),...u(20),...header,...d(0),...u(0),...d(0),...d(body.length),...path);
 body.push(...d(0x04034b50),...header,...path,...data);
 }
 return new Blob([new Uint8Array([...body,...dir,...d(0x06054b50),...d(0),...u(3),...u(3),...d(dir.length),...d(body.length),...u(0)])],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
