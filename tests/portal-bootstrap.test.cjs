require('./_index-source.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('ingilizce/portal-bootstrap.js','utf8'),html=fs.readFileSync('ingilizce/index.html','utf8');
function fixture(){const nodes=new Map(['login-container','oturumYuklemeOverlay','panel-alani','ogrenciAdiText','userAvatarLetter'].map(id=>[id,{style:{setProperty(k,v){this[k]=v},display:id==='login-container'?'block':'none'},innerText:'',setAttribute(){}}])),calls=[],intervals=new Map();let intervalId=0;const c={aktifOgrenciAdi:'',toplamSaniye:0,globalDataCache:[{ogrenci:'Student',toplamsure:12}],apiURL:'https://example.test',sessionStorage:{setItem(){}},document:{getElementById:id=>nodes.get(id)||null,dispatchEvent:e=>calls.push(e.type)},Event:class{constructor(type){this.type=type}},console:{warn(){}},setTimeout,clearTimeout,setInterval:fn=>{intervals.set(++intervalId,fn);return intervalId},clearInterval:id=>intervals.delete(id),AbortController,fetch:async()=>new Response('[]'),Response};c.window=c;for(const fn of ['baslatSayac','arkaPlanVeriYenilemeBaslat','girisSerisiGuncelleVeGetir','veriArayuzeIsle','anaPanelDuyuruBildirimleriYukle','gunlukEnerjiBonusuKontrolEt'])c[fn]=()=>calls.push(fn);c.dmPrepareMemberState=async()=>{calls.push('prepare');};c.dunyaAc=async()=>calls.push('route');c.meduAkisAc=async()=>calls.push('friends');vm.createContext(c);vm.runInContext(source,c);return{c,nodes,calls,intervals};}
test('student session enters selected route without page reload and concurrent opens share one activation',async()=>{const f=fixture();const one=f.c.dmOpenPortalSession({student:'Student',seconds:3}),two=f.c.dmOpenPortalSession({student:'Student',seconds:3});assert.equal(one,two);assert.equal(await one,true);assert.equal(f.nodes.get('panel-alani').style.display,'block');assert.equal(f.nodes.get('oturumYuklemeOverlay').style.display,'none');assert.equal(f.c.toplamSaniye,12);assert.equal(f.calls.filter(x=>x==='prepare').length,1);assert.equal(f.calls.filter(x=>x==='route').length,1);assert(!f.calls.includes('friends'));});
test('profile fetch failure and optional chart failure cannot keep the loading mask over the member panel',async()=>{const f=fixture();f.c.fetch=async()=>{throw Error('offline')};f.c.veriArayuzeIsle=()=>{throw Error('chart unavailable')};assert.equal(await f.c.dmOpenPortalSession({student:'Student',refreshProfile:true}),true);assert.equal(f.nodes.get('oturumYuklemeOverlay').style.display,'none');assert(f.calls.includes('route'));});
test('late account preparation cannot reopen the old user route',async()=>{const f=fixture();let done;f.c.dmPrepareMemberState=()=>new Promise(resolve=>done=resolve);const task=f.c.dmOpenPortalSession({student:'Student'});f.c.aktifOgrenciAdi='Other';done(true);assert.equal(await task,false);assert(!f.calls.includes('route'));});
test('failed route still releases the loading mask',async()=>{const f=fixture();f.c.dunyaAc=async()=>{throw Error('route unavailable')};assert.equal(await f.c.dmOpenPortalSession({student:'Student'}),false);assert.equal(f.nodes.get('oturumYuklemeOverlay').style.display,'none');assert.equal(f.nodes.get('panel-alani').style.display,'block');});
test('startup delegates the optional daily gift check without awarding energy itself',()=>{const code=html.match(/window.gunlukEnerjiBonusuKontrolEt = \(\) => window.DijiDailyGift\?\.check\(\);/)[0];let calls=0;const c={window:{}};vm.createContext(c);vm.runInContext(code,c);assert.equal(c.window.gunlukEnerjiBonusuKontrolEt(),undefined);c.window.DijiDailyGift={check(){calls++;return 'checked';}};assert.equal(c.window.gunlukEnerjiBonusuKontrolEt(),'checked');assert.equal(calls,1);});

test('startup read timeout aborts the request instead of leaving account activation waiting indefinitely',async()=>{const f=fixture(),timers=[];f.c.setTimeout=fn=>{timers.push(fn);return 1};f.c.clearTimeout=()=>{};f.c.fetch=(_,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(Error('aborted'))));const read=f.c.dmStartupFetch('https://example.test');timers[0]();await assert.rejects(read,/aborted/);});

