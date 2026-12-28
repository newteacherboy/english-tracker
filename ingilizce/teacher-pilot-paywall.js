/* Teacher-exclusive checkout; every payment requires server pilot status and the native store. */
(()=>{'use strict';
 const features=[
  ['📋','Akıllı Sınav Üretici','MEB kazanım ve senaryolarına uygun sınavlar hazırla.','#6941c6'],
  ['📚','Otomatik PDF ve materyaller','Çalışma kâğıdı ve föylerini planla, PDF oluştur.','#1261b5'],
  ['🏅','Materyal Kimliğim','Okul ve öğretmen adınla kişiselleştirilmiş PDF ve öğrenci belgeleri.','#b76900'],
  ['🗓️','Akıllı Otomatik Ödev','Yıllık plan ve sınıf ihtiyacına göre ödev planla.','#087d78'],
  ['📅','Yıllık Planlar & Haftalık Kazanım','2–12. sınıf MEB, Maarif, Seçmeli, DYK ve BEP planları, defter özeti ve ders günü bildirimleri.','#5a32c2'],
  ['⭐','Kişisel Premium Pro','Kişisel panelde Premium Pro özellikleri.','#d13f59'],
  ['🎁','Öğrencime Premium Pro Hediye','Ayda bir öğrenciye 5 günlük hediye.','#bc367d']
 ];
 const endpoint='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/billing';
 const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
 const btn=(label,fn)=>{const e=el('button',label,'dm-tp-buy');e.type='button';e.onclick=fn;return e;};
 const style=`
 .dm-tp-paywall{color:#172641;background:#fff;min-height:0;height:100%;overflow:auto;padding:18px;box-sizing:border-box;font:inherit}
 .dm-tp-paywall *{box-sizing:border-box}.dm-tp-paywall h1{font-size:clamp(25px,4vw,38px);margin:8px 0}.dm-tp-paywall p{line-height:1.45}
 .dm-tp-hero{background:linear-gradient(145deg,#fff2f1,#fff8ef);border-radius:23px;padding:23px;margin:12px 0;color:#192c48}.dm-tp-hero small{color:#a33b46;font-weight:800}
 .dm-tp-plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:10px;margin:14px 0}
 .dm-tp-plans button{background:white;border:2px solid #e5dce1;padding:16px;border-radius:17px;text-align:left;color:#253751;font:inherit}
 .dm-tp-plans button[aria-pressed=true]{border-color:#e24b59;background:#fff4f4}.dm-tp-plans strong{display:block;font-size:23px;margin:6px 0}
 .dm-tp-buy{border:0;border-radius:14px;padding:13px 16px;background:#d84452;color:white;font-weight:750;cursor:pointer;font:inherit;margin:3px 0}.dm-tp-buy:disabled{opacity:.45;cursor:not-allowed}
 .dm-tp-paywall .dm-tp-status{padding:12px;background:#f2f5f7;border-radius:12px;color:#304764;overflow-wrap:anywhere}
 .dm-tp-features{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:11px;margin:16px 0}
 .dm-tp-feature{border:1px solid #e6e9f1;border-radius:16px;padding:15px;border-left:5px solid var(--tp-accent);background:#fff}
 .dm-tp-feature strong{display:block;margin:7px 0}.dm-tp-feature small{line-height:1.4;color:#40536b}
 `;
 function render(root,{credential,isOwner,onBack}){
  let closed=false,busy=false,period='yillik',status=null,plans=[],message='Mağaza bilgileri yükleniyor…';
  const active=()=>!closed&&isOwner();
  const platform=window.Capacitor?.getPlatform?.()||(window.dmIosUygulama?'ios':window.dmAndroidShell?'android':'web');
  const native=platform==='ios'||platform==='android';
  const plugin=()=>{try{return native&&(window.Capacitor?.Plugins?.DmBilling||window.Capacitor?.registerPlugin?.('DmBilling'));}catch{return null}};
  const product=platform==='ios'?'teacher_studio_premium_pro':'teacher_premium_pro';
  const req=async(action,extra={})=>{
   if(!active())throw Error('Öğretmen oturumu kapandı.');
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-diji-token':credential},body:JSON.stringify({action,platform,...extra})});
   const data=await response.json();
   if(!active())throw Error('Öğretmen oturumu kapandı.');
   if(!response.ok||data.ok!==true)throw Error(data.mesaj||'Abonelik servisi yanıt vermedi.');
   if(data.role!=='teacher'||data.pilot!==true)throw Error('Bu ekran yalnız pilot öğretmen hesabına açıktır.');
   return data;
  };
  const offerFor=p=>plans.find(o=>o.basePlanId===p&&!o.offerId)||plans.find(o=>o.basePlanId===p);
  const priceFor=p=>offerFor(p)?.phases?.filter(x=>Number(x.micros)>0).at(-1)?.price||'';
  const webPriceFor=p=>{
   const catalog=status?.teacherWebPrices,amount=catalog?.prices?.[p];
   return catalog?.source==='google_play'&&catalog.region==='TR'&&catalog.currency==='TRY'&&typeof amount==='number'&&Number.isFinite(amount)&&amount>0?amount.toLocaleString('tr-TR',{maximumFractionDigits:2})+' TL':'Güncel fiyat mağazada';
  };
  const storeReady=()=>Boolean(status?.pilot&&status?.canBuy&&status?.accountRef&&plugin()&&(platform!=='android'||status.teacherGoogleReady===true));
  const available=p=>storeReady()&&Boolean(priceFor(p));
  const update=async()=>{
    status=await req('status',native?{}:{includeTeacherWebPrices:true});plans=[];
    if(!native){message='Türkiye Google Play liste fiyatı; App Store veya mağaza teklifleri farklı olabilir. Satın alma mobil uygulamadan yapılır.';return;}
    if(!plugin()){message='Bu uygulama sürümünde mağaza bağlantısı bulunamadı.';return;}
    if(platform==='android'&&!status.teacherGoogleReady){message='Google Play ödeme doğrulama servisine erişilemedi; satın alma güvenlik nedeniyle kapalı.';return;}
    const result=await plugin().getProducts({ids:[product]});
    plans=(result.products||[]).find(p=>p.id===product)?.offers||[];
    message=plans.length?'Pilot erişimin açık. Satın alma seçersen mağaza gerçek ücreti gösterecektir. Test hesabında test ödeme yöntemini kullan.':'Mağaza bu öğretmen ürününü henüz satışa sunmuyor.';
  };
  async function reload(){if(busy||!active())return;busy=true;paint();try{await update()}catch(e){message=e.message;status=null;plans=[]}finally{busy=false;paint()}}
  async function verify(purchase){
   if(!purchase?.purchaseToken||purchase.state!=='purchased')throw Error('Tamamlanmış satın alma bulunamadı.');
   if(!(purchase.products||[]).includes(product))throw Error('Öğretmen ürünü eşleşmedi.');
   const result=await req(platform==='ios'?'verifyApple':'verify',platform==='ios'?{productId:'teacher_premium_pro',signedTransaction:purchase.purchaseToken}:{productId:'teacher_premium_pro',purchaseToken:purchase.purchaseToken});
   if(result.pilotTest)return result.state==='verified'?'Test ödemesi doğrulandı. Gerçek abonelik kaydı oluşturulmadı.':'Test ödemesi henüz tamamlanmadı.';
   status=await req('status');
   return status.purchasePlan==='premium_pro'?'Abonelik doğrulandı ve hesaba bağlandı.':'Ödeme henüz doğrulanmadı; tekrar satın alma yapma.';
  }
  async function buy(){
   if(busy||!active()||!available(period)||status.purchasePlan==='premium_pro')return;
   busy=true;message='Mağaza açılıyor…';paint();
   try{
    const selected=period,shown=priceFor(selected);await update();
    if(!available(selected)||priceFor(selected)!==shown)throw Error('Mağaza fiyatı değişti. Güncel fiyatı kontrol edip tekrar seç.');
    if(!active())return;
    const purchase=await plugin().purchase({productId:product,basePlanId:selected,accountRef:status.accountRef});
    if(purchase.canceled){message='Satın alma iptal edildi.';return;}
    const item=(purchase.purchases||[]).find(p=>(p.products||[]).includes(product));
    if(item?.state==='pending'){message='Ödeme onay bekliyor; tekrar satın alma yapma.';return;}
    if(purchase.alreadyOwned){message='Abonelik mevcut. Satın alımları geri yükle düğmesini kullan.';return;}
    message=await verify(item);
   }catch(e){message=e.message||'İşlem tamamlanamadı.'}finally{busy=false;paint()}
  }
  async function restore(){if(busy||!active()||!native||!plugin()||!status?.pilot)return;busy=true;paint();try{
   const r=await plugin().restore();const items=(r.purchases||[]).filter(x=>x.state==='purchased'&&(x.products||[]).includes(product));if(!items.length){message='Bu mağaza hesabında öğretmen aboneliği bulunamadı.';return;}
   for(const item of items)message=await verify(item);
  }catch(e){message=e.message}finally{busy=false;paint()}}
  function paint(){
   if(!active())return;const view=el('section',null,'dm-tp-paywall'),css=el('style',style),back=btn('‹ İçerik Oluştur',()=>{closed=true;onBack()});
   const hero=el('section',null,'dm-tp-hero');hero.append(el('small','ÖĞRETMEN PİLOTU'),el('h1','Öğretmen Premium Pro'),el('p','Mevcut ücretsiz öğretmen araçların ücretsiz kalır. Yeni özellikleri öğretmen panelinde keşfet.'));
   const plansEl=el('div',null,'dm-tp-plans');
   for(const p of ['aylik','yillik']){const choice=el('button');choice.type='button';choice.setAttribute('aria-pressed',String(period===p));choice.disabled=busy;choice.onclick=()=>{period=p;paint()};choice.append(el('span',p==='aylik'?'Aylık':'Yıllık'),el('strong',priceFor(p)||(!native?webPriceFor(p):'Mağaza bekleniyor')),el('small',p==='aylik'?'Her ay yenilenir':'Her yıl yenilenir'));plansEl.append(choice)}
   const cta=btn(status?.purchasePlan==='premium_pro'?'Mağaza aboneliğin etkin':busy?'İşleniyor…':'Mağazada satın al',buy);cta.disabled=busy||!available(period)||status?.purchasePlan==='premium_pro';
   const rs=btn('Satın alımları geri yükle',restore);rs.disabled=busy||!native||!plugin()||!status?.pilot;
   const refresh=btn('Mağaza durumunu yenile',reload);refresh.disabled=busy;
   const msg=el('p',message,'dm-tp-status');msg.setAttribute('role','status');
   const grid=el('div',null,'dm-tp-features');for(const [icon,title,desc,accent] of features){const card=el('article',null,'dm-tp-feature');card.style.setProperty('--tp-accent',accent);card.append(el('span',icon),el('strong',title),el('small',desc));grid.append(card)}
   view.append(css,back,hero,plansEl,cta,rs,refresh,msg,grid);root.replaceChildren(view);
  }
  paint();void reload();return()=>{closed=true};
 }
 const noticeKey='dm_teacher_pilot_notice_v1',interval=48*60*60*1000;
 function noticeState(){try{return JSON.parse(localStorage.getItem(noticeKey)||'null')||{at:0,next:0};}catch{return {at:0,next:0}}}
 function due(){return Date.now()-Number(noticeState().at||0)>=interval;}
 function announce({isOwner,onExplore}){
   if(!isOwner()||!due()||document.querySelector('dialog[open]'))return false;
   const state=noticeState(),idx=Math.abs(Math.trunc(Number(state.next)||0))%features.length,[icon,title,desc,accent]=features[idx];
   const dialog=el('dialog');dialog.id='dmTeacherPilotNotice';dialog.setAttribute('aria-label','Öğretmen Premium Pro özellik tanıtımı');
   dialog.style.cssText='box-sizing:border-box;position:fixed;inset:0;margin:0;width:100vw;max-width:none;height:100dvh;max-height:none;border:0;padding:0;color:white;background:'+accent+';overflow:auto;';
   const wrap=el('section');wrap.style.cssText='box-sizing:border-box;min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px;padding:max(28px,env(safe-area-inset-top)) 24px max(28px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at top,#ffffff38,transparent 65%)';
   const tag=el('small','DİJİMEDU ÖĞRETMEN PREMIUM PRO');tag.style.cssText='font-weight:800;letter-spacing:.07em';
   const art=el('div',icon);art.setAttribute('aria-hidden','true');art.style.cssText='font-size:clamp(100px,30vw,200px);line-height:1.1;padding:24px;filter:drop-shadow(0 18px 15px #0003)';
   const h=el('h1',title);h.style.cssText='font-size:clamp(30px,6vw,54px);line-height:1.08;margin:0;max-width:720px';
   const p=el('p',desc);p.style.cssText='font-size:clamp(17px,3vw,23px);line-height:1.5;max-width:600px;margin:0 0 18px';
   const explore=btn('Öğretmen panelinde keşfet',()=>{dialog.close();if(isOwner())onExplore()});explore.style.cssText='border:0;border-radius:20px;background:white;color:'+accent+';padding:16px 22px;font:inherit;font-weight:800;max-width:100%;width:340px';
   const close=btn('Şimdi değil',()=>dialog.close());close.style.cssText='border:1px solid #ffffff88;border-radius:18px;background:transparent;color:white;padding:12px 25px;font:inherit;max-width:100%';
   const dots=el('div');dots.style.cssText='display:flex;gap:7px';for(let i=0;i<features.length;i++){const dot=el('i');dot.style.cssText='width:9px;height:9px;border-radius:50%;background:white;opacity:'+(i===idx?'1':'.4');dots.append(dot)}
   wrap.append(tag,art,h,p,explore,close,dots);dialog.append(wrap);document.body.append(dialog);
   const timer=setInterval(()=>{if(!isOwner())dialog.close()},500);dialog.addEventListener('close',()=>{clearInterval(timer);dialog.remove()},{once:true});
   try{dialog.showModal();try{localStorage.setItem(noticeKey,JSON.stringify({at:Date.now(),next:(idx+1)%features.length}))}catch{}return true}catch{clearInterval(timer);dialog.remove();return false}
 }
 window.DMTeacherPilotPaywall={render,announce,due};
})();