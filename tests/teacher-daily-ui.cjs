const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function testDailyAccess(browser){
const page=await browser.newPage({viewport:{width:375,height:700}});
page.setDefaultTimeout(10000);
let errors=[],paid=false,ad=false,verified=false,feature;
page.on('pageerror',e=>{console.error(e.message.slice(0,150));errors.push(e.message)});
await page.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url()),p=u.pathname.slice(1);
 if(p==='')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset=utf-8><body></body>'});
 if(req.method()==='OPTIONS')return r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST','access-control-allow-headers':'apikey,authorization,content-type'}});
 if(p.includes('rpc/')){
  const a=req.postDataJSON();
  if(['use','create'].includes(a.operation))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{ok:false,error:'quota'}});
  if(a.operation==='ad'){feature=a.payload.feature;ad=true}
  return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{ok:true,allowed:true,paid,ads:true,ad:ad?'test-ad':null,left:{exam:0,homework:0,certificate:0,...(verified?{[feature]:1}:{})},items:[]}});
 }
 if(p.endsWith('.json'))return r.fulfill({json:{academicYear:'2026',plans:[{grade:5,title:'Ders',id:'g5',typeLabel:'MEB',weeks:[{dateLabel:'Aralık',start:'2026-10-10',end:'2027-02-05',weekNo:1,theme:'Family',outcomes:['E.5.1 Example'],notebookSummary:'SECRET'}]}]}});
 if(p==='teacher-exam.html')return r.fulfill({contentType:'text/html',body:'<script>window.sync=async()=>{parent.tryGenerate=()=>window.dmExamUse("written",{})}</script>'});
 if(p==='teacher-homework-studio.js')return r.fulfill({contentType:'text/javascript',body:'window.DMHomeworkStudio=(root,opts)=>{window.tryGenerate=()=>opts.request("create",{})}'});
 if(p==='teacher-material-identity.js')return r.fulfill({contentType:'text/javascript',body:'window.DMMaterialIdentity={mount(root,opts){window.tryGenerate=()=>opts.consume(["demo"])}}'});
 if(fs.existsSync('ingilizce/'+p))return r.fulfill({path:'ingilizce/'+p,...(p.endsWith('.js')?{contentType:'text/javascript; charset=utf-8'}:{})});
 return r.fulfill({body:'',contentType:p.endsWith('.css')?'text/css':'text/javascript'});
});
await page.goto('https://example.test/');
await page.evaluate(()=>{sessionStorage.ing_ogr_token='mock';window.dmTeacherPortalMode=false;window.dmPerf={pausePortalUpdates:()=>true}});
await page.addScriptTag({url:'/teacher-workspace.js'});
const open=()=>page.evaluate(()=>{window.dmTeacherPortalMode=true;dmTeacherWorkspace.openContent()});
await open();
const tiles=page.locator('.dm-tool-tile');
await tiles.first().waitFor();console.log(await tiles.allTextContents());
assert.equal(await tiles.count(),5);
async function attempt(idx){
 await page.evaluate(()=>{delete window.tryGenerate});
 await tiles.nth(idx).click();
 await page.waitForFunction(()=>typeof window.tryGenerate==='function');
 assert.equal(await page.locator('.dm-daily').count(),0,'No offer when opening a tool, even at zero credits');
 await page.evaluate(()=>{void window.tryGenerate().catch(()=>{})});
 await page.locator('.dm-daily').waitFor();assert.equal(await page.locator('.dm-daily .later').count(),0);
}
async function reopen(){
 await page.evaluate(()=>document.querySelector('#dmWorksheetDialog').close());
 await page.locator('#dmWorksheetDialog').waitFor({state:'detached'});
 await open();await tiles.first().waitFor();
}
await attempt(0);assert(!await page.locator('.dm-daily .ad').count());await page.click('.dm-daily .x');await reopen();
await page.evaluate(()=>{let events={};window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:()=>true,getPlatform:()=>'ios',Plugins:{AdMob:{requestConsentInfo:async()=>({canRequestAds:true}),initialize:async()=>{},addListener:async(k,f)=>{events[k]=f;return{remove(){}}},prepareRewardVideoAd:async o=>{if(o.ssv.customData!=='test-ad')throw Error()},showRewardVideoAd:async()=>events.onRewardedVideoAdDismissed()}}}});
for(const [idx,f] of [[0,'exam'],[1,'homework'],[3,'certificate']]){
 verified=false;await attempt(idx);await page.click('.dm-daily .ad');await page.waitForTimeout(500);assert.equal(feature,f);assert(!await page.locator('.dm-daily output').getByText('ek hakkın',{exact:false}).count());
 verified=true;await page.locator('.dm-daily output').filter({hasText:'ek hakkın hazır'}).waitFor();await page.click('.dm-daily .x');console.log(f,'ad OK');await reopen();
}
await tiles.nth(4).click();assert(!await page.locator('.dm-daily .ad').count());await page.click('.dm-daily .go');
await tiles.nth(2).click();assert.equal(await page.locator('.dm-daily').count(),0);await page.click('#levels button:nth-child(4)');await page.click('button[data-plan="0"]');
assert(!await page.locator('#summary').isVisible());await page.locator('#goals').waitFor();await page.click('#allcopy');await page.click('.dm-daily .x');await page.click('#pdf');await page.getByText(/Word .*İndir/).waitFor();console.log('annual OK');
await page.evaluate(()=>document.querySelector('#dmWorksheetDialog').close());await page.waitForTimeout(120);paid=true;await open();await tiles.nth(2).click();await page.locator('#levels').waitFor();assert(!await page.locator('.dm-daily').count());console.log('paid OK');assert.equal(errors.length,0);
await page.close();
};