test('loading mask stays visible while first route is still being prepared',async()=>{const f=fixture();let finish;f.c.dunyaAc=()=>new Promise(resolve=>{finish=resolve});const activation=f.c.dmOpenPortalSession({student:'Student'});for(let i=0;i<12&&!finish;i++)await Promise.resolve();assert.equal(typeof finish,'function');assert.equal(f.nodes.get('oturumYuklemeOverlay').style.display,'flex');finish();assert.equal(await activation,true);assert.equal(f.nodes.get('oturumYuklemeOverlay').style.display,'none');});

test('each session starts a new Papi fill and releases its animation timer on success or error',async()=>{
 const f=fixture(),overlay=f.nodes.get('oturumYuklemeOverlay');
 await f.c.dmOpenPortalSession({student:'Student'});
 assert.equal(overlay.style['--dm-papi-progress'],'100%');assert.equal(f.intervals.size,0);
 let release;f.c.dunyaAc=()=>new Promise(resolve=>release=resolve);
 const next=f.c.dmOpenPortalSession({student:'Student'});
 assert.equal(overlay.style['--dm-papi-progress'],'70%');
 for(let i=0;i<12&&!release;i++)await Promise.resolve();
 assert.equal(overlay.style['--dm-papi-progress'],'82%');assert.equal(f.intervals.size,1);
 release();assert.equal(await next,true);assert.equal(f.intervals.size,0);
 f.c.dunyaAc=async()=>{throw Error('offline')};
 assert.equal(await f.c.dmOpenPortalSession({student:'Student'}),false);assert.equal(f.intervals.size,0);
});

test('profile and member state start together and neither can reveal an unfinished route',async()=>{
 const f=fixture();let profileDone,memberDone;
 const profileReady=new Promise(resolve=>profileDone=resolve);
 f.c.dmPrepareMemberState=()=>{f.calls.push('prepare');return new Promise(resolve=>memberDone=resolve)};
 const task=f.c.dmOpenPortalSession({student:'Student',profileReady});
 assert.equal(typeof memberDone,'function');assert(!f.calls.includes('route'));
 profileDone();for(let i=0;i<10;i++)await Promise.resolve();
 assert(!f.calls.includes('route'));assert.equal(f.nodes.get('oturumYuklemeOverlay').style.display,'flex');
 memberDone(true);assert.equal(await task,true);assert.equal(f.calls.filter(x=>x==='route').length,1);
});
test('students with a chosen route and new members both start on Parkur',async()=>{
 const f=fixture();let opened='';f.c.dunyaAc=async()=>{opened='parkur'};f.c.meduAkisAc=async()=>{opened='arkadaslar'};f.c.yo={dmLearningPurpose:'school'};
 assert.notEqual(await f.c.dmOpenPortalSession({student:'Student'}),false);assert.equal(opened,'parkur');
 const g=fixture();let first='';g.c.dunyaAc=async()=>{first='parkur'};g.c.meduAkisAc=async()=>{first='arkadaslar'};
 assert.notEqual(await g.c.dmOpenPortalSession({student:'Student'}),false);assert.equal(first,'parkur');
});

test('a session with no visible home after activation retries Parkur instead of leaving the old panel',async()=>{
 const f=fixture();let visible=false,opens=0;
 f.c.document.querySelectorAll=()=>visible?[{hidden:false,hasAttribute:()=>false,getClientRects:()=>[{}]}]:[];
 f.c.getComputedStyle=()=>({visibility:'visible'});
 f.c.dunyaAc=async()=>{opens++;if(opens>1)visible=true};
 assert.equal(await f.c.dmOpenPortalSession({student:'Student'}),true);
 await new Promise(resolve=>setTimeout(resolve,60));
 assert.equal(opens,2);
 assert.equal(visible,true);
});
test('a visible home is never reopened by the startup recovery',async()=>{
 const f=fixture();let opens=0;
 f.c.document.querySelectorAll=()=>[{hidden:false,hasAttribute:()=>false,getClientRects:()=>[{}]}];
 f.c.getComputedStyle=()=>({visibility:'visible'});
 f.c.dunyaAc=async()=>{opens++};
 await f.c.dmOpenPortalSession({student:'Student'});
 await new Promise(resolve=>setTimeout(resolve,60));
 assert.equal(opens,1);
});
