const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require(process.env.PAPI_JSDOM||'jsdom');
function mockClock(w){
 let now=0,nextId=0;
 const timers=new Map();
 w.performance.now=()=>now;
 w.setTimeout=(callback,delay)=>{const id=++nextId;timers.set(id,{callback,at:now+delay});return id;};
 w.clearTimeout=id=>timers.delete(id);
 return ms=>{
  const end=now+ms;
  for(;;){
   const next=[...timers].filter(([,timer])=>timer.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
   if(!next)break;
   const [id,timer]=next;
   timers.delete(id);now=timer.at;timer.callback();
  }
  now=end;
 };
}
function fixture(){const dom=new JSDOM('<button id="origin">Origin</button><div id="tab-aktiviteler"><div class="az-grid2x2"></div></div>',{url:'https://papi.test/',runScripts:'outside-only'}),w=dom.window,calls=[];w.masterKelimeHavuzu=[{sinif:5,unite:1,ingilizce:'apple',turkce:'elma'},{sinif:5,unite:1,ingilizce:'book',turkce:'kitap'},{sinif:5,unite:1,ingilizce:'bird',turkce:'kuş'}];w.Math.random=()=>.999;w.apiURL='https://papi.test/api';w.speechSynthesis={cancel(){},speak(){},getVoices(){return []}};w.SpeechSynthesisUtterance=class{};let fail=false;w.fetch=async(u,o)=>{const b=JSON.parse(o.body);calls.push(b);if(fail)throw Error('Bağlantı yok');return {ok:true,json:async()=>b.islem==='papiKartSonucKaydet'?{ok:true,isim:b.isim||'İsimsiz öğrenci'}:{ok:true,liste:[{isim:'<img src=x onerror=alert(1)>',puan:67}]}};};const advance=mockClock(w);w.eval(fs.readFileSync('ingilizce/papi-cards.js','utf8'));const click=s=>w.document.querySelector(s).click(),start=()=>{const unit=w.document.querySelector('#pcUnit');unit.value='1';unit.dispatchEvent(new w.Event('change'));w.document.querySelector('form').dispatchEvent(new w.Event('submit',{cancelable:true}));},flush=()=>new Promise(resolve=>setImmediate(resolve));return {w,calls,click,start,flush,advance,setFail:v=>fail=v,dom};}
test('each card counts once, one save, ranking escapes aliases',async()=>{const f=fixture();f.click('#papiCardsActivity');await f.flush();f.w.document.querySelector('#pcName').value='Student Alias';f.start();assert(f.w.document.querySelector('.pc-actions').hidden);f.advance(5000);assert.equal(f.w.document.querySelector('.pc-meaning').textContent,'elma');f.click('.pc-again');for(let i=0;i<2;i++){f.advance(5000);f.click('.pc-known');}await f.flush();const p=f.calls.find(c=>c.islem==='papiKartSonucKaydet');assert.equal(p.biliyorum,2);assert.equal(p.tekrar,1);assert.equal(p.isim,'Student Alias');assert.equal(f.calls.filter(c=>c.islem==='papiKartSonucKaydet').length,1);assert.equal(f.w.document.querySelector('.pc-ranking img'),null);assert(f.w.document.querySelector('.pc-sub').textContent.includes('67'));f.click('.pc-repeat');assert(f.w.document.querySelector('.pc-actions').hidden);f.click('.pc-close');assert.equal(f.w.document.getElementById('papiCards'),null);f.dom.window.close();});
test('failed result shows honest status and retry keeps same run identifier',async()=>{const f=fixture();f.click('#papiCardsActivity');await f.flush();f.start();f.setFail(true);for(let i=0;i<3;i++){f.advance(5000);f.click('.pc-known');}await f.flush();assert(!f.w.document.querySelector('.pc-save').hidden);assert(f.w.document.querySelector('.pc-save-status').textContent.includes('Kaydedilemedi'));const id=f.calls[0].runId;f.setFail(false);f.click('.pc-save');await f.flush();assert.equal(f.calls[1].runId,id);assert(f.w.document.querySelector('.pc-save-status').textContent.includes('kaydedildi'));f.dom.window.close();});

test('all unit words appear once per first pass; replay and reopening change the first card even with identical random draws',async()=>{const f=fixture();f.w.masterKelimeHavuzu.push({sinif:5,unite:2,ingilizce:'otherunit',turkce:'diğer ünite'},{sinif:6,unite:1,ingilizce:'otherclass',turkce:'diğer sınıf'},{sinif:5,unite:1,ingilizce:'apple',turkce:'elma'});f.click('#papiCardsActivity');await f.flush();f.start();function deck(){const all=[];for(let i=0;i<3;i++){all.push(f.w.document.querySelector('.pc-word strong').textContent);f.advance(5000);f.click('.pc-known');}return all;}const a=deck();await f.flush();f.click('.pc-repeat');const b=deck();await f.flush();assert.deepEqual([...a].sort(),['apple','bird','book']);assert.deepEqual([...b].sort(),[...a].sort());assert.notEqual(a[0],b[0]);f.click('.pc-close');f.click('#papiCardsActivity');await f.flush();f.start();const c=deck();await f.flush();assert.deepEqual([...c].sort(),[...a].sort());assert.notEqual(b[0],c[0]);assert(f.calls.filter(x=>x.islem==='papiKartSonucKaydet').every(x=>x.toplam===3));f.dom.window.close();});

test('counts from five, reveals at five seconds, and resets on the next card',async()=>{
 const f=fixture(),spoken=[];
 f.w.speechSynthesis.speak=u=>spoken.push(u.text);
 f.w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 const get=selector=>f.w.document.querySelector(selector);
 f.click('#papiCardsActivity');await f.flush();f.start();
 assert.equal(get('.pc-word strong').textContent,'apple');assert.deepEqual(spoken,[]);
 f.click('.pc-speaker');assert.deepEqual(spoken,['apple']);
 f.click('.pc-known');assert.equal(get('.pc-word strong').textContent,'apple');
 assert.equal(get('.pc-show'),null);
 assert.equal(get('.pc-countdown').textContent,'5 saniye');
 f.advance(1000);assert.equal(get('.pc-countdown').textContent,'4 saniye');
 f.advance(3999);assert.equal(get('.pc-countdown').textContent,'1 saniye');
 assert.equal(get('.pc-meaning').textContent,'');
 assert(get('.pc-actions').hidden);
 f.advance(1);assert.equal(get('.pc-meaning').textContent,'elma');
 assert(get('.pc-countdown').hidden);
 assert(!get('.pc-actions').hidden);
 f.click('.pc-again');assert.equal(get('.pc-word strong').textContent,'book');
 assert.equal(get('.pc-countdown').textContent,'5 saniye');
 assert(get('.pc-actions').hidden);
 f.advance(5000);f.click('.pc-known');
 assert.equal(get('.pc-word strong').textContent,'bird');
 f.w.document.getElementById('papiCards').dmGameFrameActions.back();
 assert.equal(get('#pcUnit').value,'1');
 f.w.document.getElementById('papiCards').dmGameFrameActions.back();
 assert.equal(get('#papiCards'),null);
 f.dom.window.close();
});

test('teacher flashcard requests art only when meaning is revealed',async()=>{
 const f=fixture(),{w}=f,requests=[];
 try{
  w.dmTeacherPortalMode=true;
  w.dmTeacherPortal={beforeGame:async()=>true};
  w.DMWordImagePool={attachGameArt:(slot,tr,en)=>requests.push({slot,tr,en})};
  f.click('#papiCardsActivity');await f.flush();f.start();
  assert.equal(requests.length,0);
  f.advance(5000);
  assert.equal(requests.length,1);
  assert.equal(requests[0].tr,'elma');
  assert.equal(requests[0].en,'apple');
  assert.equal(requests[0].slot,w.document.querySelector('.pc-art-slot'));
  f.click('.pc-known');
  assert.equal(requests[0].slot.isConnected,false);
  assert.equal(requests.length,1);
 }finally{f.dom.window.close();}
});

test('12 distinct cards per round, prioritizing words absent from the previous round',async()=>{
 const f=fixture();
 for(let i=0;i<21;i++)f.w.masterKelimeHavuzu.push({sinif:5,unite:1,ingilizce:'word '+i,turkce:'kelime '+i});
 f.click('#papiCardsActivity');await f.flush();f.start();
 function round(){
  const seen=new Set();
  for(let i=0;i<12;i++){
   seen.add(f.w.document.querySelector('.pc-word strong').textContent);
   f.advance(5000);f.click(i<9?'.pc-known':'.pc-again');
  }
  assert.equal(seen.size,12);
  assert.match(f.w.document.querySelector('.pc-sub').textContent,/75 \/ 100/);
  return seen;
 }
 const first=round();await f.flush();f.click('.pc-repeat');const next=round();await f.flush();
 assert([...next].every(word=>!first.has(word)));
 assert.deepEqual(f.calls.filter(c=>c.islem==='papiKartSonucKaydet').map(c=>[c.turBoyutu,c.toplam,c.biliyorum,c.tekrar]),[[12,12,9,3],[12,12,9,3]]);
 f.dom.window.close();
});

test('card rating emits the actual result once, reveal and speaker emit no answer result',async()=>{const f=fixture(),results=[];f.w.dmAnswerFeedback=(correct,kind,opts)=>results.push([correct,opts.eventId]);f.click('#papiCardsActivity');await f.flush();f.start();f.click('.pc-speaker');f.advance(5000);assert.equal(results.length,0);f.click('.pc-again');f.click('.pc-again');f.advance(5000);f.click('.pc-known');assert.deepEqual(results.map(x=>x[0]),[false,true]);assert.notEqual(results[0][1],results[1][1]);f.dom.window.close();});

test('pausing preserves the time left and leaving a card cancels its reveal',async()=>{
 const f=fixture(),{w}=f;
 try{
  w.eval(fs.readFileSync('ingilizce/game-pause.js','utf8'));
  const get=selector=>w.document.querySelector(selector);
  f.click('#papiCardsActivity');await f.flush();f.start();
  f.advance(2000);
  f.click('[data-pause]');
  f.advance(10000);
  assert.equal(get('.pc-countdown').textContent,'3 saniye');
  assert.equal(get('.pc-meaning').textContent,'');
  f.click('.dm-game-pause-sheet button');
  f.advance(2999);
  assert.equal(get('.pc-meaning').textContent,'');
  f.advance(1);
  assert.equal(get('.pc-meaning').textContent,'elma');
  f.click('.pc-known');
  f.click('.pc-change');
  f.advance(5000);
  assert(get('.pc-setup'));
  assert.equal(get('.pc-meaning'),null);
  f.start();
  f.advance(3000);
  f.click('.pc-close');
  f.advance(5000);
  assert.equal(get('#papiCards'),null);
 }finally{w.close();}
});
