const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const [width,height] of [[390,844],[1280,800],[320,568]]){
 const p=await browser.newPage({viewport:{width,height}});p.setDefaultTimeout(3000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://test.local/**',r=>{
 const file=new URL(r.request().url()).pathname;
 if(file==='/')return r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset="UTF-8"><link rel="stylesheet" href="parkur-v4.css"><link rel="stylesheet" href="bottom-nav-v2.css"><link rel="stylesheet" href="worlds/map.css"><link rel="stylesheet" href="papi-moments/style.css"><style>#tab-dunya .rt-quick-actions>:is(.rt-agenda,.daily14){--rt-tile-size:clamp(56px,16vw,73px)}</style><div id="tab-dunya" class="active"><div id="dmParkurScroll" style="display:flex;flex-direction:column;height:75vh"><section class="rt-medal-route" style="display:flex;flex-direction:column;flex:1;align-items:center"><header class="rt-medal-header" style="width:100%"><div class="rt-medal-unit">Parkur</div><div class="rt-quick-actions" style="--rt-tile-size:54px"><details class="rt-agenda"><summary><span class="rt-quick-icon">📅</span><span class="rt-quick-label">Ajandam</span></summary></details><div class="daily14"></div></div></header><div class="dmw-view"><div class="rt-medal-scroll"></div></div></section></div></div>'});
 const path='ingilizce'+file;return fs.existsSync(path)?r.fulfill({path}):r.abort();
 });
 await p.goto('https://test.local/');
 await p.evaluate(()=>{
 localStorage.ing_token='fixture';
 const shadow=document.querySelector('.daily14').attachShadow({mode:'open'});
 shadow.innerHTML='<style>button{box-sizing:border-box;display:flex; flex-direction:column;align-items:center;gap:8px;width:100%;padding:4px 0;border:0;background:none;font:900 12px/1.15 system-ui}.face14{width:var(--rt-tile-size);height:var(--rt-tile-size)}</style><button><span class="face14">🎁</span>Ödüllerim</button>';
 
 let posts=[4,0,5].map((theme,i)=>({theme,phrase:0,title:['Lig şampiyonuyum!','1500. durağa ulaştım!','Düello zaferi!'][i],id:i,name:'Papi ABCDE'+i,time:new Date(Date.now()-i*1000).toISOString()}));
 window.supabaseClient={rpc:async(n,{p_action:a,p_arg:x})=>{
 if(a==='circle')return {data:[...['Papi ABCDE0','Papi ABCDE1','Papi ABCDE2','Papi Empty'].map((name,i)=>({name,key:String(i)}))]};
 if(n==='dm_story_views_v1')return {data:{views:1,viewers:[{name:'Papi ABCDE1',reaction:1}],counts:{1:1}}};
 if(a==='publish'){if(x.shared!==true)throw Error('private publish');posts.unshift({...x,mine:true,shared:true,name:'Hikâyem',id:100,time:new Date().toISOString()});}
 if(a==='remove')posts=posts.filter(z=>z.id!==x.id);
 return {data:{cards:[{id:1,title:'1500. durağı tamamladım!'},{id:45,title:'Şampiyonlar Ligi’nin zirvesindeyim!'}],posts,ok:true,friends:2,id:100}};
 }};
 });
 await p.addScriptTag({url:'papi-moments/app.js'});
 const click=k=>p.locator('[data-pm="'+k+'"]').click(),title=()=>p.locator('.pm-title').textContent();
 await p.waitForSelector('.pm-strip .pm-active');
 assert.equal(await p.locator('.pm-strip button').count(),3);
 assert.equal(await p.locator('.pm-strip [data-pm=add] small').textContent(),'Hikâyeler');
 assert(await p.locator('.pm-strip [data-pm=add]>span').evaluate(e=>e.offsetWidth>=48&&parseFloat(getComputedStyle(e).borderRadius)===50));
 assert(await p.evaluate(()=>{const a=document.querySelector('.rt-agenda .rt-quick-icon').getBoundingClientRect(),b=document.querySelector('.pm-strip button>span').getBoundingClientRect(),c=document.querySelector('.daily14').shadowRoot.querySelector('.face14').getBoundingClientRect();return a.top>c.bottom&&Math.abs(b.top-c.top)<=2&&Math.abs(a.width-b.width)<1&&Math.abs(b.width-c.width)<1&&Math.abs(a.right-c.right)<2&&b.left<25&&innerWidth-c.right<25}));
 const faces=await p.locator('.pm-strip button>span').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON()));
 for(const [i,r] of faces.entries()){
  assert.equal(r.width,faces[0].width);assert.equal(r.height,faces[0].height);
  assert.equal(r.left,faces[0].left);if(i)assert(r.top>faces[i-1].bottom);
 }
 await click('peer1');assert.match(await title(),/1500/);await click('close');
 await p.waitForSelector('.pm-strip .pm-seen');
 await click('peer0');assert.match(await title(),/Lig/);await click('close');
 await click('add');await p.waitForSelector('.pm-samples');assert.equal(await p.locator('.pm-samples button').count(),3);
 await click('circle');await p.waitForSelector('[data-pm=watch1]');assert.equal(await p.locator('.pm-peer-inactive').count(),1);
 await click('watch1');assert.match(await title(),/1500/);
 await p.mouse.move(width/2,height/2);await p.mouse.down();await p.waitForTimeout(8200);await p.mouse.up();assert.match(await title(),/1500/);
 await p.mouse.click(width/2-100,height/2);assert.match(await title(),/Lig/);
 await p.mouse.click(width/2+100,height/2);await click('r0');await click('follow');await p.waitForSelector('[data-pm=unfollow]');await click('cancel');assert.match(await title(),/1500/);
 await p.waitForTimeout(8350);assert.match(await title(),/zaferi/);await click('close');await p.waitForSelector('[data-pm=watch1]');await click('back');await p.waitForSelector('.pm-samples');
 assert.equal(await p.locator('#pm-dialog').evaluate(el=>el.getBoundingClientRect().width),width);await click('demo0');await click('try');
 await p.locator('input[type=search]').fill('sampiyon');assert.equal(await p.locator('.pm-list button').count(),1);
 await click('go');await click('preview');assert.equal(await p.locator('select').count(),0);assert.match(await p.locator('.pm-audience').innerText(),/Takipçilerim/);await p.locator('input[type=checkbox]').check();await click('publish');
 assert.match(await title(),/Şampiyon/);await click('close');await click('add');await p.waitForSelector('.pm-stage');assert.match(await title(),/Şampiyon/);await click('openpanel');await p.waitForSelector('.pm-samples');await click('my');await click('views');await p.waitForSelector('.pm-viewer');assert.match(await p.locator('.pm-viewer').textContent(),/Papi ABCDE1/);assert.match(await p.locator('.pm-dock strong').textContent(),/1 görüntüleme/);await click('cancel');await click('remove');await click('yes');await p.waitForSelector('dialog',{state:'hidden'});
 assert.deepEqual(errors,[]);console.log(width,'passed');await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
