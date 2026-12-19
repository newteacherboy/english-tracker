require('./_index-source.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const script=fs.readFileSync('ingilizce/oyna-v2.js','utf8');
function fixture(before){const nodes=new Map(),c={yo:{dmLearningPurpose:'school',altin:25,lig:{xp:12}},aktifOgrenciAdi:'alice',innerHeight:844,document:{getElementById:id=>nodes.get(id)||null,querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}},window:null};c.window=c;c.addEventListener=()=>{};c.dmGunGorevleri=()=>({liste:[{id:'a',ilerleme:0},{id:'b',ilerleme:2},{id:'c',ilerleme:1}]});c.dmGorevHavuz=[{id:'a',ad:'Bölüm tamamla',hedef:1,olay:'parkur'},{id:'b',ad:'Kelime öğren',hedef:5,olay:'ders'},{id:'c',ad:'Tekrar yap',hedef:1,olay:'oyun'}];c.saved=0;c.opened=0;c.yoKaydet=()=>c.saved++;c.yoHemenKaydet=async()=>{};c.dunyaAc=async()=>c.opened++;before?.(c);vm.createContext(c);vm.runInContext(fs.readFileSync('ingilizce/route-missions.js','utf8'),c);vm.runInContext(script,c);return c;}
const steps=[{b:0,d:0,label:'1. sınıf 1. ünite · 1/3',available:true,done:false},{b:0,d:1,label:'1. sınıf 1. ünite · 2/3',available:false,done:false}];
test('school starts at grade 1 without a selector, locks future lessons and preserves native launch data',()=>{const c=fixture(),h=c.dmParkurSahne({steps,current:0});assert.match(h,/1\. Sınıf/);assert(!h.includes('<select'));assert.match(h,/rt-medal-start[^]*data-b="0" data-d="0"/);assert.match(h,/rt-medal-stop is-locked[^]*disabled/);assert.match(h,/data-rt="missions"/);assert.match(h,/data-rt="plan"/);assert.equal((h.match(/data-rt="task"/g)||[]).length,0);});
test('route selection persists using existing account state without altering either route progress or wallet',async()=>{const c=fixture();c.yo.baYildiz={210101:3};c.yo.storyProgress=[0,1];await c.dmLearningRoute.set('independent');assert.equal(c.yo.dmLearningPurpose,'independent');assert.equal(c.saved,1);assert.equal(c.opened,1);assert.equal(c.yo.altin,25);assert.deepEqual(c.yo.storyProgress,[0,1]);assert.equal(c.yo.baYildiz[210101],3);assert.match(c.dmParkurBaslik({energy:5,gold:25}),/Öğrenme Yolum/);assert(!c.dmParkurSahne({steps,current:0}).includes('rt-medal-start'));});
test('onboarding preview does not save selection before finishing',async()=>{const c=fixture();await c.dmLearningRoute.preview('independent');assert.equal(c.saved,0);assert.equal(c.yo.dmLearningPurpose,'school');assert.equal(c.dmLearningRoute.purpose(),'independent');});
test('late learning overview is discarded after account changes',async()=>{const c=fixture();c.yo.dmLearningPurpose='independent';let resolve; c.dmStoryPath={overview:()=>new Promise(r=>resolve=r)};const area={outerHTML:''},root={isConnected:true,querySelectorAll:()=>[],querySelector:()=>area,insertAdjacentHTML:()=>{throw Error('late response painted');}};c.dmParkurMapMount({dataset:{rtBound:'1'},querySelector:()=>root});c.aktifOgrenciAdi='bob';resolve({title:'Test',cefr:'A1',chapters:[{id:0,current:true,available:true}]});await new Promise(r=>setImmediate(r));assert.equal(area.outerHTML,'');});
test('learning route reads canonical chapters and marks the current lesson',async()=>{const c=fixture();c.yo.dmLearningPurpose='independent';c.dmStoryPath={overview:async()=>({title:'Selamlaşma',cefr:'A1',chapters:[{id:0,title:'Merhaba',cefr:'A1',done:true,available:true},{id:1,title:'Selamlaşma',cefr:'A1',current:true,available:true},{id:2,title:'Aile',cefr:'A1',available:false}]})};const area={outerHTML:''},root={isConnected:true,html:'',querySelectorAll:()=>[],querySelector:()=>area,insertAdjacentHTML(_,h){this.html+=h;}};c.dmParkurMapMount({dataset:{rtBound:'1'},querySelector:()=>root});await new Promise(r=>setImmediate(r));assert.match(root.html,/Selamlaşma/);assert.match(root.html,/data-chapter="1"[^]*aria-current="step"/);assert.match(root.html,/data-rt="continue"/);});
test('failed route save restores selection and does not open another route',async()=>{const c=fixture();c.yoHemenKaydet=async()=>{throw Error('offline');};assert.equal(await c.dmLearningRoute.set('independent'),false);assert.equal(c.yo.dmLearningPurpose,'school');assert.equal(c.opened,0);});
test('route picker opens saved route without reloading and legacy chest polling grants nothing',()=>{const html=fs.readFileSync('ingilizce/index.html','utf8'),picker=fs.readFileSync('ingilizce/member-experience.js','utf8');assert(!picker.includes('location.reload()'));assert(!html.includes('setInterval(kontrolEt'),'Retired chest polling must not return');const save=html.split('async function hemenKaydet(bekle) {')[1].split('window.yoHemenKaydet')[0];assert(save.includes("d.status !== 'success'"));assert(!save.includes('Promise.race'));});

