/* Approved text/audio route panels. Vocabulary comes from the current route only. */
(function(root){'use strict';
const wordArtScript=typeof document==='undefined'?null:document.currentScript;
const wordArtOnly=wordArtScript?.hasAttribute('data-word-art-only');
if(wordArtOnly){
 try{
  const shared=root.parent!==root&&root.parent.DMWordImagePool;
  if(shared){root.DMWordImagePool=shared;return;}
 }catch{}
}
if(!wordArtOnly&&typeof document!=='undefined'&&!document.getElementById('rq-forest-reference-style')){const link=document.createElement('link');link.id='rq-forest-reference-style';link.rel='stylesheet';link.href='route-forest-reference.css?v=20261014-1';document.head.append(link);}
if(!wordArtOnly&&typeof document!=='undefined'&&!document.getElementById('dm-route-feedback-profile-style')){const link=document.createElement('link');link.id='dm-route-feedback-profile-style';link.rel='stylesheet';link.href='route-feedback-profile.css?v=20261014-1';document.head.append(link);}
if(!wordArtOnly&&typeof document!=='undefined'&&!document.getElementById('rq-teach-card-style')){const link=document.createElement('link');link.id='rq-teach-card-style';link.rel='stylesheet';link.href='route-teach-card.css?v=20261126-2';document.head.append(link);}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/* Shared, on-demand teaching image pool. Never guess from English alone or stop order. */
const dmWordImageBase='https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/word-images/';
const appAsset=path=>wordArtScript?.src?new URL(path,wordArtScript.src).href:path;
const dmStylizedWordImageBase=appAsset('assets/word-images/stylized-v1/');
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
const dmWordImageTranslationKey=tr=>dmWordImageText(typeof tr==='string'?tr.toLocaleLowerCase('tr-TR'):tr);
function dmWordImageIndex(manifest){
 const index=new Map(),ambiguous=new Set(),relaxed=new Map(),ambiguousRelaxed=new Set(),exactCase=new Map(),ambiguousCase=new Set();
 const translations=new Map(),ambiguousTranslations=new Set();
 index.relaxed=relaxed;index.exactCase=exactCase;index.translations=translations;
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))return index;
 const add=(map,blocked,key,code)=>{if(!key||blocked.has(key))return;if(map.has(key)){map.delete(key);blocked.add(key);return;}map.set(key,code);};
 for(const [code,entry] of Object.entries(manifest)){
  if(!/^\d{4}$/.test(code)||!entry||entry.path!=='512/'+code+'.webp'||entry.small_path!=='256/'+code+'.webp')continue;
  add(exactCase,ambiguousCase,dmWordImageCaseKey(entry.en,entry.tr),code);
  add(index,ambiguous,dmWordImageKey(entry.en,entry.tr),code);
  add(relaxed,ambiguousRelaxed,dmWordImageRelaxedKey(entry.en,entry.tr),code);
  if(dmWordImageKey(entry.en,entry.tr))add(translations,ambiguousTranslations,dmWordImageTranslationKey(entry.tr),code);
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
 ["affordable", "uygun fiyatlı", "assets/word-images/dec2026-p118/512/affordable-9b19db122427.webp"],
 ["convenient", "elverişli", "assets/word-images/dec2026-p118/512/convenient-c7b8d73ed0a9.webp"],
 ["cool sights", "görülmeye değer ilginç yerler", "assets/word-images/dec2026-p118/512/cool-sights-99a2e444dae6.webp"],
 ["efficient", "verimli", "assets/word-images/dec2026-p118/512/efficient-6c7241712619.webp"],
 ["I have already asked the pharmacist for advice.", "Eczacıdan çoktan tavsiye aldım.", "assets/word-images/dec2026-p118/512/i-have-already-asked-the-pharmacist-for-advice-3cb36669721b.webp"],
 ["I have lived near this museum for three years.", "Üç yıldır bu müzenin yakınında oturuyorum.", "assets/word-images/dec2026-p118/512/i-have-lived-near-this-museum-for-three-years-3a305c9fcf80.webp"],
 ["ineffective", "etkisiz", "assets/word-images/dec2026-p118/512/ineffective-20e9dab90b47.webp"],
 ["Is the museum open today?", "Müze bugün açık mı?", "assets/word-images/dec2026-p118/512/is-the-museum-open-today-0903183420bf.webp"],
 ["join", "üye olmak", "assets/word-images/dec2026-p118/512/join-80f1f42dfe7b.webp"],
 ["must-see", "mutlaka görülmesi gereken yer", "assets/word-images/dec2026-p118/512/must-see-bea0eb9eeb99.webp"],
 ["prone", "yatkın", "assets/word-images/dec2026-p118/512/prone-b0fc2197f0e3.webp"],
 ["This tram is more reliable than the bus.", "Bu tramvay otobüsten daha güvenilir.", "assets/word-images/dec2026-p118/512/this-tram-is-more-reliable-than-the-bus-1e0577b924a9.webp"],
 ["time-consuming", "zaman alan", "assets/word-images/dec2026-p118/512/time-consuming-f5fbd424b1cc.webp"],
 ["uncomfortable", "rahatsız", "assets/word-images/dec2026-p118/512/uncomfortable-d8b2ff8b49b0.webp"],
 ["excessive use", "aşırı kullanım", "assets/word-images/dec2026-p118/512/excessive-use-b88e0b33a521.webp"],
 ["limit", "sınırlamak", "assets/word-images/dec2026-p118/512/limit-bb8bf72e7476.webp"],
 ["non-renewable resource", "yenilenemeyen kaynak", "assets/word-images/dec2026-p118/512/non-renewable-resource-2806c74eda7a.webp"],
 ["raise awareness", "farkındalık oluşturmak", "assets/word-images/dec2026-p118/512/raise-awareness-86e4da75f9d0.webp"],
 ["struggle", "mücadele etmek", "assets/word-images/dec2026-p118/512/struggle-77500bbc3ddd.webp"],
 ["tipping point", "kritik eşik", "assets/word-images/dec2026-p118/512/tipping-point-a5452b17f0a4.webp"],
 ["creature", "canlı varlık", "assets/word-images/dec2026-p118/512/creature-ec3ae61cc4e4.webp"],
 ["living things", "canlılar", "assets/word-images/dec2026-p118/512/living-things-093b3ed03332.webp"],
 ["rare", "nadir", "assets/word-images/dec2026-p118/512/rare-1149606367d4.webp"],
 ["unknown", "bilinmeyen", "assets/word-images/dec2026-p118/512/unknown-bf612103d359.webp"],
 ["raise awareness", "farkındalık yaratmak", "assets/word-images/dec2026-p118/512/raise-awareness-86e4da75f9d0.webp"],
 ["secondary education", "ortaöğretim", "assets/word-images/dec2026-p117/512/secondary-education-e6645d6ec4e5.webp"],
 ["upper secondary school", "lise", "assets/word-images/dec2026-p117/512/upper-secondary-school-bca6c68e81ef.webp"],
 ["year group", "aynı sınıf düzeyindeki öğrenciler", "assets/word-images/dec2026-p117/512/year-group-c2803e5d081b.webp"],
 ["You rarely miss a science class, do you?", "Fen dersini nadiren kaçırırsın, değil mi?", "assets/word-images/dec2026-p117/512/you-rarely-miss-a-science-class-do-you-14ae848d1c25.webp"],
 ["conclude", "sonuca varmak", "assets/word-images/dec2026-p117/512/conclude-0e231a1605e2.webp"],
 ["define", "tanımlamak", "assets/word-images/dec2026-p117/512/define-a8a60e542865.webp"],
 ["repetition", "tekrar", "assets/word-images/dec2026-p117/512/repetition-e637dce77dc9.webp"],
 ["summarise", "özetlemek", "assets/word-images/dec2026-p117/512/summarise-d6270c33ba04.webp"],
 ["The connection might get better later.", "Bağlantı daha sonra düzelebilir.", "assets/word-images/dec2026-p117/512/the-connection-might-get-better-later-6a6c74cba5a2.webp"],
 ["browse", "göz atmak", "assets/word-images/dec2026-p117/512/browse-e2a65b8b6e78.webp"],
 ["pull someone's leg", "birine takılmak, şaka yapmak", "assets/word-images/dec2026-p117/512/pull-someone-s-leg-521fc48b8a11.webp"],
 ["responsibilities", "sorumluluklar", "assets/word-images/dec2026-p117/512/responsibilities-25e4b8b7f3a5.webp"],
 ["thriller", "gerilim", "assets/word-images/dec2026-p117/512/thriller-efd093d9ea99.webp"],
 ["horror films", "korku filmleri", "assets/word-images/dec2026-p117/512/horror-films-54e67a2ff949.webp"],
 ["romantic comedies", "romantik komediler", "assets/word-images/dec2026-p117/512/romantic-comedies-2b0f806db326.webp"],
 ["sitcoms", "durum komedileri", "assets/word-images/dec2026-p117/512/sitcoms-93233579870b.webp"],
 ["Did you enjoy the thriller?", "Gerilim filmini beğendin mi?", "assets/word-images/dec2026-p117/512/did-you-enjoy-the-thriller-1c2b32a29564.webp"],
 ["What kind of films do you enjoy?", "Ne tür filmlerden hoşlanırsın?", "assets/word-images/dec2026-p117/512/what-kind-of-films-do-you-enjoy-4163dc385cd8.webp"],
 ["What will happen in the future?", "Gelecekte ne olacak?", "assets/word-images/dec2026-p117/512/what-will-happen-in-the-future-7b051b305e6a.webp"],
 ["world-saving", "dünyayı kurtaran", "assets/word-images/dec2026-p117/512/world-saving-2cf38e5a7e44.webp"],
 ["arrive on time", "zamanında varmak", "assets/word-images/dec2026-p117/512/arrive-on-time-3d24413dcd01.webp"],
 ["ask for advice", "tavsiye istemek", "assets/word-images/dec2026-p117/512/ask-for-advice-6b0ef7ef0f1b.webp"],
 ["buy medicine", "ilaç satın almak", "assets/word-images/dec2026-p117/512/buy-medicine-0a314b4fb976.webp"],
 ["time-saving", "zaman kazandıran", "assets/word-images/dec2026-p117/512/time-saving-93500e320bbc.webp"],
 ["be into something", "bir şeyden hoşlanmak", "assets/word-images/dec2026-p116/512/be-into-1f44372bfbae.webp"],
 ["immediate family", "en yakın aile üyeleri", "0017"],
 ["mysterious", "gizemli", "assets/word-images/dec2026-p116/512/mystery-5891f904e2cc.webp"],
 ["global citizenship", "küresel vatandaşlık", "6021"],
 ["patience", "sabır", "2271"],
 ["thrillers", "gerilim filmleri", "assets/word-images/dec2026-p117/512/thriller-efd093d9ea99.webp"],
 ["accuracy", "doğruluk", "assets/word-images/dec2026-p116/512/accuracy-f67583af69f7.webp"],
 ["action", "aksiyon", "assets/word-images/dec2026-p116/512/action-497714a0eb0c.webp"],
 ["action scene", "aksiyon sahnesi", "assets/word-images/dec2026-p116/512/action-scene-71dd451c16fc.webp"],
 ["adapt", "uyarlamak / uyum sağlamak", "assets/word-images/dec2026-p116/512/adapt-c7b5ac624cee.webp"],
 ["be into", "ilgi duymak", "assets/word-images/dec2026-p116/512/be-into-1f44372bfbae.webp"],
 ["control", "kontrol etmek", "assets/word-images/dec2026-p116/512/control-7b95dc54092c.webp"],
 ["emotion", "duygu", "assets/word-images/dec2026-p116/512/emotion-00ed10b6bce1.webp"],
 ["engaging", "ilgi çekici", "assets/word-images/dec2026-p116/512/engaging-dbfc525bc521.webp"],
 ["epic", "destansı", "assets/word-images/dec2026-p116/512/epic-99f3ed715943.webp"],
 ["global", "küresel", "assets/word-images/dec2026-p116/512/global-5ecc7b264c40.webp"],
 ["historical figure", "tarihî kişi", "assets/word-images/dec2026-p116/512/historical-figure-39c2fb58bdac.webp"],
 ["horrific", "dehşet verici", "assets/word-images/dec2026-p116/512/horrific-f3f126678eb5.webp"],
 ["horror", "korku", "assets/word-images/dec2026-p116/512/horror-42e519295bec.webp"],
 ["immersive", "sürükleyici", "assets/word-images/dec2026-p116/512/immersive-343b2f37312e.webp"],
 ["innovative", "yenilikçi", "assets/word-images/dec2026-p116/512/innovative-c558eca0d64a.webp"],
 ["legendary", "efsanevi", "assets/word-images/dec2026-p116/512/legendary-cc6c17f697b7.webp"],
 ["mystery", "gizem", "assets/word-images/dec2026-p116/512/mystery-5891f904e2cc.webp"],
 ["myth", "mit / efsane", "assets/word-images/dec2026-p116/512/myth-ae1422cb5f27.webp"],
 ["optimistic", "iyimser", "assets/word-images/dec2026-p116/512/optimistic-127f89ae323d.webp"],
 ["portray", "canlandırmak", "assets/word-images/dec2026-p116/512/portray-4a29bed06ba8.webp"],
 ["robotic", "robotik", "assets/word-images/dec2026-p116/512/robotic-225a1a341948.webp"],
 ["science fantasy", "bilimsel fantastik kurgu", "assets/word-images/dec2026-p116/512/science-fantasy-d91c38312d29.webp"],
 ["solve mysteries", "gizemleri çözmek", "assets/word-images/dec2026-p116/512/solve-mysteries-974be26c258c.webp"],
 ["technological advancement", "teknolojik ilerleme", "assets/word-images/dec2026-p116/512/technological-advancement-6b68ae791e1f.webp"],
 ["archery", "okçuluk", "assets/word-images/dec2026-p114/512/archery-training-3892155f8aa0.webp"],
 ["in the pink", "çok sağlıklı ve zinde", "assets/word-images/dec2026-p114/512/fit-as-a-fiddle-48f1691f9626.webp"],
 ["be at risk", "risk altında olmak", "assets/word-images/dec2026-p115/512/be-at-risk-7ef45572d321.webp"],
 ["campaign", "kampanya", "assets/word-images/dec2026-p115/512/campaign-33a0305c822b.webp"],
 ["dedicated", "kendini adamış", "assets/word-images/dec2026-p115/512/dedicated-9493378d1d3a.webp"],
 ["illegal", "yasa dışı", "assets/word-images/dec2026-p115/512/illegal-a0330606dcab.webp"],
 ["overhunting", "aşırı avlanma", "assets/word-images/dec2026-p115/512/overhunting-7a7bec68f4e0.webp"],
 ["survival", "hayatta kalma", "assets/word-images/dec2026-p115/512/survival-ce6e2392e42c.webp"],
 ["take action", "harekete geçmek", "assets/word-images/dec2026-p115/512/take-action-5b4f42ef29e2.webp"],
 ["threat", "tehdit", "assets/word-images/dec2026-p115/512/threat-f1d49286f2b4.webp"],
 ["city", "şehir", "assets/word-images/dec2026-p115/512/city-4c8e5aae76e6.webp"],
 ["convenient transport", "elverişli ulaşım", "assets/word-images/dec2026-p115/512/convenient-transport-e6b10936bad9.webp"],
 ["delay", "gecikme", "assets/word-images/dec2026-p115/512/delay-61df5bac0f1a.webp"],
 ["facility", "tesis", "assets/word-images/dec2026-p115/512/facility-8a3c55acedf4.webp"],
 ["fitness", "fiziksel zindelik", "assets/word-images/learning-v1/keep-fit-9fe7cce0.webp"],
 ["Pilates", "pilates", "assets/word-images/dec2026-p115/512/pilates-dbd2c95b5017.webp"],
 ["pop to the market", "markete uğramak", "assets/word-images/dec2026-p115/512/pop-to-the-market-fe5352761e37.webp"],
 ["snack", "atıştırmalık", "assets/word-images/dec2026-p115/512/snack-45c256f2e79a.webp"],
 ["unsafe", "güvensiz", "assets/word-images/dec2026-p115/512/unsafe-ff8e6d8f4d47.webp"],
 ["vitamin", "vitamin", "assets/word-images/dec2026-p115/512/vitamin-9da2254317f7.webp"],
 ["dairy-free", "süt ürünü içermeyen", "assets/word-images/dec2026-p111/512/have-you-ever-tried-a-dairy-free-dessert-18dc28410096.webp"],
 ["grab a bite", "bir şeyler atıştırmak", "assets/word-images/dec2026-p115/512/grab-a-bite-d12d42e8f36f.webp"],
 ["sugar-free", "şekersiz", "assets/word-images/dec2026-p115/512/sugar-free-ccd36661c27a.webp"],
 ["poverty", "yoksulluk", "assets/word-images/dec2026-p115/512/poverty-adc460f4bcf5.webp"],
 ["space mission", "uzay görevi", "assets/word-images/dec2026-p115/512/space-mission-41a1ffe95da9.webp"],
 ["tiny", "minicik", "1052"],
 ["cinema", "sinema", "assets/word-images/dec2026-p115/512/cinema-c30912bd3080.webp"],
 ["polluting", "çevreyi kirleten", "assets/word-images/dec2026-p115/512/polluting-6361b2d55291.webp"],
 ["space travel", "uzay yolculuğu", "assets/word-images/dec2026-p115/512/space-travel-7dd59c4555b0.webp"],
 ["transport", "ulaşım", "2125"],
 ["archery training", "okçuluk antrenmanı", "assets/word-images/dec2026-p114/512/archery-training-3892155f8aa0.webp"],
 ["break a leg", "bol şans dilemek", "assets/word-images/dec2026-p114/512/break-a-leg-6593f8ba024f.webp"],
 ["chest", "göğüs", "assets/word-images/dec2026-p114/512/chest-2b497665f4df.webp"],
 ["classy", "zarif", "assets/word-images/dec2026-p114/512/classy-8dcb76dba810.webp"],
 ["compassionate", "şefkatli", "assets/word-images/dec2026-p114/512/compassionate-3346e6133715.webp"],
 ["fashion preferences", "giyim tercihleri", "assets/word-images/dec2026-p114/512/fashion-preferences-81f2cc5d7631.webp"],
 ["fit as a fiddle", "turp gibi sağlıklı", "assets/word-images/dec2026-p114/512/fit-as-a-fiddle-48f1691f9626.webp"],
 ["I am meeting the school nurse after lunch.", "Öğle yemeğinden sonra okul hemşiresiyle görüşeceğim.", "assets/word-images/dec2026-p114/512/i-am-meeting-the-school-nurse-after-lunch-3c93701d27d8.webp"],
 ["I could run faster when I was twelve.", "On iki yaşımdayken daha hızlı koşabiliyordum.", "assets/word-images/dec2026-p114/512/i-could-run-faster-when-i-was-twelve-6f14a7f97e32.webp"],
 ["I hope to try archery next summer.", "Gelecek yaz okçuluğu denemeyi umuyorum.", "assets/word-images/dec2026-p114/512/i-hope-to-try-archery-next-summer-1d8ed81c6948.webp"],
 ["mental health", "ruh sağlığı", "assets/word-images/dec2026-p114/512/mental-health-a8e4afd236f4.webp"],
 ["neat", "düzenli görünümlü", "assets/word-images/dec2026-p114/512/neat-f95b3ed2b6d7.webp"],
 ["painful", "ağrılı", "assets/word-images/dec2026-p114/512/painful-b69c2bbc67bf.webp"],
 ["physical health", "beden sağlığı", "assets/word-images/dec2026-p114/512/physical-health-5bd6c80ff3a6.webp"],
 ["self-care", "öz bakım", "assets/word-images/dec2026-p114/512/self-care-6180cf834c21.webp"],
 ["The health talk starts at eleven tomorrow.", "Sağlık söyleşisi yarın saat on birde başlıyor.", "assets/word-images/dec2026-p114/512/the-health-talk-starts-at-eleven-tomorrow-efbcfcdca551.webp"],
 ["We might wear our vintage outfits on Friday.", "Cuma günü eski dönem tarzı kıyafetlerimizi giyebiliriz.", "assets/word-images/dec2026-p114/512/we-might-wear-our-vintage-outfits-on-friday-8fd5937c35bf.webp"],
 ["Your scarf looks like my sister's scarf.", "Atkın kız kardeşimin atkısına benziyor.", "assets/word-images/dec2026-p114/512/your-scarf-looks-like-my-sister-s-scarf-f5ada3eaad82.webp"],
 ["diligence", "çalışkanlık", "assets/word-images/dec2026-p114/512/diligence-7260e669d885.webp"],
 ["free-time activities", "boş zaman etkinlikleri", "assets/word-images/dec2026-p114/512/free-time-activities-ef1fb62a1eeb.webp"],
 ["I could swim across the pool at eight.", "Sekiz yaşımda havuzu yüzerek geçebiliyordum.", "assets/word-images/dec2026-p114/512/i-could-swim-across-the-pool-at-eight-525c61fec6c8.webp"],
 ["keep your chin up", "moralini yüksek tutmak", "assets/word-images/dec2026-p114/512/keep-your-chin-up-2009da786eb4.webp"],
 ["surfing", "dalga sörfü", "assets/word-images/dec2026-p114/512/surfing-f40e5248fc7a.webp"],
 ["check-up", "sağlık kontrolü", "assets/word-images/dec2026-p114/512/check-up-809a6da50a11.webp"],
 ["happiness", "mutluluk", "1002"],
 ["What does your friend look like?", "Arkadaşının dış görünüşü nasıl?", "assets/word-images/dec2026-p113/512/what-does-your-friend-look-like-4214a451ceeb.webp"],
 ["What is your sister like?", "Kız kardeşinin kişiliği nasıl?", "assets/word-images/dec2026-p113/512/what-is-your-sister-like-540f9a2e4959.webp"],
 ["I am responsible for the project.", "Projeden ben sorumluyum.", "assets/word-images/dec2026-p113/512/i-am-responsible-for-the-project-18ad7d853a17.webp"],
 ["My brother does not work on Sundays.", "Erkek kardeşim pazar günleri çalışmaz.", "assets/word-images/dec2026-p113/512/my-brother-does-not-work-on-sundays-a32b6c169dcb.webp"],
 ["nephew", "erkek yeğen", "assets/word-images/dec2026-p113/512/nephew-48bce412db8f.webp"],
 ["niece", "kız yeğen", "assets/word-images/dec2026-p113/512/niece-54fe3c595be4.webp"],
 ["publish", "yayımlamak", "assets/word-images/dec2026-p113/512/publish-192e22373ed0.webp"],
 ["publish online", "internette yayımlamak", "assets/word-images/dec2026-p113/512/publish-online-53c3f759becc.webp"],
 ["stepdaughter", "üvey kız", "assets/word-images/dec2026-p113/512/stepdaughter-26aa775a9b0c.webp"],
 ["stepfather", "üvey baba", "assets/word-images/dec2026-p113/512/stepfather-f7b5629114dc.webp"],
 ["stepmother", "üvey anne", "assets/word-images/dec2026-p113/512/stepmother-5cab2a151d1e.webp"],
 ["stepson", "üvey oğul", "assets/word-images/dec2026-p113/512/stepson-7b3f4c36754f.webp"],
 ["work activity", "iş etkinliği", "assets/word-images/dec2026-p113/512/work-activity-1995f41d069d.webp"],
 ["work routine", "iş rutini", "assets/word-images/dec2026-p113/512/work-routine-752dd5d4bbac.webp"],
 ["Where does the festival take place?", "Festival nerede gerçekleşir?", "assets/word-images/dec2026-p113/512/where-does-the-festival-take-place-b120300bdf12.webp"],
 ["biographical", "biyografik", "assets/word-images/dec2026-p113/512/biographical-b76ad5832bbf.webp"],
 ["He assessed his work by himself.", "Çalışmasını kendi başına değerlendirdi.", "assets/word-images/dec2026-p113/512/he-assessed-his-work-by-himself-18a685bbb994.webp"],
 ["I might upload my notes later.", "Notlarımı sonra yükleyebilirim.", "assets/word-images/dec2026-p113/512/i-might-upload-my-notes-later-515fc773595b.webp"],
 ["keep moving", "hareket etmeye devam etmek", "assets/word-images/dec2026-p113/512/keep-moving-7e673ceb242a.webp"],
 ["keep your head down", "dikkatini dağıtmadan çalışmak", "assets/word-images/dec2026-p113/512/keep-your-head-down-942ddc25cd8c.webp"],
 ["learning styles", "öğrenme stilleri", "assets/word-images/dec2026-p113/512/learning-styles-cfa984bbf8c0.webp"],
 ["May we upload the video after class?", "Videoyu dersten sonra yükleyebilir miyiz?", "assets/word-images/dec2026-p113/512/may-we-upload-the-video-after-class-a284f2058cfc.webp"],
 ["She taught herself to use the new software.", "Yeni yazılımı kullanmayı kendi kendine öğrendi.", "assets/word-images/dec2026-p113/512/she-taught-herself-to-use-the-new-software-1c0b84b3f609.webp"],
 ["We must keep our passwords private.", "Şifrelerimizi gizli tutmalıyız.", "assets/word-images/dec2026-p113/512/we-must-keep-our-passwords-private-e4d07aa865f0.webp"],
 ["nuclear family", "çekirdek aile", "0017"],
 ["Coal is a resource that cannot renew itself.", "Kömür kendini yenileyemeyen bir kaynaktır.", "assets/word-images/dec2026-p112/512/coal-is-a-resource-that-cannot-renew-itself-ac85e938aa4c.webp"],
 ["energy crisis", "enerji krizi", "assets/word-images/dec2026-p112/512/energy-crisis-2fc83de7742c.webp"],
 ["environmental problem", "çevre sorunu", "assets/word-images/dec2026-p112/512/environmental-problem-bf86e4858c3a.webp"],
 ["Factories that pollute the soil must change their methods.", "Toprağı kirleten fabrikalar yöntemlerini değiştirmeli.", "assets/word-images/dec2026-p112/512/factories-that-pollute-the-soil-must-change-their-methods-b30dc1e90445.webp"],
 ["green thumb", "bahçıvanlık becerisi", "assets/word-images/dec2026-p112/512/green-thumb-c9cb967dc827.webp"],
 ["greenhouse gas", "sera gazı", "assets/word-images/dec2026-p112/512/greenhouse-gas-2f82b71c7229.webp"],
 ["like a well-oiled machine", "saat gibi kusursuz çalışan", "assets/word-images/dec2026-p112/512/like-a-well-oiled-machine-de647a0f5b3d.webp"],
 ["limit industrial activity", "sanayi faaliyetlerini sınırlamak", "assets/word-images/dec2026-p112/512/limit-industrial-activity-04d2b03fa948.webp"],
 ["loss of biodiversity", "biyolojik çeşitlilik kaybı", "assets/word-images/dec2026-p112/512/loss-of-biodiversity-8bd3374723ba.webp"],
 ["Mother Nature", "Doğa Ana", "assets/word-images/dec2026-p112/512/mother-nature-64256b45ce6b.webp"],
 ["Mother Nature's bounty", "doğanın sunduğu nimetler", "assets/word-images/dec2026-p112/512/mother-nature-s-bounty-f9898e856a0a.webp"],
 ["People who live near the river need flood warnings.", "Nehir yakınında yaşayanların sel uyarılarına ihtiyacı var.", "assets/word-images/dec2026-p112/512/people-who-live-near-the-river-need-flood-warnings-59e1dc70f260.webp"],
 ["reduce consumption", "tüketimi azaltmak", "assets/word-images/dec2026-p112/512/reduce-consumption-3b27da206d2b.webp"],
 ["renewable resource", "yenilenebilir kaynak", "assets/word-images/dec2026-p112/512/renewable-resource-540fcb9ab9e6.webp"],
 ["safe to drink", "içmeye elverişli", "assets/word-images/dec2026-p112/512/safe-to-drink-94a083d12628.webp"],
 ["take precautions", "önlem almak", "assets/word-images/dec2026-p112/512/take-precautions-19d0db347439.webp"],
 ["Unless we protect wetlands, some habitats will disappear.", "Sulak alanları korumazsak bazı yaşam alanları yok olacak.", "assets/word-images/dec2026-p112/512/unless-we-protect-wetlands-some-habitats-will-disappear-dfe9afbae8ab.webp"],
 ["use energy efficiently", "enerjiyi verimli kullanmak", "assets/word-images/dec2026-p112/512/use-energy-efficiently-3037f1c50872.webp"],
 ["We must limit plastic waste.", "Plastik atıkları sınırlamalıyız.", "assets/word-images/dec2026-p112/512/we-must-limit-plastic-waste-1f28bc81e707.webp"],
 ["celestial", "gök cisimleriyle ilgili", "assets/word-images/dec2026-p112/512/celestial-4e853dc5d8e1.webp"],
 ["exhibit", "sergilemek", "assets/word-images/dec2026-p112/512/exhibit-cce2f107b28d.webp"],
 ["land safely", "güvenli biçimde iniş yapmak", "assets/word-images/dec2026-p112/512/land-safely-1af268ade526.webp"],
 ["rhythm", "ritim", "assets/word-images/dec2026-p112/512/rhythm-413a66948cff.webp"],
 ["Where will the spacecraft land?", "Uzay aracı nereye inecek?", "assets/word-images/dec2026-p112/512/where-will-the-spacecraft-land-b9a1661c9bd8.webp"],
 ["revolve", "yörüngede dönmek", "assets/word-images/dec2026-p111/512/a-satellite-can-orbit-earth-for-several-years-ab10808241e7.webp"],
 ["baked", "fırında pişirilmiş", "assets/word-images/dec2026-p111/512/baked-a72ba3dfcd23.webp"],
 ["fried", "yağda kızartılmış", "assets/word-images/dec2026-p111/512/fried-5b362dc734cf.webp"],
 ["Have you ever tried a dairy-free dessert?", "Hiç süt ürünü içermeyen bir tatlı denedin mi?", "assets/word-images/dec2026-p111/512/have-you-ever-tried-a-dairy-free-dessert-18dc28410096.webp"],
 ["healthy nutrition", "sağlıklı beslenme", "assets/word-images/dec2026-p111/512/healthy-nutrition-4180f7051be4.webp"],
 ["aeroplane", "uçak", "assets/word-images/dec2026-p111/512/aeroplane-fb61c9f051ea.webp"],
 ["thriftiness", "tutumluluk", "assets/word-images/dec2026-p111/512/thriftiness-555ef636b826.webp"],
 ["traditional dishes", "geleneksel yemekler", "assets/word-images/dec2026-p111/512/traditional-dishes-b966bdc181aa.webp"],
 ["vegan", "vegan", "assets/word-images/dec2026-p111/512/vegan-01415e2a833c.webp"],
 ["A satellite can orbit Earth for several years.", "Bir uydu yıllarca Dünya'nın yörüngesinde kalabilir.", "assets/word-images/dec2026-p111/512/a-satellite-can-orbit-earth-for-several-years-ab10808241e7.webp"],
 ["a star is born", "bir yıldız doğuyor", "assets/word-images/dec2026-p111/512/a-star-is-born-58f50f2e1543.webp"],
 ["a whole new world", "bambaşka bir dünya", "assets/word-images/dec2026-p111/512/a-whole-new-world-8a03a42486cb.webp"],
 ["collect data", "veri toplamak", "assets/word-images/dec2026-p111/512/collect-data-d0265600599c.webp"],
 ["If I could, I would visit Saturn.", "Yapabilseydim Satürn'ü ziyaret ederdim.", "assets/word-images/dec2026-p111/512/if-i-could-i-would-visit-saturn-1ac79303e0b4.webp"],
 ["If I lived on Mars, I would miss the sea.", "Mars'ta yaşasaydım denizi özlerdim.", "assets/word-images/dec2026-p111/512/if-i-lived-on-mars-i-would-miss-the-sea-f6cb69ad29d5.webp"],
 ["If the crew needs help, call the control centre.", "Mürettebatın yardıma ihtiyacı olursa kontrol merkezini ara.", "assets/word-images/dec2026-p111/512/if-the-crew-needs-help-call-the-control-centre-e2bfe30f8a00.webp"],
 ["If the engines fail, the rocket will not take off.", "Motorlar arızalanırsa roket havalanmayacak.", "assets/word-images/dec2026-p111/512/if-the-engines-fail-the-rocket-will-not-take-off-dc3b6f4278e6.webp"],
 ["If the robot lands, we will celebrate.", "Robot iniş yaparsa kutlayacağız.", "assets/word-images/dec2026-p111/512/if-the-robot-lands-we-will-celebrate-193c4c6349fb.webp"],
 ["If there is ice underground, a colony might survive.", "Yer altında buz varsa bir koloni hayatta kalabilir.", "assets/word-images/dec2026-p111/512/if-there-is-ice-underground-a-colony-might-survive-36ea1dc70cbd.webp"],
 ["If we heat this material, it expands.", "Bu maddeyi ısıtırsak genleşir.", "assets/word-images/dec2026-p111/512/if-we-heat-this-material-it-expands-de374c5b4e0a.webp"],
 ["If you watch the sky tonight, you may see a meteor.", "Bu gece gökyüzünü izlersen bir gök taşı görebilirsin.", "assets/word-images/dec2026-p111/512/if-you-watch-the-sky-tonight-you-may-see-a-meteor-ae5c9b42290b.webp"],
 ["The robot will send pictures when it lands.", "Robot iniş yaptığında fotoğraf gönderecek.", "assets/word-images/dec2026-p111/512/the-robot-will-send-pictures-when-it-lands-a23409452d1b.webp"],
 ["The satellite studies Earth's atmosphere.", "Uydu Dünya'nın atmosferini inceliyor.", "assets/word-images/dec2026-p111/512/the-satellite-studies-earth-s-atmosphere-791c8028abcb.webp"],
 ["We could collect more data with a better telescope.", "Daha iyi bir teleskopla daha fazla veri toplayabiliriz.", "assets/word-images/dec2026-p111/512/we-could-collect-more-data-with-a-better-telescope-392e63f34788.webp"],
 ["What would you take on a space mission?", "Bir uzay görevine yanında ne götürürdün?", "assets/word-images/dec2026-p111/512/what-would-you-take-on-a-space-mission-4f1a71938ce2.webp"],
 ["hunger", "açlık", "1004"],
 ["Could you give me a smaller bag, please?", "Bana daha küçük bir poşet verebilir misiniz?", "assets/word-images/dec2026-p110/512/could-you-give-me-a-smaller-bag-please-c064c9c35167.webp"],
 ["discount", "indirim", "assets/word-images/dec2026-p110/512/discount-029286e66714.webp"],
 ["eat out", "dışarıda yemek yemek", "assets/word-images/dec2026-p110/512/eat-out-2375f99bf5a6.webp"],
 ["Have you paid the cashier yet?", "Kasiyere ödeme yaptın mı?", "assets/word-images/dec2026-p110/512/have-you-paid-the-cashier-yet-7d393aa78ef1.webp"],
 ["I have just paid for the vegetables.", "Sebzelerin parasını az önce ödedim.", "assets/word-images/dec2026-p110/512/i-have-just-paid-for-the-vegetables-7686a3b32a57.webp"],
 ["I would prefer grilled fish to fried fish.", "Yağda kızartılmış balık yerine ızgara balığı tercih ederim.", "assets/word-images/dec2026-p110/512/i-would-prefer-grilled-fish-to-fried-fish-ae86c5924706.webp"],
 ["pick up a salad", "bir salata alıp gelmek", "assets/word-images/dec2026-p110/512/pick-up-a-salad-c9e3fb043e5f.webp"],
 ["That dish is too spicy for me.", "O yemek bana fazla baharatlı geliyor.", "assets/word-images/dec2026-p110/512/that-dish-is-too-spicy-for-me-87f56a88eb24.webp"],
 ["The cashier has already applied the discount.", "Kasiyer indirimi zaten uyguladı.", "assets/word-images/dec2026-p110/512/the-cashier-has-already-applied-the-discount-42cdbf36f607.webp"],
 ["This soup is sour, but it tastes delicious.", "Bu çorba ekşi ama tadı çok güzel.", "assets/word-images/dec2026-p110/512/this-soup-is-sour-but-it-tastes-delicious-20bdfb5732eb.webp"],
 ["We do not need a trolley.", "Alışveriş arabasına ihtiyacımız yok.", "assets/word-images/dec2026-p110/512/we-do-not-need-a-trolley-b1a4d1bb90a8.webp"],
 ["We went to a food festival last Sunday.", "Geçen pazar bir yemek festivaline gittik.", "assets/word-images/dec2026-p110/512/we-went-to-a-food-festival-last-sunday-8dbd8dec01d0.webp"],
 ["Would you like a starter?", "Başlangıç yemeği ister misiniz?", "assets/word-images/dec2026-p110/512/would-you-like-a-starter-5fa155ce9895.webp"],
 ["You do not have to buy a whole box.", "Bir kutunun tamamını almak zorunda değilsin.", "assets/word-images/dec2026-p110/512/you-do-not-have-to-buy-a-whole-box-288b17fa7b6a.webp"],
 ["A drought is a period when very little rain falls.", "Kuraklık, çok az yağmur yağan bir dönemdir.", "assets/word-images/dec2026-p110/512/a-drought-is-a-period-when-very-little-rain-falls-6b59d9a53a60.webp"],
 ["be environmentally conscious", "çevre bilincine sahip olmak", "assets/word-images/dec2026-p110/512/be-environmentally-conscious-c3416a8a4989.webp"],
 ["If the river rises again, they will close the bridge.", "Nehir yeniden yükselirse köprüyü kapatacaklar.", "assets/word-images/dec2026-p110/512/if-the-river-rises-again-they-will-close-the-bridge-36acf0c053be.webp"],
 ["If trees disappear, erosion increases.", "Ağaçlar yok olursa erozyon artar.", "assets/word-images/dec2026-p110/512/if-trees-disappear-erosion-increases-1b587628ab06.webp"],
 ["If we waste less water, reservoirs will last longer.", "Daha az su israf edersek barajlardaki su daha uzun süre yeter.", "assets/word-images/dec2026-p110/512/if-we-waste-less-water-reservoirs-will-last-longer-00dcde1bec13.webp"],
 ["Rainwater that falls here is collected in tanks.", "Buraya düşen yağmur suyu depolarda toplanıyor.", "assets/word-images/dec2026-p110/512/rainwater-that-falls-here-is-collected-in-tanks-fdf753028605.webp"],
 ["Solar panels can provide electricity for small villages.", "Güneş panelleri küçük köylere elektrik sağlayabilir.", "assets/word-images/dec2026-p110/512/solar-panels-can-provide-electricity-for-small-villages-7b9c27e9e1f8.webp"],
 ["This is the forest where the rare birds nest.", "Burası nadir kuşların yuva yaptığı orman.", "assets/word-images/dec2026-p110/512/this-is-the-forest-where-the-rare-birds-nest-cf7d8a86958c.webp"],
 ["We can reuse glass jars instead of throwing them away.", "Cam kavanozları atmak yerine yeniden kullanabiliriz.", "assets/word-images/dec2026-p110/512/we-can-reuse-glass-jars-instead-of-throwing-them-away-fc5a3e69bbb6.webp"],
 ["Who depends on this groundwater?", "Kimler bu yer altı suyuna bağımlı?", "assets/word-images/dec2026-p110/512/who-depends-on-this-groundwater-c01fdb13d4b9.webp"],
 ["under the weather", "keyifsiz, hasta gibi", "assets/word-images/learning-v1/unwell-94a49347.webp"],
 ["Did you use to go camping with your family?", "Eskiden ailenle kampa gider miydin?", "assets/word-images/dec2026-p109/512/did-you-use-to-go-camping-with-your-family-8b965b0e3ad6.webp"],
 ["half-sister", "bir ebeveyni ortak olan kız kardeş", "assets/word-images/dec2026-p109/512/half-sister-e18bb770b135.webp"],
 ["My aunt used to commute by ferry.", "Teyzem eskiden işe feribotla gidip gelirdi.", "assets/word-images/dec2026-p109/512/my-aunt-used-to-commute-by-ferry-ed34208a03ac.webp"],
 ["My cousin used to go skiing.", "Kuzenim eskiden kayak yapmaya giderdi.", "assets/word-images/dec2026-p109/512/my-cousin-used-to-go-skiing-1cd17b76cb92.webp"],
 ["Our cousins lived in a terraced house then.", "Kuzenlerimiz o zamanlar sıra evlerden birinde oturuyordu.", "assets/word-images/dec2026-p109/512/our-cousins-lived-in-a-terraced-house-then-0b2e505c26ea.webp"],
 ["She could ride a horse at six.", "Altı yaşında ata binebiliyordu.", "assets/word-images/dec2026-p109/512/she-could-ride-a-horse-at-six-eb3acf2bcf2d.webp"],
 ["single-parent family", "tek ebeveynli aile", "assets/word-images/dec2026-p109/512/single-parent-family-63d9b38823c8.webp"],
 ["They did not use to own a television.", "Eskiden televizyonları yoktu.", "assets/word-images/dec2026-p109/512/they-did-not-use-to-own-a-television-60785b9740bb.webp"],
 ["We lived with our grandparents then.", "O zamanlar büyüklerimizle yaşıyorduk.", "assets/word-images/dec2026-p109/512/we-lived-with-our-grandparents-then-a4a7be799a4b.webp"],
 ["We moved into a small farmhouse last spring.", "Geçen ilkbaharda küçük bir çiftlik evine taşındık.", "assets/word-images/dec2026-p109/512/we-moved-into-a-small-farmhouse-last-spring-b258669376da.webp"],
 ["We watched a documentary together last night.", "Dün gece birlikte bir belgesel izledik.", "assets/word-images/dec2026-p109/512/we-watched-a-documentary-together-last-night-a55e4a141e51.webp"],
 ["Who set the table before dinner?", "Akşam yemeğinden önce sofrayı kim kurdu?", "assets/word-images/dec2026-p109/512/who-set-the-table-before-dinner-4a9463825600.webp"],
 ["attend fitness classes", "fitness derslerine katılmak", "assets/word-images/dec2026-p109/512/attend-fitness-classes-29e8706b0614.webp"],
 ["Can we get there on foot?", "Oraya yürüyerek gidebilir miyiz?", "assets/word-images/dec2026-p109/512/can-we-get-there-on-foot-eca321373033.webp"],
 ["catch the bus", "otobüse yetişmek", "assets/word-images/dec2026-p109/512/catch-the-bus-02b1f9ecba7b.webp"],
 ["Could you tell me where the pharmacy is?", "Eczanenin nerede olduğunu söyleyebilir misiniz?", "assets/word-images/dec2026-p109/512/could-you-tell-me-where-the-pharmacy-is-804d0edb35ce.webp"],
 ["Have you ever travelled by overnight ferry?", "Hiç gece feribotuyla yolculuk yaptın mı?", "assets/word-images/dec2026-p109/512/have-you-ever-travelled-by-overnight-ferry-248719d9d051.webp"],
 ["I was cycling when it rained.", "Yağmur yağdığında bisiklet sürüyordum.", "assets/word-images/dec2026-p109/512/i-was-cycling-when-it-rained-648140d1d376.webp"],
 ["I was waiting for the tram when you called.", "Aradığında tramvayı bekliyordum.", "assets/word-images/dec2026-p109/512/i-was-waiting-for-the-tram-when-you-called-3a9338245ad0.webp"],
 ["Let's meet outside the sports club at five.", "Saat beşte spor kulübünün önünde buluşalım.", "assets/word-images/dec2026-p109/512/let-s-meet-outside-the-sports-club-at-five-2a4c0b7a6535.webp"],
 ["The ferry has not arrived yet.", "Feribot henüz gelmedi.", "assets/word-images/dec2026-p109/512/the-ferry-has-not-arrived-yet-8766cd9fa7d4.webp"],
 ["The tram has just left.", "Tramvay az önce kalktı.", "assets/word-images/dec2026-p109/512/the-tram-has-just-left-af2da87d7d8f.webp"],
 ["Two buses were coming down the street.", "Caddeden iki otobüs geliyordu.", "assets/word-images/dec2026-p109/512/two-buses-were-coming-down-the-street-77f6c3f3a679.webp"],
 ["While we were crossing the square, it started raining.", "Meydandan geçerken yağmur başladı.", "assets/word-images/dec2026-p109/512/while-we-were-crossing-the-square-it-started-raining-a2d83e6fc8d6.webp"],
 ["construct", "inşa etmek", "assets/word-images/learning-v1/build-ae94ab98.webp"],
 ["serve customers", "müşterilere hizmet etmek", "assets/word-images/dec2026-p108/512/serve-customers-9fbb798d6b30.webp"],
 ["What does your aunt do?", "Teyzen ne iş yapıyor?", "assets/word-images/dec2026-p108/512/what-does-your-aunt-do-d1b5599119aa.webp"],
 ["Where does your uncle work?", "Amcan nerede çalışır?", "assets/word-images/dec2026-p108/512/where-does-your-uncle-work-1ee283a5f265.webp"],
 ["What kind of house do you live in?", "Nasıl bir evde yaşıyorsun?", "assets/word-images/dec2026-p108/512/what-kind-of-house-do-you-live-in-af755f84c05f.webp"],
 ["breed", "üremek", "assets/word-images/dec2026-p108/512/breed-7917e8f82d42.webp"],
 ["Every small action matters.", "Her küçük adım önemlidir.", "assets/word-images/dec2026-p108/512/every-small-action-matters-016c34ea33a9.webp"],
 ["produce", "üretmek", "assets/word-images/dec2026-p108/512/produce-d35058b95786.webp"],
 ["There were not many shelters.", "Çok fazla barınak yoktu.", "assets/word-images/dec2026-p108/512/there-were-not-many-shelters-17bc86b4216a.webp"],
 ["What should we do to help?", "Yardım etmek için ne yapmalıyız?", "assets/word-images/dec2026-p108/512/what-should-we-do-to-help-829e623ab6e4.webp"],
 ["I am really into documentaries.", "Belgesellere gerçekten ilgi duyuyorum.", "assets/word-images/dec2026-p108/512/i-am-really-into-documentaries-8713c1fe11d4.webp"],
 ["I prefer science fiction films.", "Bilim kurgu filmlerini tercih ederim.", "assets/word-images/dec2026-p108/512/i-prefer-science-fiction-films-0c442735a82b.webp"],
 ["Technology will change the film industry.", "Teknoloji film endüstrisini değiştirecek.", "assets/word-images/dec2026-p108/512/technology-will-change-the-film-industry-152031372089.webp"],
 ["The film tells the story of an inventor.", "Film bir mucidin hikâyesini anlatır.", "assets/word-images/dec2026-p108/512/the-film-tells-the-story-of-an-inventor-ad43ed4bc3ec.webp"],
 ["skive off", "dersi asmak", "assets/word-images/dec2026-p108/512/skive-off-3834e8ca80aa.webp"],
 ["The lights are off, so they must be outside.", "Işıklar kapalı, demek ki dışarıdalar.", "assets/word-images/dec2026-p108/512/the-lights-are-off-so-they-must-be-outside-51d820f8c8eb.webp"],
 ["gain confidence", "öz güven kazanmak", "assets/word-images/dec2026-p108/512/gain-confidence-2b13535f3c8c.webp"],
 ["I have to submit my file by noon.", "Dosyamı öğlene kadar teslim etmem gerekiyor.", "assets/word-images/dec2026-p108/512/i-have-to-submit-my-file-by-noon-e040ba8f70e2.webp"],
 ["This notebook is mine, and that folder is yours.", "Bu defter benim, şu klasör de senin.", "assets/word-images/dec2026-p108/512/this-notebook-is-mine-and-that-folder-is-yours-fd5c2f158691.webp"],
 ["Do these gloves match my scarf?", "Bu eldivenler atkıma uyuyor mu?", "assets/word-images/dec2026-p108/512/do-these-gloves-match-my-scarf-9efa536876be.webp"],
 ["Her new shoes look like mine.", "Yeni ayakkabıları benimkilere benziyor.", "assets/word-images/dec2026-p108/512/her-new-shoes-look-like-mine-771e121a33e3.webp"],
 ["I stretch before breakfast, and so does she.", "Kahvaltıdan önce esneme hareketleri yaparım, o da yapar.", "assets/word-images/dec2026-p108/512/i-stretch-before-breakfast-and-so-does-she-f3470515fe33.webp"],
 ["This cotton shirt is lighter than that jacket.", "Bu pamuklu gömlek şu ceketten daha hafif.", "assets/word-images/dec2026-p108/512/this-cotton-shirt-is-lighter-than-that-jacket-762aff54706b.webp"],
 ["You should rest your voice this evening.", "Bu akşam sesini dinlendirmelisin.", "assets/word-images/dec2026-p108/512/you-should-rest-your-voice-this-evening-017c2b783562.webp"],
 ["I ran errands while my brother did the laundry.", "Erkek kardeşim çamaşır yıkarken ben ayak işlerini hallettim.", "assets/word-images/dec2026-p108/512/i-ran-errands-while-my-brother-did-the-laundry-d8412c16bc7b.webp"],
 ["This dish tastes delicious.", "Bu yemeğin tadı çok güzel.", "2725"],
 ["I might try a digital detox.", "Dijital detoks yapmayı deneyebilirim.", "assets/word-images/dec2026-p88/512/digital-detox-e1598ee5769d.webp"],
 ["I will open the window for you.", "Pencereyi senin için açarım.", "0071"],
 ["Does your father work remotely?", "Baban uzaktan mı çalışıyor?", "assets/word-images/dec2026-p107/512/does-your-father-work-remotely-aec0cd81ac20.webp"],
 ["My cousin is a scientist.", "Kuzenim bilim insanıdır.", "assets/word-images/dec2026-p107/512/my-cousin-is-a-scientist-91d9fe36f5b6.webp"],
 ["household item", "ev eşyası", "assets/word-images/dec2026-p107/512/household-item-cee948c9f474.webp"],
 ["Make yourself at home.", "Kendini evinde hisset.", "assets/word-images/dec2026-p107/512/make-yourself-at-home-6c089038e708.webp"],
 ["They are not watching TV.", "Onlar televizyon izlemiyor.", "assets/word-images/dec2026-p107/512/they-are-not-watching-tv-c89f822f8a53.webp"],
 ["Are they making tacos or falafel?", "Tako mu falafel mi yapıyorlar?", "assets/word-images/dec2026-p107/512/are-they-making-tacos-or-falafel-ccd8aca6193f.webp"],
 ["Do you prefer soup or pasta?", "Çorbayı mı makarnayı mı tercih edersin?", "assets/word-images/dec2026-p107/512/do-you-prefer-soup-or-pasta-a89b7e99a20c.webp"],
 ["What are you cooking?", "Ne pişiriyorsun?", "assets/word-images/dec2026-p107/512/what-are-you-cooking-933e0a306dd7.webp"],
 ["There was a forest near the river.", "Nehrin yakınında bir orman vardı.", "assets/word-images/dec2026-p107/512/there-was-a-forest-near-the-river-b48c0df86565.webp"],
 ["There were more trees here in the past.", "Geçmişte burada daha çok ağaç vardı.", "assets/word-images/dec2026-p107/512/there-were-more-trees-here-in-the-past-8ab38b779f04.webp"],
 ["Was the water clean?", "Su temiz miydi?", "assets/word-images/dec2026-p107/512/was-the-water-clean-447fdf784e6b.webp"],
 ["Were the animals safe?", "Hayvanlar güvende miydi?", "assets/word-images/dec2026-p107/512/were-the-animals-safe-6fd924cc9b4c.webp"],
 ["advanced technology", "ileri teknoloji", "assets/word-images/dec2026-p107/512/advanced-technology-9666a4cd0858.webp"],
 ["artificial", "yapay", "assets/word-images/dec2026-p107/512/artificial-482d6072ed6c.webp"],
 ["investigate", "araştırmak", "assets/word-images/dec2026-p107/512/investigate-a6ce1485981a.webp"],
 ["martial arts film", "dövüş sanatları filmi", "assets/word-images/dec2026-p107/512/martial-arts-film-0313f39ac88b.webp"],
 ["script", "senaryo", "assets/word-images/dec2026-p107/512/script-fb167d7521e3.webp"],
 ["space adventure", "uzay macerası", "assets/word-images/dec2026-p107/512/space-adventure-1d2f78545634.webp"],
 ["I usually cycle to school, but today I am walking.", "Okula genelde bisikletle giderim ama bugün yürüyerek gidiyorum.", "assets/word-images/dec2026-p107/512/i-usually-cycle-to-school-but-today-i-am-walking-e99f36159b07.webp"],
 ["This week we are rehearsing in the courtyard.", "Bu hafta avluda prova yapıyoruz.", "assets/word-images/dec2026-p107/512/this-week-we-are-rehearsing-in-the-courtyard-ec01dc6efb11.webp"],
 ["We are going to film our presentation tomorrow.", "Sunumumuzu yarın videoya çekeceğiz.", "assets/word-images/dec2026-p107/512/we-are-going-to-film-our-presentation-tomorrow-bd4d684f07d0.webp"],
 ["We must not share that file.", "O dosyayı paylaşmamalıyız.", "assets/word-images/dec2026-p107/512/we-must-not-share-that-file-2c621396f308.webp"],
 ["checked", "kareli", "assets/word-images/dec2026-p107/512/checked-47f7933a9c8b.webp"],
 ["Why are they decorating the entrance today?", "Bugün girişi neden süslüyorlar?", "assets/word-images/dec2026-p107/512/why-are-they-decorating-the-entrance-today-0ba7734dd20a.webp"],
 ["daily routines", "günlük rutinler", "0961"],
 ["attached house", "bitişik ev", "assets/word-images/dec2026-p106/512/attached-house-5d0449c9a5e1.webp"],
 ["childhood hobbies", "çocukluk hobileri", "assets/word-images/dec2026-p106/512/childhood-hobbies-fca213a07f97.webp"],
 ["commute", "işe ya da okula gidip gelmek", "assets/word-images/dec2026-p106/512/commute-4d287bbaf300.webp"],
 ["Did your brother feed the dog yesterday?", "Erkek kardeşin dün köpeği besledi mi?", "assets/word-images/dec2026-p106/512/did-your-brother-feed-the-dog-yesterday-8b01d8da19ce.webp"],
 ["social connection", "sosyal bağ", "1703"],
 ["empathy", "empati", "assets/word-images/dec2026-p105/512/empathy-af51c788970d.webp"],
 ["feel dizzy", "başı dönmek", "assets/word-images/dec2026-p105/512/feel-dizzy-d8c554fd64a9.webp"],
 ["forehead", "alın", "assets/word-images/dec2026-p105/512/forehead-feace7cb62bd.webp"],
 ["You should drink more water today.", "Bugün daha çok su içmelisin.", "assets/word-images/dec2026-p105/512/you-should-drink-more-water-today-76d71212d3e0.webp"],
 ["sustainability", "sürdürülebilirlik", "1274"],
 ["balanced lifestyle", "dengeli yaşam tarzı", "assets/word-images/dec2026-p104/512/balanced-lifestyle-ee4f1142bb15.webp"],
 ["healthy habits", "sağlıklı alışkanlıklar", "assets/word-images/dec2026-p104/512/healthy-habits-bf93646b93f9.webp"],
 ["regular exercise", "düzenli egzersiz", "assets/word-images/dec2026-p104/512/regular-exercise-3a43067f170d.webp"],
 ["relaxation methods", "gevşeme yöntemleri", "assets/word-images/dec2026-p104/512/relaxation-methods-8eb8272e83aa.webp"],
 ["patterned", "desenli", "assets/word-images/dec2026-p103/512/patterned-c62a22e12753.webp"],
 ["vintage", "eski dönem tarzında", "assets/word-images/dec2026-p103/512/vintage-b1795253b0a3.webp"],
 ["smart casual", "şık ve rahat giyim", "assets/word-images/dec2026-p103/512/smart-casual-477a0e661a4d.webp"],
 ["elegant", "zarif görünümlü", "assets/word-images/dec2026-p103/512/elegant-1c3967d9064d.webp"],
 ["well-dressed", "iyi giyimli", "assets/word-images/dec2026-p103/512/elegant-1c3967d9064d.webp"],
 ["acne", "akne", "assets/word-images/dec2026-p102/512/acne-65832dd383ed.webp"],
 ["allergic reaction", "alerjik tepki", "assets/word-images/dec2026-p102/512/allergic-reaction-ab18572477f8.webp"],
 ["allergy", "alerji", "assets/word-images/dec2026-p102/512/allergic-reaction-ab18572477f8.webp"],
 ["breathe", "nefes almak", "assets/word-images/dec2026-p102/512/breathe-11afae2d7b03.webp"],
 ["A short walk can improve your mood.", "Kısa bir yürüyüş moralini düzeltebilir.", "assets/word-images/dec2026-p102/512/a-short-walk-can-improve-your-mood-cde51aee0079.webp"],
 ["mind mapping", "zihin haritası oluşturma", "assets/word-images/dec2026-p101/512/mind-mapping-6442e9cfb677.webp"],
 ["You should draw a mind map before revising.", "Tekrar yapmadan önce bir zihin haritası çizmelisin.", "assets/word-images/dec2026-p101/512/mind-mapping-6442e9cfb677.webp"],
 ["check progress", "ilerlemeyi kontrol etmek", "assets/word-images/dec2026-p101/512/check-progress-12083206b25b.webp"],
 ["step by step", "adım adım", "assets/word-images/dec2026-p101/512/step-by-step-d3c5be20a97a.webp"],
 ["visualise", "zihninde canlandırmak", "assets/word-images/dec2026-p101/512/visualise-02de587c04a6.webp"],
 ["PC", "kişisel bilgisayar", "0833"],
 ["mobile device", "mobil cihaz", "2566"],
 ["digital resources", "dijital kaynaklar", "assets/word-images/dec2026-p100/512/digital-resources-c83dfd7db8cc.webp"],
 ["interactive activity", "etkileşimli etkinlik", "assets/word-images/dec2026-p100/512/interactive-activity-08fc0833394e.webp"],
 ["role-play", "rol yapma etkinliği", "assets/word-images/dec2026-p100/512/role-play-69c1e76b6f17.webp"],
 ["share ideas", "fikir paylaşmak", "assets/word-images/dec2026-p100/512/share-ideas-f92a6120610d.webp"],
 ["crack open a book", "kitabı açıp okumaya başlamak", "0295"],
 ["self-assessment", "öz değerlendirme", "assets/word-images/dec2026-p99/512/self-assessment-beb97ca08255.webp"],
 ["kinaesthetic learners", "yaparak ve hareket ederek öğrenenler", "assets/word-images/dec2026-p99/512/kinaesthetic-learners-6c89386cf034.webp"],
 ["visual learners", "görsel öğrenenler", "assets/word-images/dec2026-p99/512/visual-learners-9c65d1c7506f.webp"],
 ["organising digital files", "dijital dosyaları düzenleme", "assets/word-images/dec2026-p99/512/organising-digital-files-050166e021f5.webp"],
 ["advise on finances", "mali konularda tavsiye vermek", "assets/word-images/dec2026-p98/512/advise-on-finances-3f86ad110c7c.webp"],
 ["counsel", "danışmanlık yapmak", "assets/word-images/dec2026-p98/512/counsel-1ece70dc20ac.webp"],
 ["counsel people", "insanlara danışmanlık yapmak", "assets/word-images/dec2026-p98/512/counsel-1ece70dc20ac.webp"],
 ["manage a business", "işletme yönetmek", "assets/word-images/dec2026-p98/512/manage-a-business-b89967f045f2.webp"],
 ["manage", "yönetmek", "assets/word-images/dec2026-p98/512/manage-a-business-b89967f045f2.webp"],
 ["promote products", "ürünleri tanıtmak", "assets/word-images/dec2026-p98/512/promote-products-2e0a31e79106.webp"],
 ["promote", "tanıtmak", "assets/word-images/dec2026-p98/512/promote-products-2e0a31e79106.webp"],
 ["Our choir practises in the hall every Tuesday.", "Koromuz her salı salonda prova yapar.", "assets/word-images/dec2026-p97/512/our-choir-practises-in-the-hall-every-tuesday-9b4b003545e8.webp"],
 ["There are two labs on the first floor.", "Birinci katta iki laboratuvar var.", "assets/word-images/dec2026-p97/512/there-are-two-labs-on-the-first-floor-4bdec5effac1.webp"],
 ["STEM school", "fen, teknoloji, mühendislik ve matematik odaklı okul", "assets/word-images/dec2026-p97/512/stem-school-b5cfca817137.webp"],
 ["school facilities", "okul olanakları", "assets/word-images/dec2026-p97/512/school-facilities-8746de198714.webp"],
 ["Our team is practising indoors today.", "Takımımız bugün kapalı alanda antrenman yapıyor.", "assets/word-images/dec2026-p96/512/our-team-is-practising-indoors-today-ad20b8471d55.webp"],
 ["Someone left a violin in the staffroom.", "Biri öğretmenler odasında bir keman bıraktı.", "assets/word-images/dec2026-p96/512/someone-left-a-violin-in-the-staffroom-e80bea82f5fb.webp"],
 ["time management", "zaman yönetimi", "assets/word-images/dec2026-p96/512/time-management-456882291ebf.webp"],
 ["auditory learners", "işitsel öğrenenler", "assets/word-images/dec2026-p96/512/auditory-learners-666a5f171e7a.webp"],
 ["science fiction", "bilim kurgu", "assets/word-images/dec2026-p95/512/science-fiction-6a9ec2a1f536.webp"],
 ["space explorations", "uzay keşifleri", "assets/word-images/dec2026-p95/512/space-explorations-775ab00983c4.webp"],
 ["space programme", "uzay programı", "assets/word-images/dec2026-p95/512/space-programme-505ac657bd9a.webp"],
 ["visual effects", "görsel efektler", "assets/word-images/dec2026-p95/512/visual-effects-429b3934ce71.webp"],
 ["I think robots will help us.", "Bence robotlar bize yardım edecek.", "0839"],
 ["futuristic", "geleceğe yönelik", "assets/word-images/dec2026-p94/512/futuristic-b5e3d5b74f4c.webp"],
 ["time travel", "zaman yolculuğu", "assets/word-images/dec2026-p94/512/time-travel-198e14002600.webp"],
 ["high-resolution", "yüksek çözünürlüklü", "assets/word-images/dec2026-p94/512/high-resolution-e84abbeceee0.webp"],
 ["superhero", "süper kahraman", "assets/word-images/dec2026-p94/512/superhero-a7dffd527b83.webp"],
 ["Which ingredients do you need?", "Hangi malzemelere ihtiyacın var?", "2874"],
 ["How do you make this sauce?", "Bu sosu nasıl yaparsın?", "assets/word-images/dec2026-p93/512/how-do-you-make-this-sauce-6d057f4e1ae2.webp"],
 ["She usually cooks fish.", "O genellikle balık pişirir.", "assets/word-images/dec2026-p93/512/she-usually-cooks-fish-4c731c12cef3.webp"],
 ["Today she is preparing a stew.", "Bugün sulu bir yemek hazırlıyor.", "assets/word-images/dec2026-p93/512/today-she-is-preparing-a-stew-a4812aacbc85.webp"],
 ["hot", "acı / sıcak", "assets/word-images/dec2026-p93/512/hot-cbb4c2858486.webp"],
 ["serve", "hizmet etmek", "0865"],
 ["We should protect wildlife.", "Yaban hayatını korumalıyız.", "assets/word-images/learning-v1/protect-wildlife-63f219c6.webp"],
 ["preserve traditions", "gelenekleri korumak", "assets/word-images/dec2026-p92/512/preserve-traditions-9783ca26a2a8.webp"],
 ["human impact", "insan etkisi", "assets/word-images/dec2026-p92/512/human-impact-66da5e53c8ea.webp"],
 ["People should not pollute rivers.", "İnsanlar nehirleri kirletmemeli.", "assets/word-images/dec2026-p92/512/people-should-not-pollute-rivers-b662f41b334a.webp"],
 ["We can donate to conservation projects.", "Koruma projelerine bağış yapabiliriz.", "assets/word-images/dec2026-p92/512/we-can-donate-to-conservation-projects-441b865200b5.webp"],
 ["taste", "tat / tadına bakmak", "2655"],
 ["festivities", "kutlamalar", "1462"],
 ["abundance", "bolluk", "assets/word-images/dec2026-p91/512/abundance-35d1c4f36a7a.webp"],
 ["chewy", "çiğnenebilir / çiğnemesi gereken", "assets/word-images/dec2026-p91/512/chewy-0882c9d85920.webp"],
 ["savoury", "tatlı olmayan / tuzlu", "assets/word-images/dec2026-p91/512/savoury-ccc8b79e140e.webp"],
 ["savoury", "tatlı olmayan, tuzlu", "assets/word-images/dec2026-p91/512/savoury-ccc8b79e140e.webp"],
 ["tender", "yumuşak", "assets/word-images/dec2026-p91/512/tender-2d39d5ab6d67.webp"],
 ["hospitality", "misafirperverlik", "assets/word-images/dec2026-p90/512/hospitality-1d1e2ef82215.webp"],
 ["lunar", "Ay ile ilgili", "assets/word-images/dec2026-p90/512/lunar-5cb9e2e6710c.webp"],
 ["tropical", "tropikal", "assets/word-images/dec2026-p90/512/tropical-53694eb9eaa8.webp"],
 ["texture", "doku", "assets/word-images/dec2026-p90/512/texture-f140c6b1b8f9.webp"],
 ["creamy", "kremalı", "assets/word-images/dec2026-p89/512/creamy-44a495befbd2.webp"],
 ["grilled", "ızgara edilmiş", "assets/word-images/dec2026-p89/512/grilled-6a00d0f1ed67.webp"],
 ["grilled", "ızgarada pişirilmiş", "assets/word-images/dec2026-p89/512/grilled-6a00d0f1ed67.webp"],
 ["juicy", "sulu", "assets/word-images/dec2026-p89/512/juicy-2206e363fe9f.webp"],
 ["outer space", "uzay", "assets/word-images/dec2026-p89/512/outer-space-c48d7e373fd2.webp"],
 ["blood pressure", "kan basıncı", "assets/word-images/dec2026-p88/512/blood-pressure-1a177ce0ffa2.webp"],
 ["mind map", "zihin haritası", "assets/word-images/dec2026-p88/512/mind-map-3d91f5e651ae.webp"],
 ["digital detox", "dijital detoks", "assets/word-images/dec2026-p88/512/digital-detox-e1598ee5769d.webp"],
 ["freshwater", "tatlı su", "assets/word-images/dec2026-p88/512/freshwater-dbfebf072585.webp"],
 ["water pollution", "su kirliliği", "assets/word-images/dec2026-p87/512/water-pollution-4a91802d8f53.webp"],
 ["overpopulation", "aşırı nüfus artışı", "assets/word-images/dec2026-p87/512/overpopulation-ae79eeac515c.webp"],
 ["industrialisation", "sanayileşme", "assets/word-images/dec2026-p87/512/industrialisation-5ed50983e891.webp"],
 ["urbanisation", "kentleşme", "assets/word-images/dec2026-p87/512/urbanisation-cf60095d435f.webp"],
 ["habitat destruction", "yaşam alanlarının tahribi", "assets/word-images/dec2026-p86/512/habitat-destruction-b387cefef970.webp"],
 ["soil pollution", "toprak kirliliği", "assets/word-images/dec2026-p86/512/soil-pollution-0c953646e3fd.webp"],
 ["geothermal energy", "jeotermal enerji", "assets/word-images/dec2026-p86/512/geothermal-energy-d0f8a1b10106.webp"],
 ["food shortage", "gıda kıtlığı", "assets/word-images/dec2026-p86/512/food-shortage-96b9c9f08e1d.webp"],
 ["collect samples", "numune toplamak", "assets/word-images/dec2026-p85/512/collect-samples-1bb9e15a6627.webp"],
 ["take off", "havalanmak", "assets/word-images/dec2026-p85/512/take-off-85f5117994c0.webp"],
 ["human body", "insan bedeni", "assets/word-images/dec2026-p85/512/human-body-657b67ef5903.webp"],
 ["water shortage", "su kıtlığı", "assets/word-images/dec2026-p85/512/water-shortage-cc0744c92ec9.webp"],
 ["Earth", "Dünya", "assets/word-images/dec2026-p84/512/earth-64681ca04046.webp"],
 ["meteor", "gök taşı", "assets/word-images/dec2026-p84/512/meteor-c3afd0d1f374.webp"],
 ["Milky Way", "Samanyolu", "assets/word-images/dec2026-p84/512/milky-way-c54657b6880e.webp"],
 ["man on the moon", "Ay'daki insan", "assets/word-images/dec2026-p84/512/man-on-the-moon-26c4cb63f744.webp"],
 ["space capsule", "uzay kapsülü", "assets/word-images/dec2026-p83/512/space-capsule-a88b56a1ad3c.webp"],
 ["space colony", "uzay kolonisi", "assets/word-images/dec2026-p83/512/space-colony-1af0aec1ff50.webp"],
 ["space junk", "uzay çöpü", "assets/word-images/dec2026-p83/512/space-junk-030109f3ed0d.webp"],
 ["space shuttle", "uzay mekiği", "assets/word-images/dec2026-p83/512/space-shuttle-86ee768ce155.webp"],
 ["asteroid", "asteroit", "assets/word-images/dec2026-p82/512/asteroid-16cff5531502.webp"],
 ["comet", "kuyruklu yıldız", "assets/word-images/dec2026-p82/512/comet-9cc69fa7d2be.webp"],
 ["crystal", "kristal", "assets/word-images/dec2026-p82/512/crystal-20eb988f07a3.webp"],
 ["go on a spacewalk", "uzay yürüyüşüne çıkmak", "assets/word-images/dec2026-p82/512/go-on-a-spacewalk-3c2318799f53.webp"],
 ["solar energy", "güneş enerjisi", "assets/word-images/dec2026-p81/512/solar-energy-6d0863d2bc60.webp"],
 ["wind energy", "rüzgâr enerjisi", "assets/word-images/dec2026-p81/512/wind-energy-20168cb15930.webp"],
 ["plastic pollution", "plastik kirliliği", "assets/word-images/dec2026-p81/512/plastic-pollution-f4e946288db9.webp"],
 ["groundwater", "yer altı suyu", "assets/word-images/dec2026-p81/512/groundwater-f1b51ea6c1af.webp"],
 ["parcel", "paket", "assets/word-images/dec2026-p80/512/parcel-9204cd49cc73.webp"],
 ["swimming pool", "yüzme havuzu", "assets/word-images/dec2026-p80/512/swimming-pool-80b2280c4778.webp"],
 ["traffic jam", "trafik sıkışıklığı", "assets/word-images/dec2026-p80/512/traffic-jam-484ed1603377.webp"],
 ["taxi", "taksi", "assets/word-images/dec2026-p80/512/taxi-cd1508957b24.webp"],
 ["cashier", "kasiyer", "assets/word-images/dec2026-p79/512/cashier-ae0573a4976a.webp"],
 ["trolley", "alışveriş arabası", "assets/word-images/dec2026-p79/512/trolley-3c3c0da306a0.webp"],
 ["coal", "kömür", "assets/word-images/dec2026-p79/512/coal-cdca30be19b5.webp"],
 ["French fries", "patates kızartması", "assets/word-images/dec2026-p78/512/french-fries-9e3241a7a2d4.webp"],
 ["steak", "biftek", "assets/word-images/dec2026-p78/512/steak-0103d9e997c7.webp"],
 ["sushi", "suşi", "assets/word-images/dec2026-p78/512/sushi-6385cf3c5764.webp"],
 ["bunch of celery", "bir demet kereviz", "assets/word-images/dec2026-p78/512/bunch-of-celery-0a09158f72b7.webp"],
 ["popcorn", "patlamış mısır", "assets/word-images/dec2026-p77/512/popcorn-bb6ce45ea7d8.webp"],
 ["baklava", "baklava", "assets/word-images/dec2026-p77/512/baklava-c345f92253a7.webp"],
 ["croissant", "kruvasan", "assets/word-images/dec2026-p77/512/croissant-ca09c7795d88.webp"],
 ["chopsticks", "yemek çubukları", "assets/word-images/dec2026-p77/512/chopsticks-1215b9372eb9.webp"],
 ["ferry", "feribot", "assets/word-images/dec2026-p76/512/ferry-c9c202e683aa.webp"],
 ["bandage", "bandaj", "assets/word-images/dec2026-p76/512/bandage-e135f20a4ed6.webp"],
 ["first-aid kit", "ilk yardım çantası", "assets/word-images/dec2026-p76/512/first-aid-kit-ba85861ce09e.webp"],
 ["e-scooter", "elektrikli skuter", "assets/word-images/dec2026-p76/512/e-scooter-b4e9dd90c508.webp"],
 ["houseboat", "tekne ev", "assets/word-images/dec2026-p75/512/houseboat-9e7a1bb144e8.webp"],
 ["hut", "kulübe", "assets/word-images/dec2026-p75/512/hut-f635ecfa5a0a.webp"],
 ["igloo", "iglo", "assets/word-images/dec2026-p75/512/igloo-1fb244d4020d.webp"],
 ["treehouse", "ağaç ev", "assets/word-images/dec2026-p75/512/treehouse-7e3e224f9acb.webp"],
 ["leather", "deri", "assets/word-images/dec2026-p74/512/leather-ace032495b1d.webp"],
 ["tie", "kravat", "assets/word-images/dec2026-p74/512/tie-d5543380fb4f.webp"],
 ["lips", "dudaklar", "assets/word-images/dec2026-p74/512/lips-0eb70bbca35d.webp"],
 ["plain", "desensiz", "assets/word-images/dec2026-p74/512/plain-b9d16e977ac5.webp"],
 ["cotton", "pamuk", "assets/word-images/dec2026-p73/512/cotton-351674016e7f.webp"],
 ["rucksack", "sırt çantası", "assets/word-images/dec2026-p73/512/rucksack-f7276f7074cb.webp"],
 ["striped", "çizgili", "assets/word-images/dec2026-p73/512/striped-724a565c50ff.webp"],
 ["earache", "kulak ağrısı", "assets/word-images/dec2026-p73/512/earache-b2215b6b7f5a.webp"],
 ["hairband", "saç bandı", "assets/word-images/dec2026-p10/512/kelime-7.webp"],
 ["bow tie", "papyon", "assets/word-images/dec2026-p72/512/bow-tie-95079274d469.webp"],
 ["denim", "kot kumaşı", "assets/word-images/dec2026-p72/512/denim-723ef7c97a99.webp"],
 ["backache", "sırt ağrısı", "assets/word-images/dec2026-p72/512/backache-b79009da04ca.webp"],
 ["floral", "çiçek desenli", "assets/word-images/dec2026-p72/512/floral-8ab9772d2904.webp"],
 ["sleep in", "geç kalkmak", "assets/word-images/dec2026-p06/512/kelime-2.webp"],
 ["note-taking", "not alma", "assets/word-images/dec2026-p07/512/kelime-9.webp"],
 ["classroom technology", "sınıf teknolojisi", "assets/word-images/dec2026-p71/512/classroom-technology-a68f5af5c7ba.webp"],
 ["record a video", "video kaydetmek", "assets/word-images/dec2026-p71/512/record-a-video-8bf29e161857.webp"],
 ["rise and shine", "uyanıp güne başlamak", "assets/word-images/dec2026-p70/512/rise-and-shine-adc22ba2bf88.webp"],
 ["folder", "klasör", "assets/word-images/dec2026-p70/512/folder-b0f4a9f7a8a0.webp"],
 ["delete", "silmek", "assets/word-images/dec2026-p70/512/delete-5f3a877152d4.webp"],
 ["homepage", "ana sayfa", "assets/word-images/dec2026-p70/512/homepage-6f5d891ffdda.webp"],
 ["time machine", "zaman makinesi", "assets/word-images/dec2026-p69/512/time-machine-efbfa5bf9c72.webp"],
 ["werewolf", "kurt adam", "assets/word-images/dec2026-p69/512/werewolf-821dc88a7d53.webp"],
 ["vampire", "vampir", "assets/word-images/dec2026-p69/512/vampire-bd8795a4397f.webp"],
 ["prayer room", "ibadet odası", "assets/word-images/dec2026-p69/512/prayer-room-3fb274495fb1.webp"],
 ["hide", "saklanmak", "assets/word-images/dec2026-p68/512/hide-b4541e963e8b.webp"],
 ["robotic camera", "robotik kamera", "assets/word-images/dec2026-p68/512/robotic-camera-f34362c2ed66.webp"],
 ["satellite imagery", "uydu görüntüleri", "assets/word-images/dec2026-p68/512/satellite-imagery-fbba7eefc210.webp"],
 ["romantic film", "romantik film", "assets/word-images/dec2026-p68/512/romantic-film-7a6bb39e4513.webp"],
 ["endangered animal", "nesli tehlikede olan hayvan", "0838"],
 ["destruction", "yıkım", "assets/word-images/dec2026-p67/512/destruction-b42b9d65ec5c.webp"],
 ["food source", "besin kaynağı", "assets/word-images/dec2026-p67/512/food-source-d5d72db9b1e3.webp"],
 ["conservationist", "doğa korumacısı", "assets/word-images/dec2026-p66/512/conservationist-9d1e31bcbf21.webp"],
 ["ecologist", "ekolog", "assets/word-images/dec2026-p66/512/ecologist-02349dc14bb0.webp"],
 ["donate", "bağış yapmak", "assets/word-images/dec2026-p66/512/donate-af87103bbe46.webp"],
 ["shelter", "barınak", "assets/word-images/dec2026-p66/512/shelter-77f8c2425579.webp"],
 ["high-tech gadget", "ileri teknoloji cihazı", "assets/word-images/dec2026-p65/512/high-tech-gadget-74c68f045b65.webp"],
 ["energy consumption", "enerji tüketimi", "assets/word-images/dec2026-p65/512/energy-consumption-5d01c798f119.webp"],
 ["injured wildlife", "yaralı yaban hayvanları", "assets/word-images/dec2026-p65/512/injured-wildlife-9e20e95be97c.webp"],
 ["workplace", "iş yeri", "assets/word-images/dec2026-p65/512/workplace-7540c498f90f.webp"],
 ["crew", "ekip", "assets/word-images/dec2026-p64/512/crew-8b7679444a4a.webp"],
 ["film industry", "film endüstrisi", "assets/word-images/dec2026-p64/512/film-industry-02f7bac1690f.webp"],
 ["filming technique", "çekim tekniği", "assets/word-images/dec2026-p64/512/filming-technique-8eb563b4668c.webp"],
 ["digital footprint", "dijital ayak izi", "assets/word-images/dec2026-p64/512/digital-footprint-1a274841a293.webp"],
 ["alien invasion", "uzaylı istilası", "assets/word-images/dec2026-p63/512/alien-invasion-eb0e5921fb69.webp"],
 ["clue", "ipucu", "assets/word-images/dec2026-p63/512/clue-3e298926fd04.webp"],
 ["film genre", "film türü", "assets/word-images/dec2026-p63/512/film-genre-0d3279023062.webp"],
 ["historical film", "tarihî film", "assets/word-images/dec2026-p63/512/historical-film-a10bb21f19d2.webp"],
 ["family film", "aile filmi", "assets/word-images/dec2026-p62/512/family-film-55f71041d79b.webp"],
 ["film cast", "oyuncu kadrosu", "assets/word-images/dec2026-p62/512/film-cast-f570d1c28a9b.webp"],
 ["film-maker", "film yapımcısı", "assets/word-images/dec2026-p62/512/film-maker-e1da773b5db6.webp"],
 ["musical", "müzikal", "assets/word-images/dec2026-p62/512/musical-f3e23a0de719.webp"],
 ["cartoon", "çizgi film", "2840"],
 ["comedy", "komedi", "assets/word-images/dec2026-p61/512/comedy.webp"],
 ["detective film", "polisiye film", "assets/word-images/dec2026-p61/512/detective-film.webp"],
 ["IT company", "bilişim şirketi", "assets/word-images/dec2026-p60/512/it-company-853d7fb0748f.webp"],
 ["news agency", "haber ajansı", "assets/word-images/dec2026-p60/512/news-agency-6e625fcbe94e.webp"],
 ["organise emails", "e-postaları düzenlemek", "assets/word-images/dec2026-p60/512/organise-emails-4fdf5a9d1ff9.webp"],
 ["virtual assistant", "sanal asistan", "assets/word-images/dec2026-p60/512/virtual-assistant-fe9d164cbeb3.webp"],
 ["cultural heritage", "kültürel miras", "assets/word-images/dec2026-p59/512/cultural-heritage-f510795f7d9d.webp"],
 ["filling", "iç harç", "assets/word-images/dec2026-p59/512/filling-05a1ce3dcd6c.webp"],
 ["food festival", "yemek festivali", "assets/word-images/dec2026-p59/512/food-festival-636d23798e7c.webp"],
 ["harvest festival", "hasat festivali", "assets/word-images/dec2026-p59/512/harvest-festival-74602e512247.webp"],
 ["My room is upstairs.", "Odam üst katta.", "assets/word-images/dec2026-p58/512/my-room-is-upstairs-eb79173620bf.webp"],
 ["Our sofa is new.", "Kanepemiz yeni.", "assets/word-images/dec2026-p58/512/our-sofa-is-new-4da9aab79ade.webp"],
 ["She is washing the dishes.", "O bulaşıkları yıkıyor.", "assets/word-images/dec2026-p58/512/she-is-washing-the-dishes-d160387c0920.webp"],
 ["We live in a cottage.", "Bir kır evinde yaşıyoruz.", "assets/word-images/dec2026-p58/512/we-live-in-a-cottage-f7d3bc137435.webp"],
 ["brush my hair", "saçımı fırçalamak", "assets/word-images/dec2026-p57/512/brush-my-hair-27a210acd1f4.webp"],
 ["decorative item", "dekoratif eşya", "assets/word-images/dec2026-p57/512/decorative-item-cb860b5039fd.webp"],
 ["brush my teeth", "dişlerimi fırçalamak", "0240"],
 ["appliance", "ev aleti", "assets/word-images/dec2026-p56/512/appliance-9772f8fcc4d5.webp"],
 ["family reunion", "aile buluşması", "assets/word-images/dec2026-p56/512/family-reunion-07d5b1fae403.webp"],
 ["feast", "ziyafet", "assets/word-images/dec2026-p56/512/feast-9ffa06d9c077.webp"],
 ["zero-energy building", "sıfır enerjili bina", "assets/word-images/dec2026-p56/512/zero-energy-building-938b0116e6d0.webp"],
 ["science lab", "bilim laboratuvarı", "assets/word-images/dec2026-p55/512/science-lab-685eca83b024.webp"],
 ["shopping centre", "alışveriş merkezi", "assets/word-images/dec2026-p55/512/shopping-centre-8d035e1ce887.webp"],
 ["villa", "villa", "assets/word-images/dec2026-p55/512/villa-a5c10fd8d9fe.webp"],
 ["grain", "tahıl", "assets/word-images/dec2026-p55/512/grain-8e2603e36688.webp"],
 ["full moon", "dolunay", "assets/word-images/dec2026-p54/512/full-moon-c9b73baa1e63.webp"],
 ["lentil", "mercimek", "assets/word-images/dec2026-p54/512/lentil-cbe71bb68fad.webp"],
 ["lamb chop", "kuzu pirzola", "assets/word-images/dec2026-p54/512/lamb-chop-49a33939224b.webp"],
 ["kebab", "kebap", "assets/word-images/dec2026-p54/512/kebab-a2fe73610258.webp"],
 ["marine pollution", "deniz kirliliği", "assets/word-images/dec2026-p53/512/marine-pollution.webp"],
 ["overfishing", "aşırı balık avlama", "assets/word-images/dec2026-p53/512/overfishing.webp"],
 ["fingerprint", "parmak izi", "assets/word-images/dec2026-p53/512/fingerprint.webp"],
 ["independence","bağımsızlık","6061"],
 ["Ankara","Ankara","6062"],
 ["Can we visit the palace?","Sarayı ziyaret edebilir miyiz?","6063"],
 ["native language","ana dil","6064"],
 ["What languages can you speak?","Hangi dilleri konuşabilirsin?","6065"],
 ["He does not leave home early.","O evden erken çıkmaz.","6066"],
 ["How often do you go shopping?","Ne sıklıkla alışverişe gidersin?","6067"],
 ["chaotic","karmaşık","6068"],
 ["She is not old enough to drive.","Araba kullanacak yaşta değil.","6069"],
 ["That sounds wonderful.","Kulağa harika geliyor.","6070"],
 ["advise","tavsiyede bulunmak","6071"],
 ["digital marketer","dijital pazarlamacı","6072"],
 ["Do you board at your school?","Okulunda yatılı mı kalıyorsun?","6073"],
 ["educational system","eğitim sistemi","6074"],
 ["How often does the coding club meet?","Kodlama kulübü ne sıklıkla toplanıyor?","6075"],
 ["I sometimes worry before quizzes.","Kısa sınavlardan önce bazen kaygılanırım.","6076"],
 ["in a rush","acele içinde","6077"],
 ["literature","edebiyat","6078"],
 ["lower secondary school","ortaokul","6079"],
 ["manage exam anxiety","sınav kaygısını yönetmek","6080"],
 ["preschool","okul öncesi eğitim kurumu","6081"],
 ["primary school","ilkokul","6082"],
 ["private school","özel okul","6083"],
 ["perfectionist","mükemmeliyetçi","6084"],
 ["gymnastics","jimnastik","6032"],
 ["laboratory work","laboratuvar çalışması","6033"],
 ["literature club","edebiyat kulübü","6034"],
 ["locker room","soyunma odası","6035"],
 ["miss the school bus","okul servisini kaçırmak","6036"],
 ["nursery","kreş","6037"],
 ["quiz","kısa sınav","6038"],
 ["rugby","ragbi","6039"],
 ["school concert","okul konseri","6040"],
 ["school meals","okul yemekleri","6041"],
 ["sculpture","heykel sanatı","6042"],
 ["tennis court","tenis kortu","6043"],
 ["volleyball","voleybol","6044"],
 ["volunteering club","gönüllülük kulübü","6045"],
 ["experience","deneyimlemek","6046"],
 ["English","İngilizce; İngiliz","6047"],
 ["German","Almanca; Alman","6048"],
 ["Turkish","Türkçe; Türk","6049"],
 ["should","-meli/-malı","6050"],
 ["battery","pil","6051"],
 ["brainstorming","beyin fırtınası","6052"],
 ["Could you switch off the projector?","Projektörü kapatabilir misin?","6053"],
 ["analyse","analiz etmek","6054"],
 ["school brochure","okul tanıtım broşürü","6055"],
 ["spelling bee club","heceleme yarışması kulübü","6056"],
 ["teacher support","öğretmen desteği","6057"],
 ["vocational school","meslek okulu","6058"],
 ["The canteen opens at noon.","Yemekhane öğlen açılır.","6059"],
 ["Could I borrow your keyboard for a minute?","Klavyeni bir dakikalığına ödünç alabilir miyim?","6060"],
 ["Good afternoon!","İyi günler!","1740"],
 ["grey","gri","0008"],
 ["log in","oturum açmak","0881"],
 ["log out","oturumu kapatmak","2084"],
 ["do household chores","ev işlerini yapmak","assets/word-images/dec2026-p05/512/kelime-6.webp"],
 ["jogging","hafif tempoda koşu","assets/word-images/dec2026-p06/512/kelime-3.webp"],
 ["run errands","günlük ayak işlerini yapmak","assets/word-images/dec2026-p08/512/kelime-5.webp"],
 ["receipt","alışveriş fişi","assets/word-images/learning-v1/receipt-41f21672.webp"],
 ["seem","gibi görünmek","2473"],
 ["I am full, thank you.","Doydum, teşekkür ederim.","assets/word-images/learning-v1/i-am-full-thank-you-3743e48a.webp"],
 ["zero","sıfır","6001"],
 ["after-school club","ders sonrası kulüp","6002"],
 ["agricultural school","tarım okulu","6003"],
 ["basketball court","basketbol sahası","6004"],
 ["badminton","badminton","6005"],
 ["boarding school","yatılı okul","6006"],
 ["coding club","kodlama kulübü","6007"],
 ["courtyard","avlu","6008"],
 ["diploma","diploma","6009"],
 ["anxiety","kaygı","6010"],
 ["anxious","kaygılı","6011"],
 ["classwork","sınıf içi çalışma","6012"],
 ["fine arts school","güzel sanatlar okulu","6013"],
 ["food technology room","gıda teknolojisi dersliği","6014"],
 ["forest school","orman okulu","6015"],
 ["graduate","mezun olmak","6016"],
 ["academic studies","akademik çalışmalar","6017"],
 ["extracurricular activity","ders dışı etkinlik","6018"],
 ["Does your school offer evening classes?","Okulunuz akşam dersleri veriyor mu?","6019"],
 ["catch up","sohbet edip birbirinden haber almak","6020"],
 ["global citizen","küresel vatandaş","6021"],
 ["stylish","şık","6022"],
 ["documentary","belgesel","6023"],
 ["habitat loss","yaşam alanı kaybı","6024"],
 ["space exploration","uzay keşfi","6025"],
 ["business office","iş ofisi","6026"],
 ["content creator","içerik üreticisi","6027"],
 ["fluently","akıcı biçimde","6028"],
 ["defend clients","müvekkilleri savunmak","6029"],
 ["You look great.","Harika görünüyorsun.","6030"],
 ["check IDs","kimlikleri kontrol etmek","6031"],
 ["chick","yavru kuş","assets/word-images/dec2026-p52/512/chick-c5ad4194a25c.webp"],
 ["deer","geyik","assets/word-images/dec2026-p52/512/deer-69f0e31cd76e.webp"],
 ["fishing net","balık ağı","assets/word-images/dec2026-p52/512/fishing-net-f8799ac1b06d.webp"],
 ["woodland","ağaçlık alan","assets/word-images/dec2026-p52/512/woodland-1fdec8ef174c.webp"],
 ["grassland","otlak","assets/word-images/dec2026-p51/512/grassland-0651d4614777.webp"],
 ["icy region","buzlu bölge","assets/word-images/dec2026-p51/512/icy-region-4cf875a3a585.webp"],
 ["rainforest","yağmur ormanı","assets/word-images/dec2026-p51/512/rainforest-8844341c536d.webp"],
 ["rocky area","kayalık alan","assets/word-images/dec2026-p51/512/rocky-area-00ee1f2f9801.webp"],
 ["Asian elephant","Asya fili","assets/word-images/dec2026-p50/512/asian-elephant-7d949f28e990.webp"],
 ["dolphin","yunus","assets/word-images/dec2026-p50/512/dolphin-13deb246ffcd.webp"],
 ["great white shark","büyük beyaz köpek balığı","assets/word-images/dec2026-p50/512/great-white-shark-fcd432cf3cff.webp"],
 ["polar bear","kutup ayısı","assets/word-images/dec2026-p50/512/polar-bear-1eb0fbfcbcb5.webp"],
 ["cheetah","çita","assets/word-images/dec2026-p49/512/cheetah-d3ca20efa4a3.webp"],
 ["chimpanzee","şempanze","assets/word-images/dec2026-p49/512/chimpanzee-8850d528088a.webp"],
 ["panda","panda","assets/word-images/dec2026-p49/512/panda-f371a16a972d.webp"],
 ["sea turtle","deniz kaplumbağası","assets/word-images/dec2026-p49/512/sea-turtle-baee9d585c4f.webp"],
 ["rural life","kırsal yaşam","assets/word-images/dec2026-p48/512/rural-life-e427d237a0b1.webp"],
 ["vegetarian","vejetaryen","assets/word-images/dec2026-p48/512/vegetarian-a8e2714d204d.webp"],
 ["air pollution","hava kirliliği","assets/word-images/dec2026-p48/512/air-pollution-63091db9bceb.webp"],
 ["stall","satış tezgâhı","assets/word-images/dec2026-p48/512/stall-619c00d8377b.webp"],
 ["pastry","hamur işi","assets/word-images/dec2026-p47/512/pastry-ce54481e5247.webp"],
 ["seafood","deniz ürünleri","assets/word-images/dec2026-p47/512/seafood-acbb965566ff.webp"],
 ["stew","sulu yemek","assets/word-images/dec2026-p47/512/stew-18067e1b4086.webp"],
 ["vinegar","sirke","assets/word-images/dec2026-p47/512/vinegar-be1456a182b4.webp"],
 ["spice","baharat","2600"],
 ["mooncake","ay keki","assets/word-images/dec2026-p46/512/mooncake-8c4298237c6a.webp"],
 ["noodle","erişte","assets/word-images/dec2026-p46/512/noodle-f03b4f65fe17.webp"],
 ["sweetcorn","tatlı mısır","assets/word-images/dec2026-p46/512/sweetcorn-cb438c26b63c.webp"],
 ["soy sauce","soya sosu","assets/word-images/dec2026-p46/512/soy-sauce-10408b025d0c.webp"],
 ["mushroom","mantar","assets/word-images/dec2026-p45/512/mushroom-b798ffce9577.webp"],
 ["pineapple","ananas","assets/word-images/dec2026-p45/512/pineapple-10a5446e8560.webp"],
 ["salmon","somon","assets/word-images/dec2026-p45/512/salmon-21d2370d6801.webp"],
 ["tacos","tako","assets/word-images/dec2026-p45/512/tacos-eef8968399dc.webp"],
 ["I study twice a week.","Haftada iki kez ders çalışırım.","assets/word-images/dec2026-p44/512/i-study-twice-a-week-b22f89c8a8b8.webp"],
 ["We rarely watch television.","Nadiren televizyon izleriz.","assets/word-images/dec2026-p44/512/we-rarely-watch-television-69bb103187d4.webp"],
 ["What time does he get up?","O saat kaçta kalkar?","assets/word-images/dec2026-p44/512/what-time-does-he-get-up-1d1ab18544dc.webp"],
 ["Do you walk to school every day?","Her gün okula yürür müsün?","assets/word-images/dec2026-p44/512/do-you-walk-to-school-every-day-a4136f1c68cc.webp"],
 ["occasionally","ara sıra","assets/word-images/dec2026-p43/512/occasionally-769a98d169ca.webp"],
 ["spontaneously","kendiliğinden","assets/word-images/dec2026-p43/512/spontaneously-b4023c15e15f.webp"],
 ["valuable information","değerli bilgi","assets/word-images/dec2026-p43/512/valuable-information-82471fa78a8f.webp"],
 ["study routine","ders çalışma düzeni","assets/word-images/dec2026-p42/512/study-routine-2c99b0f47319.webp"],
 ["twice a week","haftada iki kez","assets/word-images/dec2026-p42/512/twice-a-week-c7804ac78493.webp"],
 ["well-being","iyi olma hâli","assets/word-images/dec2026-p42/512/well-being-f7d78655c9ea.webp"],
 ["well-being","iyi oluş","assets/word-images/dec2026-p42/512/well-being-f7d78655c9ea.webp"],
 ["work on","üzerinde çalışmak","assets/word-images/dec2026-p42/512/work-on-288f6d6f7234.webp"],
 ["at weekends","hafta sonları","assets/word-images/dec2026-p41/512/at-weekends-141fe5e0967d.webp"],
 ["in the mornings","sabahları","assets/word-images/dec2026-p41/512/in-the-mornings-20b6b7701703.webp"],
 ["on weekdays","hafta içi","assets/word-images/dec2026-p41/512/on-weekdays-8f246b50f895.webp"],
 ["every day","her gün","assets/word-images/dec2026-p41/512/every-day-dc06fbfc48a3.webp"],
 ["tourist attraction","turistik cazibe merkezi","assets/word-images/dec2026-p40/512/tourist-attraction-bfbc0a083098.webp"],
 ["academic skills","akademik beceriler","assets/word-images/dec2026-p40/512/academic-skills-f4b6bf4e979d.webp"],
 ["explore","keşfe çıkmak","assets/word-images/dec2026-p40/512/explore-fa3763d09427.webp"],
 ["go unnoticed","fark edilmemek","assets/word-images/dec2026-p39/512/go-unnoticed-639b888cd63f.webp"],
 ["physical appearance","dış görünüş","assets/word-images/dec2026-p39/512/physical-appearance-2227730d47a8.webp"],
 ["save","kurtarmak","assets/word-images/dec2026-p39/512/save-8256852d437c.webp"],
 ["shop","alışveriş yapmak","assets/word-images/dec2026-p39/512/shop-a575dfcca247.webp"],
 ["fictional character","kurgu karakteri","assets/word-images/dec2026-p38/512/fictional-character-618a449c36c0.webp"],
 ["good-looking","hoş görünümlü","assets/word-images/dec2026-p38/512/good-looking-c383482e9edb.webp"],
 ["tongue","dil","assets/word-images/dec2026-p38/512/tongue-44870d473793.webp"],
 ["plump","balık etli","assets/word-images/dec2026-p37/512/plump-800059f91cf7.webp"],
 ["slim","ince yapılı","assets/word-images/dec2026-p37/512/slim-0eb51151907f.webp"],
 ["switch off","kapatmak","assets/word-images/dec2026-p37/512/switch-off-9e39219c2821.webp"],
 ["switch on","açmak","assets/word-images/dec2026-p37/512/switch-on-f64e1140583a.webp"],
 ["fair skin","açık ten","assets/word-images/dec2026-p36/512/fair-skin-a504b5cf1955.webp"],
 ["look like","benzemek","assets/word-images/dec2026-p36/512/look-like-10f87aea6f20.webp"],
 ["moody","değişken ruh hâlli","assets/word-images/dec2026-p36/512/moody-5bbc22ce4ecb.webp"],
 ["pale","soluk","assets/word-images/dec2026-p36/512/pale-4468af63f8bc.webp"],
 ["Turkmen","Türkmen / Türkmence","assets/word-images/dec2026-p35/512/turkmen-366359f017e5.webp"],
 ["medium-height","orta boylu","assets/word-images/dec2026-p35/512/medium-height-92781f55eb9b.webp"],
 ["well-built","yapılı","assets/word-images/dec2026-p35/512/well-built-eef5967a96f7.webp"],
 ["memorable","unutulmaz","assets/word-images/dec2026-p35/512/memorable-7d66a86c35f4.webp"],
 ["Polish","Polonyalı / Lehçe","assets/word-images/dec2026-p22/512/polish-eaa355dcd394.webp"],
 ["street food","sokak lezzetleri","assets/word-images/dec2026-p34/512/street-food-f354f6fb5e6e.webp"],
 ["duck","ördek eti","assets/word-images/dec2026-p34/512/duck-baa11f9ce88b.webp"],
 ["fair","fuar","assets/word-images/dec2026-p34/512/fair-889563e45ead.webp"],
 ["cold","soğuk algınlığı","assets/word-images/dec2026-p34/512/cold-eab00f5ae7d8.webp"],
 ["Azerbaijani","Azerbaycanlı / Azerbaycan Türkçesi","assets/word-images/dec2026-p33/512/azerbaijani-b4e12d6cbdec.webp"],
 ["Kazakh","Kazak / Kazakça","assets/word-images/dec2026-p33/512/kazakh-0ff77d77c8ce.webp"],
 ["Kyrgyz","Kırgız / Kırgızca","assets/word-images/dec2026-p33/512/kyrgyz-3f5a1f219bc8.webp"],
 ["Uzbek","Özbek / Özbekçe","assets/word-images/dec2026-p33/512/uzbek-2e94490f5196.webp"],
 ["Norwegian","Norveçli / Norveççe","assets/word-images/dec2026-p32/512/norwegian-d93766aace32.webp"],
 ["Hungarian","Macar / Macarca","assets/word-images/dec2026-p32/512/hungarian-77fe31ad4ebc.webp"],
 ["Thai","Taylandlı / Tayca","assets/word-images/dec2026-p32/512/thai-abc5d1d775cc.webp"],
 ["Hungarian","Macar","assets/word-images/dec2026-p32/512/hungarian-77fe31ad4ebc.webp"],
 ["Bulgaria","Bulgaristan","assets/word-images/dec2026-p31/512/bulgaria-b39361f8e36d.webp"],
 ["South Korean","Güney Koreli","assets/word-images/dec2026-p31/512/south-korean-0e233b581e82.webp"],
 ["Chilean","Şilili","assets/word-images/dec2026-p31/512/chilean-2204ca6f37cf.webp"],
 ["Peruvian","Perulu","assets/word-images/dec2026-p31/512/peruvian-faa6c863e665.webp"],
 ["Chile","Şili","assets/word-images/dec2026-p30/512/chile-791d58003aa6.webp"],
 ["Peru","Peru","assets/word-images/dec2026-p30/512/peru-4394a61f7b06.webp"],
 ["Thailand","Tayland","assets/word-images/dec2026-p30/512/thailand-7ad20bc50433.webp"],
 ["Hungary","Macaristan","assets/word-images/dec2026-p30/512/hungary-f81b18c5add1.webp"],
 ["Lima","Lima","assets/word-images/dec2026-p29/512/lima-b554c648cf06.webp"],
 ["Tashkent","Taşkent","assets/word-images/dec2026-p29/512/tashkent-5df8bf31f7b0.webp"],
 ["Lefkoşa","Lefkoşa","assets/word-images/dec2026-p29/512/lefkosa-691f0d198eb5.webp"],
 ["Norway","Norveç","assets/word-images/dec2026-p29/512/norway-cc25824e91ad.webp"],
 ["Ashgabat","Aşkabat","assets/word-images/dec2026-p28/512/ashgabat-4e68a3b4c6f5.webp"],
 ["Bishkek","Bişkek","assets/word-images/dec2026-p28/512/bishkek-30aa9ae6ab7b.webp"],
 ["Warsaw","Varşova","assets/word-images/dec2026-p28/512/warsaw-b78780321063.webp"],
 ["Santiago","Santiago","assets/word-images/dec2026-p28/512/santiago-5f8278ead624.webp"],
 ["Baku","Bakü","assets/word-images/dec2026-p27/512/baku-85521ea67c6f.webp"],
 ["Bangkok","Bangkok","assets/word-images/dec2026-p27/512/bangkok-2bf91a9efc24.webp"],
 ["Budapest","Budapeşte","assets/word-images/dec2026-p27/512/budapest-61619965664f.webp"],
 ["Astana","Astana","assets/word-images/dec2026-p27/512/astana-e492dee220c2.webp"],
 ["annual school fair","yıllık okul şenliği","assets/word-images/dec2026-p26/512/annual-school-fair-133753989bed.webp"],
 ["accountant","muhasebeci","assets/word-images/dec2026-p26/512/accountant-db539c9db72c.webp"],
 ["location","konum","assets/word-images/dec2026-p26/512/location-a52f33a43a23.webp"],
 ["He seems calm.","O sakin görünüyor.","1434"],
 ["giant","devasa","assets/word-images/dec2026-p25/512/giant-25ee8e9e6ed2.webp"],
 ["surf the Net","internette gezinmek","assets/word-images/dec2026-p25/512/surf-the-net-403ab510b9da.webp"],
 ["respect","saygı","assets/word-images/dec2026-p24/512/respect-2e4affdeabf6.webp"],
 ["bitter","acımsı","assets/word-images/dec2026-p24/512/bitter-8a8c142524b0.webp"],
 ["chin","çene ucu","assets/word-images/dec2026-p24/512/chin-9cc47a79b823.webp"],
 ["crispy","çıtır","1513"],
 ["melt","erimek","2134"],
 ["noise","kirliliğe yol açan gürültü","assets/word-images/dec2026-p23/512/noise-b4dc157ea197.webp"],
 ["actor","oyuncu","assets/word-images/dec2026-p23/512/actor-bc7d45f89ec5.webp"],
 ["actress","kadın oyuncu","assets/word-images/dec2026-p23/512/actress-86de8700936e.webp"],
 ["outfit","kombin","assets/word-images/dec2026-p23/512/outfit-577de192fd46.webp"],
 ["Danish","Danimarkalı","assets/word-images/dec2026-p22/512/danish-1f48b40f2136.webp"],
 ["Dutch","Hollandalı","assets/word-images/dec2026-p22/512/dutch-6cd608e64464.webp"],
 ["Polish","Polonyalı","assets/word-images/dec2026-p22/512/polish-eaa355dcd394.webp"],
 ["population","popülasyon","assets/word-images/dec2026-p22/512/population-be7a689a25d4.webp"],
 ["What are you doing now?","Şu anda ne yapıyorsun?","assets/word-images/dec2026-p22/512/what-are-you-doing-now-c05dc4d1225c.webp"],
 ["clever","akıllı","1472"],
 ["Congratulations on your success!","Başarını kutlarım!","1492"],
 ["Swedish","İsveçli","2639"],
 ["jungle","tropikal sık orman","2029"],
 ["audience","izleyici","0804"],
 ["art club","görsel sanatlar kulübü","1370"],
 ["bracelet","bileklik","0639"],
 ["cap","siperlikli şapka","1451"],
 ["cottage","küçük kır evi","0215"],
 ["running","koşu","0357"],
 ["snowboarding","kar sörfü","2570"],
 ["trekking","uzun doğa yürüyüşü","2769"],
 ["airport","havaalanı","1353"],
 ["generation","nesil","0753"],
 ["Where do you come from?","Nerelisin?","0976"],
 ["engage in","katılmak","2263"],
 ["pretty","güzel","0245"],
 ["chill out","rahatlamak","2394"],
 ["the Underground","metro","0676"],
 ["lend a hand","yardım etmek","1149"],
 ["conduct experiments","deney yapmak","1545"],
 ["powerful","güçlü","0581"],
 ["coconut","Hindistan cevizi","assets/word-images/dec2026-p18/512/kelime-1.webp"],
 ["condiment","çeşni","assets/word-images/dec2026-p18/512/kelime-2.webp"],
 ["corn husk","mısır kabuğu","assets/word-images/dec2026-p18/512/kelime-3.webp"],
 ["couscous","kuskus","assets/word-images/dec2026-p18/512/kelime-4.webp"],
 ["crack","kırmak","assets/word-images/dec2026-p18/512/kelime-5.webp"],
 ["cream","krema","assets/word-images/dec2026-p18/512/kelime-6.webp"],
 ["curry","köri soslu yemek","assets/word-images/dec2026-p18/512/kelime-7.webp"],
 ["dumpling","hamur mantısı","assets/word-images/dec2026-p18/512/kelime-8.webp"],
 ["falafel","falafel","assets/word-images/dec2026-p18/512/kelime-9.webp"],
 ["herb","aromatik ot","assets/word-images/dec2026-p16/512/kelime-4.webp"],
 ["lessen","azaltmak","0785"],
 ["intelligent","zeki","1472"],
 ["smart","zeki","1472"],
 ["canteen","yemekhane","2099"],
 ["staffroom","öğretmenler odası","2659"],
 ["artificial intelligence (AI)","yapay zekâ","0788"],
 ["courageous","cesur","0939"],
 ["glove","eldiven","1728"],
 ["bike","bisiklet","1404"],
 ["motorbike","motosiklet","0670"],
 ["aubergine","patlıcan","assets/word-images/dec2026-p16/512/kelime-1.webp"],
 ["burger","burger","assets/word-images/dec2026-p16/512/kelime-2.webp"],
 ["cereal","tahıl / kahvaltılık gevrek","assets/word-images/dec2026-p16/512/kelime-3.webp"],
 ["aromatic herbs","aromatik otlar","assets/word-images/dec2026-p16/512/kelime-4.webp"],
 ["bakery product","fırın ürünü","assets/word-images/dec2026-p16/512/kelime-5.webp"],
 ["bean sauce","fasulye sosu","assets/word-images/dec2026-p16/512/kelime-6.webp"],
 ["shower","duş","assets/word-images/dec2026-p16/512/kelime-7.webp"],
 ["utility room","hizmet odası","assets/word-images/dec2026-p16/512/kelime-8.webp"],
 ["Their kitchen is spacious.","Onların mutfağı ferah.","assets/word-images/dec2026-p16/512/kelime-9.webp"],
 ["spacious","ferah","assets/word-images/dec2026-p16/512/kelime-9.webp"],
 ["wash the laundry","çamaşır yıkamak","0901"],
 ["barbecue","barbekü","1385"],
 ["hall","hol","assets/word-images/dec2026-p15/512/kelime-1.webp"],
 ["hoover","elektrikli süpürge","assets/word-images/dec2026-p15/512/kelime-2.webp"],
 ["Is he ironing his shirt?","O gömleğini ütülüyor mu?","assets/word-images/dec2026-p15/512/kelime-3.webp"],
 ["penthouse","çatı katı dairesi","assets/word-images/dec2026-p15/512/kelime-4.webp"],
 ["prepare the table","sofrayı hazırlamak","assets/word-images/dec2026-p15/512/kelime-5.webp"],
 ["rug","kilim / küçük halı","assets/word-images/dec2026-p15/512/kelime-6.webp"],
 ["semi-detached house","ikiz ev","assets/word-images/dec2026-p15/512/kelime-7.webp"],
 ["terraced house","sıra ev","assets/word-images/dec2026-p15/512/kelime-8.webp"],
 ["tidy up","ortalığı toplamak","assets/word-images/dec2026-p15/512/kelime-9.webp"],
 ["living room","oturma odası","2544"],
 ["basin","lavabo","2538"],
 ["bathtub","küvet","assets/word-images/dec2026-p14/512/kelime-2.webp"],
 ["bedside table","komodin","assets/word-images/dec2026-p14/512/kelime-3.webp"],
 ["block of flats","apartman","assets/word-images/dec2026-p14/512/kelime-4.webp"],
 ["bungalow","tek katlı ev","assets/word-images/dec2026-p14/512/kelime-5.webp"],
 ["detached house","müstakil ev","assets/word-images/dec2026-p14/512/kelime-6.webp"],
 ["cooker","ocaklı fırın","assets/word-images/dec2026-p14/512/kelime-7.webp"],
 ["cushion","minder","assets/word-images/dec2026-p14/512/kelime-8.webp"],
 ["freezer","dondurucu","assets/word-images/dec2026-p14/512/kelime-9.webp"],
 ["He works in a laboratory.","O bir laboratuvarda çalışır.","assets/word-images/dec2026-p13/512/kelime-1.webp"],
 ["pharmacist","eczacı","assets/word-images/dec2026-p13/512/kelime-2.webp"],
 ["photographer","fotoğrafçı","assets/word-images/dec2026-p13/512/kelime-3.webp"],
 ["photography studio","fotoğraf stüdyosu","assets/word-images/dec2026-p13/512/kelime-4.webp"],
 ["psychologist","psikolog","assets/word-images/dec2026-p13/512/kelime-5.webp"],
 ["security guard","güvenlik görevlisi","assets/word-images/dec2026-p13/512/kelime-6.webp"],
 ["She designs buildings.","O binalar tasarlar.","assets/word-images/dec2026-p13/512/kelime-7.webp"],
 ["law firm","hukuk bürosu","assets/word-images/dec2026-p13/512/kelime-8.webp"],
 ["report news","haber aktarmak","assets/word-images/dec2026-p13/512/kelime-9.webp"],
 ["report","haber vermek","assets/word-images/dec2026-p13/512/kelime-9.webp"],
 ["shoot","fotoğraf çekmek","assets/word-images/dec2026-p04/512/kelime-1.webp"],
 ["shoot photos","fotoğraf çekmek","assets/word-images/dec2026-p04/512/kelime-1.webp"],
 ["research","araştırmak","assets/word-images/dec2026-p12/512/kelime-7.webp"],
 ["She works at a bank.","O bir bankada çalışır.","assets/word-images/dec2026-p12/512/kelime-4.webp"],
 ["architect","mimar","assets/word-images/dec2026-p12/512/kelime-1.webp"],
 ["architecture firm","mimarlık şirketi","assets/word-images/dec2026-p12/512/kelime-2.webp"],
 ["bank","banka","assets/word-images/dec2026-p12/512/kelime-3.webp"],
 ["bank clerk","banka memuru","assets/word-images/dec2026-p12/512/kelime-4.webp"],
 ["clinic","klinik","assets/word-images/dec2026-p12/512/kelime-5.webp"],
 ["computer programmer","bilgisayar programcısı","assets/word-images/dec2026-p12/512/kelime-6.webp"],
 ["conduct research","araştırma yapmak","assets/word-images/dec2026-p12/512/kelime-7.webp"],
 ["business person","iş insanı","assets/word-images/dec2026-p12/512/kelime-8.webp"],
 ["accounting firm","muhasebe şirketi","assets/word-images/dec2026-p12/512/kelime-9.webp"],
 ["design buildings","bina tasarlamak","assets/word-images/dec2026-p12/512/kelime-1.webp"],
 ["develop software","yazılım geliştirmek","assets/word-images/dec2026-p12/512/kelime-6.webp"],
 ["outgoing","dışa dönük","assets/word-images/dec2026-p11/512/kelime-1.webp"],
 ["pirate","korsan","assets/word-images/dec2026-p11/512/kelime-2.webp"],
 ["principal","okul müdürü","assets/word-images/dec2026-p11/512/kelime-3.webp"],
 ["shy","utangaç","assets/word-images/dec2026-p11/512/kelime-4.webp"],
 ["tan","bronz tenli","assets/word-images/dec2026-p11/512/kelime-5.webp"],
 ["vintage shop","vintage eşya dükkânı","assets/word-images/dec2026-p11/512/kelime-6.webp"],
 ["worried","endişeli","assets/word-images/dec2026-p11/512/kelime-7.webp"],
 ["cheerful","neşeli","assets/word-images/dec2026-p11/512/kelime-8.webp"],
 ["careless","dikkatsiz","assets/word-images/dec2026-p11/512/kelime-9.webp"],
 ["She is too shy to speak.","Konuşamayacak kadar utangaç.","assets/word-images/dec2026-p11/512/kelime-4.webp"],
 ["tan skin","bronz ten","assets/word-images/dec2026-p11/512/kelime-5.webp"],
 ["She looks cheerful.","O neşeli görünüyor.","assets/word-images/dec2026-p11/512/kelime-8.webp"],
 ["confident","özgüvenli","assets/word-images/dec2026-p10/512/kelime-1.webp"],
 ["elderly","ileri yaşta","assets/word-images/dec2026-p10/512/kelime-2.webp"],
 ["fairy","peri","assets/word-images/dec2026-p10/512/kelime-3.webp"],
 ["forgetful","unutkan","assets/word-images/dec2026-p10/512/kelime-4.webp"],
 ["fur","kürk","assets/word-images/dec2026-p10/512/kelime-5.webp"],
 ["gentle","yumuşak huylu","assets/word-images/dec2026-p10/512/kelime-6.webp"],
 ["headband","saç bandı","assets/word-images/dec2026-p10/512/kelime-7.webp"],
 ["He has curly hair.","Onun kıvırcık saçları var.","assets/word-images/dec2026-p10/512/kelime-8.webp"],
 ["He is tall enough to reach the shelf.","Rafa ulaşacak kadar uzun boylu.","assets/word-images/dec2026-p10/512/kelime-9.webp"],
 ["dark hair","koyu saç","assets/word-images/dec2026-p09/512/kelime-9.webp"],
 ["social events","sosyal etkinlikler","assets/word-images/dec2026-p09/512/kelime-1.webp"],
 ["stay focused","odaklanmış kalmak","assets/word-images/dec2026-p09/512/kelime-2.webp"],
 ["take clothes off","kıyafetleri çıkarmak","assets/word-images/dec2026-p09/512/kelime-3.webp"],
 ["take the bus","otobüse binmek","assets/word-images/dec2026-p09/512/kelime-4.webp"],
 ["walk to school","okula yürümek","assets/word-images/dec2026-p09/512/kelime-5.webp"],
 ["watch TV series","dizi izlemek","assets/word-images/dec2026-p09/512/kelime-6.webp"],
 ["well-balanced breakfast","dengeli kahvaltı","assets/word-images/dec2026-p09/512/kelime-7.webp"],
 ["blond","sarışın","assets/word-images/dec2026-p09/512/kelime-8.webp"],
 ["brunette","koyu saçlı","assets/word-images/dec2026-p09/512/kelime-9.webp"],
 ["watch","izlemek","assets/word-images/dec2026-p09/512/kelime-6.webp"],
 ["take notes","not almak","assets/word-images/dec2026-p07/512/kelime-9.webp"],
 ["keep up with","ayak uydurmak","assets/word-images/dec2026-p08/512/kelime-1.webp"],
 ["make time for","zaman ayırmak","assets/word-images/dec2026-p08/512/kelime-2.webp"],
 ["manage time","zamanı yönetmek","assets/word-images/dec2026-p08/512/kelime-3.webp"],
 ["physical exercise","fiziksel egzersiz","assets/word-images/dec2026-p08/512/kelime-4.webp"],
 ["run errands","günlük işleri halletmek","assets/word-images/dec2026-p08/512/kelime-5.webp"],
 ["set goals","hedef belirlemek","assets/word-images/dec2026-p08/512/kelime-6.webp"],
 ["She reads carefully.","O dikkatlice okur.","assets/word-images/dec2026-p08/512/kelime-7.webp"],
 ["respond to","yanıt vermek","assets/word-images/dec2026-p08/512/kelime-8.webp"],
 ["plan","planlamak","1176"],
 ["leave home","evden çıkmak","assets/word-images/dec2026-p07/512/kelime-1.webp"],
 ["leave school","okuldan ayrılmak","assets/word-images/dec2026-p07/512/kelime-2.webp"],
 ["make a mistake","hata yapmak","assets/word-images/dec2026-p07/512/kelime-3.webp"],
 ["make an effort","çaba göstermek","assets/word-images/dec2026-p07/512/kelime-4.webp"],
 ["make my bed","yatağımı toplamak","assets/word-images/dec2026-p07/512/kelime-5.webp"],
 ["neatly","düzenli biçimde","assets/word-images/dec2026-p07/512/kelime-6.webp"],
 ["put clothes on","kıyafet giymek","assets/word-images/dec2026-p07/512/kelime-7.webp"],
 ["set an alarm","alarm kurmak","assets/word-images/dec2026-p07/512/kelime-8.webp"],
 ["She takes notes in class.","O derste not alır.","assets/word-images/dec2026-p07/512/kelime-9.webp"],
 ["recharge","yeniden şarj etmek","assets/word-images/dec2026-p05/512/kelime-2.webp"],
 ["return home","eve dönmek","assets/word-images/dec2026-p04/512/kelime-6.webp"],
 ["have a bath","banyo yapmak","assets/word-images/dec2026-p06/512/kelime-1.webp"],
 ["have a lie-in","geç kalkmak","assets/word-images/dec2026-p06/512/kelime-2.webp"],
 ["jogging","hafif tempolu koşu","assets/word-images/dec2026-p06/512/kelime-3.webp"],
 ["in a hurry","aceleyle","assets/word-images/dec2026-p06/512/kelime-4.webp"],
 ["get back to","bir işe geri dönmek","assets/word-images/dec2026-p06/512/kelime-5.webp"],
 ["extracurricular activities","ders dışı etkinlikler","assets/word-images/dec2026-p06/512/kelime-6.webp"],
 ["check","kontrol etmek","assets/word-images/dec2026-p06/512/kelime-7.webp"],
 ["do a task","görev yapmak","assets/word-images/dec2026-p06/512/kelime-8.webp"],
 ["I usually wake up early.","Genellikle erken uyanırım.","assets/word-images/dec2026-p06/512/kelime-9.webp"],
 ["I need to get back to studying.","Ders çalışmaya geri dönmem gerekiyor.","assets/word-images/dec2026-p06/512/kelime-5.webp"],
 ["casual clothes","gündelik kıyafetler","assets/word-images/dec2026-p05/512/kelime-1.webp"],
 ["charge","şarj etmek","assets/word-images/dec2026-p05/512/kelime-2.webp"],
 ["check messages","mesajları kontrol etmek","assets/word-images/dec2026-p05/512/kelime-3.webp"],
 ["clean my face","yüzümü temizlemek","0212"],
 ["comb my hair","saçımı taramak","assets/word-images/dec2026-p05/512/kelime-5.webp"],
 ["do household chores","ev işleri yapmak","assets/word-images/dec2026-p05/512/kelime-6.webp"],
 ["get out of bed","yataktan kalkmak","assets/word-images/dec2026-p05/512/kelime-7.webp"],
 ["go swimming","yüzmeye gitmek","assets/word-images/dec2026-p05/512/kelime-8.webp"],
 ["have a break","mola vermek","1139"],
 ["attend lectures","derslere katılmak","assets/word-images/dec2026-p04/512/kelime-8.webp"],
 ["take photos","fotoğraf çekmek","assets/word-images/dec2026-p04/512/kelime-1.webp"],
 ["tourist spots","turistik noktalar","assets/word-images/dec2026-p04/512/kelime-2.webp"],
 ["traditional clothes","geleneksel kıyafetler","assets/word-images/dec2026-p04/512/kelime-3.webp"],
 ["travel around the world","dünyayı dolaşmak","assets/word-images/dec2026-p04/512/kelime-4.webp"],
 ["vlogger","video blog yazarı","assets/word-images/dec2026-p04/512/kelime-5.webp"],
 ["arrive home","eve varmak","assets/word-images/dec2026-p04/512/kelime-6.webp"],
 ["day trip","günübirlik gezi","assets/word-images/dec2026-p04/512/kelime-7.webp"],
 ["attend classes","derslere katılmak","assets/word-images/dec2026-p04/512/kelime-8.webp"],
 ["head to","bir yere doğru gitmek","assets/word-images/dec2026-p04/512/kelime-9.webp"],
 ["boat ride","tekne gezisi","assets/word-images/dec2026-p03/512/kelime-1.webp"],
 ["fjords","fiyortlar","assets/word-images/dec2026-p03/512/kelime-2.webp"],
 ["local market","yerel pazar","assets/word-images/dec2026-p03/512/kelime-3.webp"],
 ["cybersecurity","siber güvenlik","assets/word-images/dec2026-p03/512/kelime-4.webp"],
 ["go sightseeing","turistik gezi yapmak","assets/word-images/dec2026-p03/512/kelime-5.webp"],
 ["historical site","tarihî alan","assets/word-images/dec2026-p03/512/kelime-6.webp"],
 ["pack","çantayı hazırlamak","assets/word-images/dec2026-p03/512/kelime-7.webp"],
 ["book","rezervasyon yapmak","assets/word-images/dec2026-p03/512/kelime-8.webp"],
 ["rest","geri kalan","assets/word-images/dec2026-p03/512/kelime-9.webp"],
 ["historical ruin","tarihî kalıntı","assets/word-images/dec2026-p02/512/kelime-7.webp"],
 ["destination","varış noktası","0965"],
 ["cook","aşçı","assets/word-images/dec2026-p02/512/kelime-1.webp"],
 ["farm","çiftçilik yapmak","assets/word-images/dec2026-p02/512/kelime-2.webp"],
 ["heat","ısı","assets/word-images/dec2026-p02/512/kelime-3.webp"],
 ["plant","dikmek","assets/word-images/dec2026-p02/512/kelime-4.webp"],
 ["connect","bağlamak","assets/word-images/dec2026-p02/512/kelime-5.webp"],
 ["medicine","tıp","assets/word-images/dec2026-p02/512/kelime-6.webp"],
 ["ancient ruin","antik kalıntı","assets/word-images/dec2026-p02/512/kelime-7.webp"],
 ["baths","hamamlar","assets/word-images/dec2026-p02/512/kelime-8.webp"],
 ["art museum","sanat müzesi","assets/word-images/dec2026-p02/512/kelime-9.webp"],
 ["orange","turuncu","assets/word-images/dec2026-p01/512/kelime-0001.webp"],
 ["garden","bahçeyle uğraşmak","assets/word-images/dec2026-p01/512/kelime-0002.webp"],
 ["plant","bitki","assets/word-images/dec2026-p01/512/kelime-0003.webp"],
 ["cake","kek, pasta","assets/word-images/dec2026-p01/512/kelime-0004.webp"],
 ["toast","tost","assets/word-images/dec2026-p01/512/kelime-0005.webp"],
 ["Turkish","Türk","assets/word-images/dec2026-p01/512/kelime-0006.webp"],
 ["cool","serin","assets/word-images/dec2026-p01/512/kelime-0007.webp"],
 ["Want ...?","... ister misin?","assets/word-images/dec2026-p01/512/kelime-0008.webp"],
 ["thin","ince","assets/word-images/dec2026-p01/512/kelime-0009.webp"],
 ["close","yakın","assets/word-images/dec2026-p01/512/kelime-0010.webp"],
 ["fish","balık tutmak","assets/word-images/dec2026-p01/512/kelime-0012.webp"],
 ["guide","rehberlik etmek","assets/word-images/dec2026-p01/512/kelime-0013.webp"],
 ["boil","kaynatmak","assets/word-images/dec2026-p01/512/kelime-0014.webp"],
 ["drink","içecek","assets/word-images/dec2026-p01/512/kelime-0016.webp"],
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
 ["I live in a small town.","Küçük bir kasabada yaşıyorum.","assets/word-images/learning-v1/i-live-in-a-small-town-273bf496.webp"],
 ["Where do you live?","Nerede yaşıyorsun?","assets/word-images/learning-v1/where-do-you-live-ac4ff202.webp"],
 ["See you tomorrow!","Yarın görüşürüz!","assets/word-images/learning-v1/see-you-tomorrow-3b930085.webp"],
 ["Excuse me, please.","Affedersiniz, lütfen.","assets/word-images/learning-v1/excuse-me-please-3cb0682a.webp"],
 ["The sky is blue.","Gökyüzü mavi.","assets/word-images/learning-v1/the-sky-is-blue-303331f6.webp"],
 ["The banana is yellow.","Muz sarı.","assets/word-images/learning-v1/the-banana-is-yellow-fe312266.webp"],
 ["My bag is black.","Çantam siyah.","assets/word-images/learning-v1/my-bag-is-black-72e5434d.webp"],
 ["The cat is white.","Kedi beyaz.","assets/word-images/learning-v1/the-cat-is-white-05233bd5.webp"],
 ["I can count to ten.","Ona kadar sayabilirim.","assets/word-images/learning-v1/i-can-count-to-ten-5f3ab18a.webp"],
 ["There are five books.","Beş kitap var.","assets/word-images/learning-v1/there-are-five-books-0679c068.webp"],
 ["This costs fifty liras.","Bu elli lira tutuyor.","assets/word-images/learning-v1/this-costs-fifty-liras-96b95c24.webp"],
 ["I have fifteen cards.","On beş kartım var.","assets/word-images/learning-v1/i-have-fifteen-cards-b05e1a15.webp"],
 ["The window is square.","Pencere kare şeklinde.","assets/word-images/learning-v1/the-window-is-square-bbaf81cc.webp"],
 ["Draw a triangle.","Bir üçgen çiz.","assets/word-images/learning-v1/draw-a-triangle-c6bfbe34.webp"],
 ["a few","birkaç","assets/word-images/learning-v1/a-few-4cb580bf.webp"],
 ["a lot of","çok miktarda","assets/word-images/learning-v1/a-lot-of-bf6f0923.webp"],
 ["Good morning, everyone!","Herkese günaydın!","assets/word-images/learning-v1/good-morning-everyone-5b011217.webp"],
 ["Good evening, welcome!","İyi akşamlar, hoş geldiniz!","assets/word-images/learning-v1/good-evening-welcome-45cf9da7.webp"],
 ["Hello, I am Ali.","Merhaba, ben Ali.","assets/word-images/learning-v1/hello-i-am-ali-c4c5a1d6.webp"],
 ["I am fine.","İyiyim.","assets/word-images/learning-v1/i-am-fine-5a0b3aa5.webp"],
 ["And you?","Ya sen?","assets/word-images/learning-v1/and-you-fed49037.webp"],
 ["I am very well.","Çok iyiyim.","assets/word-images/learning-v1/i-am-very-well-451ee028.webp"],
 ["I am ten.","On yaşındayım.","assets/word-images/learning-v1/i-am-ten-1474f412.webp"],
 ["years old","yaşında","assets/word-images/learning-v1/years-old-b576365f.webp"],
 ["I am thirty years old.","Otuz yaşındayım.","assets/word-images/learning-v1/i-am-thirty-years-old-619e9471.webp"],
 ["My sister is seven.","Kız kardeşim yedi yaşında.","assets/word-images/learning-v1/my-sister-is-seven-64a4e0ce.webp"],
 ["I live in Ankara.","Ankara'da yaşıyorum.","assets/word-images/learning-v1/i-live-in-ankara-9462a719.webp"],
 ["There are a few chairs.","Birkaç sandalye var.","assets/word-images/learning-v1/there-are-a-few-chairs-ecffda54.webp"],
 ["We have a lot of water.","Çok suyumuz var.","assets/word-images/learning-v1/we-have-a-lot-of-water-b47749fa.webp"],
 ["My father is at home.","Babam evde.","assets/word-images/learning-v1/my-father-is-at-home-63278de5.webp"],
 ["I have a sister.","Bir kız kardeşim var.","assets/word-images/learning-v1/i-have-a-sister-8ead95cf.webp"],
 ["neighbour","komşu","assets/word-images/learning-v1/neighbour-e9e4550d.webp"],
 ["Our neighbour is kind.","Komşumuz nazik.","assets/word-images/learning-v1/our-neighbour-is-kind-e686c9c7.webp"],
 ["We are classmates.","Biz sınıf arkadaşıyız.","assets/word-images/learning-v1/we-are-classmates-1793eccf.webp"],
 ["short","kısa boylu","assets/word-images/learning-v1/short-b0bc2730.webp"],
 ["He has brown eyes.","Onun kahverengi gözleri var.","assets/word-images/learning-v1/he-has-brown-eyes-fd9931c5.webp"],
 ["funny","komik","assets/word-images/learning-v1/funny-582b4729.webp"],
 ["My uncle is funny.","Amcam komik.","assets/word-images/learning-v1/my-uncle-is-funny-730ab23d.webp"],
 ["My sister is quiet.","Kız kardeşim sessiz.","assets/word-images/learning-v1/my-sister-is-quiet-6d7b8d64.webp"],
 ["Is this your book?","Bu senin kitabın mı?","assets/word-images/learning-v1/is-this-your-book-0c9e0510.webp"],
 ["This is our house.","Bu bizim evimiz.","assets/word-images/learning-v1/this-is-our-house-3e579fcd.webp"],
 ["Raise your arms.","Kollarını kaldır.","assets/word-images/learning-v1/raise-your-arms-a042b5e3.webp"],
 ["My legs are strong.","Bacaklarım güçlü.","assets/word-images/learning-v1/my-legs-are-strong-8311c8ea.webp"],
 ["I listen with my ears.","Kulaklarımla dinlerim.","assets/word-images/learning-v1/i-listen-with-my-ears-42c7526c.webp"],
 ["Touch your nose.","Burnuna dokun.","assets/word-images/learning-v1/touch-your-nose-dc19bacd.webp"],
 ["excited","heyecanlı","assets/word-images/learning-v1/excited-0fcb94d0.webp"],
 ["My friend is sad.","Arkadaşım üzgün.","assets/word-images/learning-v1/my-friend-is-sad-4328d8d9.webp"],
 ["We are excited.","Biz heyecanlıyız.","assets/word-images/learning-v1/we-are-excited-6003855d.webp"],
 ["full","tok","assets/word-images/learning-v1/full-c3513a0f.webp"],
 ["I am thirsty.","Susadım.","assets/word-images/learning-v1/i-am-thirsty-cc5b2f27.webp"],
 ["I am full, thank you.","Tokum, teşekkür ederim.","assets/word-images/learning-v1/i-am-full-thank-you-3743e48a.webp"],
 ["sleepy","uykulu","assets/word-images/learning-v1/sleepy-1dea77bd.webp"],
 ["I feel sleepy.","Uykum var.","assets/word-images/learning-v1/i-feel-sleepy-9283e6f6.webp"],
 ["I need to rest.","Dinlenmem gerekiyor.","assets/word-images/learning-v1/i-need-to-rest-4f7c0aba.webp"],
 ["I need water.","Suya ihtiyacım var.","assets/word-images/learning-v1/i-need-water-d841c658.webp"],
 ["I feel cold.","Üşüyorum.","assets/word-images/learning-v1/i-feel-cold-b09fe178.webp"],
 ["I need a warm coat.","Sıcak bir monta ihtiyacım var.","assets/word-images/learning-v1/i-need-a-warm-coat-7bf0c893.webp"],
 ["I feel better now.","Şimdi daha iyi hissediyorum.","assets/word-images/learning-v1/i-feel-better-now-81682cdc.webp"],
 ["My bedroom is small.","Yatak odam küçük.","assets/word-images/learning-v1/my-bedroom-is-small-5b5e410a.webp"],
 ["The bathroom is upstairs.","Banyo üst katta.","assets/word-images/learning-v1/the-bathroom-is-upstairs-412510cd.webp"],
 ["The table is brown.","Masa kahverengi.","assets/word-images/learning-v1/the-table-is-brown-47d9aab3.webp"],
 ["My bed is next to the window.","Yatağım pencerenin yanında.","assets/word-images/learning-v1/my-bed-is-next-to-the-window-a0949b18.webp"],
 ["Turn on the lamp.","Lambayı aç.","assets/word-images/learning-v1/turn-on-the-lamp-6036c89b.webp"],
 ["The clock is on the wall.","Saat duvarda.","assets/word-images/learning-v1/the-clock-is-on-the-wall-504e753b.webp"],
 ["on","üstünde","assets/word-images/learning-v1/on-ef2d4323.webp"],
 ["The ball is under the chair.","Top sandalyenin altında.","assets/word-images/learning-v1/the-ball-is-under-the-chair-47acbadb.webp"],
 ["The keys are in the bag.","Anahtarlar çantanın içinde.","assets/word-images/learning-v1/the-keys-are-in-the-bag-e5a8e22e.webp"],
 ["Please tidy your desk.","Lütfen masanı topla.","assets/word-images/learning-v1/please-tidy-your-desk-aba37f81.webp"],
 ["Our house has a garden.","Evimizin bahçesi var.","assets/word-images/learning-v1/our-house-has-a-garden-5fcf55d3.webp"],
 ["There are three rooms.","Üç oda var.","assets/word-images/learning-v1/there-are-three-rooms-fafd3151.webp"],
 ["This orange is sweet.","Bu portakal tatlı.","assets/word-images/learning-v1/this-orange-is-sweet-990f0025.webp"],
 ["I like tomatoes.","Domates severim.","assets/word-images/learning-v1/i-like-tomatoes-a97b5e33.webp"],
 ["We have three potatoes.","Üç patatesimiz var.","assets/word-images/learning-v1/we-have-three-potatoes-713be3e7.webp"],
 ["I would like some milk.","Biraz süt istiyorum.","assets/word-images/learning-v1/i-would-like-some-milk-6cebfc40.webp"],
 ["The tea is hot.","Çay sıcak.","assets/word-images/learning-v1/the-tea-is-hot-72afa5a8.webp"],
 ["We have lunch at noon.","Öğlen öğle yemeği yeriz.","assets/word-images/learning-v1/we-have-lunch-at-noon-e45fbc62.webp"],
 ["sweet","tatlı","assets/word-images/learning-v1/sweet-28905de3.webp"],
 ["salty","tuzlu","assets/word-images/learning-v1/salty-e617a180.webp"],
 ["The lemon is sour.","Limon ekşi.","assets/word-images/learning-v1/the-lemon-is-sour-3be358f0.webp"],
 ["The soup is salty.","Çorba tuzlu.","assets/word-images/learning-v1/the-soup-is-salty-10fbc820.webp"],
 ["I would like some rice.","Biraz pilav istiyorum.","assets/word-images/learning-v1/i-would-like-some-rice-e742db34.webp"],
 ["Can I have an egg, please?","Bir yumurta alabilir miyim, lütfen?","assets/word-images/learning-v1/can-i-have-an-egg-please-b79a74ef.webp"],
 ["The dog is friendly.","Köpek arkadaş canlısı.","assets/word-images/learning-v1/the-dog-is-friendly-76f77c75.webp"],
 ["My rabbit is white.","Tavşanım beyaz.","assets/word-images/learning-v1/my-rabbit-is-white-f280b0ac.webp"],
 ["The giraffe has a long neck.","Zürafanın uzun bir boynu var.","assets/word-images/learning-v1/the-giraffe-has-a-long-neck-c954b7cd.webp"],
 ["sea","deniz","assets/word-images/learning-v1/sea-b08540c5.webp"],
 ["Fish live in the sea.","Balıklar denizde yaşar.","assets/word-images/learning-v1/fish-live-in-the-sea-6e2c3d2c.webp"],
 ["Cows live on a farm.","İnekler çiftlikte yaşar.","assets/word-images/learning-v1/cows-live-on-a-farm-8ebc6c45.webp"],
 ["It is very windy.","Hava çok rüzgârlı.","assets/word-images/learning-v1/it-is-very-windy-40b6e013.webp"],
 ["Summer is hot.","Yaz sıcaktır.","assets/word-images/learning-v1/summer-is-hot-d992caab.webp"],
 ["Winter is cold.","Kış soğuktur.","assets/word-images/learning-v1/winter-is-cold-89cf38f6.webp"],
 ["The flower is yellow.","Çiçek sarı.","assets/word-images/learning-v1/the-flower-is-yellow-e5c5e085.webp"],
 ["The river is long.","Nehir uzun.","assets/word-images/learning-v1/the-river-is-long-61ed8c88.webp"],
 ["We are at the beach.","Plajdayız.","assets/word-images/learning-v1/we-are-at-the-beach-f64b8929.webp"],
 ["I wear a raincoat in the rain.","Yağmurda yağmurluk giyerim.","assets/word-images/learning-v1/i-wear-a-raincoat-in-the-rain-8e4776fb.webp"],
 ["It is sunny, wear sunglasses.","Hava güneşli, güneş gözlüğü tak.","assets/word-images/learning-v1/it-is-sunny-wear-sunglasses-27ed8388.webp"],
 ["Please save water.","Lütfen su tasarrufu yap.","assets/word-images/learning-v1/please-save-water-2ea680db.webp"],
 ["Let us plant a tree.","Bir ağaç dikelim.","assets/word-images/learning-v1/let-us-plant-a-tree-ac13ada8.webp"],
 ["We meet on Friday.","Cuma günü buluşuruz.","assets/word-images/learning-v1/we-meet-on-friday-03ab5191.webp"],
 ["I rest on Sunday.","Pazar günü dinlenirim.","assets/word-images/learning-v1/i-rest-on-sunday-086df6a6.webp"],
 ["My birthday is in June.","Doğum günüm haziranda.","assets/word-images/learning-v1/my-birthday-is-in-june-d8530eb4.webp"],
 ["School starts in September.","Okul eylülde başlar.","assets/word-images/learning-v1/school-starts-in-september-13b59db4.webp"],
 ["tomorrow","yarın","assets/word-images/learning-v1/tomorrow-4ad9ab5a.webp"],
 ["yesterday","dün","assets/word-images/learning-v1/yesterday-1e7ec23a.webp"],
 ["See you tomorrow.","Yarın görüşürüz.","assets/word-images/learning-v1/see-you-tomorrow-0dd6e85b.webp"],
 ["Yesterday was Sunday.","Dün pazardı.","assets/word-images/learning-v1/yesterday-was-sunday-485e1d8e.webp"],
 ["half past two","saat iki buçuk","assets/word-images/learning-v1/half-past-two-e7d46c78.webp"],
 ["quarter past three","saat üçü çeyrek geçiyor","assets/word-images/learning-v1/quarter-past-three-5d32c906.webp"],
 ["It is four o'clock.","Saat dört.","assets/word-images/learning-v1/it-is-four-o-clock-aff5a9ab.webp"],
 ["The lesson starts at nine.","Ders saat dokuzda başlar.","assets/word-images/learning-v1/the-lesson-starts-at-nine-ef269a14.webp"],
 ["I have breakfast at eight.","Saat sekizde kahvaltı yaparım.","assets/word-images/learning-v1/i-have-breakfast-at-eight-624f60ac.webp"],
 ["I go to bed at ten.","Saat onda yatarım.","assets/word-images/learning-v1/i-go-to-bed-at-ten-c669ed47.webp"],
 ["I sometimes drink tea.","Bazen çay içerim.","assets/word-images/learning-v1/i-sometimes-drink-tea-4c833ce1.webp"],
 ["I never run in the kitchen.","Mutfakta asla koşmam.","assets/word-images/learning-v1/i-never-run-in-the-kitchen-fe3e5a06.webp"],
 ["These trousers are black.","Bu pantolon siyah.","assets/word-images/learning-v1/these-trousers-are-black-0f7cbb75.webp"],
 ["She is wearing a red dress.","O kırmızı bir elbise giyiyor.","assets/word-images/learning-v1/she-is-wearing-a-red-dress-17373337.webp"],
 ["This hat is yellow.","Bu şapka sarı.","assets/word-images/learning-v1/this-hat-is-yellow-941c0cf1.webp"],
 ["I wear a scarf in winter.","Kışın atkı takarım.","assets/word-images/learning-v1/i-wear-a-scarf-in-winter-e5ba77ff.webp"],
 ["medium","orta","assets/word-images/learning-v1/medium-4be3d9bf.webp"],
 ["Do you have a medium size?","Orta bedeniniz var mı?","assets/word-images/learning-v1/do-you-have-a-medium-size-c266a084.webp"],
 ["This coat is too large.","Bu mont çok büyük.","assets/word-images/learning-v1/this-coat-is-too-large-695423d3.webp"],
 ["I wear boots in the rain.","Yağmurda bot giyerim.","assets/word-images/learning-v1/i-wear-boots-in-the-rain-9efc1171.webp"],
 ["I wear a T-shirt in summer.","Yazın tişört giyerim.","assets/word-images/learning-v1/i-wear-a-t-shirt-in-summer-e1f3cdee.webp"],
 ["Where are my keys?","Anahtarlarım nerede?","assets/word-images/learning-v1/where-are-my-keys-3f619e73.webp"],
 ["This is my wallet.","Bu benim cüzdanım.","assets/word-images/learning-v1/this-is-my-wallet-a91ad8db.webp"],
 ["old","eski","assets/word-images/learning-v1/old-a7a4d59d.webp"],
 ["clean","temiz","assets/word-images/learning-v1/clean-969f6c76.webp"],
 ["My bag is old.","Çantam eski.","assets/word-images/learning-v1/my-bag-is-old-8f869cdc.webp"],
 ["Your shirt is clean.","Gömleğin temiz.","assets/word-images/learning-v1/your-shirt-is-clean-047db2f0.webp"],
 ["again","tekrar","assets/word-images/learning-v1/again-b6d28c02.webp"],
 ["Speak slowly, please.","Yavaş konuş, lütfen.","assets/word-images/learning-v1/speak-slowly-please-7f56db69.webp"],
 ["your book","kitabın","assets/word-images/learning-v1/your-book-ff7ad868.webp"],
 ["my bag","çantam","assets/word-images/learning-v1/my-bag-ad8242b8.webp"],
 ["This is your book.","Bu senin kitabın.","assets/word-images/learning-v1/this-is-your-book-caab2a7a.webp"],
 ["My bag is blue.","Çantam mavi.","assets/word-images/learning-v1/my-bag-is-blue-3ba3c261.webp"],
 ["there","orada","assets/word-images/learning-v1/there-e74cb71e.webp"],
 ["Your bag is there.","Çantan orada.","assets/word-images/learning-v1/your-bag-is-there-658eefce.webp"],
 ["The school is near.","Okul yakında.","assets/word-images/learning-v1/the-school-is-near-6bf0b229.webp"],
 ["two apples","iki elma","assets/word-images/learning-v1/two-apples-9eeafa47.webp"],
 ["three pencils","üç kalem","assets/word-images/learning-v1/three-pencils-d8b395c9.webp"],
 ["Two apples, please.","İki elma, lütfen.","assets/word-images/learning-v1/two-apples-please-2e68d455.webp"],
 ["Three pencils, please.","Üç kalem, lütfen.","assets/word-images/learning-v1/three-pencils-please-728c9f7e.webp"],
 ["My hat is purple.","Şapkam mor.","assets/word-images/learning-v1/my-hat-is-purple-885eea83.webp"],
 ["The dog is brown.","Köpek kahverengi.","assets/word-images/learning-v1/the-dog-is-brown-b5672b63.webp"],
 ["The olives are here.","Zeytinler burada.","assets/word-images/learning-v1/the-olives-are-here-e36ef39f.webp"],
 ["lunch box","beslenme kutusu","assets/word-images/learning-v1/lunch-box-c148fe12.webp"],
 ["The ruler is long.","Cetvel uzun.","assets/word-images/learning-v1/the-ruler-is-long-8d265b00.webp"],
 ["This is my lunch box.","Bu benim beslenme kutum.","assets/word-images/learning-v1/this-is-my-lunch-box-78b68273.webp"],
 ["wall","duvar","assets/word-images/learning-v1/wall-7a0f5bb8.webp"],
 ["The wall is yellow.","Duvar sarı.","assets/word-images/learning-v1/the-wall-is-yellow-35bce7b5.webp"],
 ["toy car","oyuncak araba","assets/word-images/learning-v1/toy-car-188952c3.webp"],
 ["teddy bear","oyuncak ayı","assets/word-images/learning-v1/teddy-bear-c6f0cd89.webp"],
 ["My toy car is red.","Oyuncak arabam kırmızı.","assets/word-images/learning-v1/my-toy-car-is-red-e70d4fa6.webp"],
 ["I like my teddy bear.","Oyuncak ayımı severim.","assets/word-images/learning-v1/i-like-my-teddy-bear-de492525.webp"],
 ["Let's play together.","Hadi birlikte oynayalım.","assets/word-images/learning-v1/let-s-play-together-742edf4c.webp"],
 ["The blanket is warm.","Battaniye sıcak tutuyor.","assets/word-images/learning-v1/the-blanket-is-warm-06f4fc78.webp"],
 ["Good night, Mum.","İyi geceler, anne.","assets/word-images/learning-v1/good-night-mum-2820417f.webp"],
 ["My grandfather is here.","Büyükbabam burada.","assets/word-images/learning-v1/my-grandfather-is-here-44fc904a.webp"],
 ["My cousin is happy.","Kuzenim mutlu.","assets/word-images/learning-v1/my-cousin-is-happy-a001bd55.webp"],
 ["The park is big.","Park büyük.","assets/word-images/learning-v1/the-park-is-big-b5c829be.webp"],
 ["The shop is open.","Dükkân açık.","assets/word-images/learning-v1/the-shop-is-open-25c58749.webp"],
 ["food","yiyecek","assets/word-images/learning-v1/food-08872d43.webp"],
 ["water bowl","su kabı","assets/word-images/learning-v1/water-bowl-a4ca74ea.webp"],
 ["The food is here.","Yiyecek burada.","assets/word-images/learning-v1/the-food-is-here-38ef46d1.webp"],
 ["The water bowl is blue.","Su kabı mavi.","assets/word-images/learning-v1/the-water-bowl-is-blue-6ee7c095.webp"],
 ["give","ver","assets/word-images/learning-v1/give-4d9f140c.webp"],
 ["Give me the ball.","Bana topu ver.","assets/word-images/learning-v1/give-me-the-ball-bc89ab39.webp"],
 ["Let's share the toys.","Hadi oyuncakları paylaşalım.","assets/word-images/learning-v1/let-s-share-the-toys-693e8072.webp"],
 ["I am sad.","Üzgünüm.","assets/word-images/learning-v1/i-am-sad-d5c01161.webp"],
 ["See you at school.","Okulda görüşürüz.","assets/word-images/learning-v1/see-you-at-school-6e26de8a.webp"],
 ["I have a pencil.","Bir kurşun kalemim var.","assets/word-images/learning-v1/i-have-a-pencil-50f32a18.webp"],
 ["Write in your notebook.","Defterine yaz.","assets/word-images/learning-v1/write-in-your-notebook-4ce216c7.webp"],
 ["write","yazmak","assets/word-images/learning-v1/write-82d19c3e.webp"],
 ["Read the sentence.","Cümleyi oku.","assets/word-images/learning-v1/read-the-sentence-179e8044.webp"],
 ["Write your name.","Adını yaz.","assets/word-images/learning-v1/write-your-name-730f7eb9.webp"],
 ["I like maths.","Matematiği severim.","assets/word-images/learning-v1/i-like-maths-32a37294.webp"],
 ["Science is interesting.","Fen bilimleri ilginçtir.","assets/word-images/learning-v1/science-is-interesting-7c740d9f.webp"],
 ["What does it mean?","Bu ne demek?","assets/word-images/learning-v1/what-does-it-mean-6f5bef95.webp"],
 ["Why?","Neden?","assets/word-images/learning-v1/why-3c9df8d1.webp"],
 ["What does this sentence mean?","Bu cümle ne demek?","assets/word-images/learning-v1/what-does-this-sentence-mean-4c677ab7.webp"],
 ["Why is it blue?","Neden mavi?","assets/word-images/learning-v1/why-is-it-blue-0a04309f.webp"],
 ["Speak slowly, please.","Lütfen yavaş konuş.","assets/word-images/learning-v1/speak-slowly-please-37f417f3.webp"],
 ["I do not understand.","Anlamıyorum.","assets/word-images/learning-v1/i-do-not-understand-d597e04f.webp"],
 ["How do you spell it?","Bu nasıl yazılır?","assets/word-images/learning-v1/how-do-you-spell-it-6d3fa6d9.webp"],
 ["learn","öğrenmek","assets/word-images/learning-v1/learn-a18ed3d2.webp"],
 ["I learn new words.","Yeni kelimeler öğrenirim.","assets/word-images/learning-v1/i-learn-new-words-02b5a410.webp"],
 ["I remember this sentence.","Bu cümleyi hatırlıyorum.","assets/word-images/learning-v1/i-remember-this-sentence-92da9ae2.webp"],
 ["puzzle","yapboz","assets/word-images/learning-v1/puzzle-a747e3c0.webp"],
 ["This puzzle is fun.","Bu yapboz eğlenceli.","assets/word-images/learning-v1/this-puzzle-is-fun-60dcfb6a.webp"],
 ["We play chess together.","Birlikte satranç oynarız.","assets/word-images/learning-v1/we-play-chess-together-c4597030.webp"],
 ["She plays the piano.","O piyano çalar.","assets/word-images/learning-v1/she-plays-the-piano-a6e63e30.webp"],
 ["paint","boyamak","assets/word-images/learning-v1/paint-7edfaf42.webp"],
 ["picture","resim","assets/word-images/learning-v1/picture-32ca1c79.webp"],
 ["We paint with bright colours.","Canlı renklerle boyarız.","assets/word-images/learning-v1/we-paint-with-bright-colours-71774126.webp"],
 ["This picture is beautiful.","Bu resim güzel.","assets/word-images/learning-v1/this-picture-is-beautiful-7ac19e48.webp"],
 ["film","film","assets/word-images/learning-v1/film-a596ad91.webp"],
 ["This film is funny.","Bu film komik.","assets/word-images/learning-v1/this-film-is-funny-c016cf61.webp"],
 ["Who is your favourite character?","En sevdiğin karakter kim?","assets/word-images/learning-v1/who-is-your-favourite-character-33768437.webp"],
 ["My friend likes dancing.","Arkadaşım dans etmeyi sever.","assets/word-images/learning-v1/my-friend-likes-dancing-f4b41a9a.webp"],
 ["Singing makes me happy.","Şarkı söylemek beni mutlu eder.","assets/word-images/learning-v1/singing-makes-me-happy-8ecb40a8.webp"],
 ["Good idea!","İyi fikir!","assets/word-images/learning-v1/good-idea-395bc4d0.webp"],
 ["Let us listen to music.","Haydi müzik dinleyelim.","assets/word-images/learning-v1/let-us-listen-to-music-02cc4e1f.webp"],
 ["That sounds fun.","Kulağa eğlenceli geliyor.","assets/word-images/learning-v1/that-sounds-fun-314b5978.webp"],
 ["basketball","basketbol","assets/word-images/learning-v1/basketball-047550a4.webp"],
 ["She likes basketball.","O basketbolu sever.","assets/word-images/learning-v1/she-likes-basketball-fff50f29.webp"],
 ["Swimming is my favourite sport.","Yüzme en sevdiğim spordur.","assets/word-images/learning-v1/swimming-is-my-favourite-sport-3a46acf6.webp"],
 ["Jump over the line.","Çizginin üstünden zıpla.","assets/word-images/learning-v1/jump-over-the-line-cd202766.webp"],
 ["Let us walk together.","Birlikte yürüyelim.","assets/word-images/learning-v1/let-us-walk-together-f358e8d6.webp"],
 ["This is my tennis racket.","Bu benim tenis raketim.","assets/word-images/learning-v1/this-is-my-tennis-racket-f9a97aee.webp"],
 ["I ride my bicycle in the park.","Parkta bisikletime binerim.","assets/word-images/learning-v1/i-ride-my-bicycle-in-the-park-1166b23b.webp"],
 ["I can ride a bike.","Bisiklete binebilirim.","assets/word-images/learning-v1/i-can-ride-a-bike-1b65ccba.webp"],
 ["I cannot skate.","Paten kayamam.","assets/word-images/learning-v1/i-cannot-skate-636aecfe.webp"],
 ["No, I cannot.","Hayır, yapamam.","assets/word-images/learning-v1/no-i-cannot-21de1e4c.webp"],
 ["exercise","egzersiz yapmak","assets/word-images/learning-v1/exercise-b646d930.webp"],
 ["stretch","esnemek","assets/word-images/learning-v1/stretch-4a0bdd3a.webp"],
 ["We train twice a week.","Haftada iki kez antrenman yaparız.","assets/word-images/learning-v1/we-train-twice-a-week-26c60ebc.webp"],
 ["Stretch before you run.","Koşmadan önce esne.","assets/word-images/learning-v1/stretch-before-you-run-6138b4f1.webp"],
 ["Follow the rules.","Kurallara uy.","assets/word-images/learning-v1/follow-the-rules-8a7a67bf.webp"],
 ["Be fair to everyone.","Herkese adil davran.","assets/word-images/learning-v1/be-fair-to-everyone-fb6efc5a.webp"],
 ["The hospital is on this street.","Hastane bu sokakta.","assets/word-images/learning-v1/the-hospital-is-on-this-street-1298a89a.webp"],
 ["I read books at the library.","Kütüphanede kitap okurum.","assets/word-images/learning-v1/i-read-books-at-the-library-378c1442.webp"],
 ["I go by bus.","Otobüsle giderim.","assets/word-images/learning-v1/i-go-by-bus-b1beb31a.webp"],
 ["The train is fast.","Tren hızlı.","assets/word-images/learning-v1/the-train-is-fast-dd06dfd2.webp"],
 ["right","sağ","assets/word-images/learning-v1/right-98728cdc.webp"],
 ["straight ahead","dümdüz ileri","assets/word-images/learning-v1/straight-ahead-c5b8bbd6.webp"],
 ["Turn right at the park.","Parkta sağa dön.","assets/word-images/learning-v1/turn-right-at-the-park-4d36b32e.webp"],
 ["Go straight ahead.","Dümdüz git.","assets/word-images/learning-v1/go-straight-ahead-5a59e7ae.webp"],
 ["The park is opposite the school.","Park okulun karşısında.","assets/word-images/learning-v1/the-park-is-opposite-the-school-cd1e96dd.webp"],
 ["The cafe is between two shops.","Kafe iki dükkânın arasında.","assets/word-images/learning-v1/the-cafe-is-between-two-shops-d4a94439.webp"],
 ["Is it far?","Uzak mı?","assets/word-images/learning-v1/is-it-far-50553c13.webp"],
 ["It is nearby.","Yakında.","assets/word-images/learning-v1/it-is-nearby-85ca2a5e.webp"],
 ["Is the library near here?","Kütüphane buraya yakın mı?","assets/word-images/learning-v1/is-the-library-near-here-4a5f1cb1.webp"],
 ["It is a five-minute walk.","Yürüyerek beş dakika.","assets/word-images/learning-v1/it-is-a-five-minute-walk-556e5ce7.webp"],
 ["by bike","bisikletle","assets/word-images/learning-v1/by-bike-8bd16006.webp"],
 ["by bus","otobüsle","assets/word-images/learning-v1/by-bus-24b0873e.webp"],
 ["She goes to work by bike.","O işe bisikletle gider.","assets/word-images/learning-v1/she-goes-to-work-by-bike-c547fd45.webp"],
 ["We go to town by bus.","Şehre otobüsle gideriz.","assets/word-images/learning-v1/we-go-to-town-by-bus-daeb8478.webp"],
 ["bakery","fırın","assets/word-images/learning-v1/bakery-d3cb7594.webp"],
 ["bookshop","kitapçı","assets/word-images/learning-v1/bookshop-d41058e5.webp"],
 ["The supermarket is open.","Süpermarket açık.","assets/word-images/learning-v1/the-supermarket-is-open-30506b40.webp"],
 ["There is a bookshop nearby.","Yakında bir kitapçı var.","assets/word-images/learning-v1/there-is-a-bookshop-nearby-6eb0e4af.webp"],
 ["vegetables","sebzeler","assets/word-images/learning-v1/vegetables-856a12f5.webp"],
 ["clothes","giysiler","assets/word-images/learning-v1/clothes-856fcc78.webp"],
 ["These vegetables are fresh.","Bu sebzeler taze.","assets/word-images/learning-v1/these-vegetables-are-fresh-5231cff9.webp"],
 ["We buy clothes here.","Buradan giysi alırız.","assets/word-images/learning-v1/we-buy-clothes-here-3ed42726.webp"],
 ["cheap","ucuz","assets/word-images/learning-v1/cheap-7a85a77b.webp"],
 ["expensive","pahalı","assets/word-images/learning-v1/expensive-0ec42f0e.webp"],
 ["This bag is cheap.","Bu çanta ucuz.","assets/word-images/learning-v1/this-bag-is-cheap-e9cbfe92.webp"],
 ["That coat is expensive.","Şu mont pahalı.","assets/word-images/learning-v1/that-coat-is-expensive-abb5260a.webp"],
 ["a kilo of","bir kilo","assets/word-images/learning-v1/a-kilo-of-2e9ac891.webp"],
 ["a piece of","bir parça","assets/word-images/learning-v1/a-piece-of-d7df79d2.webp"],
 ["Can I have a piece of bread?","Bir parça ekmek alabilir miyim?","assets/word-images/learning-v1/can-i-have-a-piece-of-bread-dd23b45e.webp"],
 ["smaller","daha küçük","assets/word-images/learning-v1/smaller-5dc4b0d0.webp"],
 ["That shirt is smaller.","Şu gömlek daha küçük.","assets/word-images/learning-v1/that-shirt-is-smaller-3a70aeba.webp"],
 ["The blue hat is cheaper.","Mavi şapka daha ucuz.","assets/word-images/learning-v1/the-blue-hat-is-cheaper-4048180c.webp"],
 ["receipt","fiş","assets/word-images/learning-v1/receipt-41f21672.webp"],
 ["Can I pay by card?","Kartla ödeyebilir miyim?","assets/word-images/learning-v1/can-i-pay-by-card-2f2ade6a.webp"],
 ["Can I have a receipt?","Fiş alabilir miyim?","assets/word-images/learning-v1/can-i-have-a-receipt-bfd4d49e.webp"],
 ["sleep well","iyi uyumak","assets/word-images/learning-v1/sleep-well-f86c2d94.webp"],
 ["eat fruit","meyve yemek","assets/word-images/learning-v1/eat-fruit-990fdce5.webp"],
 ["It is important to sleep well.","İyi uyumak önemlidir.","assets/word-images/learning-v1/it-is-important-to-sleep-well-d04d555b.webp"],
 ["We eat fresh fruit.","Taze meyve yeriz.","assets/word-images/learning-v1/we-eat-fresh-fruit-424c3150.webp"],
 ["I have a sore throat.","Boğazım ağrıyor.","assets/word-images/learning-v1/i-have-a-sore-throat-8aca8ea8.webp"],
 ["unwell","rahatsız","assets/word-images/learning-v1/unwell-94a49347.webp"],
 ["Are you feeling better?","Kendini daha iyi hissediyor musun?","assets/word-images/learning-v1/are-you-feeling-better-7ed8d28a.webp"],
 ["I feel much better.","Çok daha iyi hissediyorum.","assets/word-images/learning-v1/i-feel-much-better-eb26f44b.webp"],
 ["I need some rest.","Biraz dinlenmeye ihtiyacım var.","assets/word-images/learning-v1/i-need-some-rest-6825ce8c.webp"],
 ["I relax at home.","Evde rahatlarım.","assets/word-images/learning-v1/i-relax-at-home-ba676b33.webp"],
 ["Drink some water.","Biraz su iç.","assets/word-images/learning-v1/drink-some-water-4da12e2f.webp"],
 ["You should tell an adult.","Bir yetişkine söylemelisin.","assets/word-images/learning-v1/you-should-tell-an-adult-c86f4e8c.webp"],
 ["Ask a doctor for advice.","Bir doktordan tavsiye iste.","assets/word-images/learning-v1/ask-a-doctor-for-advice-c24bbc22.webp"],
 ["Call a doctor.","Doktor çağır.","assets/word-images/learning-v1/call-a-doctor-80ca061e.webp"],
 ["Are you all right?","İyi misin?","assets/word-images/learning-v1/are-you-all-right-c6a992f2.webp"],
 ["I need to see a doctor.","Bir doktora görünmem gerekiyor.","assets/word-images/learning-v1/i-need-to-see-a-doctor-eb482377.webp"],
 ["Can you stay with me?","Benimle kalabilir misin?","assets/word-images/learning-v1/can-you-stay-with-me-f275f86e.webp"],
 ["My uncle works in an office.","Amcam bir ofiste çalışır.","assets/word-images/learning-v1/my-uncle-works-in-an-office-397e3425.webp"],
 ["build","inşa etmek","assets/word-images/learning-v1/build-ae94ab98.webp"],
 ["A chef cooks meals.","Aşçı yemek pişirir.","assets/word-images/learning-v1/a-chef-cooks-meals-4d6317f3.webp"],
 ["Builders build houses.","İnşaat işçileri ev inşa eder.","assets/word-images/learning-v1/builders-build-houses-4570de2e.webp"],
 ["hammer","çekiç","assets/word-images/learning-v1/hammer-88e4c9d8.webp"],
 ["The chef uses a pan.","Aşçı tava kullanır.","assets/word-images/learning-v1/the-chef-uses-a-pan-90beaf4d.webp"],
 ["The builder has a hammer.","İnşaat işçisinin çekici var.","assets/word-images/learning-v1/the-builder-has-a-hammer-d43ecda3.webp"],
 ["We share our things.","Eşyalarımızı paylaşırız.","assets/word-images/learning-v1/we-share-our-things-b07fa915.webp"],
 ["I finish my tasks.","Görevlerimi bitiririm.","assets/word-images/learning-v1/i-finish-my-tasks-5bced4b5.webp"],
 ["job","iş","assets/word-images/learning-v1/job-bcce10e6.webp"],
 ["I work in a shop.","Bir dükkânda çalışıyorum.","assets/word-images/learning-v1/i-work-in-a-shop-edc36714.webp"],
 ["My father is busy today.","Babam bugün meşgul.","assets/word-images/learning-v1/my-father-is-busy-today-ff89e00f.webp"],
 ["What languages do you speak?","Hangi dilleri konuşuyorsun?","assets/word-images/learning-v1/what-languages-do-you-speak-ce144d88.webp"],
 ["I speak Turkish and English.","Türkçe ve İngilizce konuşuyorum.","assets/word-images/learning-v1/i-speak-turkish-and-english-3998db60.webp"],
 ["Do not forget your passport.","Pasaportunu unutma.","assets/word-images/learning-v1/do-not-forget-your-passport-7217b87d.webp"],
 ["Let us look at the map.","Haritaya bakalım.","assets/word-images/learning-v1/let-us-look-at-the-map-3dcc066a.webp"],
 ["single","tek yön","assets/word-images/learning-v1/single-3fe0128a.webp"],
 ["return","gidiş dönüş","assets/word-images/learning-v1/return-bf44de05.webp"],
 ["A single ticket to London, please.","Londra'ya tek yön bilet, lütfen.","assets/word-images/learning-v1/a-single-ticket-to-london-please-d2ac3d3c.webp"],
 ["What time does the train leave?","Tren saat kaçta kalkıyor?","assets/word-images/learning-v1/what-time-does-the-train-leave-5001a2c2.webp"],
 ["room","oda","assets/word-images/learning-v1/room-caea4672.webp"],
 ["Is breakfast included?","Kahvaltı dahil mi?","assets/word-images/learning-v1/is-breakfast-included-0f3c5b3c.webp"],
 ["I would like a quiet room.","Sessiz bir oda istiyorum.","assets/word-images/learning-v1/i-would-like-a-quiet-room-17ff0830.webp"],
 ["Let us visit the castle.","Kaleyi ziyaret edelim.","assets/word-images/learning-v1/let-us-visit-the-castle-4e0c5b24.webp"],
 ["The square is in the town centre.","Meydan şehir merkezinde.","assets/word-images/learning-v1/the-square-is-in-the-town-centre-d47fcd27.webp"],
 ["I am lost.","Kayboldum.","assets/word-images/learning-v1/i-am-lost-fcf10d95.webp"],
 ["Could you speak more slowly?","Daha yavaş konuşabilir misiniz?","assets/word-images/learning-v1/could-you-speak-more-slowly-8ca9a246.webp"],
 ["Thank you for your help.","Yardımınız için teşekkür ederim.","assets/word-images/learning-v1/thank-you-for-your-help-20b0d259.webp"],
 ["I use a computer to learn.","Öğrenmek için bilgisayar kullanırım.","assets/word-images/learning-v1/i-use-a-computer-to-learn-43f22598.webp"],
 ["My tablet is on the desk.","Tabletim masanın üstünde.","assets/word-images/learning-v1/my-tablet-is-on-the-desk-f832afea.webp"],
 ["turn off","kapatmak (cihaz)","assets/word-images/learning-v1/turn-off-bf152b99.webp"],
 ["Turn off the screen.","Ekranı kapat.","assets/word-images/learning-v1/turn-off-the-screen-a53fd322.webp"],
 ["Click the blue button.","Mavi düğmeye tıkla.","assets/word-images/learning-v1/click-the-blue-button-36bd43c9.webp"],
 ["Hold on, please.","Lütfen bekleyin.","assets/word-images/learning-v1/hold-on-please-b0069ece.webp"],
 ["Can I call you back?","Seni sonra arayabilir miyim?","assets/word-images/learning-v1/can-i-call-you-back-c52f2327.webp"],
 ["May I speak to Ali?","Ali ile görüşebilir miyim?","assets/word-images/learning-v1/may-i-speak-to-ali-cb9e82b1.webp"],
 ["I will call you later.","Seni sonra arayacağım.","assets/word-images/learning-v1/i-will-call-you-later-a74b486d.webp"],
 ["send","göndermek","assets/word-images/learning-v1/send-25be7e0b.webp"],
 ["reply","yanıtlamak","assets/word-images/learning-v1/reply-75d4d9b5.webp"],
 ["Please reply when you can.","Yapabildiğinde lütfen yanıtla.","assets/word-images/learning-v1/please-reply-when-you-can-fe975efc.webp"],
 ["Did you get my message?","Mesajımı aldın mı?","assets/word-images/learning-v1/did-you-get-my-message-bef81e7c.webp"],
 ["This website is useful.","Bu internet sitesi yararlı.","assets/word-images/learning-v1/this-website-is-useful-307cfd36.webp"],
 ["We learn English online.","Çevrim içi İngilizce öğreniriz.","assets/word-images/learning-v1/we-learn-english-online-6bb12a7a.webp"],
 ["private","özel","assets/word-images/learning-v1/private-164f16a4.webp"],
 ["Do not share personal information.","Kişisel bilgilerini paylaşma.","assets/word-images/learning-v1/do-not-share-personal-information-765c6d32.webp"],
 ["Ask for help if you feel unsafe.","Güvende hissetmiyorsan yardım iste.","assets/word-images/learning-v1/ask-for-help-if-you-feel-unsafe-db764b9b.webp"],
 ["invitation","davet","assets/word-images/learning-v1/invitation-df57c4c2.webp"],
 ["I would love to.","Seve seve.","assets/word-images/learning-v1/i-would-love-to-c7520fc7.webp"],
 ["Thank you for inviting me.","Beni davet ettiğin için teşekkür ederim.","assets/word-images/learning-v1/thank-you-for-inviting-me-aefea560.webp"],
 ["Sorry, I cannot come.","Üzgünüm, gelemem.","assets/word-images/learning-v1/sorry-i-cannot-come-47b3fa5f.webp"],
 ["Have a nice holiday!","İyi tatiller!","assets/word-images/learning-v1/have-a-nice-holiday-2f94b8de.webp"],
 ["Let us celebrate together.","Birlikte kutlayalım.","assets/word-images/learning-v1/let-us-celebrate-together-9926bebc.webp"],
 ["place","yer","assets/word-images/learning-v1/place-f2d53ca4.webp"],
 ["time","zaman","assets/word-images/learning-v1/time-72e35582.webp"],
 ["Let us meet at the park.","Parkta buluşalım.","assets/word-images/learning-v1/let-us-meet-at-the-park-cfd23f5b.webp"],
 ["What time is good for you?","Hangi saat sana uygun?","assets/word-images/learning-v1/what-time-is-good-for-you-0c9a26f0.webp"],
 ["We are going to visit the museum.","Müzeyi ziyaret edeceğiz.","assets/word-images/learning-v1/we-are-going-to-visit-the-museum-3520cda5.webp"],
 ["Let us make a plan together.","Birlikte bir plan yapalım.","assets/word-images/learning-v1/let-us-make-a-plan-together-1ed1b1f9.webp"],
 ["because","çünkü","assets/word-images/learning-v1/because-ff274f81.webp"],
 ["I like walking because it is relaxing.","Rahatlatıcı olduğu için yürümeyi severim.","assets/word-images/learning-v1/i-like-walking-because-it-is-relaxing-f2b84f00.webp"],
 ["I agree with you.","Seninle aynı fikirdeyim.","assets/word-images/learning-v1/i-agree-with-you-858e5377.webp"],
 ["improve","geliştirmek","assets/word-images/learning-v1/improve-19a2ab4e.webp"],
 ["My goal is to learn English.","Hedefim İngilizce öğrenmek.","assets/word-images/learning-v1/my-goal-is-to-learn-english-d5c187a5.webp"],
 ["I want to improve my speaking.","Konuşmamı geliştirmek istiyorum.","assets/word-images/learning-v1/i-want-to-improve-my-speaking-a24d6e34.webp"],
 ["change the time","saati değiştirmek","assets/word-images/learning-v1/change-the-time-b1a6a942.webp"],
 ["Are you available on Friday?","Cuma günü müsait misin?","assets/word-images/learning-v1/are-you-available-on-friday-efa68569.webp"],
 ["Can we change the time?","Saati değiştirebilir miyiz?","assets/word-images/learning-v1/can-we-change-the-time-9e91b7a6.webp"],
 ["Please call me back later.","Lütfen beni daha sonra geri ara.","assets/word-images/learning-v1/please-call-me-back-later-a85ebfdb.webp"],
 ["I think this is the wrong number.","Sanırım bu yanlış numara.","assets/word-images/learning-v1/i-think-this-is-the-wrong-number-a79bff19.webp"],
 ["Go straight for five minutes.","Beş dakika düz git.","assets/word-images/learning-v1/go-straight-for-five-minutes-8a8866ad.webp"],
 ["The library is opposite the park.","Kütüphane parkın karşısında.","assets/word-images/learning-v1/the-library-is-opposite-the-park-149b935f.webp"],
 ["That sounds nice.","Kulağa hoş geliyor.","assets/word-images/learning-v1/that-sounds-nice-e36dba80.webp"],
 ["Maybe next time.","Belki başka zaman.","assets/word-images/learning-v1/maybe-next-time-d2d5eb35.webp"],
 ["That sounds nice, thank you.","Kulağa hoş geliyor, teşekkür ederim.","assets/word-images/learning-v1/that-sounds-nice-thank-you-ef40a954.webp"],
 ["I'm busy, maybe next time.","Meşgulüm, belki başka zaman.","assets/word-images/learning-v1/i-m-busy-maybe-next-time-a2900c00.webp"],
 ["describe","tarif etmek","assets/word-images/learning-v1/describe-716b6a97.webp"],
 ["belong to","ait olmak","assets/word-images/learning-v1/belong-to-5b5cb745.webp"],
 ["Can you describe your bag?","Çantanı tarif edebilir misin?","assets/word-images/learning-v1/can-you-describe-your-bag-98972459.webp"],
 ["This jacket belongs to me.","Bu ceket bana ait.","assets/word-images/learning-v1/this-jacket-belongs-to-me-e5ac750b.webp"],
 ["need to","yapması gerekmek","assets/word-images/learning-v1/need-to-2e0a3045.webp"],
 ["I need to finish my homework.","Ödevimi bitirmem gerekiyor.","assets/word-images/learning-v1/i-need-to-finish-my-homework-5da95259.webp"],
 ["You can ask for help.","Yardım isteyebilirsin.","assets/word-images/learning-v1/you-can-ask-for-help-c8c479d7.webp"],
 ["stayed","kaldı","assets/word-images/learning-v1/stayed-7a60ba38.webp"],
 ["walked","yürüdü","assets/word-images/learning-v1/walked-4e41f9bb.webp"],
 ["We stayed at home on Sunday.","Pazar günü evde kaldık.","assets/word-images/learning-v1/we-stayed-at-home-on-sunday-07aa5bf9.webp"],
 ["She walked to the park.","O, parka yürüdü.","assets/word-images/learning-v1/she-walked-to-the-park-aedd7f1c.webp"],
 ["saw","gördü","assets/word-images/learning-v1/saw-fc2c1997.webp"],
 ["bought","satın aldı","assets/word-images/learning-v1/bought-1b298e99.webp"],
 ["I saw the sea yesterday.","Dün denizi gördüm.","assets/word-images/learning-v1/i-saw-the-sea-yesterday-cd6cc68b.webp"],
 ["He bought a ticket online.","O, internetten bir bilet aldı.","assets/word-images/learning-v1/he-bought-a-ticket-online-5c14cd2f.webp"],
 ["next week","gelecek hafta","assets/word-images/learning-v1/next-week-43b4d993.webp"],
 ["We are going to travel tomorrow.","Yarın seyahat edeceğiz.","assets/word-images/learning-v1/we-are-going-to-travel-tomorrow-fc30fdc5.webp"],
 ["She is going to start next week.","O, gelecek hafta başlayacak.","assets/word-images/learning-v1/she-is-going-to-start-next-week-fa0af1ae.webp"],
 ["faster","daha hızlı","assets/word-images/learning-v1/faster-1bc1d761.webp"],
 ["more comfortable","daha rahat","assets/word-images/learning-v1/more-comfortable-4f566a4b.webp"],
 ["The train is faster than the bus.","Tren otobüsten daha hızlı.","assets/word-images/learning-v1/the-train-is-faster-than-the-bus-0fa6c346.webp"],
 ["This chair is more comfortable.","Bu sandalye daha rahat.","assets/word-images/learning-v1/this-chair-is-more-comfortable-63101460.webp"],
 ["have visited","ziyaret etmiş olmak","assets/word-images/learning-v1/have-visited-cf0cf392.webp"],
 ["Have you visited Ankara?","Ankara'yı ziyaret ettin mi?","assets/word-images/learning-v1/have-you-visited-ankara-ab4ce4c8.webp"],
 ["I have never flown before.","Daha önce hiç uçmadım.","assets/word-images/learning-v1/i-have-never-flown-before-d9b9afd1.webp"],
 ["instead","onun yerine","assets/word-images/learning-v1/instead-9ebcee9a.webp"],
 ["another day","başka bir gün","assets/word-images/learning-v1/another-day-47794cbd.webp"],
 ["Let's watch a film instead.","Onun yerine film izleyelim.","assets/word-images/learning-v1/let-s-watch-a-film-instead-3b1e3f60.webp"],
 ["We can meet another day.","Başka bir gün buluşabiliriz.","assets/word-images/learning-v1/we-can-meet-another-day-352bc41d.webp"],
 ["single room","tek kişilik oda","assets/word-images/learning-v1/single-room-d7e76a3c.webp"],
 ["check in","giriş yapmak","assets/word-images/learning-v1/check-in-36b2b326.webp"],
 ["I'd like a single room.","Tek kişilik bir oda istiyorum.","assets/word-images/learning-v1/i-d-like-a-single-room-cefd6d66.webp"],
 ["What time can we check in?","Saat kaçta giriş yapabiliriz?","assets/word-images/learning-v1/what-time-can-we-check-in-6333e582.webp"],
 ["I'd like chicken for my main course.","Ana yemek olarak tavuk istiyorum.","assets/word-images/learning-v1/i-d-like-chicken-for-my-main-course-a6fead2c.webp"],
 ["Could we have the bill, please?","Hesabı alabilir miyiz, lütfen?","assets/word-images/learning-v1/could-we-have-the-bill-please-ee45f5a6.webp"],
 ["exchange","değiştirmek","assets/word-images/learning-v1/exchange-6365861e.webp"],
 ["Here is my receipt.","İşte fişim.","assets/word-images/learning-v1/here-is-my-receipt-3e8bc432.webp"],
 ["Can I exchange this shirt?","Bu gömleği değiştirebilir miyim?","assets/word-images/learning-v1/can-i-exchange-this-shirt-02f1377d.webp"],
 ["pharmacy","eczane","assets/word-images/learning-v1/pharmacy-77c82b31.webp"],
 ["Is this medicine for adults?","Bu ilaç yetişkinler için mi?","assets/word-images/learning-v1/is-this-medicine-for-adults-9e833ac0.webp"],
 ["Where is the nearest pharmacy?","En yakın eczane nerede?","assets/word-images/learning-v1/where-is-the-nearest-pharmacy-b37d31d1.webp"],
 ["platform","peron","assets/word-images/learning-v1/platform-7abfce13.webp"],
 ["return ticket","gidiş dönüş bileti","assets/word-images/learning-v1/return-ticket-b4bb0c0d.webp"],
 ["get off","inmek","assets/word-images/learning-v1/get-off-5e100576.webp"],
 ["I'd like a return ticket.","Gidiş dönüş bileti istiyorum.","assets/word-images/learning-v1/i-d-like-a-return-ticket-fa5566e8.webp"],
 ["We need to get off here.","Burada inmemiz gerekiyor.","assets/word-images/learning-v1/we-need-to-get-off-here-67d3b0e0.webp"],
 ["date of birth","doğum tarihi","assets/word-images/learning-v1/date-of-birth-6aa064da.webp"],
 ["signature","imza","assets/word-images/learning-v1/signature-4cfde4d4.webp"],
 ["What is your date of birth?","Doğum tarihiniz nedir?","assets/word-images/learning-v1/what-is-your-date-of-birth-9cd00f44.webp"],
 ["We need your signature below.","Aşağıya imzanız gerekiyor.","assets/word-images/learning-v1/we-need-your-signature-below-b16c1e40.webp"],
 ["at that moment","o anda","assets/word-images/learning-v1/at-that-moment-d71a7e6c.webp"],
 ["suddenly","aniden","assets/word-images/learning-v1/suddenly-88510149.webp"],
 ["At that moment, the lights went out.","O anda ışıklar söndü.","assets/word-images/learning-v1/at-that-moment-the-lights-went-out-b4ba9ea4.webp"],
 ["Suddenly, someone knocked on the door.","Aniden biri kapıyı çaldı.","assets/word-images/learning-v1/suddenly-someone-knocked-on-the-door-00fc444f.webp"],
 ["no longer","artık değil","assets/word-images/learning-v1/no-longer-9b6313c0.webp"],
 ["get used to","alışmak","assets/word-images/learning-v1/get-used-to-d9fdffb1.webp"],
 ["We no longer live in the city.","Artık şehirde yaşamıyoruz.","assets/word-images/learning-v1/we-no-longer-live-in-the-city-57e3832f.webp"],
 ["I'm getting used to my new school.","Yeni okuluma alışıyorum.","assets/word-images/learning-v1/i-m-getting-used-to-my-new-school-4b352fa9.webp"],
 ["make progress","ilerleme kaydetmek","assets/word-images/learning-v1/make-progress-67293f52.webp"],
 ["give up","vazgeçmek","assets/word-images/learning-v1/give-up-2ecea40b.webp"],
 ["I'm making progress with my speaking.","Konuşma becerimde ilerleme kaydediyorum.","assets/word-images/learning-v1/i-m-making-progress-with-my-speaking-712de64e.webp"],
 ["Don't give up when something is difficult.","Bir şey zor olduğunda vazgeçme.","assets/word-images/learning-v1/don-t-give-up-when-something-is-difficult-2f3235e6.webp"],
 ["learn from","ders çıkarmak","assets/word-images/learning-v1/learn-from-533fd69f.webp"],
 ["I realised that I had the wrong ticket.","Yanlış biletim olduğunu fark ettim.","assets/word-images/learning-v1/i-realised-that-i-had-the-wrong-ticket-c92e0d19.webp"],
 ["We can learn from our mistakes.","Hatalarımızdan ders çıkarabiliriz.","assets/word-images/learning-v1/we-can-learn-from-our-mistakes-5aa694f8.webp"],
 ["told me","bana söyledi","assets/word-images/learning-v1/told-me-44918beb.webp"],
 ["according to","göre","assets/word-images/learning-v1/according-to-08ba5cf2.webp"],
 ["He told me he was moving abroad.","Bana yurt dışına taşınacağını söyledi.","assets/word-images/learning-v1/he-told-me-he-was-moving-abroad-a4133f8d.webp"],
 ["According to the news, the road is closed.","Haberlere göre yol kapalı.","assets/word-images/learning-v1/according-to-the-news-the-road-is-closed-e7050ac0.webp"],
 ["however","ancak","assets/word-images/learning-v1/however-9b951a65.webp"],
 ["in the end","sonunda","assets/word-images/learning-v1/in-the-end-e720cf7b.webp"],
 ["I was tired. However, I finished the work.","Yorgundum. Ancak işi bitirdim.","assets/word-images/learning-v1/i-was-tired-however-i-finished-the-work-b96c3308.webp"],
 ["In the end, everyone arrived safely.","Sonunda herkes güvenle ulaştı.","assets/word-images/learning-v1/in-the-end-everyone-arrived-safely-40d1e8f3.webp"],
 ["as long as","sürece","assets/word-images/learning-v1/as-long-as-31880246.webp"],
 ["in case","olur diye","assets/word-images/learning-v1/in-case-6110daa0.webp"],
 ["You can join as long as you register.","Kaydolduğun sürece katılabilirsin.","assets/word-images/learning-v1/you-can-join-as-long-as-you-register-a625de8a.webp"],
 ["Take an umbrella in case it rains.","Yağmur yağar diye şemsiye al.","assets/word-images/learning-v1/take-an-umbrella-in-case-it-rains-2fa93fb9.webp"],
 ["would rather","tercih ederdim","assets/word-images/learning-v1/would-rather-e0fb7eb8.webp"],
 ["could afford","maddi gücü yetebilirdi","assets/word-images/learning-v1/could-afford-13ee3759.webp"],
 ["I would rather travel by train.","Trenle seyahat etmeyi tercih ederdim.","assets/word-images/learning-v1/i-would-rather-travel-by-train-529dd65a.webp"],
 ["If I earned more, I could afford a car.","Daha çok kazansam araba alabilirdim.","assets/word-images/learning-v1/if-i-earned-more-i-could-afford-a-car-fdb5caa6.webp"],
 ["refund","para iadesi","assets/word-images/learning-v1/refund-25285ddd.webp"],
 ["replace","yenisiyle değiştirmek","assets/word-images/learning-v1/replace-c6bd457b.webp"],
 ["I'd like to request a refund.","Para iadesi talep etmek istiyorum.","assets/word-images/learning-v1/i-d-like-to-request-a-refund-35adb1b3.webp"],
 ["Could you replace the damaged item?","Hasarlı ürünü yenisiyle değiştirebilir misiniz?","assets/word-images/learning-v1/could-you-replace-the-damaged-item-641b90e1.webp"],
 ["as a result","sonuç olarak","assets/word-images/learning-v1/as-a-result-d1fc3731.webp"],
 ["Planning ahead helps prevent problems.","Önceden plan yapmak sorunları önlemeye yardımcı olur.","assets/word-images/learning-v1/planning-ahead-helps-prevent-problems-f728cca3.webp"],
 ["As a result, we saved both time and money.","Sonuç olarak hem zamandan hem paradan tasarruf ettik.","assets/word-images/learning-v1/as-a-result-we-saved-both-time-and-money-8d00db86.webp"],
 ["take turns","sırayla yapmak","assets/word-images/learning-v1/take-turns-ddcca244.webp"],
 ["deadline","son teslim tarihi","assets/word-images/learning-v1/deadline-5d6d00ab.webp"],
 ["We take turns checking the answers.","Cevapları sırayla kontrol ediyoruz.","assets/word-images/learning-v1/we-take-turns-checking-the-answers-d9e44c95.webp"],
 ["The deadline has been moved to Friday.","Son teslim tarihi cumaya alındı.","assets/word-images/learning-v1/the-deadline-has-been-moved-to-friday-eebb8f34.webp"],
 ["drawback","dezavantaj","assets/word-images/learning-v1/drawback-0bc59c77.webp"],
 ["worth trying","denemeye değer","assets/word-images/learning-v1/worth-trying-c9fbd4d1.webp"],
 ["One drawback is the long journey.","Bir dezavantaj uzun yolculuk.","assets/word-images/learning-v1/one-drawback-is-the-long-journey-f5553515.webp"],
 ["I think this approach is worth trying.","Bence bu yaklaşım denemeye değer.","assets/word-images/learning-v1/i-think-this-approach-is-worth-trying-a4ed2cf9.webp"],
 ["protect wildlife","yaban hayatını korumak","assets/word-images/learning-v1/protect-wildlife-63f219c6.webp"],
 ["Reusable bags help us use less plastic.","Yeniden kullanılabilir çantalar daha az plastik kullanmamızı sağlar.","assets/word-images/learning-v1/reusable-bags-help-us-use-less-plastic-cfb1b322.webp"],
 ["This project aims to protect wildlife.","Bu proje yaban hayatını korumayı amaçlıyor.","assets/word-images/learning-v1/this-project-aims-to-protect-wildlife-dffe5e04.webp"],
 ["respect","saygı göstermek","assets/word-images/learning-v1/respect-73ce3ab8.webp"],
 ["We should respect different ways of life.","Farklı yaşam biçimlerine saygı göstermeliyiz.","assets/word-images/learning-v1/we-should-respect-different-ways-of-life-d67d4de9.webp"],
 ["Visitors can take part in the festival.","Ziyaretçiler festivale katılabilir.","assets/word-images/learning-v1/visitors-can-take-part-in-the-festival-3c08bcf0.webp"],
 ["check the facts","gerçekleri kontrol etmek","assets/word-images/learning-v1/check-the-facts-16b390b8.webp"],
 ["misleading","yanıltıcı","assets/word-images/learning-v1/misleading-86cf0854.webp"],
 ["We need to check the facts carefully.","Gerçekleri dikkatle kontrol etmemiz gerekiyor.","assets/word-images/learning-v1/we-need-to-check-the-facts-carefully-36e5928c.webp"],
 ["The title was misleading.","Başlık yanıltıcıydı.","assets/word-images/learning-v1/the-title-was-misleading-fe89b1d2.webp"],
 ["apply for","başvurmak","assets/word-images/learning-v1/apply-for-29c4699c.webp"],
 ["develop skills","beceriler geliştirmek","assets/word-images/learning-v1/develop-skills-5904e463.webp"],
 ["I am planning to apply for a scholarship.","Bursa başvurmayı planlıyorum.","assets/word-images/learning-v1/i-am-planning-to-apply-for-a-scholarship-cb3bf13d.webp"],
 ["Group projects help students develop skills.","Grup projeleri öğrencilerin beceriler geliştirmesine yardımcı olur.","assets/word-images/learning-v1/group-projects-help-students-develop-skills-4e3210ef.webp"],
 ["make a difference","fark yaratmak","assets/word-images/learning-v1/make-a-difference-a78013c1.webp"],
 ["community","topluluk","assets/word-images/learning-v1/community-f6d1ee28.webp"],
 ["Small actions can make a difference.","Küçük eylemler fark yaratabilir.","assets/word-images/learning-v1/small-actions-can-make-a-difference-0ea61801.webp"],
 ["The whole community supported the project.","Bütün topluluk projeyi destekledi.","assets/word-images/learning-v1/the-whole-community-supported-the-project-c19fd28c.webp"],
 ["because of","nedeniyle","assets/word-images/learning-v1/because-of-3a9dd69d.webp"],
 ["for instance","örneğin","assets/word-images/learning-v1/for-instance-a2a7e110.webp"],
 ["The event was delayed because of the weather.","Etkinlik hava nedeniyle ertelendi.","assets/word-images/learning-v1/the-event-was-delayed-because-of-the-weather-3c5b03f7.webp"],
 ["For instance, cycling is both cheap and healthy.","Örneğin bisiklete binmek hem ucuz hem sağlıklıdır.","assets/word-images/learning-v1/for-instance-cycling-is-both-cheap-and-healthy-d209e10a.webp"],
 ["be inspired by","esinlenmek","assets/word-images/learning-v1/be-inspired-by-ebb32486.webp"],
 ["The writer was inspired by a journey abroad.","Yazar yurt dışına yaptığı bir yolculuktan esinlendi.","assets/word-images/learning-v1/the-writer-was-inspired-by-a-journey-abroad-8b0d5a04.webp"],
 ["I would recommend this film to anyone who enjoys mysteries.","Bu filmi gizem seven herkese tavsiye ederim.","assets/word-images/learning-v1/i-would-recommend-this-film-to-anyone-who-enjoys-f9462cbd.webp"],
 ["strength","güçlü yön","assets/word-images/learning-v1/strength-ab847354.webp"],
 ["deal with","başa çıkmak","assets/word-images/learning-v1/deal-with-7fad33f1.webp"],
 ["One of my strengths is working well in a team.","Güçlü yönlerimden biri ekip içinde iyi çalışmak.","assets/word-images/learning-v1/one-of-my-strengths-is-working-well-in-a-team-923439ff.webp"],
 ["How do you deal with unexpected situations?","Beklenmedik durumlarla nasıl başa çıkarsınız?","assets/word-images/learning-v1/how-do-you-deal-with-unexpected-situations-c8164327.webp"],
 ["afford","maddi gücü yetmek","assets/word-images/learning-v1/afford-9f98eb15.webp"],
 ["good value","fiyatına göre iyi","assets/word-images/learning-v1/good-value-5631c42f.webp"],
 ["We can't afford to replace all the furniture.","Bütün mobilyaları değiştirmeye maddi gücümüz yetmez.","assets/word-images/learning-v1/we-can-t-afford-to-replace-all-the-furniture-7a086ba4.webp"],
 ["This ticket offers good value for families.","Bu bilet aileler için fiyatına göre iyi bir seçenek sunuyor.","assets/word-images/learning-v1/this-ticket-offers-good-value-for-families-39346ade.webp"],
 ["keep fit","formda kalmak","assets/word-images/learning-v1/keep-fit-9fe7cce0.webp"],
 ["I'm trying to cut down on sugary drinks.","Şekerli içecekleri azaltmaya çalışıyorum.","assets/word-images/learning-v1/i-m-trying-to-cut-down-on-sugary-drinks-9f9da64b.webp"],
 ["Walking regularly is a simple way to keep fit.","Düzenli yürümek formda kalmanın basit bir yoludur.","assets/word-images/learning-v1/walking-regularly-is-a-simple-way-to-keep-fit-9bd14fff.webp"],
 ["get lost","kaybolmak","assets/word-images/learning-v1/get-lost-64321369.webp"],
 ["Check your equipment before you leave.","Ayrılmadan önce ekipmanını kontrol et.","assets/word-images/learning-v1/check-your-equipment-before-you-leave-c1ec5537.webp"],
 ["We got lost because we followed the wrong path.","Yanlış patikayı takip ettiğimiz için kaybolduk.","assets/word-images/learning-v1/we-got-lost-because-we-followed-the-wrong-path-95bb75a4.webp"],
 ["I apologised for arriving late.","Geç geldiğim için özür diledim.","assets/word-images/learning-v1/i-apologised-for-arriving-late-1f64aba1.webp"],
 ["We get along even though we have different interests.","Farklı ilgi alanlarımız olsa da iyi geçiniriz.","assets/word-images/learning-v1/we-get-along-even-though-we-have-different-inter-290011e7.webp"],
 ["find out","öğrenmek","assets/word-images/learning-v1/find-out-8ea36381.webp"],
 ["We observed how the plants changed over a week.","Bitkilerin bir hafta boyunca nasıl değiştiğini gözlemledik.","assets/word-images/learning-v1/we-observed-how-the-plants-changed-over-a-week-d70fd8ed.webp"],
 ["We wanted to find out which material was stronger.","Hangi malzemenin daha dayanıklı olduğunu öğrenmek istedik.","assets/word-images/learning-v1/we-wanted-to-find-out-which-material-was-stronge-70556aa2.webp"],
 ["nevertheless","buna rağmen","assets/word-images/learning-v1/nevertheless-5c492fd7.webp"],
 ["outweigh","ağır basmak","assets/word-images/learning-v1/outweigh-d48d831c.webp"],
 ["Nevertheless, face-to-face contact remains valuable.","Buna rağmen yüz yüze iletişim değerini korur.","assets/word-images/learning-v1/nevertheless-face-to-face-contact-remains-valuab-fa7ab2db.webp"],
 ["The benefits may outweigh the disadvantages.","Yararlar dezavantajlardan ağır basabilir.","assets/word-images/learning-v1/the-benefits-may-outweigh-the-disadvantages-1bc6d5dc.webp"],
 ["claim","iddia","assets/word-images/learning-v1/claim-e280fc09.webp"],
 ["support an argument","bir savı desteklemek","assets/word-images/learning-v1/support-an-argument-a08e96d3.webp"],
 ["The author makes a claim without reliable sources.","Yazar güvenilir kaynaklar olmadan bir iddiada bulunuyor.","assets/word-images/learning-v1/the-author-makes-a-claim-without-reliable-source-52e70c3b.webp"],
 ["These findings support the argument for further research.","Bu bulgular daha fazla araştırma yapılması gerektiği savını destekliyor.","assets/word-images/learning-v1/these-findings-support-the-argument-for-further--68ed288a.webp"],
 ["I see your point","ne demek istediğini anlıyorum","assets/word-images/learning-v1/i-see-your-point-09c17ec1.webp"],
 ["not necessarily","her zaman öyle değil","assets/word-images/learning-v1/not-necessarily-c34a8f46.webp"],
 ["I see your point, although I interpret the data differently.","Verileri farklı yorumlasam da ne demek istediğini anlıyorum.","assets/word-images/learning-v1/i-see-your-point-although-i-interpret-the-data-d-83ecc326.webp"],
 ["A higher price does not necessarily mean better quality.","Daha yüksek fiyat her zaman daha iyi kalite anlamına gelmez.","assets/word-images/learning-v1/a-higher-price-does-not-necessarily-mean-better--d86ab452.webp"],
 ["imply","ima etmek","assets/word-images/learning-v1/imply-0cdfb17e.webp"],
 ["draw a conclusion","sonuç çıkarmak","assets/word-images/learning-v1/draw-a-conclusion-3e115c77.webp"],
 ["The report implies that demand will continue to rise.","Rapor talebin artmaya devam edeceğini ima ediyor.","assets/word-images/learning-v1/the-report-implies-that-demand-will-continue-to--de04c22d.webp"],
 ["We cannot draw a conclusion from one example.","Tek bir örnekten sonuç çıkaramayız.","assets/word-images/learning-v1/we-cannot-draw-a-conclusion-from-one-example-83ec32c6.webp"],
 ["acknowledge","kabul etmek","assets/word-images/learning-v1/acknowledge-f57044d8.webp"],
 ["address a concern","bir kaygıyı ele almak","assets/word-images/learning-v1/address-a-concern-46f77df7.webp"],
 ["We should acknowledge the limitations of this approach.","Bu yaklaşımın sınırlamalarını kabul etmeliyiz.","assets/word-images/learning-v1/we-should-acknowledge-the-limitations-of-this-ap-979269e6.webp"],
 ["The proposal fails to address residents' concerns.","Öneri sakinlerin kaygılarını ele almakta yetersiz kalıyor.","assets/word-images/learning-v1/the-proposal-fails-to-address-residents-concerns-d9b9583b.webp"],
 ["provided that","koşuluyla","assets/word-images/learning-v1/provided-that-b174ed49.webp"],
 ["therefore","bu nedenle","assets/word-images/learning-v1/therefore-53694139.webp"],
 ["The plan could work provided that funding is secured.","Finansman sağlanması koşuluyla plan işe yarayabilir.","assets/word-images/learning-v1/the-plan-could-work-provided-that-funding-is-sec-759ded7a.webp"],
 ["Therefore, a gradual change would be more practical.","Bu nedenle kademeli bir değişiklik daha uygulanabilir olacaktır.","assets/word-images/learning-v1/therefore-a-gradual-change-would-be-more-practic-5d1b01c3.webp"],
 ["digital divide","dijital uçurum","assets/word-images/learning-v1/digital-divide-f7d9fd2b.webp"],
 ["Convenience should not come at the expense of privacy.","Kolaylık mahremiyet pahasına sağlanmamalı.","assets/word-images/learning-v1/convenience-should-not-come-at-the-expense-of-pr-2e0527b5.webp"],
 ["The digital divide limits access to educational opportunities.","Dijital uçurum eğitim fırsatlarına erişimi sınırlıyor.","assets/word-images/learning-v1/the-digital-divide-limits-access-to-educational--07dea905.webp"],
 ["long-term impact","uzun vadeli etki","assets/word-images/learning-v1/long-term-impact-ea9927fa.webp"],
 ["trade-off","ödünleşim","assets/word-images/learning-v1/trade-off-b1def614.webp"],
 ["We should consider the long-term impact of our choices.","Seçimlerimizin uzun vadeli etkisini dikkate almalıyız.","assets/word-images/learning-v1/we-should-consider-the-long-term-impact-of-our-c-acab7f40.webp"],
 ["Every energy policy involves a trade-off.","Her enerji politikası bir ödünleşim içerir.","assets/word-images/learning-v1/every-energy-policy-involves-a-trade-off-07dbc19d.webp"],
 ["disadvantaged","dezavantajlı","assets/word-images/learning-v1/disadvantaged-0218d29a.webp"],
 ["barrier","engel","assets/word-images/learning-v1/barrier-da013271.webp"],
 ["The programme supports students from disadvantaged backgrounds.","Program dezavantajlı koşullardan gelen öğrencileri destekliyor.","assets/word-images/learning-v1/the-programme-supports-students-from-disadvantag-1548bd95.webp"],
 ["Transport costs can become a barrier to participation.","Ulaşım maliyetleri katılımın önünde bir engele dönüşebilir.","assets/word-images/learning-v1/transport-costs-can-become-a-barrier-to-particip-0b93bf77.webp"],
 ["verify","doğrulamak","assets/word-images/learning-v1/verify-2015b125.webp"],
 ["take out of context","bağlamından koparmak","assets/word-images/learning-v1/take-out-of-context-b3fd2298.webp"],
 ["The figures must be verified before publication.","Rakamlar yayımlanmadan önce doğrulanmalı.","assets/word-images/learning-v1/the-figures-must-be-verified-before-publication-c03be9a0.webp"],
 ["The speaker's words were taken out of context.","Konuşmacının sözleri bağlamından koparıldı.","assets/word-images/learning-v1/the-speaker-s-words-were-taken-out-of-context-923d779a.webp"],
 ["by the time","zamanına kadar","assets/word-images/learning-v1/by-the-time-19887f85.webp"],
 ["will have","yapmış olacak","assets/word-images/learning-v1/will-have-e4b94aac.webp"],
 ["By the time we notice the problem, it may be too late.","Sorunu fark ettiğimizde çok geç olabilir.","assets/word-images/learning-v1/by-the-time-we-notice-the-problem-it-may-be-too--3c1e42c5.webp"],
 ["By 2030, the city will have expanded its rail network.","2030'a kadar şehir demir yolu ağını genişletmiş olacak.","assets/word-images/learning-v1/by-2030-the-city-will-have-expanded-its-rail-net-c0d73105.webp"],
 ["had it not been for","olmasaydı","assets/word-images/learning-v1/had-it-not-been-for-3a0113a2.webp"],
 ["might have","yapmış olabilirdi","assets/word-images/learning-v1/might-have-f72bb761.webp"],
 ["Had it not been for her help, we would have failed.","Onun yardımı olmasaydı başarısız olurduk.","assets/word-images/learning-v1/had-it-not-been-for-her-help-we-would-have-faile-875a4d7d.webp"],
 ["A different policy might have prevented the shortage.","Farklı bir politika kıtlığı önlemiş olabilirdi.","assets/word-images/learning-v1/a-different-policy-might-have-prevented-the-shor-81a29542.webp"],
 ["clarification","açıklığa kavuşturma","assets/word-images/learning-v1/clarification-b5c9db8e.webp"],
 ["at your earliest convenience","müsait olduğunuz en kısa zamanda","assets/word-images/learning-v1/at-your-earliest-convenience-fa54a077.webp"],
 ["I would appreciate clarification on the assessment criteria.","Değerlendirme ölçütlerinin açıklığa kavuşturulmasını rica ederim.","assets/word-images/learning-v1/i-would-appreciate-clarification-on-the-assessme-6c59e4c7.webp"],
 ["Please reply at your earliest convenience.","Lütfen müsait olduğunuz en kısa zamanda yanıtlayın.","assets/word-images/learning-v1/please-reply-at-your-earliest-convenience-770314c6.webp"],
 ["whereas","oysa","assets/word-images/learning-v1/whereas-9d9b07b4.webp"],
 ["account for","oluşturmak","assets/word-images/learning-v1/account-for-0686cee4.webp"],
 ["Urban demand rose, whereas rural demand remained stable.","Kentlerde talep artarken kırsal kesimde sabit kaldı.","assets/word-images/learning-v1/urban-demand-rose-whereas-rural-demand-remained--1e8b6309.webp"],
 ["Renewable sources account for a third of production.","Yenilenebilir kaynaklar üretimin üçte birini oluşturuyor.","assets/word-images/learning-v1/renewable-sources-account-for-a-third-of-product-2b22c551.webp"],
 ["in particular","özellikle","assets/word-images/learning-v1/in-particular-95f6426b.webp"],
 ["bear in mind","akılda tutmak","assets/word-images/learning-v1/bear-in-mind-4ccac5eb.webp"],
 ["This applies to younger learners in particular.","Bu özellikle daha küçük yaştaki öğrenenler için geçerli.","assets/word-images/learning-v1/this-applies-to-younger-learners-in-particular-5ce1a3dc.webp"],
 ["Bear in mind that the sample was relatively small.","Örneklemin nispeten küçük olduğunu akılda tutun.","assets/word-images/learning-v1/bear-in-mind-that-the-sample-was-relatively-smal-1777aa36.webp"],
 ["room for improvement","geliştirme payı","assets/word-images/learning-v1/room-for-improvement-e6aa28dc.webp"],
 ["take into account","dikkate almak","assets/word-images/learning-v1/take-into-account-c40b5458.webp"],
 ["There is room for improvement in the final section.","Son bölümde geliştirme payı var.","assets/word-images/learning-v1/there-is-room-for-improvement-in-the-final-secti-bd612c11.webp"],
 ["We should take individual needs into account.","Bireysel ihtiyaçları dikkate almalıyız.","assets/word-images/learning-v1/we-should-take-individual-needs-into-account-15ed69fe.webp"],
 ["mutually beneficial","karşılıklı yararlı","assets/word-images/learning-v1/mutually-beneficial-5212556c.webp"],
 ["on condition that","koşuluyla","assets/word-images/learning-v1/on-condition-that-e1af76aa.webp"],
 ["We are looking for a mutually beneficial solution.","Karşılıklı yararlı bir çözüm arıyoruz.","assets/word-images/learning-v1/we-are-looking-for-a-mutually-beneficial-solutio-12cf1368.webp"],
 ["They agreed on condition that costs were shared.","Maliyetlerin paylaşılması koşuluyla anlaştılar.","assets/word-images/learning-v1/they-agreed-on-condition-that-costs-were-shared-0e4770d9.webp"],
 ["underlying issue","temel mesele","assets/word-images/learning-v1/underlying-issue-440506d1.webp"],
 ["implication","çıkarım","assets/word-images/learning-v1/implication-6298d35a.webp"],
 ["The underlying issue is unequal access to resources.","Temel mesele kaynaklara eşit olmayan erişim.","assets/word-images/learning-v1/the-underlying-issue-is-unequal-access-to-resour-de530348.webp"],
 ["The implications extend beyond the education sector.","Çıkarımlar eğitim sektörünün ötesine uzanıyor.","assets/word-images/learning-v1/the-implications-extend-beyond-the-education-sec-53801e46.webp"],
 ["peer pressure","akran baskısı","assets/word-images/learning-v1/peer-pressure-619ec3dd.webp"],
 ["self-awareness","öz farkındalık","assets/word-images/learning-v1/self-awareness-37b6b445.webp"],
 ["Peer pressure may discourage people from expressing doubts.","Akran baskısı insanların şüphelerini dile getirmesini engelleyebilir.","assets/word-images/learning-v1/peer-pressure-may-discourage-people-from-express-7f2ced44.webp"],
 ["Self-awareness helps us recognise the motives behind our choices.","Öz farkındalık seçimlerimizin arkasındaki güdüleri tanımamıza yardımcı olur.","assets/word-images/learning-v1/self-awareness-helps-us-recognise-the-motives-be-9b03a31e.webp"],
 ["consumer confidence","tüketici güveni","assets/word-images/learning-v1/consumer-confidence-b73c6167.webp"],
 ["disposable income","harcanabilir gelir","assets/word-images/learning-v1/disposable-income-c978c64d.webp"],
 ["Consumer confidence tends to fall during periods of uncertainty.","Belirsizlik dönemlerinde tüketici güveni düşme eğilimindedir.","assets/word-images/learning-v1/consumer-confidence-tends-to-fall-during-periods-abce07a2.webp"],
 ["Spending patterns change as disposable income increases.","Harcanabilir gelir arttıkça harcama alışkanlıkları değişir.","assets/word-images/learning-v1/spending-patterns-change-as-disposable-income-in-b239e2e3.webp"],
 ["accountability","hesap verebilirlik","assets/word-images/learning-v1/accountability-753c0227.webp"],
 ["conflict of interest","çıkar çatışması","assets/word-images/learning-v1/conflict-of-interest-9f9387b3.webp"],
 ["Public accountability requires decisions to be explained clearly.","Kamuya karşı hesap verebilirlik kararların açıkça açıklanmasını gerektirir.","assets/word-images/learning-v1/public-accountability-requires-decisions-to-be-e-b8ff619a.webp"],
 ["A conflict of interest could undermine trust in the process.","Bir çıkar çatışması sürece duyulan güveni zayıflatabilir.","assets/word-images/learning-v1/a-conflict-of-interest-could-undermine-trust-in--38efb0f7.webp"],
 ["correlation","korelasyon","assets/word-images/learning-v1/correlation-563977d3.webp"],
 ["replicate","tekrarlayarak sınamak","assets/word-images/learning-v1/replicate-4625402d.webp"],
 ["Correlation does not establish a direct cause-and-effect relationship.","Korelasyon doğrudan bir neden sonuç ilişkisi ortaya koymaz.","assets/word-images/learning-v1/correlation-does-not-establish-a-direct-cause-an-a8cddf45.webp"],
 ["Other researchers have been unable to replicate the findings.","Diğer araştırmacılar bulguları tekrarlayarak elde edemedi.","assets/word-images/learning-v1/other-researchers-have-been-unable-to-replicate--deab195b.webp"],
 ["infrastructure","altyapı","assets/word-images/learning-v1/infrastructure-e3fe7238.webp"],
 ["preserve heritage","mirası korumak","assets/word-images/learning-v1/preserve-heritage-ae6207c9.webp"],
 ["Investment in infrastructure could ease pressure on public transport.","Altyapı yatırımları toplu taşıma üzerindeki baskıyı hafifletebilir.","assets/word-images/learning-v1/investment-in-infrastructure-could-ease-pressure-2ce2810a.webp"],
 ["Cities must adapt while finding ways to preserve their heritage.","Şehirler miraslarını korumanın yollarını bulurken uyum sağlamalıdır.","assets/word-images/learning-v1/cities-must-adapt-while-finding-ways-to-preserve-463382b7.webp"],
 ["underlying theme","altta yatan tema","assets/word-images/learning-v1/underlying-theme-4da0187b.webp"],
 ["ambiguity","belirsizlik","assets/word-images/learning-v1/ambiguity-7e441b2e.webp"],
 ["The underlying theme explores the tension between duty and desire.","Altta yatan tema görev ile arzu arasındaki gerilimi ele alır.","assets/word-images/learning-v1/the-underlying-theme-explores-the-tension-betwee-789dd443.webp"],
 ["The ambiguity of the ending allows several interpretations.","Sonun belirsizliği farklı yorumlara olanak tanır.","assets/word-images/learning-v1/the-ambiguity-of-the-ending-allows-several-inter-c7ffa077.webp"],
 ["cross-border","sınır ötesi","assets/word-images/learning-v1/cross-border-a0135af8.webp"],
 ["reach a consensus","görüş birliğine varmak","assets/word-images/learning-v1/reach-a-consensus-b394fcc2.webp"],
 ["Cross-border cooperation can strengthen responses to shared challenges.","Sınır ötesi iş birliği ortak sorunlara verilen yanıtları güçlendirebilir.","assets/word-images/learning-v1/cross-border-cooperation-can-strengthen-response-4058bdc0.webp"],
 ["The delegates struggled to reach a consensus on funding.","Delegeler finansman konusunda görüş birliğine varmakta zorlandı.","assets/word-images/learning-v1/the-delegates-struggled-to-reach-a-consensus-on--fffa1589.webp"],
 ["clock","duvar saati","assets/word-images/learning-v1/clock-1b8f724a.webp"],
 ["rice","pirinç","assets/word-images/learning-v1/rice-c464b56d.webp"],
 ["A mouse is small.","Fare küçüktür.","assets/word-images/pilot/a-mouse-is-small-19a0f2dd0f.png"],
 ["A horse is fast.","At hızlıdır.","assets/word-images/pilot/a-horse-is-fast-1db41175c3.png"],
 ["butterfly","kelebek","assets/word-images/learning-v1/butterfly-b05bb611.webp"],
 ["A fish can swim.","Balık yüzebilir.","assets/word-images/pilot/a-fish-can-swim-3334b883b7.png"],
 ["A butterfly has wings.","Kelebeğin kanatları vardır.","assets/word-images/pilot/a-butterfly-has-wings-0ad0e46d91.png"],
 ["tree","ağaç","assets/word-images/learning-v1/tree-c5a4b57d.webp"],
 ["leaf","yaprak","assets/word-images/learning-v1/leaf-005985cf.webp"],
 ["keys","anahtarlar","assets/word-images/learning-v1/keys-6731f9e9.webp"],
 ["ball","top","assets/word-images/learning-v1/ball-3e0685b6.webp"],
 ["racket","raket","assets/word-images/learning-v1/racket-9468f8ba.webp"],
 ["car","araba","assets/word-images/learning-v1/car-e06fb19e.webp"],
 ["bus","otobüs","assets/word-images/learning-v1/bus-cce22c25.webp"],
 ["train","tren","assets/word-images/learning-v1/train-d255a088.webp"],
 ["A kilo of apples, please.","Bir kilo elma, lütfen.","assets/word-images/pilot/a-kilo-of-apples-please-051f0d8a28.png"],
 ["A doctor helps people.","Doktor insanlara yardım eder.","assets/word-images/pilot/a-doctor-helps-people-1d7e51bfcb.png"],
 ["A farmer grows vegetables.","Çiftçi sebze yetiştirir.","assets/word-images/pilot/a-farmer-grows-vegetables-47f22caaa0.png"],
 ["A nurse works in a hospital.","Hemşire hastanede çalışır.","assets/word-images/pilot/a-nurse-works-in-a-hospital-e79cfe5986.png"],
 ["suitcase","bavul","assets/word-images/learning-v1/suitcase-8deb2fca.webp"],
 ["passport","pasaport","assets/word-images/learning-v1/passport-297a656a.webp"],
 ["phone","telefon","assets/word-images/learning-v1/phone-87c83360.webp"],
 ["circle","daire","assets/word-images/learning-v1/circle-4652ee12.webp"],
 ["square","kare","assets/word-images/learning-v1/square-1807f2bd.webp"],
 ["triangle","üçgen","assets/word-images/learning-v1/triangle-e2ae479d.webp"],
 ["train","antrenman yapmak","assets/word-images/learning-v1/train-a1f0afff.webp"],
].map(([en,tr,asset])=>[dmWordImageKey(en,tr),asset]));
let dmWordImageRequest;
function dmWordImageLoad(){
 if(!dmWordImageRequest){
  const manifest='parkur-word-pool-v1.json?v=20261125-2997';
  const url=appAsset(manifest);
  dmWordImageRequest=Promise.resolve().then(()=>root.fetch(url,{cache:'no-cache',credentials:'same-origin'})).then(r=>{if(!r.ok)throw Error('manifest');return r.json()}).then(dmWordImageIndex).catch(()=>{dmWordImageRequest=null;return new Map()});
 }
 return dmWordImageRequest;
}
async function dmWordImageResolve(en,tr,size=512){
 const key=dmWordImageKey(en,tr);if(!key)return null;
 const index=await dmWordImageLoad();
 const code=index.exactCase?.get(dmWordImageCaseKey(en,tr))||index.get(key)||index.relaxed?.get(dmWordImageRelaxedKey(en,tr))||index.aliases?.get(dmWordImageRelaxedKey(en,tr));
 const asset=dmLearningCardArt.get(key);
 if(!code&&asset){
  if(!/^\d{4}$/.test(asset))return appAsset(size===256&&/^assets\/word-images\/dec2026-p\d+\//.test(asset)?asset.replace('/512/','/256/'):asset);
  return dmWordImageBase+(size===256?'256':'512')+'/'+asset+'.webp';
 }
 return code?dmWordImagePath(code,size):null;
}
function dmWordImagePath(code,size){
 const base=dmStylizedWordImageIds.has(code)?dmStylizedWordImageBase:dmWordImageBase;
 return base+(size===256?'256':'512')+'/'+code+'.webp';
}
// Some games receive only the Turkish captions for their choices.
async function dmWordImageResolveTranslation(tr,size=512){
 const key=dmWordImageTranslationKey(tr);if(!key)return null;
 const index=await dmWordImageLoad();
 const code=index.translations?.get(key);
 return code?dmWordImagePath(code,size):null;
}
async function dmWordImageDecorate(button,en,tr,mode){
 // Matching is an audio/word exercise: never request or attach vocabulary art.
 if(mode==='match')return;
 if(!button||!button.isConnected)return;
 const marker=dmWordImageCaseKey(en,tr);
 if(button.dataset.dmPoolPending===marker||button.dataset.dmPoolDone===marker)return;
 button.dataset.dmPoolPending=marker;
 const url=await dmWordImageResolve(en,tr);
 if(button.dataset.dmPoolPending!==marker)return;
 if(!url||!button.isConnected){delete button.dataset.dmPoolPending;return;}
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
  if(slot.dataset.dmWordPending!==marker)return;
  if(!url||!slot.isConnected){delete slot.dataset.dmWordPending;return;}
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
 // Matching and choosing the Turkish meaning use text and audio.
 if(['eslestir','es','lab'].includes(task.tip))return;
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
function dmWordLocalArtwork(en,tr){
 const asset=dmLearningCardArt.get(dmWordImageKey(en,tr));
 return asset?.startsWith('assets/')?appAsset(asset):null;
}
// Game artwork is decorative. Keep the playable question or answer visible
// while loading, and drop late images when the round has already moved on.
async function dmAttachGameArt(host,tr,en){
 if(!host)return;
 try{
  const src=(en&&await dmWordImageResolve(en,tr,256))||await dmWordImageResolveTranslation(tr,256);
  if(!src||!host.isConnected)return;
  const image=new Image();
  image.alt='';image.draggable=false;image.decoding='async';
  image.addEventListener('load',()=>{
   if(!host.isConnected)return;
   host.replaceChildren(image);
   host.hidden=false;
  },{once:true});
  image.src=src;
 }catch{}
}
root.DMWordImagePool={localArt:dmWordLocalArtwork,key:dmWordImageKey,index:dmWordImageIndex,resolve:dmWordImageResolve,resolveTranslation:dmWordImageResolveTranslation,attachGameArt:dmAttachGameArt,decorate:dmWordImageDecorate,decoratePanel:dmWordImagePanel,decorateOption:(b,en,tr)=>dmWordImageInto(b,en,tr,'option')};

if(wordArtOnly)return;

const TYPES=['teach','hatirla','soyle','dinleSec','eslestir','eksik','lab','wordOrder','patternOrder','patternComplete','patternListen','patternTranslate'];
const titles={teach:'Dinle ve öğren',hatirla:'İngilizcesini seç',soyle:'Dinle ve söyle',dinleSec:'Dinle ve seç',eslestir:'Anlamları eşleştir',eksik:'Eksik harfi tamamla',lab:'Türkçesini seç',wordOrder:'Kelimeleri sıraya koy',patternOrder:'İfadeyi sıraya koy',patternComplete:'Eksik kelimeyi tamamla',patternListen:'İfadeyi dinle ve seç',patternTranslate:'Anlamından bul',sesliFinal:'Kelime kartları'};
let recognition=null,recognitionTimer=null;
function cancelSpeech(){clearTimeout(recognitionTimer);const previous=recognition;recognition=null;try{previous?.abort()}catch{}}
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
  const images=words.map(w=>c.textOnly?Promise.resolve(null):dmWordImageResolve(en(w),tr(w),512).catch(()=>null));
  function draw(){
   if(!current()||submitted)return;
   const index=i,w=words[index],english=en(w),turkish=tr(w);
   seen.add(index);
   label.innerHTML='<strong lang="en">'+esc(english)+'</strong><span>'+esc(turkish)+'</span>';
   picture.innerHTML=c.textOnly?'<span class="rq-teach-image-fallback" lang="en">'+esc(english)+'</span>':'<span class="rq-teach-image-fallback" aria-hidden="true">Aa</span>'+tapIcon;
   if(c.textOnly)card.querySelector('.rq-teach-hint').textContent='Tekrar dinlemek için kelimeye dokun';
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
  const mic=button('🎤',()=>{cancelSpeech();const SR=root.dmPapiSpeechRecognition||(root.Capacitor?.getPlatform?.()==='android'
   ? null : root.SpeechRecognition||root.webkitSpeechRecognition);
   if(!SR)return fail('Mikrofon desteklenmiyor.');mic.disabled=true;mic.classList.add('listening');status.textContent='Seni dinliyorum…';let received=false;const r=recognition=new SR();const isListening=()=>recognition===r&&current();r.lang='en-US';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;
   r.onresult=e=>{if(!isListening())return;const result=e.results?.[0];if(!result||result.isFinal===false)return;received=true;const results=Array.from(result).map(x=>x.transcript);if(results.some(v=>norm(v)===norm(text))){cancelSpeech();answer(true,text,results.join('|'))}else{c.record?.(results.join('|'));c.feedback(false);fail('Duyduğum kelime eşleşmedi.')}};
   r.onerror=()=>{if(!isListening())return;received=true;fail('Ses alınamadı.')};r.onend=()=>{if(isListening()&&!received)fail('Ses algılanmadı.')};try{r.start();recognitionTimer=setTimeout(()=>fail('Dinleme süresi doldu.'),8000)}catch{fail('Mikrofon açılamadı.')}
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
