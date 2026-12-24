// Rich written-exam content contract. The private teacher endpoint must supply content;
// never import paid questions or answer keys into public static assets.
const kinds = new Set(['read','scan','grammar','tablefill','write']);
const str = (v, max=2500) => typeof v==='string' && v.trim().length>0 && v.length<=max;
const fail = s => {throw new Error(s)};
function sourceValid(s) {
 if (!s || typeof s!=='object') return false;
 if (s.type==='text') return str(s.text);
 if (s.type==='cards') return Array.isArray(s.cards) && s.cards.length>=1 && s.cards.length<=8 &&
   s.cards.every(c=>Array.isArray(c) && c.length>=2 && c.length<=12 && c.every(t=>str(t,1000)));
 if (s.type==='table') return Array.isArray(s.head) && s.head.length>=2 && s.head.length<=8 && s.head.every(t=>str(t,150)) &&
   Array.isArray(s.rows) && s.rows.length>=1 && s.rows.length<=16 &&
   s.rows.every(r=>Array.isArray(r) && r.length===s.head.length && r.every(t=>str(t,250)));
 return false;
}
export function validateGroup(g) {
 if (!g || !str(g.id,100) || !Number.isInteger(g.grade) || g.grade<5 || g.grade>12 ||
   !str(g.code,40) || !['A','B'].includes(g.version) || !['Kolay','Orta','Zor'].includes(g.level) ||
   !kinds.has(g.kind) || !str(g.title,300) || !sourceValid(g.source) ||
   !Number.isInteger(g.points) || g.points<1 || g.points>100 ||
   !Array.isArray(g.items) || g.items.length<1 || g.items.length>20 ||
   !g.items.every(i=>str(i.prompt,500)&&str(i.answer,1500)&&Number.isInteger(i.points)&&i.points>0) ||
   g.items.reduce((n,i)=>n+i.points,0)!==g.points ||
   (g.kind==='write'&&!str(g.model))) fail('Invalid rich group');
 return g;
}
export function selectBooklet(bank,{grade,exam,scenario,version,level,distribution}) {
 if(!bank || bank.exam!==exam || bank.scenario!==scenario || bank.term!==1 || !Array.isArray(bank.groups))fail('No matching reviewed scope');
 if(!distribution || !Number.isInteger(grade)||!['A','B'].includes(version)||!['Kolay','Orta','Zor'].includes(level))fail('Invalid selection');
 const rows=bank.groups.filter(g=>g.grade===grade&&g.version===version&&g.level===level).map(validateGroup);
 if(!rows.length || new Set(rows.map(g=>g.id)).size!==rows.length || rows.reduce((n,g)=>n+g.points,0)!==100)fail('Invalid booklet total or duplicate');
 const expected=Object.entries(distribution).filter(([,count])=>count>0);
 const counts=new Map();
 rows.forEach(g=>counts.set(g.code,(counts.get(g.code)||0)+1));
 if(expected.length!==counts.size||expected.some(([code,n])=>counts.get(code)!==n))fail('Booklet does not match the official distribution');
 return rows;
}
// Use only this projection for student PDF/Word. Teacher key is rendered separately.
export function studentProjection(group) {
 const g=validateGroup(group);
 return {id:g.id,grade:g.grade,code:g.code,version:g.version,level:g.level,points:g.points,title:g.title,kind:g.kind,source:g.source,
 items:g.items.map(({prompt,points})=>({prompt,points}))};
}
