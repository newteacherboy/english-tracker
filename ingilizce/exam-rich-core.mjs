// Rich written-exam content contract. The private teacher endpoint must supply content;
// never import paid questions or answer keys into public static assets.
const kinds = new Set(['read','scan','grammar','tablefill','write','listen']);
const str = (v, max=2500) => typeof v==='string' && v.trim().length>0 && v.length<=max;
const fail = s => {throw new Error(s)};
function sourceValid(s) {
 if (!s || typeof s!=='object') return false;
 if (s.type==='text') return str(s.text);
 if (s.type==='images') return str(s.context,300) && Array.isArray(s.ids) && s.ids.length>=1 && s.ids.length<=8 && new Set(s.ids).size===s.ids.length && s.ids.every(x=>typeof x==='string'&&/^img-\d{3,6}$/.test(x));
 if (s.type==='cards') return Array.isArray(s.cards) && s.cards.length>=1 && s.cards.length<=8 &&
   s.cards.every(c=>Array.isArray(c) && c.length>=2 && c.length<=12 && c.every(t=>str(t,1000)));
 if (s.type==='table') return Array.isArray(s.head) && s.head.length>=2 && s.head.length<=8 && s.head.every(t=>str(t,150)) &&
   Array.isArray(s.rows) && s.rows.length>=1 && s.rows.length<=16 &&
   s.rows.every(r=>Array.isArray(r) && r.length===s.head.length && r.every(t=>str(t,250)));
 return false;
}
export function validateGroup(g) {
 if (!g || !str(g.id,100) || !Number.isInteger(g.grade) || g.grade<5 || g.grade>12 ||
   (g.scenario!==undefined&&(!Number.isInteger(g.scenario)||g.scenario<1||g.scenario>5)) || !str(g.code,40) || !['A','B'].includes(g.version) || !['Kolay','Orta','Zor'].includes(g.level) ||
   !kinds.has(g.kind) || (g.responseLines!==undefined&&(g.kind!=='write'||!Number.isInteger(g.responseLines)||g.responseLines<3||g.responseLines>12)) || !str(g.title,300) || !sourceValid(g.source) ||
   !Number.isInteger(g.points) || g.points<1 || g.points>100 ||
   !Array.isArray(g.items) || g.items.length<1 || g.items.length>20 ||
   !g.items.every(i=>str(i.prompt,500)&&str(i.answer,1500)&&Number.isInteger(i.points)&&i.points>0) ||
   g.items.reduce((n,i)=>n+i.points,0)!==g.points ||
   (g.kind==='write'&&!str(g.model)) || (g.kind==='listen'&&!str(g.teacherScript,2500)) || (g.teacherScript!==undefined&&g.kind!=='listen')) fail('Invalid rich group');
 return g;
}
// National content is a neutral curriculum practice bank, not an official national exam table.
export function cydCapacity(bank,grade,level='Orta'){
 const a=new Map(),b=new Map();
 for(const g of bank.groups||[]){
  if(g.program!=='cyd'||g.grade!==grade||g.level!==level||!['A','B'].includes(g.version))continue;
  validateGroup(g);const map=g.version==='A'?a:b;map.set(g.code,(map.get(g.code)||0)+1);
 }
 return Object.fromEntries([...a].filter(([code])=>b.has(code)).sort(([x],[y])=>x.localeCompare(y,'en',{numeric:true})).map(([c,n])=>[c,Math.min(n,b.get(c))]));
}
export function cydScope(bank,{grade,scenario,mode='common',provinceProfileId}){
 if(bank.profileType!=='national')return bank.scenarios?.[grade]?.[scenario];
 if(mode==='common')return bank.scenarios?.[grade]?.[scenario];
 if(mode==='official'){
  if(!str(provinceProfileId,120)||!Object.hasOwn(bank.provincialProfiles||{},provinceProfileId))fail('Unknown official provincial profile');
  const profile=bank.provincialProfiles[provinceProfileId];
  if(!str(profile?.province,100)||!str(profile?.sourceUrl,500))fail('Invalid provincial source');
  return profile.scenarios?.[grade]?.[scenario];
 }
 if(mode==='custom')return null;
 fail('Invalid ÇYD selection mode');
}
export function bookletScopeLabel(bank,selection){
 if((bank.program??'standard')!=='cyd')return 'Senaryo '+selection.scenario;
 if(bank.profileType==='national'){
  const mode=selection.mode??'common';
  if(mode==='official')return bank.provincialProfiles[selection.provinceProfileId].province+' · Resmî il senaryosu '+selection.scenario;
  if(mode==='custom')return 'Türkiye geneli · Öğretmen özel dağılımı (resmî senaryo değil)';
  return 'Türkiye geneli · Öneri seti '+selection.scenario+' (resmî merkezi senaryo değil)';
 }
 return bank.province+' · '+(bank.profileType==='practice'?'Çalışma seti ':'Senaryo ')+selection.scenario;
}
function selectAuthoredBooklet(bank,{grade,exam,scenario,version,level,distribution,program='standard',profileId,mode='common',provinceProfileId}) {
 if(!bank || bank.exam!==exam || bank.term!==1 || !Array.isArray(bank.groups))fail('No matching reviewed scope');
 if(!['standard','cyd'].includes(program)||(bank.program??'standard')!==program)fail('Program mismatch');
 if(program==='cyd'&&(![5,6,7,8].includes(grade)||(bank.profileType!=='national'&&!str(bank.province,100))||!str(profileId,120)||bank.profileId!==profileId||!bank.scenarios))fail('ÇYD profile mismatch');
 if(program==='cyd'&&![undefined,'official','practice','national'].includes(bank.profileType))fail('Invalid ÇYD profile type');
 if(bank.groups.some(g=>(g.program??'standard')!==program))fail('Mixed program bank');
 if(!distribution || typeof distribution!=='object'||Array.isArray(distribution)|| !Number.isInteger(grade)||!['A','B'].includes(version)||!['Kolay','Orta','Zor'].includes(level))fail('Invalid selection');
 if(!(program==='cyd'&&bank.profileType==='national'&&mode==='custom')&&(!Number.isInteger(scenario)||scenario<1||scenario>100))fail('Invalid scenario');
 const entries=Object.entries(distribution);
 if(entries.some(([code,n])=>!str(code,40)||!Number.isInteger(n)||n<0||n>20))fail('Invalid distribution');
 if(bank.scenarios) {
  const scope=program==='cyd'?cydScope(bank,{grade,scenario,mode,provinceProfileId}):bank.scenarios?.[grade]?.[scenario];
  const active=entries.filter(([,n])=>n>0);
  if(program==='cyd'&&bank.profileType==='national'&&mode==='custom'){
   if(scenario!=='custom')fail('Invalid custom scope');
   const cap=cydCapacity(bank,grade,level);
   if(active.some(([code,n])=>!Object.hasOwn(cap,code)||n>cap[code]))fail('Insufficient matching A/B questions');
  }else if(!scope||Object.keys(scope).length!==active.length||active.some(([code,n])=>!Object.hasOwn(scope,code)||scope[code]!==n))fail('No matching reviewed scope');
  if(program==='cyd'&&bank.profileType==='national'){
   const cap=cydCapacity(bank,grade,level);
   if(active.some(([code,n])=>!Object.hasOwn(cap,code)||n>cap[code]))fail('Insufficient matching A/B questions');
  }
  // Explicit scenario packages use authored item weights, not the legacy four-item allocation.
  if(program==='standard'&&Array.isArray(bank.scenarioSpecificGrades)&&bank.scenarioSpecificGrades.includes(grade)){
   const pool=bank.groups.filter(g=>g.grade===grade).map(validateGroup);
   if(pool.some(g=>g.scenario===undefined)||new Set(pool.map(g=>g.id)).size!==pool.length)fail('Invalid scenario-specific bank');
   const select=v=>{
    const rows=pool.filter(g=>g.scenario===scenario&&g.version===v&&g.level===level);
    const counts=new Map();
    for(const g of rows){
     counts.set(g.code,(counts.get(g.code)||0)+1);
     if(g.source.type==='images'&&g.source.ids.some(id=>!Object.hasOwn(bank.imageSheet?.assets||{},id)))fail('Missing image');
    }
    if(rows.length<4||rows.length>8||rows.reduce((n,g)=>n+g.points,0)!==100||counts.size!==active.length||active.some(([c,n])=>counts.get(c)!==n))fail('Invalid scenario-specific booklet');
    return rows;
   };
   const a=select('A'),b=select('B');
   const signature=rows=>JSON.stringify(rows.map(g=>[g.code,g.kind,g.points,g.items.map(i=>i.points)]));
   if(signature(a)!==signature(b))fail('Scenario A/B mismatch');
   return version==='A'?a:b;
  }
  const pool=bank.groups.filter(g=>g.grade===grade&&g.version===version&&g.level===level).map(validateGroup);
  if(new Set(pool.map(g=>g.id)).size!==pool.length)fail('Duplicate group ID');
  const selected=active.flatMap(([code,n])=>pool.filter(g=>g.code===code).slice(0,n));
  if(selected.length!==active.reduce((n,[,count])=>n+count,0)||selected.length<4||selected.length>(program==='cyd'?20:8)||selected.some(g=>g.items.length!==4))fail('Incomplete pilot distribution');
  const base=Math.floor(25/selected.length), extra=25%selected.length;
  const rank=g=>g.kind==='write'?0:g.code.endsWith('.R3')?1:2;
  const priority=selected.map((_,i)=>i).sort((a,b)=>rank(selected[a])-rank(selected[b])||a-b);
  const bonuses=new Set(priority.slice(0,extra));
  return selected.map((g,i)=>{
   if(g.source.type==='images'&&g.source.ids.some(id=>!Object.hasOwn(bank.imageSheet?.assets||{},id)))fail('Missing image');
   const per=base+Number(bonuses.has(i)),points=4*per;
   return validateGroup({...g,points,items:g.items.map(item=>({...item,points:per,
     answer:g.kind==='write'?item.answer.replace(/\b[35]:/g,m=>(m==='5:'?per:Math.min(per-1,Math.round(per*3/5)))+':'):item.answer}))});
  });
 }
 if(bank.scenario!==scenario)fail('No matching reviewed scope');
 const rows=bank.groups.filter(g=>g.grade===grade&&g.version===version&&g.level===level).map(validateGroup);
 if(!rows.length || new Set(rows.map(g=>g.id)).size!==rows.length || rows.reduce((n,g)=>n+g.points,0)!==100)fail('Invalid booklet total or duplicate');
 const expected=Object.entries(distribution).filter(([,count])=>count>0);
 const counts=new Map();
 rows.forEach(g=>counts.set(g.code,(counts.get(g.code)||0)+1));
 if(expected.length!==counts.size||expected.some(([code,n])=>counts.get(code)!==n))fail('Booklet does not match the official distribution');
 return rows;
}

