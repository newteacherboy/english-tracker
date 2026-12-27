const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../ingilizce/route-questions.js'),'utf8');
function entry(id,en,tr){return {en,tr,path:'512/'+id+'.webp',small_path:'256/'+id+'.webp'}}
function setup(fetch){const window={fetch};vm.runInNewContext(code,{window,setTimeout,clearTimeout});return window.DMWordImagePool}
test('Teaching visual pool matches both languages, never English alone, and fetches lazily once',async()=>{
 let calls=0;const p=setup(async()=>{calls++;return {ok:true,json:async()=>({'0147':entry('0147','apple','elma'),'0222':entry('0222','right','sağ'),'0223':entry('0223','right','doğru')})}});
 assert.equal(calls,0);
 const result=await Promise.all([p.resolve(' Apple ','ELMA'),p.resolve('right','sağ'),p.resolve('right','doğru',256),p.resolve('right','yanlış'),p.resolve('apple','')]);
 assert.ok(result[0].endsWith('/512/0147.webp'));assert.ok(result[1].endsWith('/512/0222.webp'));assert.ok(result[2].endsWith('/256/0223.webp'));assert.equal(result[3],null);assert.equal(result[4],null);assert.equal(calls,1);
});
test('Turkish-only choices use unique artwork and Turkish case folding',async()=>{
 const manifest={
  '0749':entry('0749','technology','teknoloji'),
  '0222':entry('0222','right','doğru'),
  '0223':entry('0223','correct','doğru'),
  '0024':entry('0024','run','ıslak')
 };
 const pool=setup(async()=>({ok:true,json:async()=>manifest}));
 assert.match(await pool.resolveTranslation(' TEKNOLOJİ ',256),/256\/0749\.webp$/);
 assert.match(await pool.resolveTranslation('ISLAK',256),/256\/0024\.webp$/);
 assert.equal(await pool.resolveTranslation('doğru',256),null);
 assert.equal(await pool.resolveTranslation('bilinmeyen',256),null);
 assert.match(await pool.resolve('right','doğru',256),/256\/0222\.webp$/);
});
test('A game in a subdirectory can reuse the parent catalog or load it directly',async()=>{
 const document={currentScript:{src:'https://example.test/ingilizce/route-questions.js',hasAttribute:name=>name==='data-word-art-only'}};
 const shared=setup();
 const embedded={parent:{DMWordImagePool:shared}};
 vm.runInNewContext(code,{window:embedded,document,URL});
 assert.equal(embedded.DMWordImagePool,shared);
 assert.equal(embedded.DMRouteQuestions,undefined);

 const standalone={fetch:async url=>{
  assert.equal(url,'https://example.test/ingilizce/parkur-word-pool-v1.json?v=20261227-picture-coverage');
  return {ok:true,json:async()=>({'0832':entry('0832','gravity','yer çekimi')})};
 }};
 standalone.parent=standalone;
 vm.runInNewContext(code,{window:standalone,document,URL});
 assert.match(await standalone.DMWordImagePool.resolveTranslation('yer çekimi',256),/256\/0832\.webp$/);
 assert.equal(standalone.DMRouteQuestions,undefined);
});
test('Reject conflicting pairs and noncanonical paths; distinguish punctuation',()=>{
 const p=setup();const index=p.index({'0001':entry('0001','cat','kedi'),'0002':entry('0002','Cat','kedi'),'0003':{...entry('0003','dog','köpek'),path:'https://other.example/x'},'0004':entry('0004','Can I?','Olur mu?')});
 assert.equal(index.size,1);assert.equal(index.get(p.key('Can I?','Olur mu?')),'0004');assert.equal(index.get(p.key('Can I','Olur mu?')),undefined);
});
test('Manifest network failure does not break teaching and allows retry',async()=>{
 let calls=0;const p=setup(async()=>{if(++calls===1)throw Error('offline');return {ok:true,json:async()=>({'0147':entry('0147','apple','elma')})}});
 assert.equal(await p.resolve('apple','elma'),null);assert.ok((await p.resolve('apple','elma')).endsWith('0147.webp'));
});

test('Full bundled manifest resolves reported 8th grade cards and Please punctuation',async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../ingilizce/parkur-word-pool-v1.json'),'utf8'));
 assert.equal(Object.keys(manifest).length,2997);
 const p=setup(async url=>{assert.equal(url,'parkur-word-pool-v1.json?v=20261227-picture-coverage');return {ok:true,json:async()=>manifest}});
 for(const id of ['0869','0946','0953','0963','0978']){
  const v=manifest[id];assert.ok((await p.resolve(v.en.replace(/\\.$/,''),v.tr.replace(/\\.$/,''))).endsWith(id+'.webp'));
 }
 assert.ok((await p.resolve('please','lütfen')).endsWith('0978.webp'));
 assert.ok((await p.resolve('four','dört')).endsWith('1694.webp'));
 assert.ok((await p.resolve('zucchini','kabak')).endsWith('3028.webp'));
});
test('Punctuation fallback rejects ambiguous bilingual candidates',async()=>{
 const p=setup(async()=>({ok:true,json:async()=>({'0001':entry('0001','Please.','Lütfen.'),'0002':entry('0002','Please!','Lütfen!')})}));
 assert.equal(await p.resolve('please','lütfen'),null);
});

