const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('ingilizce/live-duel.js','utf8');
function extract(from,to){const a=source.indexOf(from),b=source.indexOf(to,a);assert(a>=0&&b>a);return source.slice(a,b);}
function fixture(){
 let started=[],calls=[],messages=[],events=[],layer=null;
 const button={disabled:false,isConnected:true,querySelector:()=>({textContent:''})},note={textContent:''},generic={onclick:null,remove(){},textContent:''};
 const el={isConnected:true,querySelector(sel){return sel==='[data-ad]'?button:sel==='.ld-sheet-note'?note:generic;},addEventListener(){}};
 const context={window:{dmAndroidAds:{show:async()=>({completed:true})}},Date,Math,ICON:{},PAPI:'papi',esc:String,token:()=> 'guest',who:()=> 'Guest',adAvailable:()=>true,HOLD_WAIT_S:45,VERIFY_GRACE_S:15,layer:null,rights:null,setInterval:()=>1,clearInterval(){},sleep:async()=>{},openLayer(){context.layer=el;return el;},closeLayer(){context.layer=null;el.isConnected=false;},startMatch:d=>started.push(d),sfx(){},toast:m=>messages.push(m),lobbySend:(event,p)=>events.push([event,p]),rpc:async(op,args)=>{calls.push(op);if(op==='dm_duel_ad'&&args.p_op==='prepare')return {ok:true,offerId:'offer'};if(op==='dm_duel_live_hold')return {ok:true,holdLeftMs:60000,adLeftMs:45000};if(op==='dm_duel_ad_accept')return {ok:true,claimed:true,match:{ok:true,status:'matched',id:'same-duel'}};throw Error(op);}};
 vm.runInNewContext(extract('function paywall(','/* ---------- Lobi')+';globalThis.paywall=paywall;',context);
 return {context,button,started,calls,messages,events};
}
test('ad completion immediately claims and joins the original reserved duel without a second click',async()=>{
 const f=fixture();f.context.paywall('live','',()=>assert.fail('must not open a new duel'),{duel:'same-duel',host:'Host',leftMs:20000});await f.button.onclick();assert.deepEqual(f.calls,['dm_duel_ad','dm_duel_live_hold','dm_duel_ad_accept']);assert.equal(f.started[0].id,'same-duel');assert(f.events.some(([event,p])=>event==='matched'&&p.id==='same-duel'));
});
test('expired invitation preserves the verified reward and never starts a different duel',async()=>{
 const f=fixture(),orig=f.context.rpc;f.context.rpc=async(op,args)=>op==='dm_duel_ad_accept'?{ok:true,claimed:true,match:{ok:false}}:orig(op,args);f.context.paywall('live','',()=>assert.fail('must not open a new duel'),{duel:'same-duel',host:'Host',leftMs:20000});await f.button.onclick();assert.equal(f.started.length,0);assert.match(f.messages[0],/korundu/);
});
test('match broadcast wakes the host and the server confirms the match',async()=>{
 const ctx={Date,SEARCH_MS:15000,HOLD_WAIT_S:45,VERIFY_GRACE_S:15,waitSignal:null,token:()=> 'host',setTimeout,clearTimeout,sleep:ms=>new Promise(r=>setTimeout(r,ms)),rpc:async()=>({ok:true,status:'matched',id:'d'})};
 vm.runInNewContext(extract('async function waitMatch(','/* ---------- Canlı Düello: rakip arama')+';globalThis.waitMatch=waitMatch;',ctx);
 const result=ctx.waitMatch('d','host',[10000],()=>false,()=>{});ctx.waitSignal.pulse({matched:true});assert.equal((await result).id,'d');assert.equal(ctx.waitSignal,null);
});
test('Papi VS cancel stops the countdown after confirmation',async()=>{
 let battle=0,closed=0,calls=0;
 const b={disabled:false,onclick:null},n={textContent:''},el={querySelector:s=>s==='[data-papi-cancel]'?b:n};
 const ctx={Date,Number,token:()=> 'host',inDuel:false,rights:null,layer:null,ICON:{close:''},PAPI:'papi',who:()=> 'Host',esc:String,avatarHtml:()=>'',openLayer(){ctx.layer=el;return el;},closeLayer(){ctx.layer=null;closed++;},toast(){},battle(){battle++;},rpc:async()=>{calls++;return {ok:true,cancelled:true};},setInterval,clearInterval};
 vm.runInNewContext(extract('function startMatch(','/* ---------- Savaş paneli')+';globalThis.startMatch=startMatch;',ctx);
 ctx.startMatch({id:'p',vsPapi:true,questions:Array(10).fill({})});await b.onclick();assert.equal(closed,1);assert.equal(calls,1);assert.equal(battle,0);assert.equal(ctx.inDuel,false);
});

