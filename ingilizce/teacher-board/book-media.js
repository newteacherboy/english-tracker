import {wordSearchSteps,wordSearchInk} from './word-search.js?v=20261223-word-search';
import {verifiedAnswers} from './verified-answers.js?v=20261218-p5';
import {additionalKeys,printedTargets} from './additional-keys.js?v=20261217-elt1';
import {blankTargets,matchBlanks,fitBlank} from './blank-targets.js?v=20261218-p5';
import {pageTargets,bookTwoHeadings} from './page-targets.js?v=20261218-p4';
import {boardEditions,mediaForBook} from './board-data.js?v=20261218-p4';
export {boardEditions,mediaForBook};
const pdfDocuments = new Map();
const pdfLibrary = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
let pdfEngine;

async function openPdf(source) {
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
  return pdfDocuments.get(source);
}
export async function renderBookPage(source, page) {
  const documentPdf = await openPdf(source);
  const original = await documentPdf.getPage(page.pdfPage || page.number);
  const viewport = original.getViewport({scale: page.width / original.getViewport({scale: 1}).width});
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await original.render({canvasContext: canvas.getContext('2d'), viewport}).promise;
  try {
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PDF sayfası oluşturulamadı.')),'image/webp',.92));
  } finally { canvas.width=canvas.height=0; original.cleanup?.(); }
}

function button(label, action) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.onclick = action;
  return node;
}

export function viewMedia(shell, records, trigger) {
  const surface = shell.closest('.tb-board-surface') || shell;
  surface.querySelector(':scope > .tb-media-player')?.dismiss(false);
  const dialog = document.createElement('section');
  dialog.className = 'g2-player tb-media-player';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-label', 'Kitap içeriği');
  const header = document.createElement('header');
  const title = document.createElement('strong');
  const tools = document.createElement('div');
  const minimize = button('Küçült', () => setCompact(!dialog.classList.contains('tb-media-compact')));
  const exit = button('Kapat ×', () => dialog.dismiss());
  tools.append(minimize, exit);
  header.append(title, tools);
  const player = document.createElement('div');
  player.className = 'tb-media-content';
  function setCompact(compact) {
    dialog.classList.toggle('tb-media-compact', compact);
    dialog.setAttribute('aria-modal', String(!compact));
    if (surface !== shell) shell.inert = !compact;
    minimize.textContent = compact ? 'Büyüt' : 'Küçült';
    (compact && trigger?.isConnected ? trigger : minimize).focus({preventScroll:true});
  }
  const footer = document.createElement('footer');
  const openLink = (label, href) => {
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    return link;
  };
  let playerVersion = 0;
  function show(record, source = record.url) {
    const version = ++playerVersion;
    const local = record.loadTrack && source === record.url;
    title.textContent = record.title;
    const media = local ? 'mp3' : /\.(mp3|m4a|ogg|wav|mp4|webm)(?:[?#]|$)/i.exec(source)?.[1]?.toLowerCase();
    if (media) {
      const element = document.createElement(['mp4','webm'].includes(media) ? 'video' : 'audio');
      element.controls = true;
      element.autoplay = true;
      element.playsInline = true;
      element.setAttribute('aria-label', record.title);
      const message = document.createElement('p');
      message.setAttribute('role','status');
      element.addEventListener('error', () => {
        message.textContent = 'Kayıt yüklenemedi. Diğer oynatıcıyı veya EBA bağlantısını deneyin.';
      }, {once:true});
      player.replaceChildren(element, message);
      if (local) {
        message.textContent = 'Dinleme kaydı yükleniyor…';
        Promise.resolve().then(()=>record.loadTrack(record.track)).then(url=>{
          if(version!==playerVersion || !dialog.isConnected)return;
          element.src = url;
          message.textContent = '';
        }).catch(()=>{
          if(version===playerVersion)message.textContent='Dinleme kaydı açılamadı. EBA bağlantısını deneyebilirsin.';
        });
      } else element.src = source;
    } else {
      const frame = document.createElement('iframe');
      frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.title = record.title;
      frame.src = source;
      player.replaceChildren(frame);
    }
    footer.replaceChildren();
    if (records.length > 1) {
      const list = document.createElement('select');
      list.setAttribute('aria-label', 'Oynatılacak kayıt');
      records.forEach((r, i) => list.append(new Option(r.title, i)));
      list.value = records.indexOf(record);
      list.onchange = () => show(records[Number(list.value)]);
      footer.append(list);
    }
    if (!source.startsWith('track:')) footer.append(openLink('Yeni sekmede aç ↗', source));
    if (record.alt && record.alt !== source) {
      if (record.alt.includes('/drive/folders/')) footer.append(openLink('Kayıt klasörü ↗', record.alt));
      else footer.append(button('Diğer oynatıcı', () => show(record, record.alt)));
    } else if (source !== record.url) {
      footer.append(button('İlk oynatıcı', () => show(record)));
    }
    if (record.eba && record.eba !== source) footer.append(openLink('EBA ↗', record.eba));
  }
  dialog.onclick = event => event.stopPropagation();
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      if (dialog.classList.contains('tb-media-compact')) dialog.dismiss();
      else setCompact(true);
    }
  };
  dialog.dismiss = (restoreFocus = true) => {
    playerVersion++;
    shell.inert = false;
    dialog.remove();
    if (restoreFocus && trigger?.isConnected) trigger.focus({preventScroll:true});
  };
  dialog.append(header, player, footer);
  surface.append(dialog);
  show(records[0]);
  setCompact(false);
}

