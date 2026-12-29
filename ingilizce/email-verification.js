/* Consume the email ticket once, then open the verified student's normal session. */
(()=>{'use strict';
 const ticket=new URLSearchParams(location.hash.slice(1)).get('token')||'';
 history.replaceState(null,'',location.pathname);
 const button=document.getElementById('verify'),status=document.getElementById('status'),login=document.getElementById('login');
 const byId=id=>document.getElementById(id);
 const ua=navigator.userAgent||'';
 const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/i.test(ua);
 function inApp(){
   try {
     if(window.Capacitor?.isNativePlatform?.() || ['android','ios'].includes(window.Capacitor?.getPlatform?.()))return true;
   } catch {}
   return !!(window.androidBridge?.postMessage||window.webkit?.messageHandlers?.bridge?.postMessage||
     window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone);
 }
 function mobileSuccess(){
   const store=byId('store'),open=byId('openApp'),count=byId('count'),stop=byId('stop');
   const name=ios?'App Store':'Google Play';
   const dest=ios?'https://apps.apple.com/tr/app/diji-medu-i-ngilizce-%C3%B6%C4%9Fren/id6828143078':'https://play.google.com/store/apps/details?id=com.dijimedu.ingilizce';
   const home='https://app.dijimedu.com/ingilizce/';
   document.querySelector('h1').textContent='E-posta adresin doğrulandı!';
   document.querySelector('.card').classList.add('done');
   status.textContent='DijiMedu’ya hoş geldin! Uygulamayı aç veya ücretsiz indir. İlk girişte hesap bilgilerini kullanabilirsin.';
   byId('mobile').hidden=false;
   store.href=dest;store.textContent=name+' · Ücretsiz indir';
   open.href=ios?home:'intent://app.dijimedu.com/ingilizce/#Intent;scheme=https;package=com.dijimedu.ingilizce;S.browser_fallback_url='+encodeURIComponent(dest)+';end';
   if(ios){
     const banner=document.createElement('meta');
     banner.name='apple-itunes-app'; banner.content='app-id=6828143078, app-argument='+home;
     document.head.append(banner);
   }
   let timer,seconds=3;
   function cancel(){
     clearInterval(timer);stop.hidden=true;count.textContent='Uygulama açılmadıysa '+name+' üzerinden devam edebilirsin.';
   }
   function tick(){
     if(document.hidden||inApp()){cancel();return;}
     if(seconds===0){cancel();location.replace(dest);return;}
     count.textContent=seconds--+' saniye içinde '+name+' açılacak.';
   }
   stop.onclick=open.onclick=store.onclick=cancel;
   window.addEventListener('pagehide',cancel,{once:true});
   document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
   timer=setInterval(tick,1000);tick();
 }
 let busy=false;
 async function verify(){
  if(busy)return;busy=true;button.disabled=true;status.textContent='E-posta adresin doğrulanıyor…';
  try{
   const response=await fetch('https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/diji-api',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({islem:'emailDogrula',token:ticket})});
   const result=await response.json();
   if(!response.ok||!result.ok||!result.token||!result.ogrenci||result.emailVerified===false){status.textContent=result.mesaj||'Doğrulama tamamlanamadı. Yeni bağlantı iste.';button.hidden=true;login.hidden=false;return;}
   button.hidden=true;login.hidden=true;
   if((ios||android)&&!inApp()&&byId('mobile')){mobileSuccess();return;}
   try{
   localStorage.setItem('ing_token',result.token);
   localStorage.setItem('ing_aktifOgrenci',result.ogrenci);
   localStorage.setItem('ing_oturumAcik','true');
   sessionStorage.removeItem('ing_ogr_token');
   localStorage.setItem('dm_email_verified',JSON.stringify({student:result.ogrenci,at:Date.now()}));
   }catch{status.textContent='E-posta adresin doğrulandı. Devam etmek için giriş yap.';login.hidden=false;return;}
   status.textContent='E-posta adresin doğrulandı. Uygulama açılıyor…';button.hidden=true;
   location.replace('./');
  }catch{status.textContent='Bağlantı kurulamadı. Yeniden dene.';button.hidden=false;button.disabled=false;button.textContent='Yeniden dene';login.hidden=false;}
  finally{busy=false;}
 }
 button.onclick=verify;
 window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#token='))location.reload()});
 if(!ticket){status.textContent='Doğrulama bağlantısı eksik. E-postandaki bağlantıyı yeniden aç.';button.hidden=true;login.hidden=false;}
 else verify();
})();
