/* Approved text/audio route panels. Vocabulary comes from the current route only. */
(function(root){'use strict';
if(typeof document!=='undefined'&&!document.getElementById('rq-forest-reference-style')){const link=document.createElement('link');link.id='rq-forest-reference-style';link.rel='stylesheet';link.href='route-forest-reference.css?v=20261014-1';document.head.append(link);}
if(typeof document!=='undefined'&&!document.getElementById('dm-route-feedback-profile-style')){const link=document.createElement('link');link.id='dm-route-feedback-profile-style';link.rel='stylesheet';link.href='route-feedback-profile.css?v=20261014-1';document.head.append(link);}
if(typeof document!=='undefined'&&!document.getElementById('rq-teach-card-style')){const link=document.createElement('link');link.id='rq-teach-card-style';link.rel='stylesheet';link.href='route-teach-card.css?v=20261126-2';document.head.append(link);}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/* Shared, on-demand teaching image pool. Never guess from English alone or stop order. */
const dmWordImageBase='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/word-images/';
const dmStylizedWordImageBase='assets/word-images/stylized-v1/';
const dmStylizedWordImageIds=new Set([
 '0018','0045','0056','0084','0086','0095','0096','0097',
 '0100','0101','0107','0112','0114','0116','0117','0118',
 '0132','0147','0149','0151','0152','0154','0155','0156',
 '0157','0158','1461','1508','2148','2963','3028',
]);
const dmWordImageText=value=>typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase().normalize('NFC'):'';
function dmWordImageKey(en,tr){
 const e=dmWordImageText(en),t=dmWordImageText(tr);
 return e&&t?JSON.stringify([e,t]):null;
}
const dmWordImageCaseKey=(en,tr)=>{
 const clean=x=>typeof x==='string'?x.normalize('NFC').trim().replace(/\s+/gu,' '):'';
 const e=clean(en),t=clean(tr);return e&&t?JSON.stringify([e,t]):null;
};
const dmWordImageRelaxedKey=(en,tr)=>dmWordImageKey(dmWordImageText(en).replace(/[.!?…]+$/u,'').trim(),dmWordImageText(tr).replace(/[.!?…]+$/u,'').trim());
// Reviewed alternate translations; each is pinned to its original bilingual manifest entry.
const dmWordImageAliases=[["0041","classroom","sınıf","classroom","derslik; sınıf"],["0196","socks","çoraplar","socks","çorap"],["0001","bye","hoşça kal","bye","güle güle"],["0059","What is this?","Bu nedir?","What is this?","Bu ne?"],["0261","coat","mont","coat","mont, palto"],["0133","has got","sahip olmak","has got","sahip olmak; var"],["0040","eat","yemek","eat","yemek yemek"],["0408","waiter","erkek garson","waiter","garson (erkek)"],["0113","aunt","teyze, hala","aunt","hala / teyze"],["0126","uncle","amca, dayı","uncle","amca / dayı"],["0251","boots","bot","boots","botlar"],["0992","tall","uzun","tall","uzun boylu"],["0212","wash face","yüzü yıkamak","wash face","yüzünü yıkamak"],["1152","What is your job?","Senin mesleğin ne?","What is your job?","İşin ne?"],["0481","pencil case","kalemlik","pencil case","kalem kutusu"],["0240","brush teeth","dişleri fırçalamak","brush teeth","dişlerini fırçalamak"],["0105","shoes","ayakkabı","shoes","ayakkabılar"],["0578","quiet","sakin","quiet","sessiz"],["0313","I am from Türkiye.","Türkiye'denim.","I am from Türkiye.","Ben Türkiyeliyim."],["0830","costume","kostüm","costume","geleneksel kıyafet"],["0707","bright","aydınlık","bright","parlak"],["0947","camping","kamp yapma","camping","kampçılık"],["0373","bowl","kâse","bowl","kase"],["0083","body","vücut","body","vücut / gövde"],["0956","delicious","çok lezzetli","delicious","lezzetli"],["0951","cycling","bisiklet sürme","cycling","bisiklete binme"],["0225","Can I see the menu, please?","Menüyü görebilir miyim, lütfen?","Can I see the menu, please?","Menüyü görebilir miyim?"],["0460","organise","organize etmek","organise","düzenlemek"],["1179","hope","umut etmek","hope","ummak"],["0393","businessman","iş insanı","businessman","iş adamı"],["0451","assistant","asistan","assistant","yardımcı"],["0959","destroy","yok etmek","destroy","yıkmak"],["0512","straight","dümdüz","straight","düz"],["0804","audience","seyirci","audience","seyirci topluluğu"],["1257","misunderstanding","yanlış anlama","misunderstanding","yanlış anlaşılma"],["0397","fire station","itfaiye merkezi","fire station","itfaiye istasyonu"],["1238","custom","âdet","custom","gelenek"],["1139","take a break","ara vermek","take a break","mola vermek"],["1117","turn left","sola dönmek","Turn left.","Sola dön."],["0855","hang out","birlikte vakit geçirmek","hang out","takılmak"],["0723","be keen on","meraklı olmak","be keen on","çok ilgi duymak"],["0387","stir","karıştırmak","stir","karıştırmak (sıvı)"],["0266","dislike","hoşlanmamak","dislike","sevmemek"],["0033","Good night!","İyi geceler!","good night","iyi geceler"],["0415","hat","şapka / bere","hat","şapka"],["0014","desk","çalışma masası","desk","sıra"],["1082","take","almak","take","al"],["0223","any","herhangi","any","hiç, herhangi"],["1244","volunteer","gönüllü olmak","volunteer","gönüllü"]];
function dmWordImageIndex(manifest){
 const index=new Map(),ambiguous=new Set(),relaxed=new Map(),ambiguousRelaxed=new Set(),exactCase=new Map(),ambiguousCase=new Set();
 index.relaxed=relaxed;index.exactCase=exactCase;
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))return index;
 const add=(map,blocked,key,code)=>{if(!key||blocked.has(key))return;if(map.has(key)){map.delete(key);blocked.add(key);return;}map.set(key,code);};
 for(const [code,entry] of Object.entries(manifest)){
  if(!/^\d{4}$/.test(code)||!entry||entry.path!=='512/'+code+'.webp'||entry.small_path!=='256/'+code+'.webp')continue;
  add(exactCase,ambiguousCase,dmWordImageCaseKey(entry.en,entry.tr),code);
  add(index,ambiguous,dmWordImageKey(entry.en,entry.tr),code);
  add(relaxed,ambiguousRelaxed,dmWordImageRelaxedKey(entry.en,entry.tr),code);
 }
 index.aliases=new Map();
 for(const [id,en,tr,sourceEn,sourceTr] of dmWordImageAliases){
  if(index.get(dmWordImageKey(sourceEn,sourceTr))!==id)continue;
  const key=dmWordImageRelaxedKey(en,tr);
  if(!ambiguousRelaxed.has(key)&&!relaxed.has(key))index.aliases.set(key,id);
 }
 return index;
}
// Additional artwork uses the entire bilingual card as its identity.
const dmLearningCardArt=new Map([
 ["What is your name?","Senin adın ne?","2916"],
 ["Nice to meet you.","Tanıştığıma memnun oldum.","2182"],
 ["Nice to meet you, Ada.","Tanıştığıma memnun oldum, Ada.","2182"],
 ["How are you today?","Bugün nasılsın?","0005"],
 ["I am from Turkey.","Türkiye'denim.","0313"],
 ["She is my aunt.","O benim teyzem.","2511"],
 ["She has curly hair.","Onun kıvırcık saçları var.","2493"],
 ["your","senin","3023"],
 ["tidy","toplamak","2740"],
 ["We wash the dishes.","Bulaşıkları yıkarız.","2837"],
 ["flat","apartman dairesi","1660"],
 ["The elephant is big.","Fil büyük.","1029"],
 ["It is rainy outside.","Dışarıda hava yağmurlu.","2002"],
 ["This leaf is green.","Bu yaprak yeşil.","0981"],
 ["near","yakında","0382"],
 ["sit down","otur","2541"],
 ["listen","dinle","0023"],
 ["Open the window, please.","Pencereyi aç, lütfen.","2232"],
 ["run","koş","0024"],
 ["jump","zıpla","0539"],
 ["play","oyna","2307"],
 ["shop","dükkân","2522"],
 ["share","paylaş","0739"],
 ["I am tired now.","Şimdi yorgunum.","1007"],
 ["come in","içeri gel","1486"],
 ["Can you help me, please?","Bana yardım edebilir misin, lütfen?","0262"],
 ["I can play the guitar.","Gitar çalabilirim.","1883"],
 ["singing","şarkı söyleme","0406"],
 ["stomach ache","karın ağrısı","2620"],
 ["Can you help me?","Bana yardım edebilir misiniz?","1009"],
 ["online","çevrim içi","2230"],
 ["never","hiçbir zaman","0507"],
 ["bill","hesap","0237"],
 ["realise","farkına varmak","0702"],
 ["reusable","yeniden kullanılabilir","2416"],
 ["take part in","katılmak","2263"],
 ["recommend","tavsiye etmek","0563"],
 ["cut down on","azaltmak","0785"],
 ["apologise","özür dilemek","0922"],
 ["get along","iyi geçinmek","1715"],
 ["privacy","mahremiyet","2355"],
 ["Help me, please.","Bana yardım et, lütfen.","1009"],
 ["Sit down, please.","Otur, lütfen.","2541"],
 ["Jump, please.","Zıpla, lütfen.","0539"],
 ["Come in, please.","İçeri gel, lütfen.","1486"],
 ["My stomach hurts.","Karnım ağrıyor.","2620"],
 ["ask for help","yardım istemek","1009"],
 ["Ask for help.","Yardım iste.","1009"],
 ["There are two sheep.","İki koyun var.","assets/word-images/learning-v1/there-are-two-sheep-119229f6.webp"],
 ["The chicken is on the farm.","Tavuk çiftlikte.","assets/word-images/learning-v1/the-chicken-is-on-the-farm-9f22b6c8.webp"],
].map(([en,tr,asset])=>[dmWordImageKey(en,tr),asset]));
let dmWordImageRequest;
function dmWordImageLoad(){
 if(!dmWordImageRequest){
  dmWordImageRequest=Promise.resolve().then(()=>root.fetch('parkur-word-pool-v1.json?v=20261125-2997',{cache:'no-cache',credentials:'same-origin'})).then(r=>{if(!r.ok)throw Error('manifest');return r.json()}).then(dmWordImageIndex).catch(()=>{dmWordImageRequest=null;return new Map()});
 }
 return dmWordImageRequest;
}
async function dmWordImageResolve(en,tr,size=512){
 const key=dmWordImageKey(en,tr);if(!key)return null;
 const asset=dmLearningCardArt.get(key);
 if(asset){
  if(!/^\d{4}$/.test(asset))return asset;
  return dmWordImageBase+(size===256?'256':'512')+'/'+asset+'.webp';
 }
 const index=await dmWordImageLoad();
 const code=index.exactCase?.get(dmWordImageCaseKey(en,tr))||index.get(key)||index.relaxed?.get(dmWordImageRelaxedKey(en,tr))||index.aliases?.get(dmWordImageRelaxedKey(en,tr));
 if(!code)return null;
 const base=dmStylizedWordImageIds.has(code)?dmStylizedWordImageBase:dmWordImageBase;
 return base+(size===256?'256':'512')+'/'+code+'.webp';
}
async function dmWordImageDecorate(button,en,tr,mode){
 // Matching is an audio/word exercise: never request or attach vocabulary art.
 if(mode==='match')return;
 if(!button||!button.isConnected)return;
 const marker=dmWordImageCaseKey(en,tr);
 if(button.dataset.dmPoolPending===marker||button.dataset.dmPoolDone===marker)return;
 button.dataset.dmPoolPending=marker;
 const url=await dmWordImageResolve(en,tr);
 if(!url||!button.isConnected||button.dataset.dmPoolPending!==marker){delete button.dataset.dmPoolPending;return;}
 if(button.querySelector('.dm-pool-teach-image')){delete button.dataset.dmPoolPending;return;}
 const img=document.createElement('img');img.alt='';img.decoding='async';img.loading='eager';
 img.className='dm-pool-teach-image';
 img.width=52;img.height=52;
 img.style.cssText='display:block;object-fit:contain;max-width:100%;width:100%;height:100%;border-radius:8px;';
 const attach=()=>{
  if(!button.isConnected||button.dataset.dmPoolPending!==marker)return;
  delete button.dataset.dmPoolPending;button.dataset.dmPoolDone=marker;
  if(mode==='learning'){
   const old=button.querySelector('.ml-art');
   const wrap=document.createElement('span');wrap.className='ml-art ml-art-pilot dm-pool-teach-art';wrap.setAttribute('aria-hidden','true');wrap.append(img);
   if(old)old.replaceWith(wrap);else button.prepend(wrap);
  }else{
   img.style.cssText='display:block;object-fit:contain;width:52px;height:52px;flex:0 0 52px;border-radius:9px;background:white;';
   const label=button.querySelector('span:first-child');if(label){label.style.flex='1 1 0';label.style.minWidth='0';label.style.overflowWrap='anywhere';}
   img.style.order='-1';button.append(img);
  }
 };
 img.addEventListener('load',attach,{once:true});
 img.onerror=()=>{if(img.src.includes('/512/'))img.src=url.replace('/512/','/256/');else delete button.dataset.dmPoolPending;};
 // Keep existing text/art untouched if the CDN image cannot be loaded.
 img.src=url;
}
/* The full question panel uses the same strict bilingual mapping as teaching cards.
   Never infer images from English-only labels or DOM option order. */
