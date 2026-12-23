const assert=require('node:assert/strict'), fs=require('node:fs');
const dom={},window={print(){}},Option=function(text){this.text=text};
const document={body:{classList:{toggle(){},contains(){return false}}},querySelector(s){return dom[s]??={value:1,options:[],selectedIndex:0,add(o){this.options.push(o)},querySelector(){return {}}}},querySelectorAll(){return []}};
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'../ingilizce/teacher-exam'+(name==='html'?'.':'-')+name),'utf8');
eval(read('bank.js').replace(/^/,'')+'\n'+read('html').split('<script>')[1].split('</script>')[0]+`
let count=0;
assert.equal(Object.values(examData.questions).flat().length,42);
for(const [number,expected] of [[1,[5,5,6,7,8]],[2,[5,6,6,7,8]]]){
 exam.value=number;configure();
 for(let i=1;i<=5;i++){
  select.value=i;select.selectedIndex=i-1;start();
  assert.equal(rows.length,expected[i-1]);
  for(const r of rows){
   const old=r.q;change(r);assert.notEqual(old,r.q);
   assert.equal(new Set(rows.map(r=>r.q[0])).size,rows.length);
  }
  function test(j){
   if(j<rows.length){
    const r=rows[j];
    for(const q of examData.questions[r.code]){
     if(rows.slice(0,j).some(prev=>prev.q===q))continue;
     r.q=q;test(j+1);
    }
    return;
   }
   assert(check());output(true);output(false);
   for(const r of rows){
    assert($('.key').innerHTML.includes(r.q[1]));
    assert($('.paper').innerHTML.includes(r.q[0]));
   }
   assert(!$('.paper').innerHTML.includes('Örnek:'));count++;
  }
  test(0);
  rows[0].p=1;assert(!check());assert($('#student').disabled);
 }
}
console.log(count,'sets passed');`)
