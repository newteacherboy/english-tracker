(()=>{
 const account=()=>typeof aktifOgrenciAdi==='string'?aktifOgrenciAdi:'';
 const state=()=>typeof yo==='undefined'?null:yo;
 const token=()=>localStorage.getItem('ing_token');
 const levels=[5,10,20,30,40,41,51,61,71,81,91,100];
 let dialog,preparingOwner='',nextPreparation=0;
 const current=()=>['k','e'].includes(state()?.karakter?.cins)?'character':'';
 const markup=()=>'';
 async function selectCharacter(gender,owner=account(),key=token()){
  if(!['k','e'].includes(gender)||!owner||!key||owner!==account()||key!==token())throw Error('Geçerli karakter seçimi gerekli.');
  const valid=()=>owner===account()&&key===token();
  await window.dmMemberSaveReady?.(owner);if(!valid())throw Error('Hesap değişti.');
  const request=()=>window.supabaseClient.rpc('dm_profile_character_select',{p_token:key,p_gender:gender});
  let result=await request();
  if(result.error&&/hesabının yüklenmesini/i.test(result.error.message||'')&&window.yoHemenKaydet){await window.yoHemenKaydet(true);if(!valid())throw Error('Hesap değişti.');result=await request()}
  if(!valid())throw Error('Hesap değişti.');
  if(result.error||result.data?.karakter?.cins!==gender)throw Error('Karakter kaydedilemedi. Tekrar dene.');
  const y=state();y.karakter=result.data.karakter;y.profilKrk='';window.dmApplyRewardState?.(result.data,owner);
  try{localStorage.setItem('ing_yo_'+owner,JSON.stringify(state()))}catch{}
  window.dmLegendChosen?.(0);window.yoAvatarUygula?.();document.dispatchEvent(new Event('dm:papi-avatar-changed'));
  return true;
 }
 function open(mode='profile'){
  const owner=account(),key=token();
  if(!state()||!owner||!key||dialog?.open||window.dmGuestMode||window.dmTeacherPortalMode||owner.toLowerCase()==='teacher'||(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci))return;
  const first=!current(),intro=first&&!state().dmPapiIlkTanitim;
  let gender=current()?state().karakter.cins:'',choice=0,busy=false,changed=false;
  const panel=dialog=document.createElement('dialog');
  panel.dataset.owner=owner;panel.className='journey-picker';panel.setAttribute('aria-labelledby','jpTitle');
  panel.innerHTML=`<style>
  dialog.journey-picker{margin:0;inset:0;border:0;max-width:none;max-height:none;width:100%;height:100%;padding:0;background:#fff;color:#17163e;font:800 16px Nunito,system-ui,sans-serif}
  .journey-picker *{box-sizing:border-box}
  .journey-picker article{max-width:700px;margin:auto;display:flex;flex-direction:column;height:100%;padding:max(12px,env(safe-area-inset-top)) 18px max(14px,env(safe-area-inset-bottom));gap:14px}
  .journey-picker button{font:inherit;color:inherit;border:0;background:transparent;cursor:pointer;padding:7px;border-radius:18px}
  .journey-picker header{position:relative;text-align:center;font-size:23px;font-weight:1000}
  .journey-picker [data-back]{position:absolute;left:0;top:-8px;font-size:28px}
  .journey-picker .jp-hero{background:radial-gradient(ellipse at 7% 110%,#f6f1ff 22%,transparent 23%),radial-gradient(ellipse at 95% 115%,#eadcff 26%,transparent 27%),linear-gradient(130deg,#aa8cff,#dfceff 60%,#bb9cff);border-radius:24px;display:grid;place-items:center;padding:9px;position:relative}
  .journey-picker .jp-hero:before,.journey-picker .jp-hero:after{content:'✦';position:absolute;color:#ffe46e;font-size:32px;left:12%;top:16%}
  .journey-picker .jp-hero:after{left:82%;top:48%}
  .journey-picker .jp-face{display:grid;place-items:center;overflow:hidden;width:min(37vw,21dvh,185px);aspect-ratio:1;background:#ece3ff;border:5px solid white;border-radius:50%;box-shadow:0 6px 15px #43317b40}
  .journey-picker svg{display:block;width:100%;height:100%}
  .journey-picker .jp-scroll{overflow:auto;min-height:0;flex:1;overscroll-behavior:contain;padding:3px}
  .journey-picker .jp-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:6px}
  .journey-picker [data-character]{display:flex;align-items:center;gap:10px}
  .journey-picker [data-character] span{width:58px;height:58px;display:block}
  .journey-picker [data-edit]{color:#cf2943;background:#ffe9ea;padding:10px 13px;font-size:14px}
  .journey-picker [data-all]{font-size:14px;color:#7135bb}
  .journey-picker .jp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
  .journey-picker .jp-grid button{display:grid;justify-items:center;gap:8px;font-size:14px}
  .journey-picker [aria-pressed=true]{box-shadow:inset 0 0 0 3px #ff465f;background:#fff4f6}
  .journey-picker [aria-pressed=true]:after{content:'✓';position:absolute;right:2px;top:1px;background:#ed3752;color:white;border-radius:50%;width:21px;line-height:21px}
  .journey-picker [aria-pressed]{position:relative}
  .journey-picker [data-save]{background:linear-gradient(#ff6370,#f53249);color:white;min-height:52px;border-radius:28px;box-shadow:0 6px 15px #ee365c44}
  .journey-picker button:disabled{opacity:.55}
  .journey-picker output:empty{display:none}
  .journey-picker output{font-size:14px;text-align:center}
  .journey-picker .jp-first{grid-template-columns:1fr 1fr}
  .journey-picker .jp-first svg{max-height:155px}
  .journey-picker .jp-genders{grid-template-columns:1fr 1fr;margin-bottom:14px}
  .journey-picker .jp-genders svg{height:min(14dvh,92px);width:min(14dvh,92px)}
  .journey-picker .jp-genders button{padding:9px 5px}
  @media(max-height:510px){.journey-picker article{gap:6px}.journey-picker .jp-hero{display:none}}
  </style><article><header id="jpTitle">${first?'Karakterini seç':'<button data-back aria-label="Geri">‹</button>Profil resmim'}</header><div class="jp-hero"><div class="jp-face"></div></div><div class="jp-scroll">${first?'<div class="jp-grid jp-first"></div>':'<div class="jp-row"><strong>Karakterim</strong><button data-edit>Karakteri düzenle</button></div><div class="jp-grid jp-genders"></div><div class="jp-row"><strong>Efsaneler Yolculuğu</strong><button data-all>Tümünü gör ›</button></div><div class="jp-grid"></div>'}</div><output role="status"></output><button data-save></button></article>`;
  const $=s=>panel.querySelector(s),grid=first?$('.jp-first'):panel.querySelector('.jp-scroll > .jp-grid:last-child'),status=$('output'),save=$('[data-save]');
  const valid=()=>owner===account()&&key===token()&&panel.open;
  const character=(g=gender)=>g?window.avatarSVG({...window.KA_VARSAYILAN[g],...(g===state().karakter?.cins?state().karakter.s:{})},'c',175,g):'Kız veya erkek';
  function draw(){
   $('.jp-face').innerHTML=choice?window.legendFace(choice):character();
   panel.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.choice===choice)));
   panel.querySelectorAll('[data-gender]').forEach(b=>b.setAttribute('aria-pressed',String(!choice&&b.dataset.gender===gender)));
   save.disabled=busy||!gender;save.textContent=busy?'Kaydediliyor…':first?'Seç ve başla':'Profilimde kullan';
  }
  function add(value,art,label){
   const b=document.createElement('button');b.dataset.choice=value;b.innerHTML=art+'<b>'+label+'</b>';grid.append(b);
  }
  const genders=first?grid:$('.jp-genders');
  for(const [g,label] of [['k','Kız karakter'],['e','Erkek karakter']]){const b=document.createElement('button');b.type='button';b.dataset.gender=g;b.innerHTML=character(g)+'<b>'+label+'</b>';genders.append(b)}
  if(!first){
   $('[data-back]').onclick=()=>{if(!busy)panel.close()};
   $('[data-edit]').onclick=()=>{if(!busy){panel.close();window.dmCharacterBuilder.open()}};
   $('[data-all]').onclick=()=>{if(!busy){panel.close();window.dmLegendsOpen()}};
   const level=window.DijiProgressRules?.progress(Number(state().totalXp||0)).level||window.dmProgression?.level?.()||1;
   for(const n of levels)if(n<=level)add(n,window.legendFace(n,'min(22vw,12dvh,105px)'),'Seviye '+n);
   if(!grid.children.length)grid.textContent='İlk avatarın 5. seviyede açılır.';
  }
  panel.onclick=e=>{const b=e.target.closest('[data-choice],[data-gender]');if(!b||busy)return;changed=true;if(b.dataset.gender){gender=b.dataset.gender;choice=0}else choice=+b.dataset.choice;status.textContent='';draw()};
  panel.oncancel=e=>{if(first||busy)e.preventDefault()};
  panel.onclose=()=>{panel.remove();if(dialog===panel)dialog=null};
  document.body.append(panel);panel.showModal();draw();
  if(!first)Promise.resolve(window.supabaseClient.rpc('dm_legend_select',{p_token:key,p_level:null})).then(({data,error})=>{
   if(valid()&&!error&&!changed&&!busy){choice=Number(data)||0;draw()}
  }).catch(()=>{if(valid())status.textContent='Mevcut seçim yüklenemedi.'});
  save.onclick=async()=>{
   if(!valid()||busy||!gender)return;
   busy=true;draw();
   try{
    if(!choice){
     await selectCharacter(gender,owner,key);if(!valid())return;
    }else{
     const {data,error}=await window.supabaseClient.rpc('dm_legend_select',{p_token:key,p_level:choice});
     if(!valid())return;
     if(error||data!==choice)throw Error('Profil resmi kaydedilemedi. Tekrar dene.');
     window.dmLegendChosen(choice);
    }
    if(choice){window.yoAvatarUygula?.();document.dispatchEvent(new Event('dm:papi-avatar-changed'));}window.dmStoreFront?.refresh?.();panel.close();
    if(intro)document.dispatchEvent(new Event('dm:first-character-chosen'));
   }catch(e){status.textContent=e.message||'Tekrar dene.'}finally{busy=false;if(valid())draw()}
  };
 }
  const blocked = () => document.querySelector('#dmRouteChoice,#dmEmailVerification,#dmEmailGuide,#dmStartPlacement,.duy3-overlay,.game-modal-overlay,#dmPlacementExam');
  function start() {
    const owner = account();
    if (dialog?.open || current() && state()?.karakter?.cins || !state() || !owner || window.dmGuestMode || window.dmTeacherPortalMode || owner.toLowerCase() === 'teacher') return;
    if (typeof siniftaOynananOgrenci !== 'undefined' && siniftaOynananOgrenci) return;
    if (document.getElementById('panel-alani')?.style.display !== 'block' || blocked() || preparingOwner === owner || Date.now() < nextPreparation) return;
    preparingOwner = owner;
    Promise.resolve(window.dmMemberSaveReady?.(owner)).then(() => {
      if (owner === account() && (!current() || !state()?.karakter?.cins) && !blocked()) open('start');
    }).catch(() => { nextPreparation = Date.now() + 15000; }).finally(() => {
      if (preparingOwner === owner) preparingOwner = '';
    });
  }
  document.addEventListener('dm:login', () => {
    nextPreparation = 0;
    if (dialog?.open && dialog.dataset.owner !== account()) dialog.close();
  });
  document.addEventListener('dm:logout', () => { if (dialog?.open) dialog.close(); });
  window.dmPapiProfile = {open, start, markup, current, selectCharacter};
})();