let dmWordPanelObserver=null;
function dmWordImageInto(slot,en,tr,kind='question'){
 if(!slot||!en||!tr||!slot.isConnected)return;
 const marker=dmWordImageCaseKey(en,tr);
 const hasImage=kind==='question'
  ?!!slot.parentNode?.querySelector('.dm-route-question-img')
  :!!slot.querySelector('.dm-route-option-img');
 if(!marker||(slot.dataset.dmWordPicture===marker&&hasImage)||slot.dataset.dmWordPending===marker||slot.dataset.dmWordFailed===marker)return;
 slot.dataset.dmWordPending=marker;
 void dmWordImageResolve(en,tr,256).then(url=>{
  if(!url||!slot.isConnected||slot.dataset.dmWordPending!==marker){delete slot.dataset.dmWordPending;return;}
  const img=document.createElement('img');img.alt='';img.decoding='async';img.loading='eager';
  img.width=kind==='question'?76:42;img.height=kind==='question'?76:42;
  img.className=kind==='question'?'dm-route-question-img':'dm-route-option-img';
  const apply=()=>{
   if(!slot.isConnected||slot.dataset.dmWordPending!==marker)return;
   if(kind==='question'&&slot.classList.contains('bz-soru')){
    const wrap=document.createElement('div');wrap.className='dm-route-illustrated-prompt';
    slot.parentNode.insertBefore(wrap,slot);wrap.append(img,slot);
   }else if(kind==='question'&&slot.matches('.dm-final-current strong')){
    slot.parentNode.insertBefore(img,slot);slot.parentNode.classList.add('dm-route-final-illustrated');
   }else if(kind==='question'&&slot.classList.contains('bz-ipucu')){
    const wrap=document.createElement('div');wrap.className='dm-route-illustrated-prompt dm-route-hint-art';
    slot.parentNode.insertBefore(wrap,slot);wrap.append(img,slot);
   }else{slot.prepend(img);slot.classList.add('dm-route-has-option-art');}
   delete slot.dataset.dmWordPending;slot.dataset.dmWordPicture=marker;
  };
  img.onload=apply;
  img.onerror=()=>{if(img.src.includes('/256/'))img.src=url.replace('/256/','/512/');else{delete slot.dataset.dmWordPending;slot.dataset.dmWordFailed=marker;}};
  img.src=url;
 }).catch(()=>{delete slot.dataset.dmWordPending;});
}
function dmWordImagePanel(area,task,read){
 dmWordPanelObserver?.disconnect();dmWordPanelObserver=null;
 if(!area||!task||!read)return;
 // Keep matching pairs text/audio-only across the school and learning routes.
 if(task.tip==='eslestir'||task.tip==='es')return;
 let ownObserver=null;
 const paint=()=>{
  if(!area.isConnected){ownObserver?.disconnect();return;}
  if(task.tip==='teach'&&area.querySelector('.rq-teach-card'))return;
  if(task.tip==='teach'&&area.querySelector('.dm-school-word')){
   area.querySelectorAll('[data-rq-word]').forEach(b=>{const k=(task.l||[task.k])[Number(b.dataset.rqWord)];if(k&&b.dataset.dmPoolRequested!=='1'){b.dataset.dmPoolRequested='1';void dmWordImageDecorate(b,read.en(k),read.tr(k),'school');}});return;
  }
  if(task.tip==='sesliFinal'){
   const active=area.querySelector('.dm-final-current strong');
   if(active){
    const matching=(task.l||[]).filter(k=>read.en(k)===active.textContent.trim());
    const pair=matching.length===1?matching[0]:null;
    dmWordImageInto(active,area.dataset.rqEn||(pair&&read.en(pair)),area.dataset.rqTr||(pair&&read.tr(pair)),'question');
   }return;
  }
  let k=task.k;
  if(task.tip==='teach'&&Array.isArray(task.l)){
   const position=Number((area.querySelector('.rq-teach-progress')?.textContent||'1').split('/')[0]);
   k=task.l[Math.max(0,position-1)]||k;
  }
  if(!k)return;
  const en=task.tip==='teach'?read.en(k):(area.dataset.rqEn||read.en(k));
  const tr=task.tip==='teach'?read.tr(k):(area.dataset.rqTr||read.tr(k));
  const slot=area.querySelector('.bz-soru')||area.querySelector('.bz-ipucu');
  if(slot)dmWordImageInto(slot,en,tr,'question');
 };
 let queued=false;
 if(typeof MutationObserver==='function'){
  const observer=new MutationObserver(()=>{
   if(queued)return;queued=true;
   Promise.resolve().then(()=>{queued=false;if(area.isConnected)paint();else observer.disconnect();});
  });observer.observe(area,{childList:true,subtree:true});ownObserver=observer;dmWordPanelObserver=observer;
 }
 paint();
}
root.DMWordImagePool={key:dmWordImageKey,index:dmWordImageIndex,resolve:dmWordImageResolve,decorate:dmWordImageDecorate,decoratePanel:dmWordImagePanel,decorateOption:(b,en,tr)=>dmWordImageInto(b,en,tr,'option')};

