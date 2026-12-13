let catalogPromise;
const pdfDocuments = new Map();
const pdfLibrary = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
let pdfEngine;

export async function mediaForBook(book) {
  catalogPromise ??= fetch(new URL('./book-media-index.json?v=808', import.meta.url))
    .then(response => {
      if (!response.ok) throw Error('Kitap kaynakları yüklenemedi.');
      return response.json();
    }).catch(error => { catalogPromise = null; throw error; });
  return (await catalogPromise)[book];
}

export async function renderBookPage(source, page) {
  if (!pdfDocuments.has(source)) {
    pdfEngine ??= import(pdfLibrary + 'pdf.mjs').then(api => {
      api.GlobalWorkerOptions.workerSrc = pdfLibrary + 'pdf.worker.mjs';
      return api;
    }).catch(error => { pdfEngine = null; throw error; });
    pdfDocuments.set(source, pdfEngine.then(async api => {
      const probe = await fetch(source, {method: 'HEAD', signal: AbortSignal.timeout(15000)});
      const size = Number(probe.headers.get('content-length'));
      if (!probe.ok || !Number.isSafeInteger(size) || size < 1) throw Error('MEB PDF dosyası alınamadı.');
      let task;
      const ranges = new AbortController();
      const transport = new api.PDFDataRangeTransport(size, null);
      transport.requestDataRange = (start, end) => {
        fetch(source, {headers: {Range: 'bytes=' + start + '-' + (end - 1)}, signal: ranges.signal})
          .then(async response => {
            if (response.status !== 206) throw Error('PDF sayfası alınamadı.');
            const bytes = new Uint8Array(await response.arrayBuffer());
            if (bytes.length !== end - start) throw Error('PDF sayfası eksik geldi.');
            transport.onDataRange(start, bytes);
          }).catch(() => task?.destroy());
      };
      transport.abort = () => ranges.abort();
      task = api.getDocument({range: transport, rangeChunkSize: 262144, disableAutoFetch: true, disableStream: true, isEvalSupported: false});
      return task.promise;
    }).catch(error => { pdfDocuments.delete(source); throw error; }));
  }
  const documentPdf = await pdfDocuments.get(source);
  const original = await documentPdf.getPage(page.number);
  const viewport = original.getViewport({scale: page.width / original.getViewport({scale: 1}).width});
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await original.render({canvasContext: canvas.getContext('2d'), viewport}).promise;
  return canvas.toDataURL('image/webp', .92);
}

function button(label, action) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.onclick = action;
  return node;
}

function viewMedia(shell, records, trigger) {
  const dialog = document.createElement('dialog');
  dialog.className = 'g2-player tb-media-player';
  dialog.setAttribute('aria-label', 'Kitap içeriği');
  const header = document.createElement('header');
  const title = document.createElement('strong');
  const exit = button('Kitaba dön ×', () => dialog.close());
  exit.autofocus = true;
  header.append(title, exit);
  const frame = document.createElement('iframe');
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  const footer = document.createElement('footer');
  const openLink = (label, href) => {
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    return link;
  };
  function show(record, source = record.url) {
    title.textContent = record.title;
    frame.title = record.title;
    frame.src = source;
    footer.replaceChildren();
    if (records.length > 1) {
      const list = document.createElement('select');
      list.setAttribute('aria-label', 'Oynatılacak kayıt');
      records.forEach((r, i) => list.append(new Option(r.title, i)));
      list.value = records.indexOf(record);
      list.onchange = () => show(records[Number(list.value)]);
      footer.append(list);
    }
    footer.append(openLink('Yeni sekmede aç ↗', source));
    if (record.alt && record.alt !== source) {
      if (record.alt.includes('/drive/folders/')) footer.append(openLink('Kayıt klasörü ↗', record.alt));
      else footer.append(button('Diğer oynatıcı', () => show(record, record.alt)));
    } else if (source !== record.url) {
      footer.append(button('İlk oynatıcı', () => show(record)));
    }
    if (record.eba && record.eba !== source) footer.append(openLink('EBA ↗', record.eba));
  }
  dialog.onclick = event => event.stopPropagation();
  dialog.onkeydown = event => event.stopPropagation();
  dialog.onclose = () => { dialog.remove(); trigger.focus({preventScroll:true}); };
  dialog.append(header, frame, footer);
  shell.append(dialog);
  dialog.showModal();
  show(records[0]);
}

