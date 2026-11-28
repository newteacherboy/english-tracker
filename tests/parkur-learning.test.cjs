const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync(require('node:path').join(__dirname,'../ingilizce/app-js/i24-oku.js'),'utf8');
test('parkur script parses as JavaScript', () => {
  assert.doesNotThrow(() => new vm.Script(script));
});
test('current twelve-mechanism deck uses only the stop words and ends with their card review', () => {
  const a=script.indexOf('    const active=D.kelimeler.slice();'),b=script.indexOf('    O =',a);
  const words=[{en:'apple',tr:'elma'},{en:'book',tr:'kitap'}],ctx={D:{kelimeler:words},toast(){}};
  vm.runInNewContext('(function(){'+script.slice(a,b)+';globalThis.deck=sorular;})();',ctx);
  assert.equal(ctx.deck.length,13);
  assert.equal(new Set(ctx.deck.slice(0,12).map(q=>q.tip)).size,12);
  assert(ctx.deck.slice(0,12).every(q=>words.includes(q.k)));
  assert.equal(ctx.deck.at(-1).tip,'sesliFinal');
  assert.deepEqual(Array.from(ctx.deck.at(-1).l),words);
});
test('card finale offers two choices without microphone controls', () => {
  const a=script.indexOf('  function sesliFinal('),b=script.indexOf('  /* 🎈 Risk',a),final=script.slice(a,b);
  assert.match(final,/karistir\(\[word.tr,wrong\]\)/);
  assert.doesNotMatch(final,/SpeechRecognition|bzMicText|bzMicStart/);
  assert.match(final,/cevap\(true,'Tüm kelime kartları tamamlandı'\)/);
});

test('card finale cannot be bypassed using jokers', () => {
  assert.doesNotMatch(script,/function jokerKullan|function jkHarca|id="bzJokerler"/);
});
test('incorrect final cards stay pending and enter the student review queue', () => {
  const a=script.indexOf('  function sesliFinal('),b=script.indexOf('  /* 🎈 Risk',a),final=script.slice(a,b);
  assert.match(final,/if\(good\)\{remaining.shift\(\)/);
  assert.match(final,/dmWrongWords\?\.add/);
  assert.match(final,/checkpointSave\(\)/);
});
test('stop chunks preserve selected grade/unit and cover its complete word bank with distinct words per stop',()=>{
 const a=script.indexOf('  const PARKUR_KELIME_ADEDI='),b=script.indexOf('  const durakSayisi =',a);
 const words=Array.from({length:13},(_,i)=>({sinif:1,unite:1,en:'word'+i,tr:'kelime'+i}));
 const ctx={window:{masterKelimeHavuzu:[...words,{sinif:1,unite:2,en:'other',tr:'başka'},{sinif:2,unite:1,en:'second',tr:'ikinci'}]},KAPI_SINIF:[[1,2],[3,4],[5,6],[7,8]],EN:k=>k.en,TR:k=>k.tr};
 vm.runInNewContext(script.slice(a,b)+';duraklariKur();globalThis.stops=DURAK;',ctx);
 const all=ctx.stops.flat().filter(d=>d.sinif===1&&d.unite===1),stops=all.filter(d=>!d.karisik),mixed=all.filter(d=>d.karisik);
 // 1, 3, 7 ve 8. sınıflarda normal durakların ardından karışık tekrar durakları gelir (20 Eki 2026).
 assert.equal(mixed.length,stops.length);assert(mixed.every(d=>d.kelimeler.length<=4&&new Set(d.kelimeler.map(k=>k.en.toLowerCase())).size===d.kelimeler.length&&d.legacyNo===null));
 assert.equal(stops.length,4);assert.deepEqual(Array.from(stops,s=>s.kelimeler.length),[4,4,4,4]);
 assert.deepEqual(new Set(stops.flatMap(d=>d.kelimeler)),new Set(words));
 assert.equal(stops[0].parcaToplam,4);assert.equal(stops[0].legacyNo,210101);assert.equal(stops[2].legacyNo,210101);assert.equal(stops[3].legacyNo,210102);assert.equal(stops[0].no,210151);assert.notEqual(stops[0].no,stops[1].no);
});

test('four words stay on one level, while five, eight and twelve words unlock separate levels',()=>{
 const a=script.indexOf('  const PARKUR_KELIME_ADEDI='),b=script.indexOf('  const durakSayisi =',a);
 for(const count of [4,5,6,7,8,9,12]){
  const words=Array.from({length:count},(_,i)=>({sinif:1,unite:1,en:'word'+i,tr:'kelime'+i}));
  const ctx={window:{masterKelimeHavuzu:words},KAPI_SINIF:[[1,2],[3,4],[5,6],[7,8]],EN:k=>k.en,TR:k=>k.tr};
  vm.runInNewContext(script.slice(a,b)+';duraklariKur();globalThis.stops=DURAK[0].filter(d=>d.sinif===1&&d.unite===1&&!d.karisik);',ctx);
  assert.equal(ctx.stops.length,Math.ceil(count/4));assert(ctx.stops.every(d=>d.kelimeler.length===4&&new Set(d.kelimeler).size===4));
  assert.deepEqual(new Set(ctx.stops.flatMap(d=>d.kelimeler)),new Set(words));
 }
});


test('the published school bank produces four distinct cards in each stop',()=>{
 const dir='../ingilizce/data/public-catalog/';
 const bank=require(dir+require(dir+'manifest.json').words.file);
 const curriculum=require('../ingilizce/school-curriculum.js');
 const a=script.indexOf('  const PARKUR_KELIME_ADEDI='),b=script.indexOf('  const durakSayisi =',a);
 const ctx={window:{masterKelimeHavuzu:bank},KAPI_SINIF:[[1,2],[3,4],[5,6],[7,8]],
  EN:k=>k?.ingilizce?.trim()||'',TR:k=>k?.turkce?.trim()||''};
 vm.runInNewContext(script.slice(a,b)+';duraklariKur();globalThis.stops=DURAK.flat();',ctx);
 for(const stop of ctx.stops){
  const words=Array.from(stop.kelimeler,w=>({en:w.ingilizce.trim(),tr:w.turkce.trim()}));
  const tasks=curriculum.build(words,words,stop.no,true);
  assert.equal(tasks[0].cards.length,4,'stop '+stop.no);
  const targets=tasks.filter(t=>['choice','order','letters'].includes(t.kind))
   .map(t=>curriculum.norm(t.explanation.split(' — ')[0]));
  targets.slice(1).forEach((target,i)=>assert.notEqual(target,targets[i],'stop '+stop.no));
 }
});