test('live duel games and Team use the same guidance for an active learner with missing contact details',async()=>{
 const calls=[];
 const badSession={ok:false,message:'Öğrenci oturumu gerekli.'};
 const context={
  window:{},Date,Number,AbortSignal,API:'https://fixture.test/rest/v1/rpc/',KEY:'test-key',
  token:()=> 'student-session',who:()=> 'class-student',norm:v=>String(v).toLowerCase(),
  fetch:async(url,options)=>{
   const payload=JSON.parse(options.body);
   calls.push([url,payload]);
   if(payload.islem==='oturumBilgisi')return {ok:true,json:async()=>({ok:true,rol:'ogrenci'})};
   if(payload.islem==='kisiselBilgilerim')return {ok:true,json:async()=>({ok:true,email:'',telefon:'',learnerProfile:{version:0}})};
   return {ok:true,json:async()=>url.endsWith('/dm_sapan_duel')?{ok:false}:{...badSession}};
  }
 };
 vm.runInNewContext(extract('const STUDENT_SESSION_REQUIRED','async function startRpc')+
  ';globalThis.rpc=rpc;globalThis.explainStudentSession=explainStudentSession;globalThis.isSessionError=isSessionError;',context);
 const [race,duel,sapan,teamMessage]=await Promise.all([
  context.rpc('dm_word_race',{p_op:'search'}),
  context.rpc('dm_duel_live_search'),
  context.rpc('dm_sapan_duel',{p_op:'search'}),
  context.explainStudentSession('student-session',badSession.message)
 ]);
 for(const d of [race,duel,sapan])assert.equal(d.message,teamMessage);
 assert.match(teamMessage,/Profil → Kişisel Bilgiler/);
 assert.equal(calls.filter(([,p])=>p.islem==='oturumBilgisi').length,1);
 assert.equal(calls.filter(([,p])=>p.islem==='kisiselBilgilerim').length,1);
 assert.ok(calls.every(([,p])=>(p.p_token||p.t)==='student-session'));
 assert.equal((await context.rpc('dm_duel_status')).message,badSession.message,'background status must not open an extra session check');
 context.window.dmTeacherPortalMode=true;
 assert.match(await context.explainStudentSession('student-session'),/kişisel öğrenci hesabına geç/);
});

test('race iframe draws before announcing readiness even when WebGL throws and audio is absent',()=>{
 const messages=[],frames=[],contextRequests=[],elements=new Map();
 const canvasContext=new Proxy({}, {get(_,key){return key==='fill'||key==='stroke'||key==='clearRect'||key==='beginPath'||key==='moveTo'||key==='lineTo'||key==='closePath'?()=>{}:undefined;}});
 const node=id=>{
  if(!elements.has(id))elements.set(id,{clientWidth:1200,clientHeight:750,style:{},dataset:{},addEventListener(){}});
  return elements.get(id);
 };
 node('scene').getContext=type=>{
  contextRequests.push(type);
  if(type==='webgl')throw Error('WebGL device error');
  return canvasContext;
 };
 const parent={postMessage(data){messages.push(data.type);}};
 const context={
  document:{getElementById:node,addEventListener(){}},
  window:{addEventListener(){},devicePixelRatio:1},
  location:{origin:'https://race.test',search:''},parent,URLSearchParams,
  matchMedia:()=>({matches:false}),requestAnimationFrame:fn=>{frames.push(fn);},
  console:{error(error){throw error;}}
 };
 vm.runInNewContext(fs.readFileSync('ingilizce/kelime-yarisi/race.js','utf8'),context);
 assert.deepEqual(messages,[]);
 assert.deepEqual(contextRequests,['webgl','2d']);
 frames.shift()(16);
 assert.deepEqual(messages,['dm-race:ready']);
 assert.equal(node('sound').disabled,true);
 assert.equal(node('scene').width,970);
});
