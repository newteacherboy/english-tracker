/* Shared learning route, preserving native stop identities and reward ledgers. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.DMUnifiedRoute=api;})(globalThis,(root)=>{
 'use strict';
 const levels=['A1','A2','B1','B2'];
 const regionNames=Object.freeze(['Merhaba Limanı','Güneşli Sahil','Dostluk Adası','Renkli Bahçeler','Keşif Ormanı','Zaman Vadisi','Mavi Göl','Rüzgâr Köprüsü','Gökkuşağı Tepesi','Yıldızlı Kamp','Gezgin Kasabası','Pusula Koyu','Altın Vadi','Merak Üssü','Mercan Adaları','Özgürlük Yolu','Kristal Mağara','Bulut Şehri','Fener Burnu','Şelale Geçidi','Uzak Ufuklar','Kutup Işıkları','Zümrüt Kanyon','Gizemli Kule','Ejderha Geçidi','Ay Bahçesi','Kozmik İstasyon','Yıldız Geçidi','Sonsuz Okyanus','Ustalık Zirvesi']);
 const regionIndex=(position,total)=>Math.max(0,Math.min(regionNames.length-1,Math.floor((Math.max(1,Number(position)||1)-1)*regionNames.length/Math.max(1,Number(total)||1))));
 function regions(steps){const groups=regionNames.map((name,index)=>({name,index,rows:[]}));const total=Math.max(steps.length,Number(steps.at(-1)?.routeNumber)||0);steps.forEach((step,i)=>groups[regionIndex(step.routeNumber||i+1,total)].rows.push(step));return groups;}
 const levelOfGrade=g=>Number(g)>=9?'B1':Number(g)>=5?'A2':'A1';
 const normalize=(s,locale)=>String(s??'').normalize('NFKC').toLocaleLowerCase(locale).replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
 const pairKey=(en,tr)=>JSON.stringify([normalize(en,'en'),normalize(tr,'tr')]);
 const pair=w=>({en:String(w?.en??w?.english??w?.ingilizce??w?.kelime??'').trim(),tr:String(w?.tr??w?.turkish??w?.turkce??w?.anlam??'').trim()});
 function pool(school,chapters){
  const entries=new Map();
  function add(word,source,meta){
   const {en,tr}=pair(word);if(!en||!tr)return;
   const key=pairKey(en,tr);
   if(!entries.has(key))entries.set(key,{key,en,tr,sources:[]});
   const entry=entries.get(key),record={source,...meta};
   if(!entry.sources.some(x=>JSON.stringify(x)===JSON.stringify(record)))entry.sources.push(record);
  }
  for(const w of school||[])add(w,'school',{grade:Number(w.grade??w.sinif??w.class_no)||null,unit:Number(w.unit??w.unite??w.unit_no)||null});
  for(const c of chapters||[])for(const w of [...(c.cards||[]),...(c.reference||[])])add(w,'thematic',{chapter:c.id,cefr:c.cefr});
  return entries;
 }
 function plan(school,chapters,options={}){
  const schoolCounts=new Map(),seen=new Set(),all=[];
  function push(s,source,ordinal){
   const id=Number(source==='school'?s.no:s.id),key=source+':'+id;
   if(!Number.isInteger(id)||id<=0||seen.has(key))return;
   seen.add(key);all.push({...s,id,key,source,cefr:source==='school'?levelOfGrade(s.grade):s.cefr,rewardNumber:ordinal,available:!!s.available||!!s.done,done:!!s.done});
  }
  for(const s of school||[]){const g=Number(s.grade);schoolCounts.set(g,(schoolCounts.get(g)||0)+1);push(s,'school',schoolCounts.get(g));}
  for(const [i,s] of (chapters||[]).entries())push(s,'thematic',Number(s.routeNumber)||Number(/^([0-9]+)\./.exec(s.title||'')?.[1])||i+1);
  const steps=[];
  // Keep source ordering and native IDs. Interleave short groups, so each route
  // includes both kinds of lessons, while an older saved session stays replayable.
  for(const level of levels){
   const a=all.filter(x=>x.cefr===level&&x.source==='thematic'),b=all.filter(x=>x.cefr===level&&x.source==='school');
   for(let i=0,j=0;i<a.length||j<b.length;){steps.push(...a.slice(i,i+3),...b.slice(j,j+3));i+=3;j+=3;}
  }
  try{root.dmMuseumRoute?.(steps)}catch{}
  // The backend provides the same frozen order used for milestone receipts.
  if(Array.isArray(options.order)&&options.order.length){
   const positions=new Map(options.order.map((id,i)=>[Number(id),i+1]));
   steps.sort((a,b)=>(positions.get(a.id)||Infinity)-(positions.get(b.id)||Infinity));
   for(const [i,s] of steps.entries()){s.routeNumber=positions.get(s.id)||i+1;s.rewardNumber=positions.get(s.id)||0;}
  }
  const frontier=Number(options.frontier);
  if(Number.isInteger(frontier)&&frontier>0&&Array.isArray(options.order)&&options.order.length){
   const position=new Map(options.order.map((id,i)=>[Number(id),i+1]));
   for(const s of steps){s.available=position.has(s.id)&&position.get(s.id)<=frontier;s.current=false;}
   const active=steps.find(s=>position.get(s.id)===frontier&&!s.done)||steps.findLast(s=>s.available&&!s.done)||steps.findLast(s=>s.available)||steps[0];
   if(active)active.current=true;
   return {steps,current:Math.max(0,steps.indexOf(active))};
  }
  const candidates=steps.filter(s=>s.available&&!s.done);
  const schoolNext=candidates.find(s=>s.source==='school'&&s.grade===Number(options.grade))||candidates.find(s=>s.source==='school'&&s.current)||candidates.find(s=>s.source==='school');
  const thematicNext=candidates.find(s=>s.source==='thematic'&&s.current)||candidates.find(s=>s.source==='thematic');
  const preferred=options.purpose==='independent'?thematicNext:schoolNext;
  const other=options.purpose==='independent'?schoolNext:thematicNext;
  let active=preferred||other||steps.find(s=>s.available)||steps[0];
  // At the learner's entry level, alternate according to the already-earned progress.
  if(preferred&&other&&preferred.cefr===other.cefr){
   const completed=steps.filter(s=>s.cefr===preferred.cefr&&s.done).length;
   if(completed%2)active=other;
  }
  return {steps,current:Math.max(0,steps.indexOf(active))};
 }
 let supported=true,confirmedToken='',authorityToken='',positions=new Map(),frontier=0;
 const token=()=>{try{return root.localStorage?.getItem('ing_token')||'';}catch{return '';}};
 const enabled=()=>!!token()&&!root.dmTeacherPortalMode&&!root.dmGuestMode&&(confirmedToken!==token()||supported);
 return Object.freeze({regionNames,regionIndex,regions,levelOfGrade,pairKey,pair,pool,plan,enabled,confirmed:()=>enabled()&&confirmedToken===token()&&supported&&authorityToken===token()&&frontier>0,setSupported:v=>{confirmedToken=token();supported=v===true;if(!supported){authorityToken='';positions.clear();frontier=0;}},setFrontier:(order,n)=>{authorityToken=token();positions=new Map((Array.isArray(order)?order:[]).map((id,i)=>[Number(id),i+1]));frontier=Number.isInteger(Number(n))&&Number(n)>0&&Number(n)<=positions.size?Number(n):0;},canOpen:id=>enabled()&&authorityToken===token()&&frontier>0&&positions.has(Number(id))?positions.get(Number(id))<=frontier:null});
});
