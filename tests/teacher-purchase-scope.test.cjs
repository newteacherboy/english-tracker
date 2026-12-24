const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const code=fs.readFileSync('ingilizce/dm-satis.js','utf8');
const teacher={id:'teacher_premium_pro',role:'teacher',basePlans:['aylik','yillik']};
const student={id:'diji_premium_pro',role:'student',basePlans:['aylik','yillik']};
const offers=(a,y)=>['aylik','yillik'].map((basePlanId,i)=>({basePlanId,phases:[{micros:(i?y:a)*1e6,price:(i?y:a)+' TL'}]}));
async function mock(role,{buy=true}={}){
 const dom=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url:'https://example.test/ingilizce/',runScripts:'outside-only'});
 const w=dom.window,d=w.document;w.dmTeacherPortalMode=role==='teacher';w.setInterval=()=>0;w.AbortSignal.timeout=()=>new w.AbortController().signal;w.requestAnimationFrame=()=>0;
 const product=role==='teacher'?teacher:student;
 const status={role,canBuy:buy,plan:'free',purchasePlan:'free',products:[product],accountRef:'fixture'};
 w.sessionStorage.setItem('ing_ogr_token','fixture');
 w.dmAndroidBilling={available:true,status,refresh:async()=>status};
 const buys=[];
 w.Capacitor={getPlatform:()=> 'android',Plugins:{DmBilling:{getProducts:async({ids})=>({products:ids.map(id=>({id,offers:role==='teacher'?offers(199,1699):offers(79,700)}))}),purchase:async p=>{buys.push(p);return {canceled:true}}}}};
 w.fetch=async()=>({ok:true,json:async()=>status});
 w.eval(code);await new Promise(r=>setImmediate(r));
 return {dom,w,d,buys};
}
test('Teacher prices from verified store; both periods; no personal purchase screen',async()=>{
 const {dom,w,d,buys}=await mock('teacher');try{
 await w.DMSatis.planlar('profile','premium_pro');assert.equal(d.querySelector('.dmp'),null);
 await w.DMSatis.ogretmenPlanlari();assert.equal(d.querySelector('.dmp-price b').textContent,'1699 TL');
 d.querySelector('[data-period="aylik"]').click();assert.equal(d.querySelector('.dmp-price b').textContent,'199 TL');
 d.querySelector('[data-buy]').click();await new Promise(r=>setImmediate(r));
 assert.equal(buys.length,1);assert.equal(buys[0].productId,'teacher_premium_pro');assert.equal(buys[0].basePlanId,'aylik');
 }finally{dom.window.close()}
});
test('Personal store never opens teacher plans and retains original prices',async()=>{
 const {dom,w,d}=await mock('student');try{
 await w.DMSatis.ogretmenPlanlari();assert.equal(d.querySelector('.dmp'),null);
 await w.DMSatis.planlar('profile','premium_pro');assert.ok([...d.querySelectorAll('.dmp-price b')].some(e=>e.textContent==='79 TL'));assert.ok(!d.querySelector('.dmp').textContent.includes('1699 TL'));
 d.querySelector('[data-period="yillik"]').click();assert.ok([...d.querySelectorAll('.dmp-price b')].some(e=>e.textContent==='700 TL'));
 }finally{dom.window.close()}
});
test('Teacher store closed: no price or enabled purchase',async()=>{
 const {dom,w,d}=await mock('teacher',{buy:false});try{await w.DMSatis.ogretmenPlanlari();assert.equal(d.querySelector('.dmp-price'),null);assert.equal(d.querySelector('[data-buy]').disabled,true);}finally{dom.window.close()}
});