export function mountBookMedia(shell, data, theme, page, area, loadTrack) {
  const current = page.mediaPage || data?.pages?.[page.number];
  const paper = shell.querySelector('.tb-original');
  const footer = shell.querySelector('.tb-footer');
  if (!paper || !footer) return;
  const records = [];
  const captionKey = label => {
    const track = /\b(?:Track|Audio|Dinleme)\s+(R?\.?\d+(?:\.\d+)?)\b/i.exec(label);
    const video = /\b(?:Digital Story|Story|Clip)\s+\d+\b/i.exec(label);
    if (track) return 'track:' + track[1].toLowerCase();
    return video?.[0].toLowerCase().replace(/^digital /,'');
  };
  const isInArea = ([x, y, w, h]) => !area ||
    (x+w/2 >= area.rect[0]-.012 && x+w/2 <= area.rect[0]+area.rect[2]+.012 &&
      y+h/2 >= area.rect[1]-.012 && y+h/2 <= area.rect[1]+area.rect[3]+.016);
  function materialLink(record, rect, className) {
    const [x, y, w, h] = rect;
    const link = document.createElement('a');
    link.className = className;
    link.dataset.media = '';
    link.href = record.eba || record.url;
    link.title = record.title;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', record.title + ' · Aç');
    Object.assign(link.style, {left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      event.stopPropagation();
      viewMedia(shell, [record], link);
    };
    paper.append(link);
  }
  for (const material of current?.qr ?? []) {
    const caption = captionKey(material.title);
    const candidates = (current?.media ?? []).filter(item => caption && captionKey(item.title) === caption);
    const matching = new Map(candidates.map(item => [item.url, item]));
    const replacement = material.url === material.eba && matching.size === 1 ? candidates[0] : null;
    const record = material.track && loadTrack ? {...material,alt:material.url,url:'track:'+material.track,loadTrack}
      : replacement ? {...material,...replacement} : material;
    const clickableCaption = record.listenRect && isInArea(record.listenRect);
    if (isInArea(record.rect)) materialLink(record, record.rect, 'g2-qr');
    if (clickableCaption) materialLink(record, record.listenRect, 'g2-qr tb-listen-target');
    if (isInArea(record.rect) || clickableCaption) records.push(record);
  }
  records.unshift(...current?.media ?? []);
  const folders={'11':'1GUX-sZlDmSSMisf18E-6OYilS_dEtRXW','11y':'1yJCcTFMXE5A8L3UjCK3FJx8tm75ZPalj','12':'1ZmZuhxp5397qFX2yRZSI8Ujy1YBA--xM'};
  const clip = ['8bk','4','7'].includes(data?.assetBook) ? undefined : folders[data?.book]||bundles[data?.book]?.[theme.id-1];
  if (clip) records.push(clip.length === 11 ?
    {title:theme.title+' · '+(Number(data.book)<7?'Digital Story':'Ünite kaydı'),url:'https://www.youtube-nocookie.com/embed/'+clip} :
    {title:theme.title+' · Kayıtlar',url:'https://drive.google.com/embeddedfolderview?id='+clip+'#list',alt:'https://drive.google.com/drive/folders/'+clip});
  const bundle = data?.units?.[theme.id];
  if (bundle) records.push(bundle);
  if (data?.book) {
    const href = listening(data.book);
    if (href) {
      const link = document.createElement('a');
      link.className = 'tb-listen';
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = records.length ? 'Tüm kayıtlar ↗' : 'Dinle / İzle ↗';
      footer.insertBefore(link,footer.querySelector('.tb-zoom'));
    }
  }
  if (!records.length || footer.querySelector('.tb-media-button')) return;
  const unique = [...new Map(records.map(entry=>[entry.url,entry])).values()];
  const entry = button('Dinle / İzle', () => viewMedia(shell, unique, entry));
  entry.className = 'tb-media-button';
  footer.insertBefore(entry, footer.querySelector('.tb-zoom'));
}

const bundles = {"3":["ENrpwgxuulk","MsuEJhQebu8","ilYTr8r1JfA"],"4":[null,null,null,null,null,"1FfKvmZwi0hrWpfn6ySu6wldwoSHyelng","1mgfbpwvD7dKqW2ttX0JxP_GwcUbTosmM","1YcGw6D5y_iXhzkRy1dEimjpjWYlBQnFo","1x-eHjZBtSRQ3nv2000An3h8gSE1xIjFa","1l1fU7UM6mg9PgYK-PsmaD-U74u7E5Yxb"],"5":["v6WaQHaV3ew","uvpvxru2zsI","OreUpsZJRmo","0cgHf2yWpoY","FQPIBN4Uahg","E_0BCoOuI3o",null,"3ZYiP4lkkL0"],"6":["SSCOYPHaII0","22vC7KtRTRU","rA12bKJPJ9Q"],"7":["kfjjEsMT95s","2faEzpBeqWI","94JsEXvYvPI"],"8":["1ca0g5EL2n3tMMpWhJYE2a88G32kl9aZn","1N62lVYdouMgMZWe05M4kfg6H1u_I6Cb9","1iVsm2ojGDulM0f4D2d9eeM8XqaziWZTf","1MGqAMhRAo79QjzJ0wXr-Sty1x4S0pRfM","IUuJl-CNh_s","_GCUmHJ72k4","VcM4NMt1orw","5r4SCLHCCUY","6256ieBX8MI","UCqssEhEj-g"]};
const pageRefs = {"5":[17,18,19,20,23,24,25,26,28,30,31,32,33,34,35,36,37,38,39,40,42,44,45,46,47,48,49,50,51,52,53,54,56,58,59,60,61,62,63,64,65,66,67,68,70,72,73,74,75,76,77,78,79,80,81,82,84,86,87,88,89,90,91,92,93,94,95,96,98,100,101,102,103,104,105,106,107,108,109,110,112,114,115,116,117,118,119,120,121,122,123,124,126,128,129,130,131,132,133,134,135,136,137,138],"6":[16,17,18,19,20,22,23,24,25,26,30,31,32,33,34,35,36,37,38,39,40,44,45,46,47,48,49,50,51,52,53,54,58,59,60,61,62,63,64,65,66,67,68,72,73,74,75,76,77,78,79,80,81,82,86,87,88,89,90,91,92,93,94,95,96,100,101,102,103,104,105,106,107,108,109,110,114,115,116,117,118,119,120,121,122,123,124,128,129,130,131,132,133,134,135,136,137,138],"9":[15,16,17,18,19,20,21,22,26,27,28,29,30,31,32,33,34,35,36,40,41,42,43,44,45,46,47,48,50,54,55,56,57,58,59,60,61,62,63,64,68,69,70,71,72,73,74,75,76,78,83,84,85,86,87,88,89,90,91,92,96,97,98,99,100,101,102,103,104,105,106,110,111,112,113,114,115,116,117,118,119,120,124,125,126,127,128,129,130,131,132,133,134],"7c":[17,18,19,20,22,23,24,25,28,30,31,32,33,34,35,36,37,38,39,40,41,42,44,46,47,48,49,50,51,52,53,54,55,56,57,58,60,62,63,64,65,67,68,70,71,72,73,74,76,78,79,80,81,82,83,84,85,86,87,88,89,90,92,94,95,96,97,98,99,100,101,102,103,104,105,106,108,110,111,112,113,115,116,118,119,120,121,122,124,126,127,128,129,130,131,132,133,134,135,136,137,138,140,142,143,144,145,147,148,150,151,152,153,154]};
const editions = {
  '11':[['Spice Up','1PqlqKt7CXEED2lIWQW1BhjTicplhqBgz'],['Yıldırım','1P-izaqgpbSwZ4c0-5NHLf5TzZlqbSBvp']],
  '12':[['Notifier','1BnPrNKAveDSjnijtgRd9ICTP_K5q_QiY']],
  4:[['Pasifik','18Zj6Yf-SIaisXB1XvQ4s80oVLNYXDpLr'],['MEB','1-pJZzd5D03v6IKIoLl3ebFVSFhJme5hn']],
  7:[['Bilim ve Kültür','1s2ml38XTbxcdbSWnLfkcWv19MfJgSPn4'],['MEB 2025–26','1SSC4_qpWFqBMc6xLWwQSk4otEMFRd3ot']],
  8:[['MEB','1VcNjQGQQBzhkgFDBsI-SkiRGVtMe9HaK']],
  '7c':[['ÇYDEM 7','1T9CVKmhjAX4HUSDiZUotuNgR2zFQIbLg']]
};
function listening(key) {
  key=key.replace(/[my]$/,'');
  const slug = ['5a','5b'].includes(key) ? '-cydem-5' : /^\d+$/.test(key) ? key : '';
  return slug && 'https://www.ingilizcedilbilgisi.net/'+slug+'-sinif-ingilizce-dinleme-metinleri/';
}
export function extraBooks(key) {
  const base=key.replace(/[my]$/,'');
  const change=boardEditions[base]?'<button type="button" data-book-picker="'+base+'" aria-haspopup="dialog">Kitap değiştir</button>':'';
  const items = (editions[base]||[]).map(([label,id])=>[label+' · PDF','https://drive.google.com/file/d/'+id+'/view']);
  if (listening(key)) items.push(['Dinleme arşivi',listening(key)]);
  return items.length ? '<div class="tb-books">'+change+items.map(([label,url])=>'<a href="'+url+'" rel="noopener noreferrer" target="_blank">'+label+' ↗</a>').join('')+'</div>' : '';
}
export async function scanCodes(shell,img,page,theme,area) {
  if(!window.BarcodeDetector)return;
  try{
    const codes=await new BarcodeDetector({formats:['qr_code']}).detect(img);
    if(!shell.contains(img))return;
    const qr=codes.filter(c=>/^https:\/\/(?:[a-z0-9-]+\.)*(?:eba|meb)\.gov\.tr\//i.test(c.rawValue)).map(({rawValue,boundingBox:b})=>({
      title:'EBA · '+page.number,url:rawValue,eba:rawValue,rect:[b.x/img.naturalWidth,b.y/img.naturalHeight,b.width/img.naturalWidth,b.height/img.naturalHeight]}));
    if(qr.length)mountBookMedia(shell,{pages:{[page.number]:{qr}}},theme,page,area);
  }catch{/* Some smartboards only support linear barcodes. */}
}

