const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['teacher-exam-bank','exam-catalog','exam-tasks'].map(x=>fs.readFileSync(path.join(__dirname,(x==='exam-catalog'?'../ingilizce/':'../scripts/exam-private/')+x+'.js'),'utf8')).join('\n');
const {catalog,candidates,examData}=Function(src+';return {catalog,candidates,examData}')();
let count=0;
for(const [grade,dist] of Object.entries(catalog)){
 for(let n=0;n<10;n++){
  let length=0;
  for(const [code,[theme,counts]] of Object.entries(dist)){
   assert.equal(counts.length,10);
   if(grade==='5')assert.equal(counts[n],examData.distributions[Math.floor(n/5)][code.slice(6)]?.[n%5]||0);
   const pool=candidates(grade,code);
   assert(new Set(pool.map(x=>x[0])).size>=2*counts[n],code);
   for(const q of pool){assert(!q.join('').includes('undefined'),code);assert.equal(q.length,3);assert(q.every(t=>typeof t==='string'&&t.trim()));assert.equal(q[2].split(';').length,2)}
   length+=counts[n];
  }
  assert(length>=3&&length<=8);count++;
 }
}
console.log(count,'distributions passed');
