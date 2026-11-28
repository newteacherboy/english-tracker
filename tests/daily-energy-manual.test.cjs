const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('ingilizce/papi-tuy.js','utf8');
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function fixture(unlimited){
 const calls=[],storage=new Map([['ing_token','fixture-token']]);let credit=unlimited?60:25,claimed=false,html='',button={onclick:null},layer=null,release;
 const panel={set innerHTML(v){html=v},querySelector(sel){return sel==='.dm-dg-claim'?button:sel==='.dm-dg-close'?{}:null},focus(){}};
 const ctx={Intl,Date,AbortController,setTimeout,clearTimeout,innerWidth:390,innerHeight:844,aktifOgrenciAdi:'Ada',apiURL:'https://example.test/functions/v1/diji-api',localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},document:{hidden:false,activeElement:null,addEventListener(){},getElementById(){return null},querySelectorAll(){return []},createElement(){return {innerHTML:'',querySelector:()=>panel,remove(){layer=null}}},body:{append(v){layer=v}}},fetch:async(u,o)=>{const {action}=JSON.parse(o.body);calls.push(action);if(action==='daily_claim'){await new Promise(r=>release=r);if(!claimed){claimed=true;if(!unlimited)credit+=2}}return {ok:true,json:async()=>({ok:true,day:today,cycleDay:1,amount:2,nextAmount:4,claimed,added:action==='daily_claim'&&!unlimited?2:0,enerjiKalan:credit,enerjiMax:unlimited?60:25,unlimited})}},console,window:{headerEnerjiGoster:n=>ctx.window.genelEnerjiKalan=n}};
 vm.runInNewContext(src,ctx);
 return {api:ctx.window.DijiDailyGift,calls,html:()=>html,click:()=>button.onclick(),release:()=>release(),energy:()=>ctx.window.genelEnerjiKalan};
}
const settle=()=>new Promise(r=>setImmediate(r));
for(const unlimited of [false,true])test('manual daily gift: '+(unlimited?'unlimited plan':'limited plan'),async()=>{
 const f=fixture(unlimited);
 await f.api.check();assert.deepEqual(f.calls,['daily_status']);
 f.api.open();await settle();assert.deepEqual(f.calls,['daily_status','daily_status']);assert.match(f.html(),/is-ready/);
 assert.match(f.html(),unlimited?/enerji bakiyen değişmez/:/enerjiyi al/);
 f.click();f.click();assert.equal(f.calls.filter(x=>x==='daily_claim').length,1);f.release();await settle();
 assert.equal(f.energy(),unlimited?60:27);assert.match(f.html(),unlimited?/Günlük hediye kaydedildi/:/Enerjin eklendi!/);assert.doesNotMatch(f.html(),/is-ready/);f.click();assert.equal(f.calls.filter(x=>x==='daily_claim').length,1);
});