test('first route selection waits for server profile readiness before changing local state',async()=>{
 const c=fixture();let finish;let checks=0;
 c.dmMemberSaveReady=()=>{checks++;return new Promise(resolve=>{finish=resolve;});};
 const first=c.dmLearningRoute.set('independent');
 await Promise.resolve();
 assert.equal(c.yo.dmLearningPurpose,'school','first tap must not change a profile before its server version loads');
 assert.equal(c.saved,0,'do not schedule a save during initial loading');
 assert.equal(checks,1);
 finish(true);
 assert.equal(await first,true);
 assert.equal(c.yo.dmLearningPurpose,'independent');
 assert.equal(c.saved,1);
 assert.equal(c.opened,1);
});
test('failed initial server load does not change parkur or show a false success',async()=>{
 const c=fixture();c.dmMemberSaveReady=async()=>{throw Error('Server is offline');};
 assert.equal(await c.dmLearningRoute.set('independent'),false);
 assert.equal(c.yo.dmLearningPurpose,'school');
 assert.equal(c.saved,0);
 assert.equal(c.opened,0);
});
test('changing accounts while the initial load is pending cannot switch the new account route',async()=>{
 const c=fixture();let finish;c.dmMemberSaveReady=()=>new Promise(r=>finish=r);
 const operation=c.dmLearningRoute.set('independent');
 await Promise.resolve();c.aktifOgrenciAdi='bob';finish(true);
 assert.equal(await operation,false);
 assert.equal(c.yo.dmLearningPurpose,'school');
 assert.equal(c.saved,0);
});

