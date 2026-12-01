const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
function fixture(){
 const dom=new JSDOM('<section id="tab-aktiviteler"><div class="az-grid2x2"></div></section>',{url:'https://fixture.test/ingilizce/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,events=[],pending=new Map();let id=0,now=100000,interval;w.Date.now=()=>now;
 w.eval("var aktifOgrenciAdi='student',siniftaOynananOgrenci='',apiURL='/api';");w.genelEnerjiKalan=25;
 w.masterKelimeHavuzu=[1,2].flatMap(sinif=>[1,2].flatMap(unite=>['apple','pear','cat','dog'].map((en,i)=>({sinif,unite,ingilizce:en+sinif+unite,turkce:['elma','armut','kedi','köpek'][i]+sinif+unite}))));
 w.setTimeout=fn=>{pending.set(++id,fn);return id;};w.clearTimeout=i=>pending.delete(i);w.setInterval=fn=>{interval=fn;return 1;};w.clearInterval=()=>{interval=null;};
 w.dmGameAccess={reason:()=>''};w.dmProgression={allowed:()=>true};
 w.genelEnerjiHarca=async n=>{events.push(['energy',n]);return {ok:true,eklenen:-3};};
 w.dmVerifiedGames={start:async(...a)=>events.push(['verified',...a]),record:(...a)=>events.push(['answer',...a])};
 w.OC={SORU:12,kelimeSec:(key,bank)=>bank.slice(0,12),basla(key){events.push(['core',key]);this.aktif={runId:'test-run-1234567890',oyun:key,dogru:0,yanlis:0};},dogru(){this.aktif.dogru++;},yanlis(){this.aktif.yanlis++;},puan(){return this.aktif.dogru*100;},sonlandir(){this.aktif.bitti=true;return {...this.aktif,sure:12,puan:100,puanSurum:3};}};
 w.genelSonucEkraniGoster=o=>events.push(['result',o]);w.fetch=async()=>({ok:true,json:async()=>({status:'success',liste:[]})});
 w.eval(fs.readFileSync('ingilizce/word-goal-teams.js','utf8'));
 w.eval(fs.readFileSync('ingilizce/kelime-golu.js','utf8'));
 const flush=()=>{while(pending.size){const tasks=[...pending.values()];pending.clear();for(const fn of tasks)fn();}};
 const settle=()=>new Promise(r=>setImmediate(r));
 const answer=player=>{const panel=w.document.querySelector(`[data-player="${player}"]`),word=w.masterKelimeHavuzu.find(x=>x.ingilizce===panel.querySelector('[data-word]').textContent);return [...panel.querySelectorAll('[data-target]')].find(b=>b.textContent===word.turkce);};
 const choose=(player,team)=>w.document.querySelector(`[data-team-picker="${player}"] [data-team="${team}"]`).click();
 return {dom,w,events,flush,settle,answer,choose,advance:ms=>{now+=ms;interval?.();}};
}
test('solo uses only chosen class/units, charges one standard entry and records one answer per shot',async()=>{
 const f=fixture(),{w,events}=f;w.kelimeGoluAc();f.choose(0,'fenerbahce');const grade=w.document.querySelector('[data-grade]');grade.value='2';grade.dispatchEvent(new w.Event('change'));const box=w.document.querySelector('[data-units]');box.querySelector('input[value="1"]').checked=false;box.querySelector('input[value="2"]').checked=true;box.dispatchEvent(new w.Event('change'));
 w.document.querySelector('[data-start]').click();await f.settle();const start=events.find(x=>x[0]==='verified');assert.equal(start[3].classNo,2);assert.deepEqual(Array.from(start[3].units),[2]);assert.ok(start[4].every(x=>x.sinif===2&&x.unite===2));assert.deepEqual(events.filter(x=>x[0]==='energy'),[['energy',-3]]);
 for(let i=0;i<4;i++){const answer=f.answer(0);answer.click();answer.click();f.flush();}await f.settle();assert.equal(events.filter(x=>x[0]==='answer').length,4);const result=events.find(x=>x[0]==='result')[1];assert.equal(result.dogru,4);assert.equal(result.oyunAdi,'⚽ Kelime Golü');assert.equal(result.rewardScope.classNo,2);w.close();
});
test('classroom simultaneous shots never touch energy, verified sessions, OC or account rewards',async()=>{
 const f=fixture(),{w,events}=f;w.kelimeGoluKapismaAc();const start=w.document.querySelector('[data-start]');start.click();assert.match(w.document.querySelector('[data-status]').textContent,/İki oyuncu da/);
 f.choose(0,'turkiye');f.choose(1,'trabzonspor');start.click();await f.settle();
 assert.deepEqual([...w.document.querySelectorAll('.wg-team-papi')].map(papi=>papi.alt),['Papi · Türkiye A Millî Takımı','Papi · Trabzonspor']);
 assert.deepEqual([...w.document.querySelectorAll('.wg-team-stands')].map(stands=>stands.style.getPropertyValue('--team-primary')),['#d71920','#781c41']);
 assert.equal(w.document.querySelectorAll('[data-player]').length,2);assert.notEqual(w.document.querySelector('[data-player="0"] [data-word]').textContent,w.document.querySelector('[data-player="1"] [data-word]').textContent);
 f.answer(0).click();f.answer(1).click();f.flush();assert.equal(w.document.querySelector('[data-player="0"] [data-score]').textContent,'10 PUAN');assert.equal(w.document.querySelector('[data-player="1"] [data-score]').textContent,'10 PUAN');assert.deepEqual(events,[]);
 w.dmKelimeGolu.close();w.kelimeGoluKapismaAc();
 assert.deepEqual([...w.document.querySelectorAll('.wg-team-picker summary')].map(el=>el.textContent),['Türkiye A Millî Takımı','Trabzonspor']);w.close();
});
test('teacher classroom uses illustrated answers without team selection or a Papi sprite',async()=>{
 const f=fixture(),{w,events}=f;
 try{
  w.dmTeacherPortalMode=true;
  w.DMPapi={tag:()=>'<span data-test-papi>Papi</span>'};
  const lookups=[];
  w.DMWordImagePool={resolve:async(en,tr,size)=>{lookups.push([en,tr,size]);return tr.startsWith('kedi')?null:'/fixture.webp';}};
  const source=Object.getOwnPropertyDescriptor(w.HTMLImageElement.prototype,'src');
  Object.defineProperty(w.HTMLImageElement.prototype,'src',{...source,set(value){
   source.set.call(this,value);
   queueMicrotask(()=>this.dispatchEvent(new w.Event('load')));
  }});
  w.kelimeGoluKapismaAc();
  const root=w.document.querySelector('#kelimeGolu');
  assert.ok(root.classList.contains('kg-teacher-classroom'));
  assert.equal(root.querySelector('[data-team-picker]'),null);
  assert.equal(root.querySelector('[data-kg-mode]'),null);
  root.querySelector('[data-start]').click();
  await f.settle();
  assert.equal(root.querySelectorAll('[data-target]').length,8);
  assert.equal(root.querySelectorAll('.kg-answer-art').length,6);
  assert.equal(root.querySelectorAll('.wg-team-papi,.wg-team-stands').length,0);
  assert.equal(lookups.length,8);
  assert.ok(lookups.every(([en,tr,size])=>size===256&&w.masterKelimeHavuzu.some(word=>word.ingilizce===en&&word.turkce===tr)));
  assert.equal(root.querySelectorAll('.kg-answer-caption').length,8);
  assert.match(root.querySelector('[data-clock]').textContent,/100 sn/);
  for(let i=0;i<11;i++){
   f.answer(0).click();f.answer(1).click();f.flush();
   assert.ok(root.querySelector('.kg-pitches'));
   assert.notEqual(root.querySelector('[data-player="0"] [data-word]').textContent,root.querySelector('[data-player="1"] [data-word]').textContent);
  }
  assert.match(root.querySelector('[data-player="0"] [data-progress]').textContent,/11\/12 gol/);
  f.answer(0).click();f.flush();
  assert.ok(root.querySelector('.kg-results .kg-trophy'));
  assert.match(root.querySelector('.kg-results h3').textContent,/1. Oyuncu kazandı/);
  assert.equal(root.querySelector('[data-test-papi]'),null);
  assert.deepEqual(events,[]);
 }finally{f.dom.window.close();}
});
test('insufficient energy leaves solo at setup without starting or charging a run',async()=>{
 const f=fixture(),{w,events}=f;w.genelEnerjiKalan=2;w.kelimeGoluAc();f.choose(0,'fenerbahce');w.document.querySelector('[data-start]').click();await f.settle();assert.match(w.document.querySelector('[data-status]').textContent,/3 enerji/);assert.equal(w.document.querySelector('[data-start]').disabled,false);assert.deepEqual(events,[]);w.close();
});
test('exit cancels delayed shot callbacks and removes the playing surface',async()=>{
 const f=fixture(),{w}=f;w.kelimeGoluKapismaAc();f.choose(0,'besiktas');f.choose(1,'galatasaray');w.document.querySelector('[data-start]').click();await f.settle();f.answer(0).click();w.document.querySelector('[data-exit]').click();f.flush();assert.equal(w.document.getElementById('kelimeGolu'),null);w.close();
});

test('pause blocks both players and preserves the time left on their shots',async()=>{
 const f=fixture(),{w}=f;
 w.eval(fs.readFileSync('ingilizce/game-pause.js','utf8'));
 try{
  w.kelimeGoluKapismaAc();f.choose(0,'besiktas');f.choose(1,'galatasaray');
  w.document.querySelector('[data-start]').click();
  await f.settle();
  const root=w.document.querySelector('#kelimeGolu');
  const target=f.answer(0);
  root.querySelector('[data-pause]').click();
  assert.equal(root.querySelector('.kg-main').inert,true);
  target.click();f.flush();
  assert.equal(root.querySelector('[data-player="0"] [data-score]').textContent,'0 PUAN');
  root.querySelector('.dm-game-pause-sheet button').click();
  assert.equal(root.querySelector('.kg-main').inert,false);
  assert.match(root.querySelector('[data-player="0"] [data-clock]').textContent,/15 sn/);
  target.click();f.flush();
  assert.equal(root.querySelector('[data-player="0"] [data-score]').textContent,'10 PUAN');
 }finally{f.dom.window.close();}
});

test('teacher goal match ends at a shared 100-second deadline without a timeout penalty',async()=>{
 const f=fixture(),{w,events}=f;
 try{
  w.dmTeacherPortalMode=true;w.kelimeGoluKapismaAc();
  w.document.querySelector('[data-start]').click();await f.settle();
  f.answer(1).click();f.flush();
  f.advance(99000);
  assert.deepEqual([...w.document.querySelectorAll('[data-clock]')].map(x=>x.textContent),['⏱ 1 sn','⏱ 1 sn']);
  f.advance(1000);f.flush();
  const result=w.document.querySelector('.kg-results');
  assert.match(result.textContent,/2. Oyuncu kazandı/);
  assert.match(result.textContent,/100 saniye doldu/);
  assert.match(result.querySelectorAll('article')[0].textContent,/0 gol · 0 yanlış/);
  assert.deepEqual(events,[]);
 }finally{w.close();}
});
