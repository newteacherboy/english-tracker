const assert=require('node:assert/strict'), fs=require('node:fs');
const dom={},window={print(){}},Option=function(text){this.text=text};
const document={body:{classList:{toggle(){},contains(){return false}}},querySelector(s){return dom[s]??={value:1,options:[],selectedIndex:0,add(o){this.options.push(o)},querySelector(){return {}}}},querySelectorAll(){return []}};
eval(fs.readFileSync(require('node:path').join(__dirname,'../ingilizce/teacher-exam.html'),'utf8').split('<script>')[1].split('</script>')[0]+`
assert.equal(new Set(bank.map(q=>q[0])).size,17);
for(const q of bank){assert.equal(q.length,7);assert.notEqual(q[2],q[4]);assert.equal(q[6].split(';').length,2)}
let count=0;
for(let i=1;i<=5;i++){
select.value=i;select.selectedIndex=i-1;start();
for(let mask=0;mask<2**rows.length;mask++){
 rows.forEach((r,j)=>r.v=mask>>j&1);
 assert(check());output(true);output(false);
 for(const r of rows){
 assert($('.key').innerHTML.includes(r.q[3+r.v*2]));
 assert($('.paper').innerHTML.includes(r.q[2+r.v*2]));
 }
 assert(!$('.paper').innerHTML.includes('Örnek:'));count++;
}
rows[0].p=1;assert(!check());assert($('#student').disabled);
}
console.log(count,'sets passed');`)