const TYPES=['teach','hatirla','soyle','dinleSec','eslestir','eksik','lab','wordOrder','patternOrder','patternComplete','patternListen','patternTranslate'];
const titles={teach:'Dinle ve öğren',hatirla:'İngilizcesini seç',soyle:'Dinle ve söyle',dinleSec:'Dinle ve seç',eslestir:'Anlamları eşleştir',eksik:'Eksik harfi tamamla',lab:'Türkçesini seç',wordOrder:'Kelimeleri sıraya koy',patternOrder:'İfadeyi sıraya koy',patternComplete:'Eksik kelimeyi tamamla',patternListen:'İfadeyi dinle ve seç',patternTranslate:'Anlamından bul',sesliFinal:'Kelime kartları'};
let recognition=null,recognitionTimer=null;
function cancelSpeech(){clearTimeout(recognitionTimer);try{recognition?.abort()}catch{}recognition=null;}
// Rotate supporting matching words across all stops for this learner.
// The shuffled tie-break keeps a fresh pool random; least-recently-used words get priority.
const matchingHistory=new Map();
function matchingWords(target,pool,en,tr,shuffle,owner,count=4){
 const key='dm-route-matching-words-v1:'+encodeURIComponent(String(owner||'guest'));
 let history=matchingHistory.get(key);
 if(!history){try{history=JSON.parse(root.localStorage?.getItem(key)||'null')}catch{}if(!history||!Array.isArray(history.used))history={serial:0,used:[]};}
 const used=new Map(history.used),seenEn=new Set([norm(en(target))]),seenTr=new Set([norm(tr(target))]);
 const candidates=shuffle(pool.filter(w=>en(w)&&tr(w))).sort((a,b)=>(Number(used.get(norm(en(a))))||0)-(Number(used.get(norm(en(b))))||0));
 const result=[target];let serial=Number(history.serial)||0;
 for(const word of candidates){
  const e=norm(en(word)),t=norm(tr(word));if(seenEn.has(e)||seenTr.has(t))continue;
  if(result.length>=count)break;
  result.push(word);seenEn.add(e);seenTr.add(t);used.set(e,++serial);
 }
 history={serial,used:Array.from(used).sort((a,b)=>b[1]-a[1]).slice(0,2000)};matchingHistory.set(key,history);
 try{root.localStorage?.setItem(key,JSON.stringify(history))}catch{}
 return result;
}
// Seviye testinden B1 veya B2 alan öğrenciler için seçmeli sorular zorlaşır: 4 seçenek ve
// doğru cevaba uzunluk/ilk harf olarak benzeyen çeldiriciler.
function advancedLearner(){const s=root.dmProgression?.status?.();return ['B1','B2'].includes(String(s?.studyPlacementLevel||s?.startPath?.testLevel||'').toUpperCase());}
function choices(word,pool,read,shuffle,count){
 const hard=advancedLearner();count=count||(hard?4:3);const target=read(word),t=norm(target);
 let others=shuffle(pool.filter(x=>norm(read(x))!==t)).map(read).filter((x,i,a)=>a.indexOf(x)===i);
 if(hard){const score=x=>Math.abs(x.length-target.length)+(norm(x)[0]===t[0]?0:3);others=others.map((x,i)=>[x,score(x)+i*0.01]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);}
 return shuffle([target,...others.slice(0,count-1)]);
}
function sentence(word,pool,read){const target=norm(read(word));return pool.find(x=>norm(read(x)).split(' ').length>1&&(' '+norm(read(x))+' ').includes(' '+target+' '))||word;}
// Konuşma sorusunda mikrofon yerine seçenekten verilen cevabın işareti (sunucu bunu ödülsüz sayar).
const ASSISTED='~yardim~';
function renderTask(s,area,c){
 area._rqSpeakEnglish=c.speak;
 if(s.tip==='eslestir')area.addEventListener('click',event=>{const b=event.target.closest?.('#bzMatchEn .dm-match-option');if(b&&!b.disabled&&c.current())c.speak(b.textContent.trim());},true);
 area.dataset.rqKind=s.tip;if(s.k){area.dataset.rqEn=c.en(s.k);area.dataset.rqTr=c.tr(s.k);}
 if(s.tip==='eksik'&&c.en(s.k).length>20)return renderTask({...s,tip:'patternComplete'},area,c);
 if(!['teach','soyle','dinleSec','wordOrder','patternOrder','patternComplete','patternListen','patternTranslate'].includes(s.tip))return false;
 cancelSpeech();const {en,tr,pool,shuffle,speak,answer,current}=c;const text=en(s.k),meaning=tr(s.k);
 const put=html=>{const progress=area.querySelector('.rq-progress');area.innerHTML='<div class="bz-etiket" data-rq-title="1">'+titles[s.tip]+'</div>'+html;if(progress)area.prepend(progress)};
 const button=(label,fn,cls='bz-btn')=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=()=>{if(current())fn(b)};return b;};
 const audio=value=>{const b=button('Tekrar dinle',()=>speak(value),'bz-ses rq-listen');b.innerHTML='<span aria-hidden="true" class="rq-speaker-disc"></span><small>Tekrar dinle</small>';b.setAttribute('aria-label','Tekrar dinle');return b;};
 const select=(values,expected)=>{const box=document.createElement('div');box.className='bz-secenekler';for(const value of values){const b=button(value,()=>{const good=norm(value)===norm(expected);box.querySelectorAll('button').forEach(x=>{x.disabled=true;if(norm(x.textContent)===norm(expected))x.classList.add('dogru')});if(!good)b.classList.add('yanlis');if(s.tip==='patternComplete')speak(area.querySelector('.bz-soru').textContent.replace(/_{2,}/g,value));answer(good,expected,value)},'bz-sec');box.append(b)}area.append(box)};
 if(s.tip==='teach'){
  const words=(s.l?.length?s.l:[s.k]);
  let i=0,submitted=false;
  const seen=new Set();
  put('<section class="rq-teach-card" aria-label="Dinle ve öğren"><div class="rq-teach-label" aria-live="polite"></div><button type="button" class="rq-teach-picture" aria-label="Tekrar dinle"></button><p class="rq-teach-hint">Tekrar dinlemek için görsele dokun</p><div class="rq-teach-navigation"><button type="button" data-teach-prev aria-label="Önceki kelime">‹</button><div><div class="rq-teach-progress"></div><div class="rq-teach-dots"></div></div><button type="button" data-teach-next aria-label="Sonraki kelime">›</button></div><p class="rq-teach-swipe">← Sonraki kelime için sola kaydır</p></section>');
  const card=area.querySelector('.rq-teach-card'),picture=card.querySelector('.rq-teach-picture');
  const label=card.querySelector('.rq-teach-label'),progress=card.querySelector('.rq-teach-progress'),dots=card.querySelector('.rq-teach-dots');
  const prev=card.querySelector('[data-teach-prev]'),next=card.querySelector('[data-teach-next]');
  const go=button('Sorulara Başla →',()=>{if(submitted||seen.size!==words.length)return;submitted=true;go.remove();card.remove();answer(true,'Kelimeleri öğrendin',true);},'bz-btn mor dm-school-start-questions rq-teach-start');
  area.append(go);
  const tapIcon='<span class="rq-teach-tap" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 26 13 12a4 4 0 0 1 7-4l10 17-2-5a3 3 0 0 1 5-3l4 6a4 4 0 0 1 6 1l3 7c2 7-2 13-9 15-7 2-12-1-17-5l-9-8a4 4 0 0 1 5-6l5 3"/></svg></span>';
  const images=words.map(w=>dmWordImageResolve(en(w),tr(w),512).catch(()=>null));
  function draw(){
   if(!current()||submitted)return;
   const index=i,w=words[index],english=en(w),turkish=tr(w);
   seen.add(index);
   label.innerHTML='<strong lang="en">'+esc(english)+'</strong><span>'+esc(turkish)+'</span>';
   picture.innerHTML='<span class="rq-teach-image-fallback" aria-hidden="true">Aa</span>'+tapIcon;
   picture.setAttribute('aria-label',english+', tekrar dinle');
   progress.textContent=(index+1)+' / '+words.length;
   dots.innerHTML=words.map((_,n)=>'<span class="'+(n===index?'active':seen.has(n)?'visited':'')+'"></span>').join('');
   prev.disabled=index===0;next.disabled=index===words.length-1;
   go.disabled=seen.size!==words.length;
   card.querySelector('.rq-teach-swipe').textContent=index===words.length-1?'Tüm kelimeleri gördün.':'← Sonraki kelime için sola kaydır';
   void images[index].then(url=>{
    if(!url||!current()||i!==index||!picture.isConnected||submitted)return;
    const img=document.createElement('img');img.alt='';img.decoding='async';img.draggable=false;
    img.onload=()=>{if(current()&&i===index&&picture.isConnected&&!submitted){picture.querySelector('.rq-teach-image-fallback')?.replaceWith(img);}};
    img.onerror=()=>{if(img.src.includes('/512/'))img.src=url.replace('/512/','/256/');};
    img.src=url;
   });
   if(index+1<words.length)void images[index+1].then(url=>{if(url){const preload=new Image();preload.src=url;}});
   speak(english);
  }
  function move(delta){const target=i+delta;if(!current()||target<0||target>=words.length||submitted)return;i=target;draw();}
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);
  let origin=null,suppressClickUntil=0;
  picture.addEventListener('pointerdown',event=>{if(event.isPrimary){origin={x:event.clientX,y:event.clientY,id:event.pointerId};picture.setPointerCapture?.(event.pointerId);}});
  picture.addEventListener('pointercancel',()=>{origin=null;});
  picture.addEventListener('pointerup',event=>{
   if(!origin||event.pointerId!==origin.id)return;
   const dx=event.clientX-origin.x,dy=event.clientY-origin.y;origin=null;
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){suppressClickUntil=Date.now()+400;move(dx<0?1:-1);}
  });
  picture.onclick=()=>{if(current()&&!submitted&&Date.now()>=suppressClickUntil)speak(en(words[i]));};
  card.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}});
  draw();return true;
 }
 if(s.tip==='soyle'){
  put('<div class="bz-soru" lang="en">'+esc(text)+'</div><div class="bz-tr-anlam">'+esc(meaning)+'</div>');area.append(audio(text));
  const status=document.createElement('p');status.className='rq-mic-status';status.setAttribute('role','status');status.textContent='Mikrofona dokun ve söyle.';
  const fallback=document.createElement('div');fallback.className='rq-speech-fallback';fallback.hidden=true;
  const values=choices(s.k,pool,en,shuffle);values.forEach(value=>fallback.append(button(value,()=>{if(norm(value)===norm(text)){cancelSpeech();/* Seçerek geçilen konuşma sorusu ilerletir ama ödül ve kombo vermez; kelime Hatırlama Zamanı'na girer. */root.dmWrongWords?.add?.({en:text,tr:meaning,source:'konusma-yardim'});answer(true,text,ASSISTED+value)}else{c.record?.(value);c.feedback(false);status.textContent='Tekrar dene.'}},'bz-sec')));
  const fail=message=>{if(!current())return;cancelSpeech();mic.disabled=false;mic.classList.remove('listening');fallback.hidden=false;status.textContent=message+' Tekrar söyleyebilir ya da aşağıdan seçebilirsin; sesli söylersen tam ödül alırsın.';};
  const mic=button('🎤',()=>{cancelSpeech();const SR=root.SpeechRecognition||root.webkitSpeechRecognition;if(!SR)return fail('Mikrofon desteklenmiyor.');mic.disabled=true;mic.classList.add('listening');status.textContent='Seni dinliyorum…';let received=false;const r=recognition=new SR();r.lang='en-US';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;
   r.onresult=e=>{if(!current())return;received=true;const results=Array.from(e.results?.[0]||[]).map(x=>x.transcript);if(results.some(v=>norm(v)===norm(text))){cancelSpeech();answer(true,text,results.join('|'))}else{c.record?.(results.join('|'));c.feedback(false);fail('Duyduğum kelime eşleşmedi.')}};
   r.onerror=()=>{received=true;fail('Ses alınamadı.')};r.onend=()=>{if(!received)fail('Ses algılanmadı.')};try{r.start();recognitionTimer=setTimeout(()=>fail('Dinleme süresi doldu.'),8000)}catch{fail('Mikrofon açılamadı.')}
  },'rq-microphone');mic.setAttribute('aria-label','Mikrofona konuş');area.append(mic,status,fallback);speak(text);return true;
 }
 const phrase=sentence(s.k,c.targetPool||pool,en),full=en(phrase),translation=tr(phrase);if(s.tip.startsWith('pattern')||s.tip==='wordOrder'){area.dataset.rqEn=full;area.dataset.rqTr=translation;}
 if(s.tip==='wordOrder'||s.tip==='patternOrder'){
  const multi=full.trim().split(/\s+/).filter(Boolean),letters=multi.length<2,tokens=letters?Array.from(full):multi,join=letters?'':' ';let picked=[];
  put('<div class="bz-soru">'+esc(translation)+'</div><div class="rq-built" lang="en" aria-live="polite"></div><div class="rq-token-pool" lang="en"></div>');
  if(letters)area.querySelector('.bz-etiket').textContent='Harflerle kelimeyi kur';
  const built=area.querySelector('.rq-built'),tray=area.querySelector('.rq-token-pool');shuffle(tokens.map((value,id)=>({value,id}))).forEach(t=>tray.append(button(t.value,b=>{if(norm(t.value)!==norm(tokens[picked.length])){c.record?.([...picked,t.value].join(join));b.classList.add('yanlis');c.feedback(false);setTimeout(()=>b.classList.remove('yanlis'),450);return}picked.push(t.value);b.disabled=true;const tile=document.createElement('span');tile.className='rq-token-correct';tile.textContent=t.value;built.append(tile);c.feedback(true);if(picked.length===tokens.length)answer(true,picked.join(join),picked.join(join))},'bz-cip2')));return true;
 }
 if(s.tip==='patternComplete'){
  const parts=full.trim().split(/\s+/),at=parts.length>1?parts.length-1:0,expected=parts[at];put('<div class="bz-soru">'+esc(parts.map((v,i)=>i===at?'___':v).join(' '))+'</div><div class="bz-tr-anlam">'+esc(translation)+'</div>');
  const distractors=shuffle(pool.flatMap(x=>en(x).split(/\s+/))).filter(x=>norm(x)!==norm(expected));select(shuffle([expected,...[...new Set(distractors)].slice(0,2)]),expected);speak(parts.map((v,i)=>i===at?'…':v).join(' '));return true;
 }
 if(s.tip==='dinleSec'||s.tip==='patternListen'){const w=s.tip==='patternListen'?phrase:s.k;put('');area.append(audio(en(w)));select(choices(w,pool,en,shuffle),en(w));speak(en(w));return true;}
 put('<div class="bz-soru">'+esc(translation)+'</div>');select(choices(phrase,pool,en,shuffle),full);return true;
}
let watchedRoot=null,layoutObserver=null,layoutFrame=0;
function fitRoute(){layoutFrame=0;const r=watchedRoot;if(!r?.isConnected)return;const area=r.querySelector('.ds-task')||r.querySelector('#bzAlan');if(!area)return;if(r.id==='bzPerde')area.querySelectorAll('.bz-btn').forEach(b=>{if(b.textContent.startsWith('Devam →'))b.textContent=b.textContent.replace('Devam →','Devam et →')});const feedback=r.querySelector('.bz-geri-bildirim')||r.querySelector('.ds-feedback.correct');const card=area.querySelector('.dm-final-current strong')?.textContent.trim();if(card&&area.dataset.rqSpokenCard!==card){area.dataset.rqSpokenCard=card;area._rqSpeakEnglish?.(card);}if(feedback&&area.dataset.rqEn&&area.dataset.rqTr&&area.dataset.rqKind!=='teach'){const text=(feedback.classList.contains('kotu')?'✕ Doğru cevap: ':'✓ Doğru! ')+area.dataset.rqEn+' = '+area.dataset.rqTr;if(feedback.textContent!==text)feedback.textContent=text;}offerEnergyAfterAnswer(r,area);r.classList.remove('rq-compact','rq-tight');if(area.scrollHeight>area.clientHeight+2)r.classList.add('rq-compact');if(area.scrollHeight>area.clientHeight+2)r.classList.add('rq-tight');}