export function mountBookMedia(shell, data, theme, page, area) {
  const current = data?.pages[page.number];
  const paper = shell.querySelector('.tb-original');
  const footer = shell.querySelector('.tb-footer');
  if (!paper || !footer) return;
  const records = [];
  for (const material of current?.qr ?? []) {
    const [x, y, w, h] = material.rect;
    if (area && (x+w/2 < area.rect[0]-.012 || x+w/2 > area.rect[0]+area.rect[2]+.012 ||
      y+h/2 < area.rect[1]-.012 || y+h/2 > area.rect[1]+area.rect[3]+.016)) continue;
    const link = document.createElement('a');
    link.className = 'g2-qr';
    link.dataset.media = '';
    link.href = material.eba;
    link.title = material.title;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', material.title + ' · Aç');
    Object.assign(link.style, {left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      event.stopPropagation();
      viewMedia(shell, [material], link);
    };
    paper.append(link);
    records.push(material);
  }
  records.push(...current?.media ?? []);
  const bundle = data?.units[theme.id];
  if (bundle) records.push(bundle);
  if (!records.length) return;
  const unique = [...new Map(records.map(entry=>[entry.url,entry])).values()];
  const entry = button('Dinle / İzle', () => viewMedia(shell, unique, entry));
  entry.className = 'tb-media-button';
  footer.insertBefore(entry, footer.querySelector('.tb-zoom'));
}

export function mountActivityAnswers(shell, state, sound) {
  const footer = shell.querySelector('.tb-footer');
  const workspace = shell.querySelector('.tb-workspace');
  if (!footer || !workspace) return;
  const group = document.createElement('div');
  group.className = 'g2-actions g2-single tb-page-answer-actions';
  group.setAttribute('aria-label', 'Sayfa cevapları ve örnekler');
  const output = document.createElement('div');
  output.className = 'g2-note tb-answer-note tb-page-answer-output';
  output.setAttribute('aria-live', 'polite');
  let notice = '';
  const reveal = button('Cevabı göster', () => {
    if (!state.lines.length) {
      notice = 'Bu sayfanın hazır cevapları henüz eklenmedi.';
    } else if (state.shown < state.lines.length) {
      state.shown++;
      notice = '';
      sound();
    }
    refresh();
  });
  reveal.className = 'g2-step';
  const example = button('Örnek göster', () => {
    if (!state.examples.length) {
      notice = 'Bu sayfaya hazır örnek henüz eklenmedi.';
    } else {
      notice = '';
      if (state.exampleVisible) state.exampleIndex = (state.exampleIndex + 1) % state.examples.length;
      state.exampleVisible = true;
      sound();
    }
    refresh();
  });
  example.className = 'g2-step g2-example';
  const reset = button('Sıfırla', () => {
    state.shown = 0;
    state.exampleVisible = false;
    state.exampleIndex = 0;
    notice = '';
    refresh();
  });
  function refresh() {
    reveal.disabled = state.lines.length > 0 && state.shown >= state.lines.length;
    reveal.textContent = 'Cevabı göster' + (state.lines.length ? ' ' + state.shown + '/' + state.lines.length : '');
    example.textContent = 'Örnek göster' + (state.examples.length > 1 && state.exampleVisible ? ' ' + (state.exampleIndex + 1) + '/' + state.examples.length : '');
    reset.hidden = !(state.shown || state.exampleVisible || notice);
    const answers = state.lines.slice(0, state.shown);
    if (state.exampleVisible && state.examples.length) answers.push('Örnek · ' + state.examples[state.exampleIndex]);
    if (notice) answers.push(notice);
    output.textContent = answers.length ? 'Sayfa ' + state.page + ' · ' + (state.edited ? 'Öğretmen notları' : 'Kitaba göre hazırlanan kısmi çözümler') + '\n' + answers.join('\n') : '';
  }
  const editor = button('Yanıt düzenle', () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'tb-answer-editor';
    dialog.setAttribute('aria-label', 'Yanıt ve örnek düzenle');
    dialog.innerHTML = '<label>Yanıtlar · Her satıra bir yanıt<textarea rows="5" maxlength="3000"></textarea></label><label>Örnekler · Her satıra bir örnek<textarea rows="3" maxlength="1500"></textarea></label>';
    const [answers, sample] = dialog.querySelectorAll('textarea');
    answers.value = state.lines.join('\n');
    sample.value = state.examples.join('\n');
    const actions = document.createElement('div');
    actions.append(button('Vazgeç', () => dialog.close()),button('Kaydet', () => {
      state.lines = answers.value.split('\n').map(line => line.trim()).filter(Boolean);
      state.examples = sample.value.split('\n').map(line => line.trim()).filter(Boolean);
      state.shown = 0;
      state.exampleIndex = 0;
      state.exampleVisible = false;
      state.edited = true;
      notice = '';
      refresh();
      dialog.close();
    }));
    dialog.append(actions);
    dialog.onclick = event => event.stopPropagation();
    dialog.onkeydown = event => event.stopPropagation();
    dialog.onclose = () => {dialog.remove();editor.focus();};
    shell.append(dialog);
    dialog.showModal();
  });
  group.append(reveal,example,editor,reset);
  if (state.source) {
    const source = document.createElement('a');
    source.className = 'tb-media-button';
    source.href = state.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = 'EBA cevap anahtarı ↗';
    source.title = 'Kitabın basılı ' + state.sourcePage + '. sayfasındaki cevap anahtarı bağlantısı';
    group.append(source);
  }
  footer.insertBefore(group,footer.querySelector('.tb-zoom'));
  workspace.append(output);
  refresh();
}