// Classroom examples are independent of the printed answer key.
const models = [
  [/future jobs/i,'I am going to study engineering.|Will robots replace some jobs?|My interview starts at noon.|I would like to work abroad.'],
  [/hard times|back to the past|what a life/i,'I used to walk to school.|She had already left when we arrived.|I was reading when the lights went out.|I wish I had taken more photos.'],
  [/open your heart|psychology/i,'You should talk to a friend.|I feel calmer after a walk.|How would you feel in that situation?|I wish I could help.'],
  [/friends|friendship/i,'A reliable friend keeps promises.|We have known each other for years.|She listens without judging me.|My friend has curly hair.'],
  [/facts about/i,'Ephesus is visited by many tourists.|Cappadocia is famous for its landscape.|Have you ever visited Ankara?|Where is Lake Van located?'],
  [/music/i,'I prefer jazz to rock.|The violin is a string instrument.|Which band do you like best?|I listen to music while studying.'],
  [/values|manners|human rights/i,'Everyone deserves respect.|We should listen before we speak.|All children have the right to education.|It is polite to wait your turn.'],
  [/coming soon|technology/i,'People might travel to Mars.|How will technology change our lives?|Devices are getting smaller.|This app helps me practise English.'],
  [/favors/i,'Could you give me a hand?|Would you mind opening the window?|Of course I can help.|May I borrow your notes?'],
  [/news stories/i,'The match was postponed.|The reporter interviewed two witnesses.|When did the event take place?|The team has won the final.'],
  [/alternative energy/i,'Solar panels generate electricity.|Wind is a renewable resource.|We could use less electricity.|How can we save energy?'],
  [/classroom rules|classroom life|learning/i,'May I borrow your pencil?|Please open your books.|We work in pairs.|Can you spell your name?'],
  [/school|education/i,'Our school has a library.|I go to school by bus.|We play chess at break time.|My favourite subject is music.'],
  [/nationality|world|culture|country/i,'I am from Türkiye.|Where are you from?|She speaks two languages.|Ankara is the capital of Türkiye.'],
  [/cartoon|abilit/i,'I can swim.|Can you ride a bike?|My friend can draw.|I cannot fly.'],
  [/sports|free time|teen life|hobbies/i,'I play tennis on Sundays.|My friends enjoy reading.|Do you like swimming?|We often ride our bikes.'],
  [/my day|routine|personal|well-being/i,'I get up at seven.|I brush my teeth after breakfast.|He wears a blue shirt.|I drink water every day.'],
  [/family/i,'My sister likes music.|We cook together.|My father is in the kitchen.|My cousin lives near us.'],
  [/jobs|occupation/i,'A doctor helps people.|She works at a school.|My uncle is a pilot.|What does your father do?'],
  [/fun with science|experiment/i,'Mix the colours.|Put water in a glass.|Fold the paper.|What happens next?'],
  [/clothes|season/i,'I wear boots in winter.|It is sunny today.|She has a red coat.|Put on your hat.'],
  [/food|kitchen|drink/i,'First, wash the fruit.|Would you like some milk?|Add a little salt.|I like cheese and bread.'],
  [/friendship|appearance|personality/i,'My friend has curly hair.|She always keeps her promises.|He is taller than me.|We help each other.'],
  [/biograph/i,'She was born in May.|He grew up in a small town.|She won a prize.|They moved to London in 2010.'],
  [/animal/i,'Dolphins live in the sea.|A tiger has stripes.|Birds have wings.|We must protect wild animals.'],
  [/television|media/i,'I prefer documentaries to cartoons.|We watch the news together.|What time does it start?|I rarely watch TV.'],
  [/celebration|party/i,'Would you like to come?|We need some balloons.|The party starts at five.|Let’s make a cake.'],
  [/phone|internet|digital/i,'Can I take a message?|Please call me later.|I use the internet for homework.|May I speak to Ali?'],
  [/tourism|adventure|travel/i,'I would like to visit İzmir.|Have you ever tried rafting?|We travelled by train.|I prefer hiking to camping.'],
  [/chores/i,'I have to tidy my room.|We share the housework.|Who sets the table?|I usually feed the cat.'],
  [/disaster|environment|nature|global problem/i,'We should recycle paper.|Turn off the lights.|We must save water.|Trees help keep the air clean.'],
  [/planet|future|universe|dream/i,'The Earth moves around the Sun.|I will travel one day.|Mars is a planet.|What will life be like in 2050?'],
  [/building|neighbo|city|home|house/i,'There is a park near my house.|Where is the library?|The bank is next to the café.|We live in a small town.'],
  [/science|invention/i,'Scientists ask questions.|Who invented the telephone?|They are doing an experiment.|The discovery changed our lives.'],
  [/.*/,'What can you see here?|Can you give another example?|I think the first idea is interesting.|Let’s compare our answers.']
];
const officialKeys={
  "3":"https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=6a70376e67563b3329a5f6838d64e382&resourceType=1&resourceLocation=2",
  "4": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=4702b06f1503dda04d53cd16cbba9c5f&resourceType=1&resourceLocation=2",
  "4m": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=31ec50c0894b88401b5e536686b186c6&resourceType=1&resourceLocation=2",
  "5": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=269af91d94f1a9faca99b69f55674a02&resourceType=1&resourceLocation=2",
  "5b": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=af2baa8a492a7f33b17a9c43391e0219&resourceType=1&resourceLocation=2",
  "6": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=0b0b0c72160637ff8cbb22b285321061&resourceType=1&resourceLocation=2",
  "6c": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=f35c284bec038c7c2a627c66d7af0e4c&resourceType=1&resourceLocation=2",
  "7": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=61dba0fba75f47bae930deb32f9ffa1a&resourceType=1&resourceLocation=2",
  "7c": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=3bed02a40fd3eebc2583c318c639f3c4&resourceType=1&resourceLocation=2",
  "7m": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=c131e1483bef05ff18fb00464b1fa227&resourceType=1&resourceLocation=2",
  "8": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=e611b48091c65edae1f816e40ed7e612&resourceType=1&resourceLocation=2",
  "8m": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=e91b2957ab7ca65ec4b9b189c9ebd992&resourceType=1&resourceLocation=2",
  "9": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=905a98aebc2a126267a34f4f6afc1e38&resourceType=1&resourceLocation=2",
  "10": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=4d92664d4ddbdee50a96e8104fca1696&resourceType=1&resourceLocation=2",
  "11": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=692e73c8cb9a4825288c537ca69c571a&resourceType=1&resourceLocation=2",
  "11y": "https://ders.eba.gov.tr/ders//redirectContent.jsp?resourceId=0f5758ccbfacc95ec7a46d475fc051b9&resourceType=1&resourceLocation=2",
  "12": "https://www.eba.gov.tr/c?q=UEX65b3ddf2"
};
const answers = {
  '7/10':['1 · a-4, b-3, c-5, d-2, e-1','2 · honest / smart / generous / outgoing / easy-going / stubborn'],
  '7/11':['1 · tall / slim / beautiful / curly / younger / outgoing / better','2 · b, a, b, a','3 · Robert / Janet / Emma / Peter'],
  '7/14':['a-2, b-4, c-3, d-1'],'7/16':['1-a, 2-a, 3-b, 4-a'],'7/20':['1-d, 2-b, 3-a, 5-c'],
  '7/47':['1-a, 2-a, 3-a'],'7/51':['d → b → c → a'],'7/52':['1-d, 2-a, 3-b, 4-c'],
  '7/83':['✓ 1, 2, 5','always / never / sometimes / often / usually'],'7/85':['1-b, 2-b, 3-a'],'7/86':['F, T, T, T'],
  '7/119':['T, F, F'],'7/121':['1-b, 2-a, 3-b'],'7/155':['a-2, c-3, d-4, e-1'],
  '10/22':['g · 1','i · 1-d, 2-e, 3-a, 4-b'],'10/23':['k · 1, 3, 4, 5'],'10/24':['o · b, a, b, b, a'],
  '10/130':['a · 3','b · 2'],'10/134':['b · 3','c · 1, 2, 4, 5, 6'],
  '5/17':['2 · Emily — Art Club / Drama / new words / Art','2 · Nick — plays and 19 May / talent show / stories in English / Science','3 · 1-c, 2-b, 3-h, 4-e, 5-a, 6-—, 7-d, 8-g, 9-f'],
  '6/16':['1 · b (school routines)','2 · ✓ 1, 2, 3, 4, 5   × 6'],
  '7c/17':['1a · 1-e, 2-a, 3-f, 4-b, 5-c','2a · Ali–f, Mrs Acar–b, Fatma–c, Mr Göktürk–a, Tuba–e'],
  '10/17':['d · 1-B, 2-C, 3-A, 4-C, 5-B'],
  '10/18':['e · F, T, T, T, T, NM'],
  '10/19':['j · 2','k · 1-b, 2-d, 3-a, 4-e, 5-c']
};
answers['3/26']=['11 · February → May → July → October → December'];
answers['3/20']=['1 · They are at school.'];
answers['3/22']=['3 · ✓ 2'];
const grouped={"3":[[11,18,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-11-12-13-14-15-16-17-18-cevaplari-meb-yayinlari.html"],[19,24,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-19-20-21-22-23-24-cevaplari-meb-yayinlari.html"],[25,30,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-25-26-27-28-29-30-cevaplari-meb-yayinlari.html"],[31,36,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-31-32-33-34-35-36-cevaplari-meb-yayinlari.html"],[37,42,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-37-38-39-40-41-42-cevaplari-meb-yayinlari.html"],[43,48,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-43-44-45-46-47-48-cevaplari-meb-yayinlari.html"],[49,56,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-49-50-51-52-53-54-55-56-cevaplari-meb-yayinlari.html"],[57,62,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-58-59-60-61-62-cevaplari-meb-yayinlari.html"],[63,68,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-63-64-65-66-67-68-cevaplari-meb-yayinlari.html"],[69,74,"https://www.forummeb.com/3-sinif-ingilizce-kitabi-sayfa-69-70-71-72-73-74-cevaplari-meb-yayinlari.html"]],"4":[[10,13,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-10-11-12-13-cevaplari-pasifik-yayinlari.html"],[15,19,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-15-16-17-18-19-cevaplari-pasifik-yayinlari.html"],[20,22,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-20-21-22-cevaplari-pasifik-yayinlari.html"],[24,29,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-24-25-26-27-28-29-cevaplari-pasifik-yayinlari.html"],[31,33,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-31-32-33-cevaplari-pasifik-yayinlari.html"],[34,36,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-34-35-36-cevaplari-pasifik-yayinlari.html"],[38,42,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-38-39-40-41-42-cevaplari-pasifik-yayinlari.html"],[43,46,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-43-44-45-46-cevaplari-pasifik-yayinlari.html"],[148,148,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-148-cevaplari-pasifik-yayinlari.html"],[149,149,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-149-cevaplari-pasifik-yayinlari.html"],[150,150,"https://www.forummeb.com/4-sinif-ingilizce-kitabi-sayfa-150-cevaplari-pasifik-yayinlari.html"]],"7":[[9,14,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-9-10-11-12-13-14-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[15,20,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-15-16-17-18-19-20-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[21,26,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-21-22-23-24-25-26-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[27,32,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-27-28-29-30-31-32-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[33,38,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-33-34-35-36-37-38-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[39,44,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-39-40-41-42-43-44-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[45,50,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-45-46-47-48-49-50-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[51,56,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-51-52-53-54-55-56-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[57,62,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-57-58-59-60-61-62-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[63,68,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-63-64-65-66-67-68-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[69,74,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-69-70-71-72-73-74-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[75,80,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-75-76-77-78-79-80-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[81,86,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-81-82-83-84-85-86-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[87,92,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-87-88-89-90-91-92-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[93,98,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-93-94-95-96-97-98-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[99,104,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-99-100-101-102-103-104-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[105,110,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-105-106-107-108-109-110-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[111,116,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-111-112-113-114-115-116-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[117,122,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-117-118-119-120-121-122-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[123,128,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-123-124-125-126-127-128-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[129,134,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-129-130-131-132-133-134-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[135,140,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-135-136-137-138-139-140-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[141,146,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-141-142-143-144-145-146-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[147,152,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-147-148-149-150-151-152-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"],[153,158,"https://www.forumsinif.com/7-sinif-ingilizce-ders-kitabi-153-154-155-156-157-158-sayfa-cevaplari-bilim-ve-kultur-yayinlari.html"]],"10":[[17,20,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-17-20/"],[21,24,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-21-24/"],[25,27,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-25-27/"],[28,33,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-28-33/"],[34,38,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-34-38/"],[39,41,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-39-41/"],[42,49,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-42-49/"],[50,52,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-50-52/"],[53,55,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-53-55/"],[56,63,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-56-63/"],[64,66,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-64-66/"],[67,69,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-67-69/"],[70,77,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-70-77/"],[78,80,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-78-80/"],[81,83,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-81-83/"],[84,91,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-84-91/"],[92,94,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-92-94/"],[95,97,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-95-97/"],[98,105,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-98-105/"],[106,108,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-106-108/"],[109,111,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-109-111/"],[112,119,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-112-119/"],[120,122,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-120-122/"],[123,125,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-123-125/"],[126,133,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-126-133/"],[134,136,"https://www.kolay-cevap.com/10-sinif/ingilizce/ders-kitabi/sayfa-134-136/"]]};
function reference(key,n){
  if(key==='11'&&n>=13&&n<=102)return 'https://www.kolay-cevap.com/11-sinif/ingilizce/spice-up-ders-kitabi/sayfa-'+n+'/';
  if(key==='12'&&n>=12&&n<=120&&![21,33,45,57,67,77,89,99,111].includes(n))return 'https://www.kolay-cevap.com/12-sinif/ingilizce/notifier-ders-kitabi/sayfa-'+n+'/';
  if(pageRefs[key]?.includes(n))return 'https://yazilideposu.com.tr/ders-kitabi-cevaplari/'+parseInt(key,10)+'-sinif/ingilizce/sayfa-'+n+'/';
  if(key==='8' && [9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,2,3,4,5,6,7,8].includes(n))return 'https://www.testyurdu.com/8-sinif-ingilizce-ders-kitabi-cevaplari-bilim-ve-kultur-yayinlari/sayfa-'+n+'/';
  return grouped[key]?.find(([a,b])=>n>=a&&n<=b)?.[2];
}
export function mountActivityAnswers(shell,{answers:tables,bookKey,page,area,theme,teacherAnswers,layoutPage,sound,source}){
  const footer=shell.querySelector('.tb-footer'), workspace=shell.querySelector('.tb-workspace');
  const {uploadedKeys={},readyTargets={},pageBlanks={},answerSteps={},guideAnswers={},placedKeys={},lowerKeys={},upperKeys={}}=tables;
  const id=bookKey+'/'+page.number, index=page.areas.indexOf(area);
  const group=document.createElement('div');
  group.className='g2-actions g2-single tb-practice';
  const note=document.createElement('div');
  note.className='g2-note';
  note.setAttribute('role','status');
  const clearMask=()=>shell.querySelector('.tb-blank')?.remove();
  note.onclick=()=>{clearMask();note.replaceChildren()};
  footer.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('details'))clearMask()},true);
  if(bookKey!=='5a')void hideWord(shell,bookKey,theme,page,area,note,sound);
  workspace.append(note);
  const answerLine=document.createElement('div');
  answerLine.setAttribute('role','status');
  answerLine.hidden=true;
  workspace.append(answerLine);
  answerLine.className='g2-note';
  const examples=models.find(([re])=>re.test(theme.title))[1].split('|');
  const url=additionalKeys[id]?.[0]?.[4] || reference(bookKey,page.number);
  function stateFor(i){
    const key=id+'/'+i;
    if(!teacherAnswers.has(key))teacherAnswers.set(key,{lines:[],sample:'',shown:0,example:0});
    return teacherAnswers.get(key);
  }
  const state=stateFor(index);
  const sample=(s,i)=>s.sample||examples[(page.number+i+1+s.example)%examples.length];
  const seeded = [...(pageBlanks[id]||[]), ...(answerSteps[id]||[])];
  const activityCode = item => {
    if (item?.number != null) return String(item.number).toLowerCase();
    return /^(?:etkinlik\s+)?(\d+[a-z]?|[a-z])(?=\s|[.:)]|$)/i.exec(item?.label?.trim() || '')?.[1].toLowerCase();
  };
  const seedOwner = entry => {
    if(entry.areaId){
      const index=page.areas.findIndex(item=>item.id===entry.areaId);
      if(index>=0)return index;
    }
    if(entry.areaNumber!=null){
      const code=String(entry.areaNumber).toLowerCase();
      const matches=page.areas.filter(item=>activityCode(item)===code);
      if(matches.length===1)return page.areas.indexOf(matches[0]);
    }
    const points=entry.steps.flatMap(step=>step.parts||[step]).filter(step=>step.x!=null);
    if(!points.length)return -1;
    const regions=page.areas.filter(({rect:[x,y,w,h]})=>
      points.every(point=>point.x>=x && point.x<=x+w && point.y>=y && point.y<=y+h));
    return regions.length===1?page.areas.indexOf(regions[0]):-1;
  };
  const entriesWithOwner=seeded.map(entry=>({entry,owner:seedOwner(entry)}));
  // Generated section numbers do not necessarily match the printed exercise.
  function ownerAt(x,y,code){
    const candidates=page.areas.map((item,i)=>{
      const [l,t,w,h]=item.rect;
      if(y<t || y>=t+h || x<l-.045 || x>l+w+.01)return null;
      const same=code!=null && activityCode(item)===String(code).toLowerCase();
      return {i,rank:(same?0:2)+(x<l || x>l+w?1:0)+w*h};
    }).filter(Boolean).sort((a,b)=>a.rank-b.rank);
    if(candidates.length)return candidates[0].i;
    // Some crops start below the printed instruction. Only use a unique
    // exercise code near the heading, never a different column.
    const matching=page.areas.filter(item=>{
      const [left,top,width,height]=item.rect;
      return code!=null && activityCode(item)===String(code).toLowerCase() &&
        x>=left-.06 && x<=left+width+.02 && y>=top-.055 && y<=top+height+.01;
    });
    return matching.length===1?page.areas.indexOf(matching[0]):-1;
  }
  for(const [x,y,value,style] of placedKeys[id]||[]){
    entriesWithOwner.push({entry:{steps:[{x,y,value,style}]},owner:ownerAt(x,y)});
  }
  // Use page coordinates even when the generated section labels are ambiguous.
  const checked=verifiedAnswers[id]||[];
  for(const [,code,,style,targets] of checked){
    const order=Math.min(...targets.map(target=>target[2]));
    for(const [value,x,y,width] of targets){
      const size=Math.min(.021,Math.max(.009,width/(value.length*.63+1)));
      const step={x,y,value,style,width,size,order,verified:true};
      entriesWithOwner.push({entry:{steps:[step]},owner:ownerAt(x,y,code)});
    }
  }
  const additions=[...(lowerKeys[id] || upperKeys[id] || []),...(additionalKeys[id] || []).filter(([code])=>!lowerKeys[id]?.some(row=>row[0]===code))].map(([exercise,x,top,values])=>
    ({exercise,x,top,values}));
  const imported=uploadedKeys[id]||[];
  const printedArea = guide => {
    const code=String(guide.exercise).toLowerCase();
    const exact=page.areas.filter(item=>activityCode(item)===code);
    if(exact.length===1)return exact[0];
    const parent=/^(\d+)[a-z]$/.exec(code)?.[1];
    if(parent){
      const group=page.areas.filter(item=>activityCode(item)===parent);
      if(group.length===1)return group[0];
    }
    return page.areas.length===1?page.areas[0]:null;
  };
  const guides=[...(guideAnswers[id]||[]),...additions,...imported]
    .filter(guide=>!checked.some(([,code])=>code!=null && code===guide.exercise))
    .map(guide=>{
    const x=guide.x??.15;
    const anchor=pageTargets[id]?.[guide.exercise]?.find(Boolean);
    const anchorOwner=anchor ? ownerAt(anchor[0],anchor[1],guide.exercise) : -1;
    const heading=bookKey==='5b' ? bookTwoHeadings[page.number]?.[guide.exercise] : undefined;
    if(heading!=null)return {...guide,x:.093,top:heading,owner:anchorOwner>=0?anchorOwner:ownerAt(.093,heading+.01,guide.exercise)};
    if(guide.byCode){
      const item=page.areas[anchorOwner]||printedArea(guide);
      if(item){
        const [l,t,w,h]=item.rect;
        const peers=imported.filter(g=>g===guide || (g.byCode && printedArea(g)===item));
        const fraction=(peers.indexOf(guide)+.1)/peers.length;
        return {...guide,x:l+w*.11,top:t+fraction*h,owner:page.areas.indexOf(item)};
      }
      return {...guide,x,owner:-1};
    }
    return {...guide,x,owner:anchorOwner>=0?anchorOwner:ownerAt(x,guide.top+.006,guide.exercise)};
  }).sort((a,b)=>a.top-b.top || a.x-b.x);
  const paper=shell.querySelector('.tb-original');
  const matches=new Map();
  let lines;
  function positions(guide){
    if(matches.has(guide))return matches.get(guide);
    const [l,t,w,h]=page.areas[guide.owner]?.rect || [0,0,1,1];
    const start=Math.max(t,guide.top);
    const next=guides.find(g=>g.top>start+.012 && g.x>=l && g.x<l+w);
    const bottom=Math.min(t+h,next?.top??1);
    const mapped=pageTargets[id]?.[guide.exercise];
    const fixed=mapped?.length===guide.values.length ? mapped : guide.blanks;
    if(fixed){
      const readTarget=(p,i)=>{
        if(!p)return null;
        const [x,y,width,kind,override]=p;
        const value=override??guide.values[i].split(' · ').at(-1).split(' → ').at(-1);
        if(kind==='ring')return {x,y,value,style:'ring',verified:true};
        if(kind==='clock'||kind==='digits')return {x,y,width,value,style:kind,verified:true};
        const point=fitBlank(value,x,y,width,.018);
        if(point && kind==='check')point.concealed=true;
        return point;
      };
      const points=fixed.map((p,i)=>{
        const first=readTarget(p,i);
        if(!first || !p[5])return first;
        const second=readTarget(p[5],i);
        return second?{parts:[first,second]}:null;
      });
      matches.set(guide,points);
      return points;
    }
    if(guide.byCode && guide.owner===-1 && guides.length>1 && !(bookKey==='5b' && bookTwoHeadings[page.number]?.[guide.exercise]))return [];
    const ready=readyTargets[id+'/'+guide.exercise];
    if(ready){
      const points=guide.values.map((label,k)=>{
        const value=label.split(' · ').at(-1);
        const tick=guide.exercise==='1';
        const point=tick?ready[value]:ready[k];
        if(!point)return null;
        return {x:point[0],y:point[1],value:tick?'✓':value==='extra'?'×':value,size:.017,style:'blank'};
      });
      matches.set(guide,points);
      return points;
    }
    const targets=printedTargets[id+'/'+guide.exercise];
    if(targets && targets.length===guide.values.length){
      const points=targets.map(([x,y],k)=>{
        const value=guide.values[k].split(' · ').at(-1).split(' → ').at(-1);
        const wide=(id==='7/47'||id==='7/173') && guide.exercise==='2';
        const width=wide ? .64 : .145;
        return {x,y,value,size:Math.min(.021,width/(value.length*.59+1)),style:'blank'};
      });
      matches.set(guide,points);
      return points;
    }
    lines??=blankTargets(paper?.querySelector('img'));
    const bounds=guide.byCode && guides.length===1 ? [l,t,w,h] : [l,start,w,bottom-start];
    let points=matchBlanks(lines,bounds,guide.values);
    // Bilim ve Kültür, Biographies. Fallback for boards without canvas readback.
    if(id==='7/46' && String(guide.exercise)==='1' && guide.values.length===4){
      const anchors=[[.25,.413],[.803,.413],[.325,.613],[.7,.613]];
      points=anchors.map(([x,y],k)=>{
        const point=points[k];
        if(point && Math.abs(x-point.x)<.04 && Math.abs(y-point.y)<.024)return point;
        return {x,y,size:.021,style:'blank',value:guide.values[k].split(' · ').at(-1)};
      });
    }
    matches.set(guide,points);
    return points;
  }
  const rowLocations=new Map();
  function locationFor({step,i,k}){
    const manual=stateFor(i).locations?.get(k);
    if(manual)return manual;
    if(step.guide)return positions(step.guide)[step.slot];
    if(step.style==='word-search' || step.x!=null || step.parts)return step;
    const rows=stateFor(i).lines;
    if(!rows.length && !answers[id])return;
    if(!rowLocations.has(i)){
      lines??=blankTargets(paper?.querySelector('img'));
      const values=rows.length?rows:stepsFor(page.areas[i],i).map(item=>item.value);
      rowLocations.set(i,matchBlanks(lines,page.areas[i]?.rect||[0,0,1,1],values));
    }
    return rowLocations.get(i)[k];
  }
  function dataFor(item, i) {
    const s=stateFor(i);
    if(s.lines.length) return s.lines.map(value=>({value}));
    const puzzle=wordSearchSteps(bookKey,page.number,i);
    if(puzzle.length)return puzzle;
    const exact=entriesWithOwner.filter(({owner})=>owner===i)
      .flatMap(({entry})=>entry.steps);
    const guideSteps=guides.filter(guide=>guide.owner===i).flatMap(guide=>
      guide.values.map((value,slot)=>({value,slot,exercise:guide.exercise,top:guide.top,guide})));
    const steps=[...exact,...guideSteps];
    // Keep the original reveal sequence inside each activity.
    if(checked.length)steps.sort((a,b)=>(a.order??a.top??0)-(b.order??b.top??0));
    return steps;
  }
  function splitSteps(values) {
    return values.flatMap(value=>{
      const groups=value.split(/\s+\/\s+|\s+→\s+|,\s*/);
      return groups.map(segment=>({value:segment}));
    });
  }
  function stepsFor(item,i){
    const matched=dataFor(item,i);
    if(matched.length)return matched;
    const custom=stateFor(-1).lines;
    if(i<0 && custom.length)return custom.map(value=>({value}));
    const rows=answers[id]||[];
    if(i>=0 && page.areas.length===1 && !guides.length && !entriesWithOwner.length)return splitSteps(rows);
    if(i<0)return splitSteps(rows);
    if(guides.length || entriesWithOwner.length)return [];
    const code=activityCode(item);
    const matching=rows.filter(row=>{
      const prefix=/^(\d+[a-z]?|[a-z]) · /i.exec(row);
      if(!prefix)return page.areas.length===1 && rows.every(value=>!value.includes(' · '));
      return prefix[1].toLowerCase()===code && page.areas.filter(candidate=>activityCode(candidate)===code).length===1;
    });
    return splitSteps(matching.map(row=>row.replace(/^(\d+[a-z]?|[a-z]) · /i,'')));
  }
  const visibleEntries=area?[{item:area,index}]:page.areas.map((item,index)=>({item,index}));
  const renderEntries=visibleEntries.length?visibleEntries:[{item:null,index:-1}];
  const flat=()=>{
    if(!area && stateFor(-1).lines.length)return stepsFor(null,-1).map((step,k)=>({step,k,i:-1}));
    const perRegion=renderEntries.flatMap(({item,index:i})=>stepsFor(item,i).map((step,k)=>({step,k,i})));
    if(!area && page.areas.length)perRegion.push(...dataFor(null,-1).map((step,k)=>({step,k,i:-1})));
    if(!area && !perRegion.length)return stepsFor(null,-1).map((step,k)=>({step,k,i:-1}));
    return perRegion;
  };
  const layer=document.createElement('div');
  layer.className='tb-answer-layer';
  paper?.append(layer);
  const shownFor=i=>(stateFor(i).revealed??=new Set());
  const history=[];
  let lastAnswer=flat().filter(({i,k})=>shownFor(i).has(k)).at(-1);
  function unlock(entry){
    if(!entry || shownFor(entry.i).has(entry.k))return;
    shownFor(entry.i).add(entry.k);
    clearMask();note.replaceChildren();
    history.push(lastAnswer);
    lastAnswer=entry;
    sound();refresh();
  }
  function advance(entries){
    unlock(entries.find(entry=>!shownFor(entry.i).has(entry.k)));
  }
  function paint(){
    const entries=flat();
    layer.replaceChildren();
    const groups=new Map();
    for(const entry of entries){
      const guide=entry.step.guide;
      if(!guide)continue;
      if(!groups.has(guide))groups.set(guide,[]);
      groups.get(guide).push(entry);
    }
    for(const [guide,items] of groups){
      const done=items.filter(({i,k})=>shownFor(i).has(k)).length;
      const target=button(done===items.length?'✓':'?',event=>{
        event.stopPropagation();
        if(done<items.length)advance(items);
        else {lastAnswer=items.at(-1);paint();}
      });
      const [l,t,w,h]=area?.rect || [0,0,1,1];
      target.className='tb-answer-marker';
      target.style.cssText='border-radius:50%;background:#006657;color:white;min-width:0;width:4.4cqw;height:4.4cqw;font-size:2.65cqw;box-shadow:0 0 0 1px white';
      target.style.left=Math.min(l+w-.024,Math.max(l+.024,guide.x-.039))*100+'%';
      target.style.top=Math.min(t+h-.017,Math.max(t+.017,guide.top+.004))*100+'%';
      target.title='Etkinlik '+guide.exercise+' · '+(done===items.length?'Son cevabı gör':'Cevabı göster')+' '+done+'/'+items.length;
      target.setAttribute('aria-label',target.title);
      target.dataset.exercise=guide.exercise;
      layer.append(target);
    }
    for(const entry of entries){
      const {step,k,i}=entry;
      const shown=shownFor(i).has(k);
      if(step.style==='word-search'){
        if(shown){
          const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
          svg.setAttribute('viewBox','0 0 308 435');
          svg.setAttribute('preserveAspectRatio','none');
          svg.setAttribute('role','img');
          svg.setAttribute('aria-label',step.value);
          svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
          svg.innerHTML=wordSearchInk(step);
          layer.append(svg);
        }
        continue;
      }
      // Only expose unrevealed targets for blanks, never the correct choice.
      const tick=step.guide && readyTargets[id+'/'+step.exercise] && step.exercise==='1';
      const resolved=(shown || (!tick && (step.guide || stateFor(i).lines.length || answers[id]))) && locationFor(entry);
      for(const part of resolved?.parts || step.parts || [resolved || step]){
        const ring=part.style==='ring';
        const underline=part.style==='underline';
        if(part.x==null || !shown && (part.concealed || ring || underline || (part.verified && (part.style!=='blank' || /^[✓√✗×]$/.test(part.value)))))continue;
        // A blank can be tapped. A multiple-choice answer has no hit target
        // until it is revealed, so focus and hover cannot give it away.
        const marker=shown?document.createElement('span'):button('',e=>{e.stopPropagation();unlock(entry)});
        marker.classList.add('tb-answer-marker');
        marker.classList.toggle('is-shown',shown);
        marker.classList.toggle('is-ring',ring && shown);
        marker.classList.toggle('is-blank',part.style==='blank');
        marker.classList.toggle('is-underline',underline && shown);
        marker.style.left=part.x*100+'%';
        marker.style.top=part.y*100+'%';
        if(shown && part.style==='digits'){
          marker.setAttribute('aria-label',part.value);
          marker.style.cssText+=';display:flex;justify-content:space-between;align-items:center;width:23cqw;height:3.3cqw;background:none;box-shadow:none;font-size:3.1cqw';
          for(const [index,digit] of [...part.value.replace(':','')].entries()){
            const span=document.createElement('span');
            span.textContent=digit;
            span.style.cssText='position:absolute;transform:translateX(-50%);left:'+ [9,35,73,99][index]+'%';
            marker.append(span);
          }
        }else if(shown && part.style==='clock'){
          marker.setAttribute('aria-label',part.value);
          marker.style.cssText+=';background:none;box-shadow:none;padding:0;width:0;height:0;min-height:0;overflow:visible';
          const [hour,minute]=part.value.split(':').map(Number);
          for(const [angle,length] of [[hour*30+minute/2,2.2],[minute*6,3.6]]){
            const hand=document.createElement('i');
            hand.style.cssText='position:absolute;bottom:0;left:-.22cqw;width:.44cqw;border-radius:1cqw;background:#083d75;height:'+length+'cqw;transform-origin:bottom;transform:rotate('+angle+'deg)';
            marker.append(hand);
          }
        }else if(shown&&!ring&&!underline){
          marker.textContent=part.value;
          if(part.size){
            marker.style.fontSize=part.size*100+'cqw';
            marker.style.minHeight='1.1em';
          }else if(placedKeys[id]){
            const span=Math.min(.4,2*part.x,2*(1-part.x));
            marker.style.fontSize=Math.min(2.15,span*145/(part.value.length+1))+'cqw';
          }
        }
        if(ring||underline)marker.setAttribute('aria-label',part.value);
        if(part.verified && ring){
          marker.style.cssText+=';width:2.5cqw;height:2.5cqw;min-height:0;box-sizing:border-box;padding:0';
        }
        if(!shown && part.width && part.style==='blank'){
          marker.style.width=100*part.width+'cqw';
          marker.style.height='2.15cqw';
        }
        if(underline)marker.style.width=(part.width?100*part.width:.72*String(part.value).length)+'cqw';
        if(part.verified && !underline && part.style!=='clock'){
          marker.style.minWidth='0';
          marker.style.padding='0 .12em';
        }
        if(!shown)marker.setAttribute('aria-label',(k+1)+'. yanıtı göster');
        layer.append(marker);
      }
    }
    cancelPlacement();
    const plain=lastAnswer && !locationFor(lastAnswer) && lastAnswer.step.value;
    answerLine.hidden=!plain;
    answerLine.replaceChildren();
    if(plain){
      answerLine.style.maxHeight='45%';
      answerLine.style.overflowY='auto';
      answerLine.textContent=(lastAnswer.step.guide?.source?'Etkinlik '+lastAnswer.step.exercise+'\n':'')+plain+' ';
      answerLine.append(button('Boşluğa yerleştir',e=>{e.stopPropagation();place()}));
    }
    reposition.hidden=!lastAnswer || lastAnswer.step.style==='word-search' || lastAnswer.step.x!=null || !!lastAnswer.step.parts;
  }
  function cancelPlacement(){
    layer.style.pointerEvents='';
    layer.style.cursor='';
    layer.removeEventListener('click',dropAnswer,true);
  }
  answerLine.onclick=()=>{cancelPlacement();answerLine.hidden=true};
  function place(){
    if(!lastAnswer)return;
    note.replaceChildren();
    answerLine.hidden=false;
    answerLine.textContent='Cevabın yerini seçin';
    layer.style.pointerEvents='auto';
    layer.style.cursor='crosshair';
    layer.addEventListener('click',dropAnswer,true);
  }
  function dropAnswer(e){
    const entry=lastAnswer;
    e.stopPropagation();
    const box=paper.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
    const value=String(entry.step.value).replace(/^(?:\d+[a-z]?|[a-z])\s*·\s*/i,'');
    const locations=stateFor(entry.i).locations??=new Map();
    locations.set(entry.k,{x,y,value,style:'blank',size:Math.min(.021,.85/(value.length*.7+1))});
    paint();
  }
  const reposition=button('Cevabın yerini seç',place);
  const reveal=button('',()=>advance(flat()));
  reveal.className='g2-step';
  const example=button('Örnek göster',()=>showExample(state,index));
  function showExample(s,i){
    cancelPlacement();answerLine.hidden=true;clearMask();note.textContent=(s.sample?'Örnek':'Tema örneği')+'\n'+sample(s,i);
    s.example++;sound();
  }
  example.className='g2-step g2-example';
  function refresh(){
    rowLocations.clear();
    const entries=flat();
    const shown=entries.filter(({i,k})=>shownFor(i).has(k)).length;
    back.disabled=!shown;
    reveal.hidden=!entries.length;
    reveal.disabled=shown===entries.length;
    reveal.textContent='Cevapları göster '+shown+'/'+entries.length;
    reveal.setAttribute('aria-label',reveal.textContent);
    paint();
    for(const control of shell.querySelectorAll('[data-guide-step]')){
      const i=Number(control.dataset.guideStep);
      const steps=entries.filter(entry=>entry.i===i);
      const next=steps.find(entry=>!shownFor(i).has(entry.k));
      const completed=steps.filter(entry=>shownFor(i).has(entry.k)).length;
      control.disabled=!next;
      control.classList.toggle('tb-current-guide',lastAnswer?.i===i);
      control.textContent=next?'Cevapları göster':'Tamamlandı';
      const count=document.createElement('small');
      count.textContent=completed+' / '+steps.length;
      control.append(count);
    }
    editor.textContent=state.lines.length||state.sample?'Düzenle':'Yanıt ekle';
    layoutPage();
  }
  const reset=button('Sıfırla',()=>{
    for(const [key,s] of teacherAnswers)if(key.startsWith(id+'/')){
      s.shown=s.example=0;
      s.revealed?.clear();
    }
    history.length=0;lastAnswer=undefined;
    clearMask();note.replaceChildren();refresh();
  });
  const back=button('Geri al',()=>{
    if(!lastAnswer)return;
    shownFor(lastAnswer.i).delete(lastAnswer.k);
    lastAnswer=history.pop()??flat().filter(({i,k})=>shownFor(i).has(k)).at(-1);
    refresh();
  });
  const editor=button('Yanıt ekle',()=>{
    const dialog=document.createElement('dialog');
    dialog.className='tb-answer-editor';
    dialog.innerHTML='<label>Yanıtlar · Her satıra bir yanıt<textarea rows="5" maxlength="1500"></textarea></label><label>Örnek<textarea rows="2" maxlength="400"></textarea></label><small>Bu sunum açıkken saklanır.</small>';
    const [list,model]=dialog.querySelectorAll('textarea');
    list.value=state.lines.join('\n');model.value=state.sample;
    const actions=document.createElement('div');
    actions.append(button('Vazgeç',()=>dialog.close()),button('Kaydet',()=>{
      state.locations?.clear();
      state.lines=list.value.split('\n').map(x=>x.trim()).filter(Boolean);
      state.sample=model.value.trim();reset.click();dialog.close();
    }));
    dialog.append(actions);dialog.onclick=dialog.onkeydown=e=>e.stopPropagation();
    dialog.onclose=()=>dialog.remove();shell.append(dialog);dialog.showModal();
  });
  const game=button('Cümleyi kur',()=>{
    clearMask();
    const words=sample(state,index).split(/\s+/);
    const prompt=document.createElement('strong');
    const tray=document.createElement('div');
    tray.className='tb-words';
    prompt.textContent='Kelimelere sırayla dokun.';
    note.replaceChildren(prompt,tray);
    let pos=0;
    for(const word of [...words].reverse()){
      const token=button(word,e=>{
        e.stopPropagation();
        if(word!==words[pos]){
          token.classList.add('tb-wrong');
          setTimeout(()=>token.classList.remove('tb-wrong'),500);
          negative();return;
        }
        token.disabled=true;pos++;sound();
        prompt.textContent=words.slice(0,pos).join(' ')+(pos===words.length?' ✓':' …');
      });
      tray.append(token);
    }
  });
  const compare=button('Sayfaya bak',()=>{
    const panel=document.createElement('div');
    panel.className='g2-source tb-reference';
    const list=document.createElement('select');
    list.setAttribute('aria-label','Kaynak sayfa');
    const image=new Image();
    const text=document.createElement('span');
    const view=document.createElement('div');
    view.append(image,text);
    let pending=0;
    async function change(){
      const seq=++pending;
      const n=Number(list.value);
      image.hidden=true;text.textContent='Yükleniyor…';
      try{
        const url=await source(n);
        if(seq!==pending||!panel.isConnected)return;
        image.src=url;image.alt='Sayfa '+n;await image.decode();
        if(seq===pending){image.hidden=false;text.textContent='';}
      }catch{if(seq===pending)text.textContent='Sayfa açılamadı.'}
    }
    for(const p of theme.pages)list.add(new Option('Sayfa '+p.number,p.number));
    list.selectedIndex=Math.max(0,theme.pages.indexOf(page)-1);
    list.onchange=change;
    panel.append(list,view,button('Soruya dön',()=>panel.remove()));workspace.append(panel);void change();
  });
  group.append(reveal);
  const keyUrl=officialKeys[bookKey];
  if(bookKey==='5a'){
    const last=button('Kitap sonu · 201',async()=>{
      const panel=document.createElement('div');
      panel.className='g2-source tb-reference';
      const holder=document.createElement('div');
      holder.textContent='Sayfa yükleniyor…';
      panel.append(holder,button('Soruya dön',()=>panel.remove()));
      workspace.append(panel);
      try{
        const img=new Image();
        img.src=await source(201);await img.decode();
        holder.replaceChildren(img);
        const data=await mediaForBook('5a');
        const row=document.createElement('nav');
        for(const q of [...data.pages[201].qr].sort((a,b)=>a.rect[1]-b.rect[1])){
          const open=button('Karekod '+(row.children.length+1),()=>viewMedia(shell,[q],open));
          row.append(open);
        }
        holder.after(row);
      }catch{holder.textContent='Sayfa açılamadı.';}
    });
    last.className='g2-step';group.append(last);
  }
  if(keyUrl) {
    const keyButton=button('Cevap anahtarı ↗',()=>{
      viewMedia(shell,[{title:'Cevap anahtarı · Sayfa '+page.number,url:keyUrl}],keyButton);
    });
    group.append(keyButton);
  }
  if(url){
    const link=document.createElement('a');
    link.textContent='Sayfa çözümü ↗';link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    link.title='Harici çözüm · '+new URL(url).hostname+' · Sayfa '+page.number;
    group.append(link);
  }
  const more=document.createElement('details');
  more.innerHTML='<summary>Daha fazla</summary><div></div>';
  const panel=more.lastChild;
  panel.append(back,reset,reposition,game,compare,editor);
  const solution=group.querySelector('a');
  if(solution&&keyUrl)panel.append(solution);
  const archive=footer.querySelector('a.tb-listen');
  if(archive && footer.querySelector('.tb-media-button'))panel.append(archive);
  panel.onclick=()=>more.open=false;
  group.append(example,more);
  footer.insertBefore(group,footer.querySelector('.tb-zoom'));
  if(!area&&page.areas.length){
    const space=shell.querySelector('.tb-paper-space');
    space.classList.add('g2-ready');
    const side=document.createElement('div');
    side.className='g2-actions tb-step-list';
    page.areas.forEach((item,i)=>{
      const s=stateFor(i);
      const entries=stepsFor(item,i).map((step,k)=>({step,k,i}));
      const step=button('',()=>{
        if(entries.length)advance(flat().filter(entry=>entry.i===i));
        else showExample(s,i);
      });
      step.textContent=(i+1)+' · '+(entries.length?'Cevabı göster':'Örnek göster');
      step.className='g2-step'+(entries.length?'':' g2-example');
      if(entries.length)step.dataset.guideStep=String(i);
      side.append(step);
    });
    space.append(side);
    side.positionSteps=()=>{
      let top=0;
      [...side.children].forEach((step,i)=>{
        const y=Math.max(top,Math.min(page.areas[i].rect[1]*side.offsetHeight,side.offsetHeight-58*(side.children.length-i)));
        step.style.top=y+'px';top=y+58;
      });
    };
  }
  refresh();
}
let audio;
function negative(){
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    osc.connect(gain).connect(audio.destination);
    osc.frequency.setValueAtTime(260,t);osc.frequency.exponentialRampToValueAtTime(150,t+.16);
    gain.gain.setValueAtTime(.06,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);
    osc.start(t);osc.stop(t+.19);
  }catch{}
}

