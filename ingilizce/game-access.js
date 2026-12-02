/* Game scope is independent of Parkur. Prefer the player's class at entry. */
(()=>{
 'use strict';
 function rule(){
  const player=(typeof siniftaOynananOgrenci!=='undefined'&&siniftaOynananOgrenci)||
   (typeof aktifOgrenciAdi!=='undefined'&&aktifOgrenciAdi)||'';
  if(!player||typeof globalDataCache==='undefined'||!Array.isArray(globalDataCache))return null;
  const name=String(player).trim().toLowerCase();
  const row=globalDataCache.find(student=>String(student.ogrenci||'').trim().toLowerCase()===name);
  const cls=Number(row?.Sinif);
  return Number.isInteger(cls)&&cls>=1&&cls<=10?{cls}:null;
 }
 window.sinifGridKisitlamaUygula=function(gridId,setClass,updateUnits){
  const grid=document.getElementById(gridId);
  if(!grid)return;
  const teacher=!!window.dmTeacherPortalMode||(typeof aktifOgrenciAdi!=='undefined'&&String(aktifOgrenciAdi).toLowerCase()==='teacher')||(typeof siniftaOynananOgrenci!=='undefined'&&!!siniftaOynananOgrenci);
  if(teacher)for(const grade of [9,10]){
   if(!(window.masterKelimeHavuzu||[]).some(w=>Number(w.sinif)===grade)||[...grid.querySelectorAll('.sinif-btn')].some(b=>Number(b.dataset.class||b.textContent.match(/\d+/)?.[0])===grade))continue;
   const b=document.createElement('button');b.type='button';b.className='sinif-btn';b.dataset.class=String(grade);b.textContent=grade+'. Sınıf';
   b.onclick=()=>{grid.querySelectorAll('.sinif-btn').forEach(x=>x.classList.toggle('active',x===b));setClass?.(grade);updateUnits?.(grade);};grid.append(b);
  }
  const buttons=[...grid.querySelectorAll('.sinif-btn')];
  const classes=buttons.map((button,index)=>Number(button.dataset.class)||Number(button.textContent.match(/\d+/)?.[0])||index+1);
  const stage=window.dmSoloLevels?.active;
  const preferred=classes.indexOf(stage?.classNo||rule()?.cls);
  const active=preferred<0?0:preferred;
  buttons.forEach((button,index)=>{
   button.disabled=false;
   button.classList.toggle('active',index===active);
  });
  if(!buttons.length)return;
  setClass?.(classes[active]);
  updateUnits?.(classes[active]);
 };
 window.dmGameAccess={rule,reason:()=>'',refresh(){}};
})();
