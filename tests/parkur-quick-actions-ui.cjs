const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const dir=fs.existsSync('ingilizce/parkur-live-papi.js')?'ingilizce':'.';
const js=fs.readFileSync(path.join(dir,'parkur-live-papi.js'),'utf8'),css=fs.readFileSync(path.join(dir,'parkur-v4.css'),'utf8'),campaign=fs.readFileSync(path.join(dir,'zirve-kampanya.js'),'utf8');
const badge=campaign.slice(campaign.indexOf('let parkurBusy = false;'),campaign.indexOf('function bannerHtml(s)'));
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.DIJI_CHROMIUM?{executablePath:process.env.DIJI_CHROMIUM,args:['--no-sandbox']}:{})});
 try{
 for(const width of [320,375,430,768]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.setContent('<html data-dm-theme="day"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="tab-dunya" class="active"><div class="rt-medal-route"><div class="rt-medal-header"><div class="rt-medal-unit">Okul Yolum</div><details class="rt-agenda"><summary><svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14"/></svg>Ajandam</summary><div class="rt-agenda-actions"><button>Plan</button></div></details></div><div class="rt-medal-scroll"><div class="rt-medal-world">Family Life &amp; Home</div></div></div></div></body></html>');
  await page.addStyleTag({content:'body{margin:0}.rt-medal-route{display:flex;flex-direction:column;align-items:center;height:700px}.rt-medal-header,.rt-medal-scroll{width:min(100%,620px)}.rt-medal-header{flex:none}.rt-medal-unit{height:72px}.rt-medal-scroll{flex:1;overflow:auto}.rt-medal-world{min-height:600px}'+css});
  await page.addScriptTag({content:js});await page.locator('.rt-quick-actions .dm-papi-chat-shortcut').waitFor();
  await page.addScriptTag({content:"window.D=document;let layerRole='';window.dmPapiChat={open:()=>window.papiClicked=true};window.phase='live';const studentToken=()=> 'test-classroom-token';const status=async()=>({role:'student',guest:false,campaign:{phase:window.phase}});const isOn=()=>true;const openStudentHub=()=>window.contestClicked=true;"+badge+";window.mountParkurBadge=mountParkurBadge;"});
  const shortcutPositions=()=>page.locator('.rt-quick-actions').evaluate(row=>
   ['.rt-agenda','.dm-papi-chat-shortcut'].map(selector=>row.querySelector(selector).getBoundingClientRect().x));
  const initialPositions=await shortcutPositions();
  await page.evaluate(()=>window.mountParkurBadge());
  assert.deepEqual(await shortcutPositions(),initialPositions,'campaign insertion keeps the existing shortcuts in place');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const appearance=await page.locator('.rt-quick-actions').evaluate(row=>{const header=row.parentElement,avatar=row.querySelector('.dm-papi-chat-avatar'),img=avatar.querySelector('img'),spark=row.querySelector('.rt-quick-spark'),s=getComputedStyle(spark),a=getComputedStyle(avatar),r=img.getBoundingClientRect();return {backgrounds:[header,row,...row.children].map(x=>getComputedStyle(x).backgroundColor),borders:[header,row].map(x=>getComputedStyle(x).borderTopWidth),shadows:[header,row].map(x=>getComputedStyle(x).boxShadow),overflow:a.overflow,bg:a.backgroundColor,artWidth:r.width*400/1024,artHeight:r.height*306/1024,animation:s.animationName,star:getComputedStyle(spark,'::before').content};});
  assert(appearance.backgrounds.every(x=>x==='rgba(0, 0, 0, 0)'),JSON.stringify(appearance));assert(appearance.borders.every(x=>x==='0px'));assert(appearance.shadows.every(x=>x==='none'));assert.equal(appearance.overflow,'visible');assert.equal(appearance.bg,'rgba(0, 0, 0, 0)');assert(appearance.artWidth>=48&&appearance.artHeight>=37);assert.equal(appearance.animation,'rtQuickTwinkle');assert(appearance.star.includes('✦'));
  const seamless=await page.locator('.rt-quick-actions').evaluate(row=>{const all=[row.parentElement,row,...row.children,row.querySelector('.rt-agenda summary')];return all.map(x=>{const st=getComputedStyle(x);return {bg:st.backgroundColor,border:st.borderBottomWidth,shadow:st.boxShadow,radius:st.borderBottomLeftRadius};});});
  assert(seamless.every(x=>x.bg==='rgba(0, 0, 0, 0)'&&x.border==='0px'&&x.shadow==='none'&&x.radius==='0px'),JSON.stringify(seamless));
  const boxes=await page.locator('.rt-quick-actions').evaluate(el=>[...el.children].map(x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,cl:x.className}}));
  assert.equal(boxes.length,3);assert(boxes.every(b=>Math.abs(b.y-boxes[0].y)<2&&Math.abs(b.w-boxes[0].w)<2&&b.w>90&&b.h>=44),JSON.stringify({width,boxes}));assert(boxes[0].x<boxes[1].x&&boxes[1].x<boxes[2].x);
  assert.equal(await page.locator('.rt-medal-route > .dm-papi-chat-shortcut,.rt-medal-route > .zk-parkur').count(),0);
  await page.locator('.rt-agenda summary').click();assert(await page.locator('.rt-agenda-actions').isVisible());await page.locator('.rt-agenda summary').click();
  await page.locator('.zk-parkur').click();await page.locator('.dm-papi-chat-shortcut').click();assert(await page.evaluate(()=>window.contestClicked&&window.papiClicked));
  await page.evaluate(()=>{window.phase='ended';document.querySelector('.zk-parkur').zkCheckedAt=0;return window.mountParkurBadge();});assert.equal(await page.locator('.zk-parkur').count(),0);assert.deepEqual(await shortcutPositions(),initialPositions);
  const pair=await page.locator('.rt-quick-actions').evaluate(el=>[...el.children].map(x=>x.getBoundingClientRect().width));assert.equal(pair.length,2);assert(Math.abs(pair[0]-pair[1])<2);
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.rt-quick-spark').first().evaluate(x=>getComputedStyle(x).animationName),'none');
  await page.close();console.log('Quick actions OK:',width);
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
