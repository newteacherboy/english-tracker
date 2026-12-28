/* Diji-Medu Öğretmen Premium Pro — 2026-2027 Yıllık Plan Word (.docx) & Yazdır/PDF Dışa Aktarıcı
 * Sıfır dış bağımlılık (saf JS OPC ZIP + OOXML Landscape A4).
 */
(function (global) {
  'use strict';

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeZip(entries) {
    const enc = new TextEncoder();
    const files = entries.map(([name, content]) => ({
      nameBytes: enc.encode(name),
      data: typeof content === 'string' ? enc.encode(content) : content,
    }));
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const f of files) {
      const crc = crc32(f.data);
      const lh = new Uint8Array(30 + f.nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x599c, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, f.data.length, true);
      lv.setUint32(22, f.data.length, true);
      lv.setUint16(26, f.nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(f.nameBytes, 30);
      localParts.push(lh, f.data);

      const ch = new Uint8Array(46 + f.nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x599c, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, f.data.length, true);
      cv.setUint32(24, f.data.length, true);
      cv.setUint16(28, f.nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(f.nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + f.data.length;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const total = offset + centralSize + eocd.length;
    const out = new Uint8Array(total);
    let pos = 0;
    for (const part of localParts) { out.set(part, pos); pos += part.length; }
    for (const part of centralParts) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return out;
  }

  function escXml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugifyFile(plan) {
    const map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U' };
    const clean = String(plan.title || plan.id || 'Yillik-Plan')
      .replace(/[çğıöşüÇĞİÖŞÜ]/g, ch => map[ch] || ch)
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `DijiMedu-${plan.academicYear || '2026-2027'}-${clean}.docx`;
  }

  function wParagraph(text, opts = {}) {
    const align = opts.align ? `<w:jc w:val="${opts.align}"/>` : '';
    const before = opts.before != null ? opts.before : 20;
    const after = opts.after != null ? opts.after : 20;
    const bold = opts.bold ? '<w:b/>' : '';
    const italic = opts.italic ? '<w:i/>' : '';
    const color = opts.color ? `<w:color w:val="${opts.color}"/>` : '';
    const sz = opts.size ? `<w:sz w:val="${opts.size}"/><w:szCs w:val="${opts.size}"/>` : '<w:sz w:val="17"/><w:szCs w:val="17"/>';
    const lines = String(text || '').split('\n');
    const runs = lines.map((line, i) => {
      const br = i > 0 ? '<w:br/>' : '';
      return `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${bold}${italic}${color}${sz}</w:rPr>${br}<w:t xml:space="preserve">${escXml(line)}</w:t></w:r>`;
    }).join('');
    return `<w:p><w:pPr>${align}<w:spacing w:before="${before}" w:after="${after}" w:line="220" w:lineRule="auto"/></w:pPr>${runs}</w:p>`;
  }

  function wCell(paragraphsXml, widthTwips, opts = {}) {
    const fill = opts.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${opts.fill}"/>` : '';
    const vAlign = `<w:vAlign w:val="${opts.vAlign || 'top'}"/>`;
    const gridSpan = opts.span ? `<w:gridSpan w:val="${opts.span}"/>` : '';
    return `<w:tc><w:tcPr><w:tcW w:w="${widthTwips}" w:type="dxa"/>${gridSpan}${fill}${vAlign}<w:tcMar><w:top w:w="70" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tcMar></w:tcPr>${paragraphsXml || '<w:p/>'}</w:tc>`;
  }

  function buildDocxBytes(plan, meta = {}) {
    const school = (meta.school || '.................................................. OKULU').trim();
    const teacher = (meta.teacher || '........................................').trim();
    const principal = (meta.principal || '........................................').trim();
    const approvalDate = (meta.approvalDate || '.... / 09 / 2026').trim();

    // Landscape A4: 16838 x 11906 twips, margins 650 twips -> usable width ~ 15538 twips
    const colWidths = [950, 1550, 620, 2150, 4768, 2750, 2750];
    const totalW = colWidths.reduce((a, b) => a + b, 0);

    const headers = ['AY', 'HAFTA / TARİH', 'SAAT', 'ÜNİTE / TEMA', 'KAZANIMLAR / ÖĞRENME ÇIKTILARI', 'KELİME & DİL BİLGİSİ', 'ETKİNLİKLER, ÖLÇME & BELİRLİ GÜNLER'];
    const headerRow = `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>` +
      headers.map((h, i) => wCell(wParagraph(h, { bold: true, color: 'FFFFFF', size: 17, align: i < 3 ? 'center' : 'left' }), colWidths[i], { fill: '4B2B9E', vAlign: 'center' })).join('') +
      `</w:tr>`;

    const bodyRows = (plan.weeks || []).map((w, idx) => {
      if (w.isHoliday) {
        const holText = `${w.month || ''} · ${w.dateLabel || ''} — ${w.holidayName || w.theme || 'Resmî Tatil'}`;
        return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${wCell(wParagraph(holText, { bold: true, color: '8A4B08', size: 18, align: 'center' }), totalW, { fill: 'FFF4DB', span: 7, vAlign: 'center' })}</w:tr>`;
      }
      const fill = idx % 2 === 1 ? 'F8F6FF' : 'FFFFFF';
      const weekStr = (w.weekNo ? `${w.weekNo}. Hafta\n` : '') + (w.dateLabel || '');
      const themeParas = [wParagraph(w.theme || '', { bold: true, size: 16, color: '241747' })];
      if (w.subThemes) themeParas.push(wParagraph(w.subThemes, { size: 15, color: '554A70' }));

      const outParas = (w.outcomes && w.outcomes.length)
        ? w.outcomes.map(o => wParagraph(`• ${o}`, { size: 15, before: 15, after: 15 }))
        : [wParagraph(w.notebookSummary || '', { size: 15 })];

      const langParas = [];
      if (w.vocabulary) langParas.push(wParagraph(`Kelimeler: ${w.vocabulary}`, { size: 15 }));
      if (w.grammar) langParas.push(wParagraph(`Dil Bilgisi / Yapılar: ${w.grammar}`, { size: 15 }));

      const actParas = [];
      if (w.activities) actParas.push(wParagraph(w.activities, { size: 15 }));
      if (w.assessment && w.assessment !== w.activities) actParas.push(wParagraph(`Ölçme: ${w.assessment}`, { size: 15, color: '4A3C6E' }));
      if (w.sels) actParas.push(wParagraph(`SELS / Değerler: ${w.sels.split(',').slice(0, 3).join(', ')}`, { size: 14, color: '5B4D7A', italic: true }));
      if (w.specialDays && w.specialDays.length) actParas.push(wParagraph(`★ ${w.specialDays.join(' · ')}`, { size: 15, bold: true, color: '9C4221' }));
      if (w.holidayName) actParas.push(wParagraph(`⚠ ${w.holidayName}`, { size: 15, bold: true, color: '9C4221' }));

      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>` +
        wCell(wParagraph(w.month || '', { bold: true, size: 16, align: 'center' }), colWidths[0], { fill, vAlign: 'center' }) +
        wCell(wParagraph(weekStr, { size: 15, align: 'center' }), colWidths[1], { fill, vAlign: 'center' }) +
        wCell(wParagraph(String(w.hours || 0), { bold: true, size: 16, align: 'center' }), colWidths[2], { fill, vAlign: 'center' }) +
        wCell(themeParas.join(''), colWidths[3], { fill }) +
        wCell(outParas.join(''), colWidths[4], { fill }) +
        wCell(langParas.join('') || wParagraph('—', { size: 15, align: 'center', color: '888888' }), colWidths[5], { fill }) +
        wCell(actParas.join('') || wParagraph('—', { size: 15, align: 'center', color: '888888' }), colWidths[6], { fill }) +
        `</w:tr>`;
    }).join('');

    const tblBorders = `<w:tblBorders>
      <w:top w:val="single" w:sz="6" w:space="0" w:color="C7BFE0"/>
      <w:left w:val="single" w:sz="6" w:space="0" w:color="C7BFE0"/>
      <w:bottom w:val="single" w:sz="6" w:space="0" w:color="C7BFE0"/>
      <w:right w:val="single" w:sz="6" w:space="0" w:color="C7BFE0"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="DDD7F0"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="DDD7F0"/>
    </w:tblBorders>`;

    const gridCols = colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
    const mainTable = `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${tblBorders}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${headerRow}${bodyRows}</w:tbl>`;

    // Official MEB signature table (borderless)
    const halfW = Math.floor(totalW / 2);
    const sigBorders = `<w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>`;
    const sigTable = `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${sigBorders}</w:tblPr><w:tblGrid><w:gridCol w:w="${halfW}"/><w:gridCol w:w="${totalW - halfW}"/></w:tblGrid><w:tr>` +
      wCell(
        wParagraph('HAZIRLAYAN', { bold: true, size: 18, align: 'center', color: '4B2B9E' }) +
        wParagraph(teacher, { bold: true, size: 18, align: 'center', before: 80 }) +
        wParagraph('İngilizce Öğretmeni', { size: 16, align: 'center', color: '555555' }),
        halfW
      ) +
      wCell(
        wParagraph(`UYGUNDUR · ${approvalDate}`, { bold: true, size: 18, align: 'center', color: '4B2B9E' }) +
        wParagraph(principal, { bold: true, size: 18, align: 'center', before: 80 }) +
        wParagraph('Okul Müdürü', { size: 16, align: 'center', color: '555555' }),
        totalW - halfW
      ) +
      `</w:tr></w:tbl>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${wParagraph(`${plan.academicYear || '2026-2027'} EĞİTİM ÖĞRETİM YILI`, { bold: true, size: 22, align: 'center', color: '4B2B9E', before: 0, after: 40 })}
    ${wParagraph(school.toUpperCase(), { bold: true, size: 24, align: 'center', color: '1F1638', before: 0, after: 40 })}
    ${wParagraph(plan.title || 'İngilizce Dersi Ünitelendirilmiş Yıllık Planı', { bold: true, size: 22, align: 'center', color: '241747', before: 0, after: 60 })}
    ${wParagraph(`${plan.curriculumNote || ''} · Haftalık Ders Saati: ${plan.weeklyHours || 2} Saat`, { italic: true, size: 16, align: 'center', color: '5A4E78', before: 0, after: 140 })}
    ${mainTable}
    ${wParagraph('', { before: 160, after: 40 })}
    ${sigTable}
    ${wParagraph('Diji-Medu Öğretmen Premium Pro ile hazırlanmıştır · dijimedu.com', { italic: true, size: 15, align: 'center', color: '7A6F9B', before: 180, after: 0 })}
    <w:sectPr>
      <w:footerReference w:type="default" r:id="rId1"/>
      <w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>
      <w:pgMar w:top="650" w:right="650" w:bottom="650" w:left="650" w:header="360" w:footer="360" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  ${wParagraph(`Diji-Medu Öğretmen Premium Pro · ${plan.title || ''} (${plan.academicYear || '2026-2027'}) · dijimedu.com`, { size: 15, align: 'center', color: '7A6F9B' })}
</w:ftr>`;

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`;

    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`;

    return makeZip([
      ['[Content_Types].xml', contentTypes],
      ['_rels/.rels', rels],
      ['word/_rels/document.xml.rels', docRels],
      ['word/document.xml', documentXml],
      ['word/footer1.xml', footerXml],
    ]);
  }

  function downloadDocx(plan, meta = {},valid) {
    const bytes = buildDocxBytes(plan, meta);
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const filename = slugifyFile(plan);
    return global.DMTeacherFiles.save(blob,filename,{valid});
  }

  async function buildPlanPdf(plan,meta={}){
    const create=await global.DMTeacherWorksheetPDF.engine();
    const pdf=create();
    pdf.addPage('a4','landscape');pdf.deletePage(1);
    const widths=[18,30,13,41,79,43,53], line=3.65;
    const font=(bold=false,size=8.2)=>pdf.setFont('WorksheetNoto',bold?'bold':'normal').setFontSize(size);
    const join=(...v)=>v.filter(Boolean).join('\n');
    const labels=['Ay','Hafta / Tarih','Saat','Ünite / Tema','Kazanımlar ve öğrenme çıktıları','Kelime ve dil bilgisi','Etkinlikler ve ölçme'];
    let y=0;
    function page(){
      if(y)pdf.addPage('a4','landscape');
      font(true,12).setTextColor('#1b3051').text(plan.title||'Yıllık plan',10,11,{maxWidth:237});
      font(true,9).text(String(plan.academicYear||'2026-2027'),287,11,{align:'right'});
      font().text(meta.school||'Okul  ........................................................',10,20);
      pdf.setFillColor('#253c67').rect(10,24,277,9,'F');
      let x=12;
      font(true,8).setTextColor('#ffffff');
      labels.forEach((h,i)=>{pdf.text(h,x,30);x+=widths[i]});
      y=33;
    }
    page();
    for(const [index,w] of plan.weeks.entries()){
      const cells=[w.month,join(w.weekNo&&w.weekNo+'. Hafta',w.dateLabel),String(w.hours??0),join(w.theme,w.subThemes),
       (w.outcomes||[]).join('\n')||w.notebookSummary,join(w.vocabulary,w.grammar),
       join(w.activities,w.assessment!==w.activities&&w.assessment,(w.specialDays||[]).join(' · '),w.holidayName)];
      const rows=cells.map((v,i)=>font().splitTextToSize(String(v||'—'),widths[i]-4));
      let left=Math.max(...rows.map(r=>r.length));
      if(y>33&&y+left*line+5>191)page();
      while(left>0){
        const n=Math.min(left,Math.floor((191-y-5)/line));
        if(n<=0){page();continue;}
        const h=n*line+5;
        let x=10;
        pdf.setFillColor(w.isHoliday?'#fff3d9':index%2?'#f2f6fb':'#ffffff').setDrawColor('#bbc9dc').setLineWidth(.15).setTextColor('#172b44');
        rows.forEach((lines,i)=>{
          pdf.rect(x,y,widths[i],h,'FD');
          lines.splice(0,n).forEach((str,k)=>pdf.text(str,x+2,y+5+line*k));
          x+=widths[i];
        });
        y+=h;left-=n;
      }
    }
    for(let i=1;i<=pdf.getNumberOfPages();i++){
      pdf.setPage(i);font(false,8).setTextColor('#314462');
      pdf.text('Öğretmen   '+(meta.teacher||'...........................'),10,201);
      pdf.text('Okul Müdürü   '+(meta.principal||'...........................'),108,201);
      pdf.text(meta.approvalDate||'.... / .... / ........',212,201);
      pdf.text(i+' / '+pdf.getNumberOfPages(),287,201,{align:'right'});
    }
    return pdf.output('blob');
  }
  async function downloadPdf(plan,meta={},valid){
    const blob=await buildPlanPdf(plan,meta);
    return global.DMTeacherFiles.save(blob,slugifyFile(plan).replace(/\.docx$/,'.pdf'),{valid});
  }

  function printPlan(plan, meta = {}) {
    const school = (meta.school || '.................................................. OKULU').trim();
    const teacher = (meta.teacher || '........................................').trim();
    const principal = (meta.principal || '........................................').trim();
    const approvalDate = (meta.approvalDate || '.... / 09 / 2026').trim();

    const rowsHtml = (plan.weeks || []).map(w => {
      if (w.isHoliday) {
        return `<tr class="hol"><td colspan="7">${escHtml(w.month)} · ${escHtml(w.dateLabel)} — ${escHtml(w.holidayName || w.theme)}</td></tr>`;
      }
      const outs = (w.outcomes || []).map(o => `<li>${escHtml(o)}</li>`).join('');
      const lang = [
        w.vocabulary ? `<div><strong>Kelimeler:</strong> ${escHtml(w.vocabulary)}</div>` : '',
        w.grammar ? `<div><strong>Yapılar:</strong> ${escHtml(w.grammar)}</div>` : '',
      ].filter(Boolean).join('');
      const act = [
        w.activities ? `<div>${escHtml(w.activities)}</div>` : '',
        (w.assessment && w.assessment !== w.activities) ? `<div><strong>Ölçme:</strong> ${escHtml(w.assessment)}</div>` : '',
        (w.specialDays && w.specialDays.length) ? `<div class="sp">★ ${escHtml(w.specialDays.join(' · '))}</div>` : '',
        w.holidayName ? `<div class="sp">⚠ ${escHtml(w.holidayName)}</div>` : '',
      ].filter(Boolean).join('');
      return `<tr>
        <td class="c b">${escHtml(w.month)}</td>
        <td class="c">${w.weekNo ? `<strong>${w.weekNo}. Hafta</strong><br>` : ''}${escHtml(w.dateLabel)}</td>
        <td class="c b">${escHtml(w.hours || 0)}</td>
        <td><strong>${escHtml(w.theme)}</strong>${w.subThemes ? `<div class="sub">${escHtml(w.subThemes)}</div>` : ''}</td>
        <td>${outs ? `<ul>${outs}</ul>` : escHtml(w.notebookSummary || '')}</td>
        <td>${lang || '—'}</td>
        <td>${act || '—'}</td>
      </tr>`;
    }).join('');

    const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${escHtml(plan.title)} · Diji-Medu</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  body { font-family: 'Segoe UI', system-ui, sans-serif; color: #1f1638; margin: 0; font-size: 9.5pt; }
  .head { text-align: center; margin-bottom: 10px; }
  .head h1 { font-size: 13pt; margin: 2px 0; color: #4b2b9e; }
  .head h2 { font-size: 11.5pt; margin: 2px 0; }
  .head p { font-size: 8.5pt; color: #5a4e78; margin: 3px 0 0; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1px solid #cfc7e6; padding: 4px 5px; vertical-align: top; word-wrap: break-word; }
  th { background: #4b2b9e; color: #fff; font-size: 8.5pt; }
  tr:nth-child(even) td { background: #faf8ff; }
  tr.hol td { background: #fff4db !important; color: #8a4b08; font-weight: 700; text-align: center; padding: 6px; }
  .c { text-align: center; } .b { font-weight: 700; }
  .sub { color: #554a70; font-size: 8.5pt; margin-top: 2px; }
  ul { margin: 0; padding-left: 14px; } li { margin-bottom: 2px; }
  .sp { color: #9c4221; font-weight: 700; margin-top: 3px; }
  .sigs { display: flex; justify-content: space-around; margin-top: 22px; page-break-inside: avoid; text-align: center; }
  .sigs strong { display: block; color: #4b2b9e; margin-bottom: 18px; }
  .foot { text-align: center; margin-top: 16px; font-size: 8pt; color: #7a6f9b; }
  @media print { .no-print { display: none; } }
</style></head><body>
  <div class="head">
    <h1>${escHtml(plan.academicYear || '2026-2027')} EĞİTİM ÖĞRETİM YILI</h1>
    <h2>${escHtml(school.toUpperCase())}</h2>
    <h2>${escHtml(plan.title)}</h2>
    <p>${escHtml(plan.curriculumNote || '')} · Haftalık Ders Saati: ${escHtml(plan.weeklyHours || 2)} Saat</p>
  </div>
  <table>
    <colgroup><col style="width:6%"><col style="width:10%"><col style="width:4%"><col style="width:14%"><col style="width:31%"><col style="width:18%"><col style="width:17%"></colgroup>
    <thead><tr><th>AY</th><th>HAFTA / TARİH</th><th>SAAT</th><th>ÜNİTE / TEMA</th><th>KAZANIMLAR / ÖĞRENME ÇIKTILARI</th><th>KELİME &amp; DİL BİLGİSİ</th><th>ETKİNLİKLER, ÖLÇME &amp; BELİRLİ GÜNLER</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="sigs">
    <div><strong>HAZIRLAYAN</strong><div>${escHtml(teacher)}</div><small>İngilizce Öğretmeni</small></div>
    <div><strong>UYGUNDUR · ${escHtml(approvalDate)}</strong><div>${escHtml(principal)}</div><small>Okul Müdürü</small></div>
  </div>
  <div class="foot">Diji-Medu Öğretmen Premium Pro ile hazırlanmıştır · dijimedu.com</div>
  <script>window.onload=function(){setTimeout(function(){window.print()},250)};</script>
</body></html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0';
      document.body.appendChild(iframe);
      iframe.contentDocument.open();
      iframe.contentDocument.write(html);
      iframe.contentDocument.close();
      setTimeout(() => { iframe.contentWindow.print(); setTimeout(() => iframe.remove(), 2000); }, 300);
    }
  }

  const api = { buildDocxBytes, buildPlanPdf, downloadPdf, downloadDocx, printPlan, slugifyFile };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.DMAnnualPlansExport = api;
})(typeof window !== 'undefined' ? window : globalThis);
