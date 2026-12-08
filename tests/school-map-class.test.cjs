const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('ingilizce/oyna-v2.js','utf8');
function setup(path){const events={},storage=new Map(),c={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},yo:{dmLearningPurpose:'school',dmSchoolStartGrade:1,altin:679,totalXp:17200,baYildiz:{210151:3}},aktifOgrenciAdi:'Six',document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(n,fn){(events[n]||=[]).push(fn)}},addEventListener(){},dmProgression:{status:()=>({startPath:path})}};c.window=c;vm.createContext(c);vm.runInContext(source,c);return {c,events};}
function stops(){return Array.from({length:8},(_,j)=>Array.from({length:48},(_,i)=>({b:Math.floor(j/2),d:j%2*48+i,no:200000+(j+1)*10000+151+i,label:(j+1)+'. sınıf '+(i<24?'1. ünite':'Karışık üniteler')+' · '+(i+1)+'/48',done:j===0&&i<25,available:j<6}))).flat();}
for(const path of [{legacy:true,mode:'open',startGrade:6,maxGrade:8,learningRoute:'open'},{legacy:false,mode:'grade',startGrade:6,maxGrade:6,learningRoute:'needs-test'}])test('sixth grade wins over an old first-grade viewport and saved choice: '+path.mode,()=>{const {c}=setup(path),all=stops(),before=JSON.stringify(c.yo),html=c.dmParkurSahne({steps:all.slice(20,44),allSteps:all,current:5});assert.match(html,/>6\. Sınıf · 1. Ünite</);assert.match(html,/rt-medal-start[^>]*data-b="2" data-d="48"/);assert.equal(JSON.stringify(c.yo),before);assert.equal((html.match(/class="rt-medal-row/g)||[]).length,14);});
test('each enrolled class 1–8 selects its own route from a different partial viewport',()=>{for(let grade=1;grade<=8;grade++){const {c}=setup({legacy:true,mode:'open',startGrade:grade,maxGrade:8,learningRoute:'open'}),all=stops();all.forEach(x=>x.available=true);const html=c.dmParkurSahne({steps:all.slice(0,24),allSteps:all,current:0});assert.match(html,new RegExp('>'+grade+'\\. Sınıf ·'));}});
test('mixed case Turkish labels and numeric class metadata preserve the actual class',()=>{for(const value of [{label:'6. SINIF 2. ÜNİTE'},{label:'6. Sınıf 2. Ünite'},{label:'Altıncı sınıf',classNo:6,unitNo:2}]){const {c}=setup({startGrade:6}),all=[{b:2,d:0,no:260251,done:false,available:true,...value}];const html=c.dmParkurSahne({steps:all,allSteps:all,current:0});assert.match(html,/>6\. Sınıf · 2. Ünite</);}});
test('completed class six advances to class seven without resetting previous progress',()=>{const {c}=setup({startGrade:6,maxGrade:7}),all=stops();all.forEach(x=>{if(Math.floor((x.no-200000)/10000)===6)x.done=true;x.available=true;});const html=c.dmParkurSahne({steps:all.slice(0,24),allSteps:all,current:0});assert.match(html,/>7\. Sınıf ·/);});
test('locked own-class stops never become playable just to correct the displayed class',()=>{const {c}=setup({startGrade:6,maxGrade:6}),all=stops();all.forEach(x=>{if(Math.floor((x.no-200000)/10000)===6)x.available=false;});const html=c.dmParkurSahne({steps:all.slice(0,24),allSteps:all,current:0});assert.match(html,/>6\. Sınıf ·/);assert(!html.includes('class="rt-medal-start"'));assert.match(html,/rt-medal-stop is-locked/);});

test('cached class six prevents first-grade flash before the server status arrives, scoped to the signed-in account',()=>{const {c}=setup(null),all=stops();c.globalDataCache=[{ogrenci:'Other',Sinif:2},{ogrenci:'Six',Sinif:6}];const html=c.dmParkurSahne({steps:all.slice(0,24),allSteps:all,current:0});assert.match(html,/>6\. Sınıf ·/);});

test('a saved class change focuses its first stop, preserves prior results, and resumes normal progression after replay',()=>{
 for(const grade of [4,9]){
  const path={startGrade:grade,maxGrade:9}, {c,events}=setup(path);
  const all=stops();
  all.push(...[0,1,2].map(i=>({b:3,d:96+i,no:290151+i,grade:9,label:'9. sınıf 1. ünite',done:false,available:true})));
  for(const stop of all)stop.available=true;
  const graded=all.filter(stop=>Math.floor((stop.no-200000)/10000)===grade);
  graded[0].done=graded[1].done=true;
  c.yo.baYildiz[graded[0].no]=3;
  const before=JSON.stringify(c.yo);
  const scene=()=>c.dmParkurSahne({steps:all.slice(0,24),allSteps:all,current:0});
  const startsAt=(stop)=>new RegExp('rt-medal-start[^>]*data-b="'+stop.b+'" data-d="'+stop.d+'"');
  assert.match(scene(),startsAt(graded[2]));
  events['dm:kisisel-bilgiler'].forEach(fn=>fn({detail:{sinif:grade,gradeChanged:true,learnerProfile:{purpose:'school'}}}));
  assert.match(scene(),startsAt(graded[0]));
  assert.match(scene(),new RegExp('>'+grade+'\\. Sınıf ·'));
  events['dm:school-lesson-completed'].forEach(fn=>fn({detail:{stopNo:graded[1].no}}));
  assert.match(scene(),startsAt(graded[0]));
  events['dm:school-lesson-completed'].forEach(fn=>fn({detail:{stopNo:graded[0].no}}));
  assert.match(scene(),startsAt(graded[2]));
  assert.equal(JSON.stringify(c.yo),before);
 }
});

test('route card counts completed stops in the displayed unit across the full map',()=>{
 const {c}=setup({startGrade:6,maxGrade:6});
 const all=[
  ...Array.from({length:18},(_,i)=>({b:0,d:i,label:'6. sınıf 1. ünite',done:i<16,available:i<=16})),
  {b:0,d:18,label:'6. sınıf 2. ünite',done:true,available:true}
 ];
 const view=()=>c.dmParkurSahne({steps:all.slice(12,17),allSteps:all,current:4});
 assert.match(view(),/<progress max="18" value="16">/);
 assert.match(view(),/16 \/ 18 durak tamamlandı/);
 all[16].done=true;
 all[17].available=true;
 assert.match(view(),/<progress max="18" value="17">/);
 assert.doesNotMatch(c.dmParkurSahne({steps:[],current:0}),/<progress/);
});

test('stops stay compact and staggered on both sides of the active stop',()=>{
 const {c}=setup({startGrade:6});
 const steps=Array.from({length:6},(_,i)=>({b:0,d:i,label:'6. sınıf 1. ünite',done:i<2,available:i<=2}));
 const markup=c.dmParkurSahne({steps,allSteps:steps,current:2});
 const positions=[...markup.matchAll(/--stop-x:(\d+)%;--stop-y:(\d+)px/g)].map(([,x,y])=>[Number(x),Number(y)]);
 assert.equal(positions.length,6);
 assert(positions.slice(1).every(([x,y],i)=>x!==positions[i][0]&&y-positions[i][1]===80));
});
