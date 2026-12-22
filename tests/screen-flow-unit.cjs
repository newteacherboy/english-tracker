const test=require('node:test'), assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const code=file=>fs.readFileSync(__dirname+'/../ingilizce/'+file+'.js','utf8');
async function setup(screens=null){
 let now=100000000, pump, active, blocked=false;
 const events=[],receipts=[],store=new Map(),timers=[];
 const element=()=>({style:{},lastChild:{},isConnected:true,matches:()=>false,showModal(){},setAttribute(){},addEventListener(){},querySelector:()=>({focus(){}}),remove(){this.isConnected=false},getClientRects:()=>[{}]});
 const document={createElement:element,body:{matches:()=>false,append(el){active=el}},documentElement:{matches:()=>blocked},getElementById:id=>id==='panel-alani'?element():null,querySelectorAll:()=>[],querySelector:()=>element(),addEventListener(){}};
 const ctx=vm.createContext({console,document,AbortController,apiURL:'fixture',aktifOgrenciAdi:'A',Date:{now:()=>now},getComputedStyle:()=>({}),addEventListener(){},
  localStorage:{getItem:k=>k==='ing_token'?'fixture':store.get(k),setItem:(k,v)=>store.set(k,v)},
  setTimeout:(fn,ms)=>{if(ms===600)timers.push(fn)},clearTimeout(){},setInterval:(fn,ms)=>{if(ms===400)pump=fn},
  fetch:async(url,o)=>{const body=JSON.parse(o.body||'{}');if(body.action==='seen')receipts.push(body.id);
   return {ok:true,json:async()=>({ok:true,screens,awards:[{id:7,route:'unified',level:'10',snapshot:{title:'İlk Adım',stops:10,name:'A'}}]})}}
 });
 ctx.window=ctx;vm.runInContext(code('screen-flow'),ctx);
 await new Promise(r=>setImmediate(r));
 const flow=ctx.dmScreens,tick=(ms=3000)=>{now+=ms;pump()};
 const offer=k=>flow.offer(k,k,()=>{events.push(k);return active=element()},()=>events.push('archive:'+k));
 return {flow,ctx,events,tick,offer,receipts,timers,block:v=>blocked=v,active:()=>active,close:()=>{active.remove();tick();tick()}};
}
test('one result, two ceremonies, no promotion before the quiet period ends',async()=>{
 const t=await setup();t.flow.begin();['promo','reward','achievement','avatar','level','level'].forEach(t.offer);
 t.block(true);t.tick();assert.deepEqual(t.events,[]);t.block(false);t.tick();t.tick();t.close();t.close();
 assert.deepEqual(t.events,['level','avatar','archive:achievement','archive:reward']);
 t.tick(91000);assert.equal(t.events.at(-1),'promo');
 t.close();t.flow.begin();t.offer('reward');t.tick();assert.equal(t.events.at(-1),'reward');
});
test('account switch discards previous queue',async()=>{
 const t=await setup();t.offer('admin');t.ctx.aktifOgrenciAdi='B';t.tick();t.tick();assert.deepEqual(t.events,[]);
});
test('skip visited tabs, start after three stops and respect interval',async()=>{
 const t=await setup();const step=n=>{t.flow.begin();t.flow.completed();t.flow.route(n);t.tick(92000)};
 step(3);assert.ok(!t.active());t.flow.visit('magaza');step(4);assert.match(t.active().innerHTML,/Ders Çalış/);
 t.close();step(5);assert.equal(t.active().isConnected,false);step(9);assert.match(t.active().innerHTML,/Oyunlar/);
});
test('manager order, disabled category and lower cap',async()=>{
 const rules=['avatar','achievement','level','reward','champion','feature','admin','promo','reminder'].map(id=>({id,enabled:id!=='avatar',minutes:0}));
 const t=await setup({rules,limit:1,quiet:10,first:5,every:6});t.flow.begin();['level','avatar','achievement'].forEach(t.offer);t.tick();t.close();
 assert.deepEqual(t.events,['archive:avatar','achievement','archive:level']);
});
test('unified certificate includes trophy and writes one receipt',async()=>{
 const t=await setup();t.ctx.dmRozetKatalogu=[{key:'parkur',n:10,ad:'Yolculuk Başladı'}];
 vm.runInContext(code('route-graduation'),t.ctx);await t.ctx.dmGraduations.check(true);t.timers.shift()();t.tick();
 assert.match(t.active().innerHTML,/Yolculuk Başladı kupası/);assert.deepEqual(t.receipts,[7]);
});
test('in-flight achievement survives the result boundary',async()=>{
 const t=await setup();t.block(true);t.offer('achievement');t.flow.begin();t.tick();t.block(false);t.tick();
 assert.deepEqual(t.events,['achievement']);
});
test('screen settings endpoint checks owner, caps, duplicate rules and storage isolation',async()=>{
 const {stripTypeScriptTypes}=require('node:module');
 const src=fs.readFileSync(__dirname+'/../supabase/functions/splash-settings/index.ts','utf8').replace(/^import .*\n/,'');
 let handler,stored,owner=false;
 const db={from:()=>db,update:obj=>{stored=obj;return db},eq:()=>db,select:()=>db,single:async()=>({data:stored})};
 const context={createClient:()=>db,Deno:{env:{get:()=> 'test'},serve:fn=>handler=fn},URL,Response,console,fetch:async()=>Response.json({ok:owner,items:[]})};
 vm.runInNewContext(stripTypeScriptTypes(src),context);
 const rules=['level','avatar','achievement','champion','reward','feature','admin','promo','reminder'].map(id=>({id,enabled:true,minutes:0}));
 const screens={limit:2,first:4,every:5,quiet:90,rules};
 const send=(body)=>handler(new Request('https://example.test/',{method:'POST',body:JSON.stringify(body)}));
 assert.equal((await send({screens})).status,401);
 const save=patch=>send({teacherToken:'test',screens:{...screens,...patch}});
 assert.equal((await save({})).status,403);owner=true;
 for(const patch of [{limit:3},{every:0},{first:3},{rules:rules.map(()=>rules[0])}])assert.equal((await save(patch)).status,400);
 assert.equal((await save({})).status,200);
 assert.deepEqual(Object.keys(stored),['screens']);
 const response=await handler(new Request('https://example.test/?screens=1'));
 assert.deepEqual((await response.json()).screens,screens);
});
