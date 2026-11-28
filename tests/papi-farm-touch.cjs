const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.DIJI_CHROMIUM,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const root=path.resolve('ingilizce/papi-farm');
  const html=fs.readFileSync(root+'/index.html','utf8').replace(/<script\b[^>]*>.*?<\/script>/gs,'');
  await page.route('https://farm.test/**',r=>r.fulfill({contentType:'text/html',body:html.replace(/<link[^>]*rel="stylesheet"[^>]*>/g,'')}));
  await page.goto('https://farm.test/');
  await page.addStyleTag({path:root+'/farm.css'});
  const source=fs.readFileSync(root+'/farm-ui.js','utf8');
  const guard=source.slice(source.indexOf('function guardFarmSelection('),source.indexOf("const token="));
  await page.addScriptTag({content:guard});
  await page.evaluate(()=>{
   const plot=document.createElement('button');plot.className='plot';plot.innerHTML='<span class="plot-label">15 min</span>';document.querySelector('#hotspots').append(plot);
   const input=document.createElement('textarea');input.id='editable';document.body.append(input);
  });
  for(const sel of ['.plot-label','#task-text','.dock b','#editable']){
   const r=await page.locator(sel).first().evaluate(el=>({
    userSelect:getComputedStyle(el).userSelect,
    context:el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})),
    select:el.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true})),
    drag:el.dispatchEvent(new Event('dragstart',{bubbles:true,cancelable:true}))
   }));
   const editable=sel==='#editable';
   assert.equal(r.userSelect,editable?'text':'none',sel);
   for(const k of ['context','select','drag'])assert.equal(r[k],editable,sel+' '+k);
  }
  const result=await page.evaluate(()=>{
    const p=document.querySelector('.plot'),stage=document.querySelector('#stage');
    let clicks=0;p.addEventListener('click',()=>clicks++);
    p.click();
    return {clicks,stageTouch:getComputedStyle(stage).touchAction,plotTouch:getComputedStyle(p).touchAction,
      down:p.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true,cancelable:true})),
      move:stage.dispatchEvent(new PointerEvent('pointermove',{pointerType:'touch',bubbles:true,cancelable:true})),
      up:stage.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',bubbles:true,cancelable:true}))};
  });
  assert.deepEqual(result,{clicks:1,stageTouch:'none',plotTouch:'none',down:true,move:true,up:true});
  console.log('PASS farm long-press/selection suppression; editable fields, taps, drag and pinch pointer events preserved');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
