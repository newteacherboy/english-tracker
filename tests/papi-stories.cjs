const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const [width,height] of [[390,844],[1280,800],[320,568]]){
 const p=await browser.newPage({viewport:{width,height}});p.setDefaultTimeout(3000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://test.local/**',r=>{
 const file=new URL(r.request().url()).pathname;
 if(file==='/')return r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset="UTF-8"><link rel="stylesheet" href="worlds/map.css"><link rel="stylesheet" href="papi-moments/style.css"><div id="tab-dunya" class="active"><div id="dmParkurScroll" style="display:flex;flex-direction:column;height:75vh"><div class="dmw-view"><div class="rt-medal-scroll"></div></div></div></div>'});
 const path='ingilizce'+file;return fs.existsSync(path)?r.fulfill({path}):r.abort();
 });
 await p.goto('https://test.local/');
 await p.evaluate(()=>{
 localStorage.ing_token='fixture';
 let posts=[4,0,5].map((theme,i)=>({theme,phrase:0,title:['Lig şampiyonuyum!','1500. durağa ulaştım!','Düello zaferi!'][i],id:i,name:'Papi ABCDE'+i,time:new Date().toISOString()}));
 window.supabaseClient={rpc:async(n,{p_action:a,p_arg:x})=>{
 if(a==='publish')posts.unshift({...x,mine:true,name:'Hikâyem',id:100,time:new Date().toISOString()});
 if(a==='remove')posts=posts.filter(z=>z.id!==x.id);
 return {data:{cards:[{id:1,title:'1500. durağı tamamladım!'},{id:45,title:'Şampiyonlar Ligi’nin zirvesindeyim!'}],posts,ok:true,friends:2,id:100}};
 }};
 });
 await p.addScriptTag({url:'papi-moments/app.js'});
 const click=k=>p.locator('[data-pm="'+k+'"]').click(),title=()=>p.locator('.pm-title').textContent();
 await p.waitForSelector('.pm-next');assert.equal(await p.locator('.pm-strip span').count(),3);
 await click('next');await click(0);assert.match(await title(),/1500/);
 await p.mouse.move(width/2,height/2);await p.mouse.down();await p.waitForTimeout(3200);await p.mouse.up();assert.match(await title(),/1500/);
 await p.mouse.click(width/2-100,height/2);assert.match(await title(),/Lig/);
 await p.mouse.click(width/2+100,height/2);await click('r0');await click('follow');assert.match(await title(),/1500/);
 await p.waitForTimeout(3350);assert.match(await title(),/zaferi/);await click('close');await click('add');
 await p.locator('input[type=search]').fill('sampiyon');assert.equal(await p.locator('.pm-list button').count(),1);
 await click('go');await click('preview');await p.locator('input[type=checkbox]').check();await click('publish');
 assert.match(await title(),/Şampiyon/);await click('remove');await click('yes');await p.waitForSelector('dialog',{state:'hidden'});
 assert.deepEqual(errors,[]);console.log(width,'passed');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
