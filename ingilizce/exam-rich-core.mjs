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
 if(selection.slotChoices!==undefined||selection.slotEdits!==undefined){if(!['A','B'].includes(selection.version))fail('Invalid selection');return configuredBooklet(bank,selection);}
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



// Slot choices always replace a complementary pair, never change the blueprint,
// per-item weights or total. All generated alternatives originate in the
// authorized bank; manual wording is explicitly distinguished from reviewed items.
export const templateLabel=g=>({read:'Okuduğunu anlama',scan:'Bilgi bulma',grammar:'Dil kullanımı',tablefill:'Tablo tamamlama',write:'Yazma',listen:'Dinleme'}[g.kind]+' · '+({text:'Metin',cards:'Kartlar',table:'Tablo',images:'Görsel'}[g.source.type]));
const scoreShape=g=>JSON.stringify([g.code,g.points,g.items.map(i=>i.points)]);
const pairShape=g=>JSON.stringify([scoreShape(g),g.kind,g.responseLines??null]);
const idVisible=g=>JSON.stringify([g.title,g.kind,g.source,g.items.map(i=>i.prompt)]);
const withoutOverrides=({slotChoices,slotEdits,keyLanguage,...selection})=>selection;
function basePair(bank,selection){
 const base=withoutOverrides(selection);
 return {a:selectBooklet(bank,{...base,version:'A'}),b:selectBooklet(bank,{...base,version:'B'})};
}
function candidatePairs(bank,selection,index,base){
 const a0=base.a[index],b0=base.b[index];if(!a0||!b0)fail('Geçersiz soru sırası');
 const result=[],seen=new Set();
 function add(a,b){
  if(!a||!b||scoreShape(a)!==scoreShape(a0)||scoreShape(b)!==scoreShape(b0)||a.level!==b.level||pairShape(a)!==pairShape(b)||idVisible(a)===idVisible(b)||a.id===b.id)return;
  if([a,b].some(g=>g.source.type==='images'&&g.source.ids.some(id=>!Object.hasOwn(bank.imageSheet?.assets||{},id))))return;
  const id=JSON.stringify([a.id,b.id]);if(!seen.has(id)){seen.add(id);result.push({id,a:{...a,version:'A'},b:{...b,version:'B'},level:a.level,label:templateLabel(a)});}
 }
 // Baseline may have different response-space geometry. It stays valid as the
 // original reviewed pair, but is not treated as an interchangeable alternative.
 const defaultId=JSON.stringify([a0.id,b0.id]);
 result.push({id:defaultId,a:a0,b:b0,level:a0.level,label:templateLabel(a0)});seen.add(defaultId);
 add(b0,a0);
 for(const level of ['Kolay','Orta','Zor']){
  let a,b;
  try{a=selectAuthoredBooklet(bank,{...withoutOverrides(selection),level,version:'A'});b=selectAuthoredBooklet(bank,{...withoutOverrides(selection),level,version:'B'});}catch{}
  if(a&&b)for(let i=0;i<a.length;i++){add(a[i],b[i]);add(b[i],a[i]);}
 }
 // Additional authored alternatives, not just the first of each outcome.
 const scoped=bank.scenarioSpecificGrades?.includes(selection.grade)||!bank.scenarios;
 const matches=g=>g.grade===selection.grade&&g.code===a0.code&&(!scoped||!bank.scenarios||g.scenario===selection.scenario);
 const normalize=g=>{
  if(scoreShape(g)===scoreShape(a0))return g;
  if(scoped||g.items.length!==4||a0.items.length!==4||new Set(a0.items.map(x=>x.points)).size!==1)return g;
  const per=a0.items[0].points;
  return validateGroup({...g,points:4*per,items:g.items.map(item=>({...item,points:per,
   answer:g.kind==='write'?item.answer.replace(/\b[35]:/g,m=>(m==='5:'?per:Math.min(per-1,Math.round(per*3/5)))+':'):item.answer}))});
 };
 const pool=bank.groups.filter(matches).map(validateGroup).map(normalize);
 for(const a of pool.filter(g=>g.version==='A'))for(const b of pool.filter(g=>g.version==='B')){
  add(a,b);add(b,a);
 }
 return result;
}
function resolvePairs(bank,selection){
 const base=basePair(bank,selection),choices=selection.slotChoices??{};
 if(!choices||typeof choices!=='object'||Array.isArray(choices)||Object.keys(choices).some(k=>!/^\d+$/.test(k)||+k>=base.a.length||String(+k)!==k))fail('Geçersiz soru seçimleri');
 const pairs=base.a.map((a,i)=>{
  if(!Object.hasOwn(choices,i))return {a,b:base.b[i],id:JSON.stringify([a.id,base.b[i].id])};
  const found=candidatePairs(bank,selection,i,base).find(p=>p.id===choices[i]);if(!found)fail('Bu soru kalıbı artık uygun değil');return found;
 });
 const ids=pairs.flatMap(p=>[p.a.id,p.b.id]);
 if(new Set(ids).size!==ids.length)fail('A/B kitapçıklarında aynı soru tekrar edemez');
 return {base,pairs};
}
export function slotOptions(bank,selection,index){
 const {base,pairs}=resolvePairs(bank,selection);
 const used=new Set(pairs.flatMap((p,i)=>i===index?[]:[p.a.id,p.b.id]));
 return candidatePairs(bank,selection,index,base).filter(p=>!used.has(p.a.id)&&!used.has(p.b.id)).map(p=>({id:p.id,level:p.level,label:p.label,title:p.a.title,active:p.id===pairs[index]?.id}));
}
function applySlotEdits(group,edit){
 if(!edit)return group;
 if(typeof edit!=='object'||Array.isArray(edit)||!Array.isArray(edit.items)||edit.items.length!==group.items.length)fail('Geçersiz soru düzenlemesi');
 const next={...group,title:edit.title,items:group.items.map((a,i)=>({...a,prompt:edit.items[i].prompt,answer:edit.items[i].answer}))};
 if(group.source.type==='text')next.source={...group.source,text:edit.text};
 if(group.kind==='write')next.model=edit.model;
 return validateGroup(next);
}
function configuredBooklet(bank,selection){
 const {pairs}=resolvePairs(bank,selection);
 const edits=selection.slotEdits??{};
 if(!edits||typeof edits!=='object'||Array.isArray(edits)||Object.keys(edits).some(k=>!/^([AB]):(0|[1-9]\d*)$/.test(k)||+k.split(':')[1]>=pairs.length))fail('Geçersiz soru düzenlemeleri');
 const forms={A:[],B:[]};
 for(const [i,pair] of pairs.entries())for(const v of ['A','B']){
  const group=v==='A'?pair.a:pair.b,edit=edits[v+':'+i];
  if(edit&&edit.id!==group.id)fail('Düzenleme başka bir soruya ait');
  forms[v].push(applySlotEdits(group,edit));
 }
 // Never permit a manual edit to duplicate the other booklet's exact visible question.
 if(Object.keys(edits).length){
  const all=[...forms.A,...forms.B];
  for(const [i,g] of all.entries())if(Object.hasOwn(edits,(i<forms.A.length?'A:':'B:')+(i%forms.A.length))&&all.some((other,j)=>j!==i&&idVisible(other)===idVisible(g)))fail('Düzenlenen soru başka bir soruyla aynı olamaz');
 }
 return forms[selection.version];
}
export function scoringLines(group,language='tr'){
 const en=language==='en';
 // Preserve authored answer/criterion verbatim; do not pretend to translate it.
 return group.items.map((item,i)=>{
  const n=item.points,mark=String.fromCharCode(97+i)+') ';
  const expected=group.kind==='write'?(en?'Criterion: ':'Ölçüt: ')+item.prompt+' — ':mark;
  const rule=group.kind==='write'?(en?'Apply the supplied criterion and any partial-credit rule; no credit if unmet.':'Belirtilen ölçütü ve varsa kısmi puan kuralını uygulayın; ölçüt karşılanmazsa 0 puan.'):
   (en?'Full credit for the expected or equivalent correct response; 0 if incorrect or blank. Follow any explicit partial-credit rule.':'Beklenen veya anlamca eşdeğer doğru yanıta tam puan; yanlış/boş 0. Varsa belirtilen kısmi puan kuralını uygulayın.');
  return expected+item.answer+' ['+n+(en?' points':' puan')+']\n'+rule;
 });
}
export function scoringIntro(language='tr'){
 return language==='en'?'Scoring guide • Assess each item against its expected answer or criterion. Accept equivalent correct responses. Do not exceed the stated points.':'Puanlama anahtarı • Her alt maddeyi beklenen cevap veya ölçüte göre değerlendirin. Eşdeğer doğru cevapları kabul edin. Belirtilen puanı aşmayın.';
}