/* Route-only energy refill: keep the answered question in place until the
   server confirms a purchase. The existing economy API remains authoritative. */
function offerEnergyAfterAnswer(route,area){
 if(route.id!=='bzPerde'||!route.querySelector('.bz-oyun'))return;
 const next=area.querySelector('.bz-btn.mor');
 if(!next||!(/⚡\s*[−-]1/.test(next.dataset.rqOriginal||next.textContent)))return;
 if(Number(root.genelEnerjiKalan)>0){
  if(next.dataset.rqOriginal){next.textContent=next.dataset.rqOriginal;delete next.dataset.rqOriginal;}
  return;
 }
 if(!area.querySelector('.bz-geri-bildirim'))return;
 if(!next.dataset.rqOriginal)next.dataset.rqOriginal=next.textContent;
 if(next.textContent!=='⚡ Enerji al ve devam et')next.textContent='⚡ Enerji al ve devam et';
 const step=route.querySelector('.rq-progress span')?.textContent.trim()||'';
 const question=area.querySelector('.bz-soru')?.textContent.trim()||'';
 const key=step+'|'+question;
 if(route.dataset.rqEnergyOffered===key)return;
 route.dataset.rqEnergyOffered=key;
 setTimeout(()=>{
  if(route.isConnected&&next.isConnected&&Number(root.genelEnerjiKalan)===0
      &&!document.querySelector('.sa-perde[aria-label="Enerji paketleri"]')){
   root.genelEnerjiBittiGoster?.();
  }
 },300);
}
if(typeof document!=='undefined')document.addEventListener('click',async event=>{
 const buy=event.target?.closest?.('.sa-perde[aria-label="Enerji paketleri"] .dm-energy-buy');
 if(!buy||!document.querySelector('#bzPerde .bz-oyun'))return;
 event.preventDefault();event.stopImmediatePropagation();
 if(buy.disabled)return;
 const original=buy.textContent;
 buy.disabled=true;buy.textContent='⏳ Satın alınıyor…';
 let paid=false;
 const status=buy.closest('.sa-perde')?.querySelector('[data-energy-status]');
 const report=message=>{if(status)status.textContent=message;else root.yoToast?.(message);};
 try{paid=await root.enerjiPaketiAl?.(Number(buy.dataset.amount),report)===true;}
 catch{report('Enerji alınamadı. Lütfen tekrar dene.');}
 if(!paid){buy.disabled=false;buy.textContent=original;return;}
 buy.closest('.sa-perde')?.remove();
 const next=document.querySelector('#bzPerde #bzAlan .bz-btn.mor');
 if(next&&Number(root.genelEnerjiKalan)>0){
  if(next.dataset.rqOriginal){next.textContent=next.dataset.rqOriginal;delete next.dataset.rqOriginal;}
  next.click(); // same saved question, then the normal server-verified energy step
 }
},true);