const vocabulary=new Map();
async function wordsFor(key){
  if(!vocabulary.has(key)){
    const promise=fetch(new URL('./words-'+key+'.json?v=815',import.meta.url))
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .catch(()=>{vocabulary.delete(key);return {}});
    vocabulary.set(key,promise);
  }
  return vocabulary.get(key);
}

function shuffled(words){
  const a=words.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

async function hideWord(shell,bookKey,theme,page,area,note,sound){
  const paper=shell.querySelector('.tb-original');
  const bank=await wordsFor(bookKey);
  if(!shell.contains(paper))return;
  const [left,top,width,height]=area?.rect||[0,0,1,1];
  const candidates=(bank[page.number]||[]).filter(([,x,y,w,h])=>x>=left-.008&&x+w<=left+width+.008&&y>=top-.01&&y+h<=top+height+.01);
  const pool=[...new Set(theme.pages.flatMap(p=>bank[p.number]||[]).map(t=>t[0]))];
  if(!candidates.length||pool.length<3)return;
  const panel=shell.querySelector('.tb-practice details>div');
  const start=button('Kelimeyi bul',()=>{
    const selected=shuffled(candidates);
    let i=0;
    function ask(){
      paper.querySelector('.tb-blank')?.remove();
      const [target,x,y,w,h]=selected[i];
      const mask=document.createElement('div');
      mask.className='tb-blank';mask.textContent='?';
      Object.assign(mask.style,{left:(x-.002)*100+'%',top:y*100+'%',width:(w+.004)*100+'%',height:h*100+'%'});
      paper.append(mask);
      const tray=document.createElement('div');
      tray.className='tb-words';
      const heading=document.createElement('strong');
      heading.textContent='Gizlenen kelimeyi bul · '+(i+1)+' / '+selected.length;
      note.replaceChildren(heading,tray);
      const correct=()=>{
        mask.remove();sound();
        heading.textContent='✓ '+target;
        tray.replaceChildren();
        if(i+1<selected.length)tray.append(button('Sonraki kelime',e=>{e.stopPropagation();i++;ask()}));
      };
      for(const word of shuffled([target,...shuffled(pool.filter(x=>x!==target)).slice(0,2)])){
        const choice=button(word,e=>{
          e.stopPropagation();
          if(word===target)return correct();
          choice.classList.add('tb-wrong');negative();
          setTimeout(()=>choice.classList.remove('tb-wrong'),500);
        });
        tray.append(choice);
      }
      tray.append(button('Cevabı göster',e=>{e.stopPropagation();correct()}));
    }
    ask();
  });
  panel.prepend(start);
}

export async function seniorLesson(shell,bookKey,theme,route){
  const workspace=shell.querySelector('.tb-workspace');
  const bank=await wordsFor(bookKey);
  if(!shell.contains(workspace)||workspace.querySelector('.tb-senior'))return;
  const rows=new Map();
  for(const p of theme.pages)for(const [w] of bank[p.number]||[])if(!rows.has(w))rows.set(w,p.number);
  const terms=shuffled([...rows.keys()]).slice(0,20);
  const modal=document.createElement('div');
  modal.className='tb-senior';
  const heading=document.createElement('h2');
  heading.textContent=theme.title;
  const body=document.createElement('div');
  body.className='tb-senior-body';
  modal.append(heading,body,button('Kitaba dön',()=>modal.remove()));
  workspace.append(modal);
  const scramble=w=>{const s=shuffled([...w]).join('');return s===w?w.slice(1)+w[0]:s};
  if(!terms.length){body.textContent='Kelimeler yüklenemedi. Tekrar deneyin.';return}
  if(route==='print'){
    const sheet=document.createElement('section');
    const title=document.createElement('h2');
    title.textContent=theme.title+' · Unscramble the words';
    sheet.append(title);
    for(const [i,w] of terms.entries()){
      const line=document.createElement('p');
      line.textContent=(i+1)+'. '+scramble(w)+'   _____________________   (p. '+rows.get(w)+')';
      sheet.append(line);
    }
    body.append(button('Yazdır / PDF olarak kaydet',()=>{
      const frame=document.createElement('iframe');
      frame.style.cssText='position:fixed;left:-10000px;width:1px;height:1px';
      modal.append(frame);
      frame.contentDocument.body.append(frame.contentDocument.importNode(sheet,true));
      frame.contentWindow.onafterprint=()=>frame.remove();
      frame.contentWindow.print();
    }),sheet);
    return;
  }
  let index=0;
  function next(){
    const w=terms[index];
    const title=document.createElement('strong');
    title.textContent=(index+1)+' / '+terms.length+' · Sayfa '+rows.get(w);
    const prompt=document.createElement('h2');
    prompt.textContent=route==='games'?scramble(w):w;
    const tray=document.createElement('div');
    tray.className='tb-words';
    function solved(){
      prompt.textContent='✓ '+w;
      tray.replaceChildren(button(index+1===terms.length?'Baştan başla':'Sonraki',()=>{index=(index+1)%terms.length;next()}));
      import('./answer-cue.js?v=823').then(m=>m.playAnswerCue()).catch(()=>{});
    }
    if(route==='games'){
      for(const item of shuffled([w,...shuffled(terms.filter(a=>a!==w)).slice(0,3)])){
        const pick=button(item,()=>{if(item===w)solved();else{negative();pick.classList.add('tb-wrong')}});
        tray.append(pick);
      }
    }else{
      if(window.speechSynthesis)tray.append(button('Dinle',()=>{
        const voice=new SpeechSynthesisUtterance(w);voice.lang='en-US';window.speechSynthesis.speak(voice);
      }));
      tray.append(button('Sonraki',()=>{index=(index+1)%terms.length;next()}));
    }
    body.replaceChildren(title,prompt,tray);
  }
  next();
}
