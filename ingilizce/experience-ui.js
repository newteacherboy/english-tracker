(function(){
 'use strict';
 const $=id=>document.getElementById(id),visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
 const safeStore=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
 const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
 const who=()=>{try{return typeof aktifOgrenciAdi!=='undefined'?aktifOgrenciAdi:read('ing_aktifOgrenci')||'';}catch{return '';}};
 const logged=()=>visible($('panel-alani'))&&!!who();
 const wrap=(name,fn)=>{const old=window[name];if(typeof old!=='function')return;window[name]=function(...args){return fn.call(this,old,args);};};
 /* One presentation-only check per successful answer; no score/reward changes. */
 let lastTick=0,tickTimer;
 function correct(){
  if(Date.now()-lastTick<260||document.hidden)return;lastTick=Date.now();
  let e=$('dmCorrectTick');if(!e){e=document.createElement('div');e.id='dmCorrectTick';e.className='dm-correct-tick';e.setAttribute('role','status');e.setAttribute('aria-label','Doğru cevap');e.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="35"/><path d="M23 40l12 12 23-25"/></svg>';document.body.append(e);}
  e.classList.remove('show');void e.offsetWidth;e.classList.add('show');clearTimeout(tickTimer);tickTimer=setTimeout(()=>e.remove(),780);
 }
 window.dmCorrectAnswer=correct;
 wrap('genelSesEfektiCal',function(old,a){if(a[0]==='dogru')correct();return old.apply(this,a);});
 wrap('hafizaSesCal',function(old,a){if(a[0]===true)correct();return old.apply(this,a);});
 if(window.OC){const old=OC.dogru;OC.dogru=function(...a){const before=OC.puan();const r=old.apply(this,a);if(OC.puan()>before)correct();return r;};}
 wrap('dyCevapVer',function(old,a){const before=typeof dyDogruSayisi!=='undefined'?dyDogruSayisi:0;const r=old.apply(this,a);if(typeof dyDogruSayisi!=='undefined'&&dyDogruSayisi>before)correct();return r;});
 wrap('dcQuizCevapVer',function(old,a){const before=typeof dcQuizDogruSayisi!=='undefined'?dcQuizDogruSayisi:0;const r=old.apply(this,a);if(typeof dcQuizDogruSayisi!=='undefined'&&dcQuizDogruSayisi>before)correct();return r;});
 /* Arka plan müziği devre dışı: oyunlarda yalnız geri bildirim ve efekt sesleri çalar. */
 const stop=()=>{};
 const start=()=>{};
 for(const prefix of ['kelime','ky','jp','bosluk','hafiza','yagmur','asmaca','kelimebul','es','tren']){const fn=prefix+'MuzikBaslat';if(typeof window[fn]==='function')window[fn]=()=>{};window[prefix+'MuzikDurdur']?.();}
 const musicButton={hidden:true};
 function musicPaint(){}
 /* The existing island buttons keep their original click handlers and data. */
 function study(){
  const map=$('maHarita');if(map){
   if(!map.querySelector('.dm-study-hero')){const h=document.createElement('header');h.className='dm-study-hero';h.innerHTML='<div><h2>Ders Çalış</h2><p>Her küçük adım,<br>yeni bir keşif.</p></div><img src="holiday-splashes/papi-panel.svg" alt="Öğrenme arkadaşın Papi"><span class="dm-study-mode">Öğrenme Haritası</span>';map.prepend(h);const old=map.querySelector('.ma-tabela');if(old)old.hidden=true;}
   map.querySelectorAll('.ma-ada').forEach((b,i)=>{if(b.querySelector('.dm-island-art'))return;const art=document.createElement('span');art.className='dm-island-art';art.setAttribute('aria-hidden','true');art.style.backgroundPosition=(i%2)*100+'% '+Math.floor(i/2)*100+'%';b.querySelector('svg')?.replaceWith(art);b.style.setProperty('--island-color',['#e4f9ef','#f0e5ff','#fff0df','#e5f4ff'][i]);});
   if(!map.querySelector('.dm-study-resume')){const b=document.createElement('button');b.type='button';b.className='dm-study-resume';b.textContent='🗺️ Kaldığın yerden devam et →';b.onclick=()=>{const candidates=[...map.querySelectorAll('.ma-ada')],target=candidates.find(x=>!x.getAttribute('aria-label')?.includes('yüzde 100'))||candidates[0];target?.click();};map.querySelector('.ma-alt')?.before(b);}
  }
  document.querySelectorAll('#tab-meduakis .akis-ust').forEach(row=>{const n=row.querySelector(':scope > span:not(.av) > b');if(!n)return;const badge=row.querySelector('[data-online-person]');if(badge&&!n.contains(badge))n.append(badge);n.parentElement.classList.add('dm-feed-name');});
 }
 /* Automatic recommendation popups retired; study and music remain user-controlled. */
 setInterval(()=>{if(!logged())return;study();},1000);
 window.dmStudyDecorate=study;
 study();musicPaint();
})();
