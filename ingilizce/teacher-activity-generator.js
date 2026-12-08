/* Activity rounds are immutable snapshots. Presentation order does not define uniqueness. */
(function (root, factory) {
 const generator = factory();
 if (typeof module === 'object' && module.exports) module.exports = generator;
 else root.DMTeacherActivityGenerator = generator;
})(globalThis, () => {
 'use strict';

 const types = Object.freeze({
  picture: {label:'Görseli Bul', image:true},
  pairs: {label:'Eşini Bul', image:true},
  listen: {label:'Dinle ve Seç', image:true, audio:true},
  letters: {label:'Harfleri Diz', image:true},
  groups: {label:'Grupla', image:true},
  sentence: {label:'Cümleyi Kur'},
  blank: {label:'Boşluğu Doldur'},
  quiz: {label:'Quiz'},
  odd: {label:'Farklı Olanı Bul', image:true},
  scene: {label:'Sahneyi Etiketle', image:true},
  bingo: {label:'Kelime Bingosu', image:true}
 });
 const text = value => typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/gu,' ') : '';
 const key = value => text(value).toLocaleLowerCase('en');
 const targetKey = item => JSON.stringify(item.targets.map(key).sort());

 function shuffle(values, random) {
  const result = values.slice();
  for (let i=result.length-1;i>0;i--) {
   const j=Math.floor(random()*(i+1));
   [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
 }

 function findSet(items,count,history) {
  const blocked = new Set(history);
  const picked = [];
  function visit(start) {
   if (picked.length===count) {
    const signature=JSON.stringify(picked.map(targetKey).sort());
    return blocked.has(signature) ? null : {picked:picked.slice(),signature};
   }
   for (let index=start;index<=items.length-(count-picked.length);index++) {
    picked.push(items[index]);
    const set=visit(index+1);
    if(set)return set;
    picked.pop();
   }
   return null;
  }
  return visit(0);
 }

 async function eligible({type,grade,units,items,checkImage,checkAudio}) {
  if (!Object.hasOwn(types,type)||!Number.isInteger(grade)||grade<1||grade>12) throw Error('Etkinlik türü veya sınıf geçersiz.');
  const selected = new Set(units);
  if (!selected.size||[...selected].some(unit=>!Number.isInteger(unit)||unit<1||unit>50)) throw Error('En az bir geçerli ünite seç.');
  const rule = types[type], media = new Map();
  const check = (kind,url,verify) => {
   if(typeof url!=='string'||!url||typeof verify!=='function')return Promise.resolve(false);
   const id=JSON.stringify([kind,url]);
   if(!media.has(id))media.set(id,Promise.resolve().then(()=>verify(url)).then(Boolean,()=>false));
   return media.get(id);
  };
  const candidates=items.filter(item=>item.type===type&&item.grade===grade&&selected.has(item.unit)&&
   Array.isArray(item.targets)&&item.targets.length&&item.targets.every(value=>key(value))&&item.question&&
   (!rule.image||Array.isArray(item.images)&&item.images.length)&&
   (!rule.audio||Array.isArray(item.audio)&&item.audio.length));
  const result=new Map();
  // Keep network pressure bounded when several units are selected.
  for(let offset=0;offset<candidates.length;offset+=8) {
   const batch=candidates.slice(offset,offset+8);
   const valid=await Promise.all(batch.map(async item=>{
    const images=await Promise.all((item.images||[]).map(url=>check('image',url,checkImage)));
    const audio=await Promise.all((item.audio||[]).map(url=>check('audio',url,checkAudio)));
    return images.every(Boolean)&&audio.every(Boolean);
   }));
   batch.forEach((item,index)=>{if(valid[index]&&!result.has(targetKey(item)))result.set(targetKey(item),item);});
  }
  return [...result.values()];
 }

 function create({type,count,pool,history=[],random=Math.random,id=()=>crypto.randomUUID()}) {
  if(!Object.hasOwn(types,type))throw Error('Etkinlik türü geçersiz.');
  const unique=[...new Map(pool.filter(item=>item.type===type).map(item=>[targetKey(item),item])).values()];
  const maximum=Math.min(unique.length,50);
  if(!Number.isInteger(count)||count<1||count>maximum)throw Error(maximum ? '1–'+maximum+' arasında soru seç.' : 'Bu seçimde uygun soru yok.');
  const set=findSet(shuffle(unique,random),count,history);
  if(!set)throw Error('Yeni bir set için ünite ekle veya soru sayısını değiştir.');
  return {
   id:id(),
   type,
   signature:set.signature,
   questions:structuredClone(shuffle(set.picked,random).map(item=>item.question))
  };
 }

 return Object.freeze({types,eligible,create});
});