// Original authoring scaffolds, not pre-approved answer-bank content. The
// teacher fills the missing information and expected answers before saving.
const authoringStems={
 read:[
  ['Ayrıntıyı bul','According to the text, what is [detail]?'],
  ['Neden-sonuç','Why does [person] [action]? Support your answer with information from the text.'],
  ['Karşılaştırma','How are [person A] and [person B] different in the text?'],
  ['Ana fikir','What is the main idea of the section about [topic]?'],
  ['Kanıt gösterme','What can you learn about [topic]? Give one detail from the text.']
 ],
 scan:[
  ['Bilgi bulma','Find [information] in the source. Write the answer.'],
  ['Zaman bilgisi','When does [event] take place?'],
  ['Yer bilgisi','Where can you find [item or activity]?'],
  ['Sayı ve miktar','How many [items] are shown?'],
  ['Hızlı eşleştirme','Which [person or entry] matches [description]?']
 ],
 grammar:[
  ['Bağlamda tamamlama','Complete the statement with the correct form of [target word]: [sentence].'],
  ['Soru oluşturma','Write a question to ask about [information] using [target structure].'],
  ['Cümleyi yeniden kurma','Rewrite [sentence] using [target structure] without changing its meaning.'],
  ['Hata düzeltme','Correct the error in [sentence].'],
  ['Kısa yanıt','Respond to [situation] using [target structure].']
 ],
 tablefill:[
  ['Tablodan ayrıntı','Find the missing [information] for [row].'],
  ['Zaman çizelgesi','Complete the entry for [time or event].'],
  ['Karşılaştırmalı tablo','Complete the missing information for [category].'],
  ['Günlük plan','Write the missing [activity] in the plan.'],
  ['Bilgi aktarımı','Use the source to complete [field].']
 ],
 write:[
  ['Kısa mesaj','Write a short message about [topic].'],
  ['Günlük','Write a diary entry describing [event or routine].'],
  ['E-posta','Write an email to [recipient] about [purpose].'],
  ['Betimleme','Describe [person, place or object] using the details in the source.'],
  ['Plan ve davet','Write a plan or invitation for [event] with the required details.']
 ],
 listen:[
  ['Ayrıntı','Listen and identify [detail] mentioned in the recording.'],
  ['Sıralama','Listen and write the order of [events].'],
  ['Kişi ve eylem','Who [action] in the recording?'],
  ['Zaman ve yer','When or where does [event] happen?'],
  ['Ana fikir','What is the speaker talking about in the section about [topic]?']
 ]
};
// Theme-specific scaffolds follow the active outcome codes and remain teacher-edited.
const secondaryStems={
 'E7.1.R1':[['Portre ve kişilik','Read [person]’s profile. Which detail shows that [person] is [trait]?']],
 'E7.1.W1':[['Karşılaştırma tablosu','Compare [person A] and [person B] using the information about [feature] in the table.']],
 'E7.2.R1':[['Spor programı','Which activity in the sports programme suits [person]’s interests and available time?']],
 'E7.2.W1':[['Görselli spor rutini','Use the activity chart to write a sentence about how often [person] [activity].']],
 'E7.3.R1':[['Biyografi bilgi formu','Read the biography and complete the information field for [event or date].']],
 'E7.3.W1':[['Hayat çizelgesi','Write a past-tense sentence about [event] using the year in the timeline.']],
 'E7.4.R1':[['Doğa koruma metni','According to the wildlife report, why is [animal] at risk? Give a reason from the text.']],
 'E7.4.R2':[['Hayvan bilgi kartı','Read the field notes. Which animal matches the description of [habitat or diet]?']],
 'E7.4.W1':[['Hayvan tanıtım kartı','Use the animal fact file to write a sentence about [habitat, diet, appearance or threat].']],
 'E7.5.R1':[['TV tercihleri','Read the viewing diary. Why does [person] prefer [programme type]?']],
 'E7.5.R2':[['TV programı günlüğü','According to the viewing diary, what happened before [event]?']],
 'E8.1.R1':[['Arkadaşlık mesajlaşması','Read the chat. How does [person] respond to the invitation, and why?']],
 'E8.1.R2':[['Davet bilgi formu','Read the invitation and write the information requested for [event field].']],
 'E8.1.W1':[['Davete yazılı yanıt','Write a polite response to the invitation. Include [acceptance, refusal, reason or closing].']],
 'E8.2.R1':[['Gençlik röportajı','Read the interview and explain why [person] prefers [activity].']],
 'E8.2.W1':[['Etkinlik tablosu','Use the weekly activity chart to describe [person]’s routine or preference for [time].']],
 'E8.3.R1':[['Tarif sırası','Read the recipe. What should the cook do immediately before or after [step]?']],
 'E8.3.R2':[['Tarif bağlamından anlam','Infer the meaning of [cooking verb] from the description of the action.']],
 'E8.3.W1':[['Resimli tarif akışı','Write the [first/next/final] step of the recipe using the supplied ingredient or action and a sequence linker.']],
 'E8.4.R1':[['Telefon mesajı formu','Read the phone conversation and complete the message slip with [caller, purpose or callback detail].']],
 'E8.4.W1':[['Telefon konuşması','Write [caller or receptionist]’s line in the phone call to [communicative purpose].']],
 'E8.5.R1':[['İnternet güvenliği blogu','Summarise the main idea of [person]’s post about Internet use.']],
 'E8.5.R2':[['İnternet anketi','Read the survey and report the information about [activity, quantity or time].']]
};
export function authoringTemplates(group){
 validateGroup(group);return [...(secondaryStems[group.code]||[]),...(authoringStems[group.kind]||[])].map(([label,stem],i)=>({id:String(i),label,stem}));
}


