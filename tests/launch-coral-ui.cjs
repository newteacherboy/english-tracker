const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.RALLY_CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const css=fs.readFileSync('ingilizce/activity-ui.css','utf8');
  for(const width of [320,390,768,1440]){
   const page=await browser.newPage({viewport:{width,height:800}});
   await page.setContent('<html data-dm-theme="day"><style>*{box-sizing:border-box;margin:0;padding:0}body{padding:12px;background:white}'+css+'</style><body><section id="tab-aktiviteler"><div class="gg-page gg-redesign gg-list-view au-games gg-unified gg-selected-cards"><div class="gg-overview"><button class="papi-farm-launch"><span class="farm-launch-copy"><span class="farm-launch-tag">YENİ OYUN</span><strong>Papi Farm</strong><span class="farm-launch-caption">Çiftliğini kur ve keşfet</span><b class="farm-launch-time">Oyna</b><small>Papi ile kendi çiftliğini kur ve büyüt</small></span></button><button class="papi-farm-launch papi-sapan-launch" disabled><span class="farm-launch-copy"><span class="farm-launch-tag">YAKINDA</span><strong>Papi Sapan Fırtınası</strong><span class="farm-launch-caption">Açılışa kalan süre</span><b class="farm-launch-time">01:23:45</b></span></button></div></div></section></body></html>');
   const inspect=()=>page.evaluate(()=>[...document.querySelectorAll('.farm-launch-time')].map(el=>{const c=getComputedStyle(el),a=getComputedStyle(el,'::after'),b=el.getBoundingClientRect(),p=el.closest('button').getBoundingClientRect();return {background:c.backgroundImage,animation:a.animationName,inside:b.left>=p.left&&b.right<=p.right&&b.top>=p.top&&b.bottom<=p.bottom,height:b.height}}));
   let [play,countdown]=await inspect();
   assert.match(play.background,/linear-gradient/);assert.equal(play.animation,'farm-launch-coral-shine');assert(play.inside&&play.height>=42);
   assert.equal(countdown.background,'none');assert.equal(countdown.animation,'none');
   await page.evaluate(()=>{const card=document.querySelector('.papi-sapan-launch');card.querySelector('.farm-launch-time').textContent='Oyna';card.disabled=false;});
   [,play]=await inspect();assert.match(play.background,/linear-gradient/);assert.equal(play.animation,'farm-launch-coral-shine');assert(play.inside);
   await page.emulateMedia({reducedMotion:'reduce'});assert.equal((await inspect())[0].animation,'none');
   await page.close();console.log('PASS launch CTA, countdown and reduced-motion at',width);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