test('school map displays class-local stop numbers instead of encoded reward identities, including mixed units',()=>{const c=fixture();const rows=[{b:3,d:45,no:270451,label:'7. sınıf 4. ünite · 1/2',done:true,available:true},{b:3,d:46,no:270452,label:'7. sınıf Karışık üniteler · 1/2',available:true}];const html=c.dmParkurSahne({steps:rows,allSteps:rows,current:1});assert.match(html,/7\. Sınıf/);assert.match(html,/rt-medal-start[^>]*aria-label="Devam et · 2\. Durak/);assert.doesNotMatch(html,/<b>2<\/b>/);assert(!html.includes('270452'));assert.match(html,/Karışık/);});

function gated(status){const listeners={},dialogs=[];let s=status;const c=fixture(c=>{c.setTimeout=setTimeout;c.clearTimeout=clearTimeout;c.document.addEventListener=(n,f)=>{(listeners[n]=listeners[n]||[]).push(f);};c.document.removeEventListener=(n,f)=>{listeners[n]=(listeners[n]||[]).filter(x=>x!==f);};c.document.body={append(){}};c.document.activeElement=null;c.CustomEvent=class{constructor(n,o){this.type=n;this.detail=o?.detail;}};c.document.dispatchEvent=e=>{(listeners[e.type]||[]).slice().forEach(f=>{f(e);});};c.document.createElement=()=>{const el={id:'',className:'',innerHTML:'',dataset:{},style:{},setAttribute(){},append(){},remove(){},addEventListener(){},querySelector:()=>({onclick:null,focus(){},addEventListener(){}}),querySelectorAll:()=>[]};dialogs.push(el);return el;};c.dmStartPlacement={open:o=>{c.placementOpened=o;return {};}};c.dmProgression={status:()=>s,refresh:()=>{s=status||{startPath:{learningRoute:'needs-test'}};c.document.dispatchEvent(new c.CustomEvent('dm:progression-status',{}));}};});return {c,dialogs};}
test('class learners without the test are asked for it and stay on the school route',async()=>{const {c,dialogs}=gated({startPath:{learningRoute:'needs-test'}});assert.equal(await c.dmLearningRoute.set('independent'),false);assert.equal(c.yo.dmLearningPurpose,'school');assert.equal(c.saved,0);assert.equal(c.placementOpened?.source,'learning-route','the test screen opens directly');assert.equal(c.dmLearningRoute.purpose(),'school');});
test('the gate waits for the start path when it has not arrived yet',async()=>{const {c}=gated(null);assert.equal(await c.dmLearningRoute.set('independent'),false,'status arrives as needs-test');assert.equal(c.yo.dmLearningPurpose,'school');});
test('learners with the test or existing progress switch normally; a stale independent choice shows school while the test is needed',async()=>{let {c}=gated({startPath:{learningRoute:'open'}});assert.equal(await c.dmLearningRoute.set('independent'),true);assert.equal(c.yo.dmLearningPurpose,'independent');({c}=gated({startPath:{learningRoute:'needs-test'}}));c.yo.dmLearningPurpose='independent';assert.equal(c.dmLearningRoute.purpose(),'school');});
test('learners on the learning route without a valid test are moved to the school route on entry',async()=>{const {c}=gated({startPath:{learningRoute:'needs-test'}});c.yo.dmLearningPurpose='independent';const toasts=[];c.yoToast=m=>toasts.push(m);c.document.dispatchEvent(new c.CustomEvent('dm:progression-status',{}));await new Promise(r=>setTimeout(r,20));assert.equal(c.yo.dmLearningPurpose,'school');assert.equal(c.saved,1);assert.equal(c.opened,1,'parkur opened');assert(toasts.some(t=>/seviye testini/.test(t)));});

test('green learning route uses real chapter identities, one active stop without a pulse frame and a separate path chest',async()=>{
 for(const focus of [0,1,14,79]){
  const c=fixture();c.yo.dmLearningPurpose='independent';
  c.dmStoryPath={overview:async()=>({chapters:Array.from({length:80},(_,i)=>({id:1001+i,title:(i+1)+'. Daily Life',cefr:'A1',current:i===focus,done:i<focus,available:i<=focus}))})};
  const root={isConnected:true,html:'',querySelectorAll:()=>[],querySelector:()=>({outerHTML:''}),insertAdjacentHTML(_,h){this.html+=h;}};
  c.dmParkurMapMount({dataset:{rtBound:'1'},querySelector:()=>root});await new Promise(r=>setImmediate(r));
  assert.match(root.html,/bi-scene rt-medal-route/);assert.match(root.html,/Öğrenme Yolum/);
  assert.equal((root.html.match(/class="rt-medal-stop(?=[ " ])/g)||[]).length,Math.min(80,focus+9)-Math.max(0,focus-5));assert.doesNotMatch(root.html,/class="rt-medal-frame"/);
  assert.match(root.html,new RegExp('data-chapter="'+(1001+focus)+'"[^>]*aria-current="step"'));
  assert.match(root.html,/rt-medal-unit[^]*data-rt="switch-route"/);
  assert.doesNotMatch(root.html,/rt-medal-egg|data-rt="egg"/);
  if(focus<79)assert.match(root.html,new RegExp('data-chapter="'+(1002+focus)+'"[^>]*aria-disabled="true"'));
  assert(!root.html.includes('data-rt="school-stop"'));
 }
});
test('new route-switch control delegates to saved route selection and preserves progression',async()=>{
 const c=fixture();let handler;const root={isConnected:true,querySelectorAll:()=>[],querySelector:()=>null};
 c.dmParkurMapMount({dataset:{},querySelector:()=>root,addEventListener:(_,fn)=>handler=fn});
 c.yo.baYildiz={210101:3};c.yo.storyProgress=[1,2];
 const b={dataset:{rt:'other-route'},disabled:false,isConnected:true};
 handler({target:{closest:()=>b},preventDefault(){},stopPropagation(){}});
 assert.equal(b.disabled,true);await new Promise(r=>setImmediate(r));
 assert.equal(c.yo.dmLearningPurpose,'independent');assert.equal(c.opened,1);assert.equal(b.disabled,false);
 assert.equal(c.yo.altin,25);assert.deepEqual(c.yo.storyProgress,[1,2]);assert.equal(c.yo.baYildiz[210101],3);
});

test('route heading delegates to the existing full explorer and removes the separate library shortcut',()=>{
 const c=fixture();const html=c.dmParkurSahne({steps,current:0});
 assert.match(html,/class="rt-route-explorer" data-rt="all"/);
 assert(!html.includes('Kütüphane'));
 assert.equal((html.match(/data-rt="all"/g)||[]).length,1);
 let handler,opened;
 const root={isConnected:true,querySelectorAll:()=>[],querySelector:()=>null};
 c.dmSchoolJourney={open:rows=>opened=rows};
 c.dmParkurMapMount({dataset:{},querySelector:()=>root,addEventListener:(_,fn)=>handler=fn});
 handler({target:{closest:()=>({dataset:{rt:'all'}})},preventDefault(){},stopPropagation(){}});
 assert.equal(opened,steps);
});

test('common route renders both native lesson launch actions under one existing island layout',async()=>{
 const U=require('../ingilizce/unified-route.js'),c=fixture(c=>{c.DMUnifiedRoute={...U,enabled:()=>true,confirmed:()=>true};c.masterKelimeHavuzu=[{sinif:1,unite:1,unit_name:'Greetings',ingilizce:'hi',turkce:'selam'}];});
 const school=[{b:0,d:0,no:210151,grade:1,unit:1,part:1,available:true,done:false,pairs:[{en:'hi',tr:'selam'}]}];
 c.dmStoryPath={overview:async()=>({routeOrder:[1000,210151],routeFrontier:2,chapters:[{id:1000,title:'1. Durak · Selamlaşma',theme:'Tanışalım',topicTitle:'Selamlaşma',cefr:'A1',available:true,done:false,current:true,cards:[{en:'hello',tr:'merhaba'}]}]})};
 c.dmParkurSahne({steps:school,allSteps:school,current:0});
 const root={html:'',isConnected:true,querySelectorAll:()=>[],querySelector:()=>null,insertAdjacentHTML(_,h){this.html+=h;}};
 c.dmParkurMapMount({dataset:{rtBound:'1'},querySelector:()=>root});await new Promise(r=>setImmediate(r));
 assert.match(root.html,/rt-medal-route/);assert.match(root.html,/Öğrenme Yolum/);assert.match(root.html,/data-rt="school-stop" data-b="0" data-d="0"/);
 assert.match(root.html,/data-rt="chapter" data-chapter="1000"/);assert.doesNotMatch(root.html,/data-rt="switch-route"|Okul Yolum|1\. Sınıf/);
});


test('unified cold start retries a transient overview failure without user interaction',async()=>{
 const c=fixture(c=>{c.setTimeout=(fn)=>setTimeout(fn,0);c.clearTimeout=clearTimeout;c.localStorage={getItem:key=>key==='ing_token'?'token-a':null};});
 vm.runInContext(fs.readFileSync('ingilizce/unified-route.js','utf8'),c);
 const school=[{no:210151,b:0,d:0,grade:1,unit:1,part:1,available:true}];
 const info={chapters:[{id:1000,title:'Hello',cefr:'A1',current:true,available:true}],routeOrder:[1000,210151],routeFrontier:2};
 let calls=0;
 c.dmStoryPath={overview:async()=>{if(++calls===1)throw Error('temporary network failure');return info;}};
 c.dmParkurSahne({allSteps:school,steps:school,current:0});
 const area={innerHTML:''},root={isConnected:true,html:'',querySelectorAll:()=>[],querySelector:()=>area,insertAdjacentHTML(_,h){this.html+=h;}};
 await c.dmParkurMapMount({dataset:{rtBound:'1'},querySelector:()=>root});
 assert.equal(calls,2);assert.match(root.html,/data-rt="school-stop"/);assert.match(root.html,/data-chapter="1000"/);assert.equal(area.innerHTML,'');
});
test('unified automatic retry stops after account changes',async()=>{
 const c=fixture(c=>{c.setTimeout=fn=>setTimeout(fn,0);c.clearTimeout=clearTimeout;c.localStorage={getItem:()=> 'token-a'};});
 vm.runInContext(fs.readFileSync('ingilizce/unified-route.js','utf8'),c);
 const school=[{no:210151,b:0,d:0,grade:1,available:true}];
 c.dmParkurSahne({allSteps:school,steps:school,current:0});
 let calls=0;c.dmStoryPath={overview:async()=>{calls++;c.aktifOgrenciAdi='bob';throw Error('offline');}};
 const area={innerHTML:''},root={isConnected:true,querySelectorAll:()=>[],querySelector:()=>area,insertAdjacentHTML(){throw Error('wrong account');}};
 await c.dmParkurMapMount({dataset:{rtBound:'1'},querySelector:()=>root});
 assert.equal(calls,1);assert.equal(area.innerHTML,'');
});
