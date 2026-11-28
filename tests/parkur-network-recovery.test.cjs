const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('ingilizce/app-js/i24-oku.js','utf8');
const verified=fs.readFileSync('ingilizce/verified-games.js','utf8');
const thematic=fs.readFileSync('ingilizce/thematic-learning.js','utf8');
test('School Route preserves pending and answered checkpoints even when handshake fails',()=>{
 assert.match(source,/savedAt:Date\.now\(\)/);
 assert.match(source,/Array\.isArray\(c\.state\.sorular\)/);
 assert.match(source,/checkpointSave\(\); \/\/ Even a failed first server handshake/);
 assert.match(source,/catch\(e\)\{checkpointSave\(\);toast\('Bağlantı kurulamadı/);
 assert.match(source,/pendingAnswer:null,advancing:false/);
 assert.match(source,/if\(!O\|\|O\.advancing\)return/);
 assert.match(source,/finally\{state\.advancing=false;checkpointSave\(\);\}/);
 assert.match(source,/if \(O\._cevaplandi\) return;\s*if\(O\.i<12\)window\.dmVerifiedGames\?\.record/);
});
test('School Route reuses the same signed answer run and retries uncertain network acknowledgment',()=>{
 assert.match(source,/for\(let attempt=0;attempt<3;attempt\+\+\)/);
 assert.match(source,/window\.dmVerifiedGames\.flush\(runId\)/);
 assert.match(verified,/catch\{runs\.delete\(runId\);\}/);
 new vm.Script(verified,{filename:'verified-games.js'});
});
test('Thematic learning reopens server-owned chapter after a lost response',()=>{
 assert.match(thematic,/async function reconcileLesson\(ticket,at,error\)/);
 assert.match(thematic,/api\('open',\{chapter:chapter\.id,deckVersion:session\.deckVersion\}\)/);
 assert.match(thematic,/if\(ticket!==epoch\|\|!modal\|\|identity\(\)!==at\)return/);
 assert.match(thematic,/await reconcileLesson\(ticket,at,e\)/);
 new vm.Script(thematic,{filename:'thematic-learning.js'});
});

test('Parkur retains its mounted map when a background refresh returns the same route',()=>{
 const render=source.slice(source.indexOf('  function harita(b, page)'),source.indexOf('  function schoolBadgeRows'));
 const host={dataset:{},innerHTML:'',querySelector(selector){return selector==='.rt-root'?this.innerHTML.includes('rt-root'):{};},querySelectorAll(){return [];}};
 let mounts=0,done=false;
 const context={
  window:{dmLearningRoute:{purpose:()=> 'school'},dmParkurBaslik:()=>'',dmParkurSahne:()=>'<div class="rt-root"></div>',dmParkurMapMount:()=>mounts++},
  isim:()=> 'Fixture',aktarGerekirse(){},duraklariKur(){},parkurAlani:()=>host,aktifBolum:()=>0,
  DURAK:[[]],bolumAcik:()=>true,siradakiDurak:()=>0,schoolBadgeRows:()=>[{b:0,d:0,done}],
  yoVar:()=>false,yolImza:'1|8',gorunum:{}
 };
 vm.createContext(context);
 vm.runInContext(render+'\nharita(0);harita(0);',context);
 assert.equal(mounts,1);
 done=true;
 vm.runInContext('harita(0)',context);
 assert.equal(mounts,2);
});