// Grades 7/8 standard reading-writing presentation only. The bank stays the
// authority for the selected outcome, stimulus, prompt, answer and score.
export function readingWritingSheet(bank,selection,key=false){
 return !key&&(bank.program??'standard')==='standard'&&(selection.grade===7||selection.grade===8);
}
export function writtenScoreLabel(g){
 const per=g.items[0]?.points;
 return g.items.length>1&&g.items.every(i=>i.points===per)?'('+g.items.length+' × '+per+' = '+g.points+' pts)':'('+g.points+' pts)';
}
export function writtenResponseMode(g){
 if(g.kind==='write')return g.code==='E8.4.W1'?'dialogue':'paragraph';
 if(g.kind==='scan'&&(g.items.every(i=>/[:：]\s*$/.test(i.prompt))||g.code==='E8.4.R1'&&g.source.type==='cards'&&/message slip/i.test(g.title)))return 'form';
 if(g.kind==='tablefill')return 'form';
 return 'questions';
}
export function writtenAnswerLines(g){
 return g.kind==='write'?Math.max(g.responseLines||5,g.code==='E8.4.W1'?7:5):1;
}
export function writtenFormRows(g){
 return g.items.map((a,i)=>[String.fromCharCode(97+i)+'. '+a.prompt+' ['+a.points+' pt]','']);
}