// Mix only whole, pre-reviewed equivalent A/B groups. The same numerical mix
// selects complementary A/B sets; it never changes a passage, question, or key.
function mixPlan(bank,selection){
 const a=selectAuthoredBooklet(bank,{...selection,version:'A'}),b=selectAuthoredBooklet(bank,{...selection,version:'B'});
 const score=g=>JSON.stringify([g.code,g.points,g.items.map(i=>i.points)]);
 if(a.length!==b.length||a.some((g,i)=>score(g)!==score(b[i])))fail('A/B kazanım ve puan denkliği doğrulanamadı.');
 const shape=g=>JSON.stringify([g.kind,g.responseLines??null]);
 const visible=g=>JSON.stringify([g.title,g.kind,g.source,g.items.map(i=>i.prompt),g.responseLines??null]);
 const slots=a.map((g,i)=>shape(g)===shape(b[i])&&visible(g)!==visible(b[i])?i:-1).filter(i=>i>=0);
 return {a,b,slots,capacity:2**slots.length};
}
export function bookletMixCapacity(bank,selection){return mixPlan(bank,selection).capacity;}
export function selectBooklet(bank,selection){
 if(selection.mix===undefined)return selectAuthoredBooklet(bank,selection);
 if(!['A','B'].includes(selection.version))fail('Invalid selection');
 const {a,b,slots,capacity}=mixPlan(bank,selection);
 if(!Number.isSafeInteger(selection.mix)||selection.mix<0||selection.mix>=capacity)fail('Geçersiz soru seti');
 const swapped=new Set(slots.filter((_,bit)=>(Math.floor(selection.mix/2**bit)%2)===1));
 return (selection.version==='A'?a:b).map((g,i)=>swapped.has(i)?{...(selection.version==='A'?b[i]:a[i]),version:selection.version}:g);
}
export const bookletSetLabel=selection=>selection.mix===undefined?'':' · Set '+(selection.mix+1);
// Each scope has a full-cycle odd stride over its power-of-two capacity.
// The starting point and stride are randomized once. No repeats before exhaustion.
export function nextBookletMix(capacity,previous,random=Math.random){
 if(!Number.isSafeInteger(capacity)||capacity<1||capacity>2**20||Math.log2(capacity)%1!==0)fail('Geçersiz set kapasitesi');
 const first=!previous||previous.capacity!==capacity||!Number.isInteger(previous.cursor)||previous.cursor<0||previous.cursor>=capacity||!Number.isInteger(previous.stride)||(capacity===1?previous.stride!==0:previous.stride<1||previous.stride>=capacity||previous.stride%2!==1);
 if(first){
  const cursor=Math.floor(random()*capacity),stride=capacity===1?0:2*Math.floor(random()*(capacity/2))+1;
  return {capacity,cursor,stride};
 }
 return {...previous,cursor:(previous.cursor+previous.stride)%capacity};
}

// Use only this projection for student PDF/Word. Teacher key is rendered separately.
export function studentProjection(group) {
 const g=validateGroup(group);
 return {id:g.id,grade:g.grade,code:g.code,version:g.version,level:g.level,points:g.points,title:g.title,kind:g.kind,source:g.source.type==='text'?{type:'text',text:g.source.text}:g.source.type==='cards'?{type:'cards',cards:g.source.cards}:g.source.type==='table'?{type:'table',head:g.source.head,rows:g.source.rows}:{type:'images',ids:g.source.ids,context:g.source.context},
 ...(g.responseLines===undefined?{}:{responseLines:g.responseLines}),items:g.items.map(({prompt,points})=>({prompt,points}))};
}