function scheduleFit(){if(!layoutFrame)layoutFrame=requestAnimationFrame(fitRoute);}
function watchLayout(r){if(watchedRoot!==r){layoutObserver?.disconnect();watchedRoot=r;if(typeof MutationObserver==='function'){layoutObserver=new MutationObserver(scheduleFit);layoutObserver.observe(r,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});}}scheduleFit();}
if(typeof root.addEventListener==='function'){root.addEventListener('resize',scheduleFit);root.visualViewport?.addEventListener('resize',scheduleFit);}
function hudHTML(combo,energy,gold,max=30){return '<img class="rq-papi" src="route-assets/papi-school.webp" alt="Papi"><span class="rq-wallet" aria-label="Enerji"><span aria-hidden="true" class="rq-icon-energy">⚡</span> <b data-rq-energy>'+esc(energy)+'</b><small>/ '+esc(max)+'</small></span><span class="rq-wallet" aria-label="Altın"><span aria-hidden="true" class="rq-icon-coin">🪙</span> <b data-rq-gold>'+esc(gold)+'</b></span><span class="rq-wallet" aria-label="Tüy kombosu"><span aria-hidden="true" class="rq-icon-feather">🪶</span> <b data-rq-combo>'+esc(combo>0?(combo-1)%3+1:0)+'</b><small>/ 3</small></span>';}
// Three small dots under the progress line show the current correct streak (Kombo B).
function streakDots(combo){const n=combo>0?(combo-1)%3+1:0;return '<span class="rq-streak" aria-hidden="true">'+[1,2,3].map(i=>'<i class="'+(i<=n?'is-on':'')+(i===n&&combo>0?' is-new':'')+(n===3?' is-hot':'')+'"></i>').join('')+'</span>';}
function mountSchool(root,step,total,combo){root.classList.add('rq-approved');root.dataset.rqLastCombo=String(combo||0);watchLayout(root);const old=root.querySelector('.bz-oyun-ust');if(old){const close=old.querySelector('#bzCik'),review=old.querySelector('#bzGeriSoru');let hud=root.querySelector('.rq-hud');if(!hud){hud=document.createElement('header');hud.className='rq-hud';root.prepend(hud)}hud.innerHTML=hudHTML(combo,window.genelEnerjiKalan??'–',typeof yo!=='undefined'?yo.altin||0:0,window.genelEnerjiMax||30);const area=root.querySelector('#bzAlan');const bar=document.createElement('div');bar.className='rq-progress';bar.innerHTML='<span>'+step+' / '+total+'</span><div><i style="width:'+step/total*100+'%"></i></div>'+streakDots(combo);if(review){review.className='rq-review';review.textContent=String(step).padStart(2,'0');review.setAttribute('aria-label','Önceki soruları gözden geçir');bar.prepend(review)}if(close){close.className='rq-close';bar.append(close)}area.prepend(bar)}const title=root.querySelector('.bz-etiket');if(title&&!title.dataset.rqTitle){const type=root.querySelector('[data-question-type]')?.dataset.questionType;title.textContent=titles[type]||title.textContent;}}
function updateSchool(root,combo){if(!root)return;const previous=Number(root.dataset.rqLastCombo||0);root.dataset.rqLastCombo=String(combo||0);const el=root.querySelector('[data-rq-combo]');if(el)el.textContent=combo>0?(combo-1)%3+1:0;const dots=root.querySelector('.rq-streak');if(dots&&combo!==previous)dots.outerHTML=streakDots(combo);const e=root.querySelector('[data-rq-energy]'),next=window.genelEnerjiKalan??'–';if(e&&!e.dataset.dmCounting&&!(window.dmRewardFx&&Number(next)>Number(e.textContent)))e.textContent=next;}
function celebrate(root,gain,streak=3){
 const amount=Number(gain);if(!root||!Number.isFinite(amount)||amount<1)return;
 // Kombo B: a slim strip under the top bar and one shimmer on the progress line.
 if(window.dmRewardFx?.combo){window.dmRewardFx.combo(root,{streak,gain:amount});return;}
 window.yoToast?.(streak+' doğru üst üste! +'+amount+' enerji');
}
function storyHud(modal,combo,close){modal.classList.add('rq-approved');watchLayout(modal);const header=modal.querySelector('.ds-lesson-header');if(!header)return;let hud=header.querySelector('.rq-hud');if(!hud){hud=document.createElement('div');hud.className='rq-hud';header.prepend(hud)}hud.innerHTML=hudHTML(combo,window.genelEnerjiKalan??'–',typeof yo!=='undefined'?yo.altin||0:0,window.genelEnerjiMax||30);let x=header.querySelector('.rq-close');if(!x){x=document.createElement('button');x.type='button';x.className='rq-close';x.setAttribute('aria-label','Kapat');x.textContent='✕';x.onclick=close;header.append(x)}x.disabled=!!window.dmPapiFirstPractice?.locked('independent');}
root.DMRouteQuestions={ASSISTED,advancedLearner,TYPES,titles,matchingWords,renderTask,mountSchool,updateSchool,celebrate,cancelSpeech};root.dmSelectedStoryHud=storyHud;
})(typeof window!=='undefined'?window:globalThis);