// Convert the approved stimulus to a visual strip without introducing new
// facts, replacing items, revealing answers or changing the question score.
export function writtenVisualSource(g){
 const s=g.source;
 if(g.code==='E7.3.W1'&&s.type==='table'&&s.head.length===2&&s.rows.length<=8)
  return {type:'cards',layout:'timeline',cards:s.rows.map(([date,event])=>[date,event])};
 if(g.code==='E8.3.W1'&&s.type==='cards'){
  const steps=s.cards.find(c=>/^steps$/i.test(c[0].trim()));
  if(steps&&steps.length>=3&&steps.slice(1).every(t=>/^\d+[.)]\s+/.test(t)))
   return {type:'cards',layout:'step-strip',cards:s.cards.flatMap(c=>c===steps?c.slice(1).map(t=>{const m=t.match(/^(\d+)[.)]\s+(.*)$/);return m?['STEP '+m[1],m[2]]:[c[0],t]}):[c])};
 }
 return s;
}



// A rules table is both the stimulus and the response form. Only combine an
// exact, one-to-one match; edited or different questions keep their own layout.
export function writtenRuleRows(g){
 const s=g.source, labels={"Required":"Do","Not allowed":"Don't","Do":"Do","Don't":"Don't"};
 if(g.kind!=='grammar'||s.type!=='table'||s.head.length!==2||!["Status","Do / Don't"].includes(s.head[1])||
  !/school rules/i.test(g.title)||s.rows.length!==g.items.length||
  !s.rows.every((r,i)=>r[0]===g.items[i].prompt&&Object.hasOwn(labels,r[1])))return null;
 return {head:[s.head[0],"Do / Don't","Write a sentence"],rows:s.rows.map(([action,mark],i)=>[
  String.fromCharCode(97+i)+') '+action+' ['+g.items[i].points+' pt]',labels[mark],''
 ])};
}
