/* Optional games initialize once, when their tab or public opener is used. */
(()=>{'use strict';
  const introFile='premium-intro.js?v=20261114-daily-one-card';
  const arcade='solo-arcade.js?v=20261126-premium-retirement';
  const cards='papi-cards.js?v=20261206-countdown';
  const wheel='word-wheel.js?v=20261207-classroom-perf';
  const garden='harf-bahcesi.js?v=20261126-teacher-only';
  const rally='kelime-rallisi.js?v=20261125-team-1';
  const mola=['mola-chapters.js?v=20261106-mola-15','mola-core.js?v=20261021-chapters-1','mola-vakti.js?v=20261126-teacher-only'];
  const loaded=new Set(),loading=new Map(),pending=new Map(),readyDone=new Set();
  const classroom=()=>!!(window.dmTeacherPortalMode||typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher'||typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci);
  const mode=()=>window.dmTeacherPortalMode?'teacher':classroom()?'classroom':'student';
  function script(src){window.dmLateCss?.();if(loaded.has(src))return Promise.resolve();if(loading.has(src))return loading.get(src);const task=new Promise((resolve,reject)=>{
    const el=document.createElement('script');el.src=src;el.async=false;
    el.onload=()=>{loaded.add(src);resolve();};
    el.onerror=()=>{el.remove();reject(Error('Oyun dosyası yüklenemedi. Bağlantını kontrol edip tekrar dene.'));};
    document.head.append(el);
  }).finally(()=>loading.delete(src));loading.set(src,task);return task;}
  function prepareMola(){
    if(!document.querySelector('link[data-teacher-mola]')){
      const css=document.createElement('link');css.rel='stylesheet';css.href='mola-vakti.css?v=20261112-a';css.dataset.teacherMola='1';document.head.append(css);
    }
    return Promise.all(mola.map(script));
  }
  function ready(){
    const current=mode();
    if(current==='teacher')return Promise.resolve();
    return loadCatalog(current,[arcade,cards,wheel,...(current==='classroom'?[garden,rally]:[])]);
  }
  function loadCatalog(key,files,extra){
    if(pending.has(key))return pending.get(key);
    const task=Promise.all([...files.map(script),...(extra?[extra()]:[])]).then(()=>{
      readyDone.add(key);
      window.dmGamesUI?.refresh();window.dmProgression?.paint();
      document.dispatchEvent(new Event('dm:state'));
    }).catch(error=>{pending.delete(key);throw error;});
    pending.set(key,task);
    return task;
  }
  function loadCategory(category){
    if(!window.dmTeacherPortalMode||category!=='all')return;
    return loadCatalog('teacher-catalog',[arcade,garden,rally],prepareMola);
  }
  function opener(read,file){const proxy=async function(...args){
    const owner=typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi;
    try{
      await (window.dmTeacherPortalMode?script(file):ready());
      if(owner!==(typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi))return;
      const fn=read();if(fn===proxy||typeof fn!=='function')throw Error('Oyun açılamadı. Tekrar dene.');return fn(...args);
    }catch(e){window.yoToast?.(e.message);}
  };return proxy;}
  window.premiumKelimeEslestirmeAc=()=>window.yoToast?.('Bu oyun yayından kaldırıldı.');
  let flightLoading;
  const flightProxy=async options=>{
    if(!classroom())return window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
    const owner=typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi;
    try{
      await (flightLoading??=Promise.all([script(introFile),script('premium-cloud-flight.js?v=20261125-team-1')]).catch(error=>{flightLoading=null;throw error;}));
      if(owner!==(typeof aktifOgrenciAdi==='undefined'?'':aktifOgrenciAdi))return;
      if(window.premiumBulutUcusuAc!==flightProxy)await window.premiumBulutUcusuAc(options);
    }catch(error){window.yoToast?.(error.message);}
  };
  window.premiumBulutUcusuAc=flightProxy;
  window.premiumKelimeBloklariAc=()=>window.yoToast?.('Bu oyun yayından kaldırıldı.');
  window.papizzleAc=()=>window.yoToast?.('Bu oyun yayından kaldırıldı.');
  const lanternProxy=opener(()=>window.papiFeneriAc,arcade);
  window.papiFeneriAc=(...args)=>classroom()?lanternProxy(...args):window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
  const monsterProxy=opener(()=>window.canavarAvcisiAc,arcade);
  window.canavarAvcisiAc=(...args)=>window.dmTeacherPortalMode||typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher'||typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci?monsterProxy(...args):window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
  window.dengesizKuleAc=()=>window.yoToast?.('Bu oyun yayından kaldırıldı.');
  const gardenProxy=opener(()=>window.harfBahcesiAc,garden);
  window.harfBahcesiAc=(...args)=>(window.dmTeacherPortalMode||typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher'||typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci)?gardenProxy(...args):window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
  const rallyProxy=opener(()=>window.ralliOyunAc,rally);
  window.ralliOyunAc=(...args)=>classroom()?rallyProxy(...args):window.yoToast?.('Bu oyun artık öğrenci hesabında sunulmuyor.');
  window.dmPapiCards={open:opener(()=>window.dmPapiCards.open,cards),close(){}};
  window.dmWordWheel={
    open:opener(()=>window.dmWordWheel.open,wheel),
    openFromCard:opener(()=>window.dmWordWheel.openFromCard,wheel),
    close(){}
  };
  const tab=document.getElementById('tab-aktiviteler');
  const check=()=>{if(mode()!=='teacher'&&!readyDone.has(mode())&&tab?.classList.contains('active'))ready().catch(e=>window.yoToast?.(e.message));};
  if(tab)new MutationObserver(check).observe(tab,{attributes:true,attributeFilter:['class']});
  window.dmLazyGames={ready,loadCategory,prepareMola};check();
})();