test('Reviewed alternate translations do not leak across word senses',async()=>{const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../ingilizce/parkur-word-pool-v1.json'),'utf8'));const p=setup(async()=>({ok:true,json:async()=>m}));for(const [en,tr,id] of [['classroom','sınıf','0041'],['socks','çoraplar','0196'],['bye','hoşça kal','0001'],['dislike','hoşlanmamak','0266']])assert.ok((await p.resolve(en,tr)).endsWith(id+'.webp'));for(const [en,tr] of [['orange','turuncu rengiyle boyamak'],['book','rezervasyonu iptal etmek'],['medicine','hekimlik bilimi']])assert.equal(await p.resolve(en,tr),null);});

test('Second audit: reviewed variants resolve and different senses remain blocked',async()=>{const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../ingilizce/parkur-word-pool-v1.json'),'utf8'));const p=setup(async()=>({ok:true,json:async()=>m}));for(const [en,tr,id] of [['Good night!','İyi geceler!','0033'],['hat','şapka / bere','0415'],['desk','çalışma masası','0014'],['take','almak','1082'],['any','herhangi','0223'],['volunteer','gönüllü olmak','1244']])assert.ok((await p.resolve(en,tr)).endsWith(id+'.webp'));for(const [en,tr] of [['orange','turuncu rengiyle boyamak'],['book','rezervasyonu iptal etmek'],['connect','birbirine eklemek'],['plant','toprağa yerleştirmek'],['medicine','hekimlik bilimi']])assert.equal(await p.resolve(en,tr),null);});


test('All 2997 stored pairs resolve to their own case-correct bilingual artwork',async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../ingilizce/parkur-word-pool-v1.json'),'utf8'));
 assert.equal(Object.keys(manifest).length,2997);
 const pool=setup(async()=>({ok:true,json:async()=>manifest}));
 const failures=[];
 for(const [id,word] of Object.entries(manifest)){
  const url=await pool.resolve(word.en,word.tr,512);
  if(url==='assets/word-images/review-dec23/'+id+'.webp'){
   assert.equal(pool.localArt(word.en,word.tr),url);
   assert.equal(await pool.resolve(word.en,word.tr,256),url);
   assert.equal(fs.readFileSync(path.join(__dirname,'../ingilizce',url)).toString('ascii',8,12),'WEBP');
  }else if(!url?.endsWith('/512/'+id+'.webp'))failures.push([id,url]);
 }
 assert.deepEqual(failures,[]);
 for(const [en,tr,id] of [['there are','var (çoğul)','2682'],['There are','var (çoğul)','2683'],['there is','var (tekil)','2690'],['There is','var (tekil)','2691']]){
  assert.ok((await pool.resolve(en,tr,256)).endsWith('/256/'+id+'.webp'));
 }
 assert.equal(await pool.resolve('there are','var (tekil)'),null);
 assert.equal(await pool.resolve('There is','var (çoğul)'),null);
});
test('School and Learning Path use the verified image decorator for illustrated questions',()=>{
 const school=fs.readFileSync(path.join(__dirname,'../ingilizce/app-js/i24-oku.js'),'utf8');
 const learning=fs.readFileSync(path.join(__dirname,'../ingilizce/thematic-learning.js'),'utf8');
 const route=fs.readFileSync(path.join(__dirname,'../ingilizce/route-questions.js'),'utf8');
 assert.match(school,/DMWordImagePool\?\.decoratePanel\(alan,s/);
 assert.match(school,/dm-final-current/);
 assert.match(learning,/dmLearningShowPicture\(task,area\)/);
 assert.doesNotMatch(learning,/DMWordImagePool\?\.decorate\(b,p\.en,p\.tr,'match'\)/);
 assert.match(route,/if\(mode==='match'\)return;/);
 for(const type of ['sesliFinal','teach'])assert.ok(route.includes("task.tip==='"+type+"'"));
 assert.match(route,/dmWordImageCaseKey/);
});

// Include older route renderers when checking text and audio questions.
test('Matching and Turkish translation questions do not request artwork',async()=>{
 let calls=0;
 const pool=setup(async()=>{calls++;return {ok:true,json:async()=>({'0147':entry('0147','apple','elma')})};});
 const button={isConnected:true,dataset:{},querySelector:()=>null};
 await pool.decorate(button,'apple','elma','match');
 assert.equal(calls,0);
 assert.equal(button.dataset.dmPoolPending,undefined);
 const panel={isConnected:true,querySelectorAll:()=>{throw Error('matching must not be decorated');}};
 const word={en:'apple',tr:'elma'};
 for(const tip of ['eslestir','es','lab'])pool.decoratePanel(panel,{tip,k:word,matchItems:[word]},{en:w=>w.en,tr:w=>w.tr});
 assert.equal(calls,0);
});

test('All refreshed illustrations resolve to existing versioned assets in both sizes',async()=>{
 const dir=path.join(__dirname,'../ingilizce');
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'parkur-word-pool-v1.json'),'utf8'));
 const learning=fs.readFileSync(path.join(dir,'thematic-learning.js'),'utf8');
 const p=setup(async()=>({ok:true,json:async()=>manifest}));
 const ids=["0018","0045","0056","0084","0086","0095","0096","0097","0100","0101","0107","0112","0114","0116","0117","0118","0132","0147","0149","0151","0152","0154","0155","0156","0157","0158","1461","1508","2148","2963","3028"];
 const pilotIds=["0018","0045","0056","0084","0086","0095","0096","0097","0100","0101","0107","0112","0114","0116","0117","0118","0132","0147","0149","0151","0152","0154","0155","0156","0157","0158"];
 for(const id of ids){
  const {en,tr}=manifest[id];
  for(const size of [256,512]){
   const url=await p.resolve(en,tr,size);
   assert.equal(url,'assets/word-images/stylized-v1/'+size+'/'+id+'.webp');
   assert.equal(fs.readFileSync(path.join(dir,url)).toString('ascii',8,12),'WEBP');
  }
 }
 for(const id of pilotIds){
  assert.ok(learning.includes('assets/word-images/stylized-v1/512/'+id+'.webp'));
  assert.ok(!learning.includes('assets/word-images/pilot/numbered/'+id+'.png'));
 }
 for(const id of ['0094','0108','2191']){
  const {en,tr}=manifest[id];
  assert.match(await p.resolve(en,tr),/^https:\/\//);
 }
});

test('New vocabulary cards use their own artwork in both sizes', async () => {
 const m=JSON.parse(fs.readFileSync(path.join(__dirname,'../ingilizce/parkur-word-pool-v1.json'),'utf8'));
 const pool=setup(async()=>({ok:true,json:async()=>m}));
 for(const [en,tr,id] of [['orange','turuncu','0001'],['cool','serin','0007'],['plant','dikmek','4']]){
  for(const size of [256,512]){
   const batch=id==='4'?'02':'01';
   const asset='assets/word-images/dec2026-p'+batch+'/'+size+'/kelime-'+id+'.webp';
   assert.equal(await pool.resolve(en,tr,size),asset);
   assert.ok(fs.existsSync(path.join(__dirname,'../ingilizce',asset)));
  }
 }
});

test('Reviewed cards keep the meaning in both languages',async()=>{
 const m=require('../ingilizce/parkur-word-pool-v1.json');
 const p=setup(async()=>({ok:true,json:async()=>m}));
 for(const id of ['0857','1571','1973','2048','2430','2452','2841']){
  const {en,tr}=m[id],url=await p.resolve(en,tr);
  assert.equal(url,'assets/word-images/review-dec23/'+id+'.webp');
  assert.equal(p.localArt(en,tr),url);
 }
 assert.equal(await p.resolve('surf the Net','internette gezinmek'),await p.resolve('surf the internet','internette gezinmek'));
 for(const [en,a,b] of [['water','su','sulamak'],['land','kara','iniş yapmak'],['rock','kaya','rock müziği'],['look','görünüş','bakmak']]){
  assert.notEqual(await p.resolve(en,a),await p.resolve(en,b));
 }
 assert.equal(await p.resolve('Draw a cat!','Bulaşıkları yıka!'),null);
});

test('Picture loader retries the second verified resolution after an image fails',async()=>{
 const m={'0147':entry('0147','apple','elma')};
 const pool=setup(async()=>({ok:true,json:async()=>m}));
 const tried=[];
 const img={set src(url){tried.push(url);queueMicrotask(()=>url.includes('/512/')?this.onerror():this.onload());}};
 assert.equal(await pool.loadPicture(img,'apple','elma'),true);
 assert.deepEqual(tried.map(u=>u.split('/').slice(-2).join('/')),['512/0147.webp','256/0147.webp']);
});
test('A bad manifest response does not poison the picture catalog',async()=>{
 let calls=0;
 const pool=setup(async()=>({ok:true,json:async()=>++calls===1?{}:{'0147':entry('0147','apple','elma')}}));
 assert.equal(await pool.resolve('apple','elma'),null);
 assert.match(await pool.resolve('apple','elma'),/0147\.webp$/);
});
test('Broken local image gets the verified legacy fallback once, without repeated requests',async()=>{
 const pool=setup(async()=>({ok:true,json:async()=>({'0091':entry('0091','How many eyes have you got?','Kaç tane gözün var?')})}));
 const tried=[];
 const img={set src(url){tried.push(url);queueMicrotask(()=>url==='fallback.webp'?this.onload():this.onerror());}};
 assert.equal(await pool.loadPicture(img,'How many eyes have you got?','Kaç tane gözün var?',512,'fallback.webp'),true);
 assert.deepEqual(tried,['assets/word-images/review-dec23/0091.webp','fallback.webp']);
});
test('All current learning chapters map both languages to images, and no deleted pilot filename is referenced',async()=>{
 const m=require('../ingilizce/parkur-word-pool-v1.json'),curriculum=require('../ingilizce/thematic-curriculum.json');
 const pool=setup(async()=>({ok:true,json:async()=>m}));
 const pairs=new Map();
 for(const c of curriculum.chapters)for(const pair of [...c.cards,...c.examples,...(c.themeReview||[])])pairs.set(JSON.stringify([pair.en,pair.tr]),pair);
 const missing=[];
 for(const {en,tr} of pairs.values())if(!await pool.resolve(en,tr,512)||!await pool.resolve(en,tr,256))missing.push({en,tr});
 assert.deepEqual(missing,[]);
 const learning=fs.readFileSync(path.join(__dirname,'../ingilizce/thematic-learning.js'),'utf8');
 assert.doesNotMatch(learning,/pilot\/numbered\/(0091|0102|0109|0119|0127|0128|0133)\.png/);
 assert.match(learning,/questionPicture\(slot,pair,null,'match'\)/);
});

test('Unified B1 school stops display their vocabulary art even though the saved deck is text-only',async()=>{
 const learning=fs.readFileSync(path.join(__dirname,'../ingilizce/thematic-learning.js'),'utf8');
 const bridge=fs.readFileSync(path.join(__dirname,'../ingilizce/school-lesson.js'),'utf8');
 assert.match(bridge,/schoolGrade:Number\(D\.sinif\)/);
 const rule=learning.slice(learning.indexOf('const highSchoolArtwork='),learning.indexOf('function speech('));
 const context={chapter:null,schoolBridge:{}};
 vm.runInNewContext(rule+'\nthis.textOnly=useTextClueOnly;',context);
 const route=require('../supabase/functions/diji-api/unified-route-content.json');
 assert.deepEqual(route.order.slice(1460,1463),[290151,290152,290153]);
 const highSchool=route.order.filter(id=>id>=290000&&id<310000);
 assert.ok(highSchool.length>=278);
 for(const id of highSchool){
  context.chapter={id,cefr:'B1'};
  assert.equal(context.textOnly({textOnly:true}),false,'native stop '+id);
 }
 // Non-school B1 must not bypass that deck's text-only setting.
 context.schoolBridge=null;context.chapter={id:1315,cefr:'B1'};
 assert.equal(context.textOnly({textOnly:true}),true);
 const m=require('../ingilizce/parkur-word-pool-v1.json'),pool=setup(async()=>({ok:true,json:async()=>m}));
 for(const [en,tr] of [['ancient','antik'],['Ankara','Ankara'],['Ashgabat','Aşkabat'],['Astana','Astana'],['Azerbaijani','Azerbaycanlı / Azerbaycan Türkçesi'],['baths','hamamlar'],['be famous for','ile ünlü olmak'],['Bishkek','Bişkek'],['Budapest','Budapeşte']]){
  assert.ok(await pool.resolve(en,tr,512),en);
  assert.ok(await pool.resolve(en,tr,256),en);
 }
});
test('The shared parkur mixed additions are also covered by the bilingual image catalog',async()=>{
 const route=require('../supabase/functions/diji-api/unified-route-content.json'),m=require('../ingilizce/parkur-word-pool-v1.json');
 const pool=setup(async()=>({ok:true,json:async()=>m}));
 const pairs=new Map([...Object.values(route.schoolCandidates).flat(),...Object.values(route.thematicExtra)].map(c=>[JSON.stringify([c.en,c.tr]),c]));
 const missing=[];
 for(const {en,tr} of pairs.values())if(!await pool.resolve(en,tr,512)||!await pool.resolve(en,tr,256))missing.push({en,tr});
 assert.deepEqual(missing,[]);
});
