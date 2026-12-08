require('./_index-source.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function render(current,count=128){const c={yo:{dmLearningPurpose:'school',altin:1273,totalXp:12600},aktifOgrenciAdi:'fixture',innerHeight:844,document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},addEventListener(){}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('ingilizce/oyna-v2.js','utf8'),c);const all=Array.from({length:count},(_,i)=>({b:0,d:i,no:270000+i,label:'2. sınıf 1. ünite · '+(i+1)+'/128',done:i<current,available:i<=current}));const html=c.dmParkurSahne({steps:all,allSteps:all,current});return {html,c};}
test('only nearby school stops render, the frame follows the actual active stop',()=>{for(const focus of [0,1,14,80,127]){const {html,c}=render(focus);assert.equal((html.match(/class="rt-medal-row/g)||[]).length,Math.min(128,focus+9)-Math.max(0,focus-5));assert.equal((html.match(/class="rt-medal-frame"/g)||[]).length,1);assert.doesNotMatch(html,/class="rt-medal-papi"|class="rt-medal-start-label"/);assert.match(html,new RegExp('data-b="0" data-d="'+focus+'"[^>]*aria-current="step"'));assert.equal(c.yo.altin,1273);assert.equal(c.yo.totalXp,12600);assert(!html.includes('270000'));}});
test('future school stops remain locked; progress and every shortcut preserve real actions',()=>{const {html}=render(14);assert.match(html,/rt-medal-stop is-locked[^]*data-d="15" data-locked="1"[^>]*aria-disabled="true"/);assert.match(html,/rt-medal-tools[^]*data-rt="all"/);for(const action of ['plan','missions','chests'])assert.match(html,new RegExp('data-rt="'+action+'"'));assert.match(html,/rt-medal-start[^]*data-b="0" data-d="14"/);});
test('empty or short routes never invent playable stages',()=>{assert.equal((render(0,0).html.match(/class="rt-medal-stop[^"]*"/g)||[]).length,0);assert.equal((render(0,2).html.match(/class="rt-medal-stop[^"]*"/g)||[]).length,2);assert.match(render(0,0).html,/Parkurun hazırlanıyor/);});
test('route artwork has one aspect-preserving plane and no screenshot-sampled UI icons',()=>{const css=fs.readFileSync('ingilizce/bilgi-islands.css','utf8');assert.match(css,/aspect-ratio:var\(--bi-ratio\)/);assert.match(css,/--bi-ratio:0\.562799/);assert.match(css,/--bi-ratio:0\.462581/);assert(!css.includes('bilgi-reference'));assert.match(render(14).html,/class="rt-medal-scroll"[^]*class="rt-medal-world"/);for(const name of ['map','friends','games','study','store','profile','calendar','tasks','chest'])assert(fs.statSync('ingilizce/route-assets/bilgi-icons/'+name+'.webp').size>1000);for(const name of ['energy','gold','xp','time'])assert(fs.readFileSync('ingilizce/route-assets/bilgi-icons/'+name+'.svg','utf8').includes('viewBox="0 0 64 68"'));});
test('an active completed stop still owns its frame at the end of a route',()=>{const c={yo:{dmLearningPurpose:'school'},aktifOgrenciAdi:'done',document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},addEventListener(){}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('ingilizce/oyna-v2.js','utf8'),c);const steps=[{b:0,d:0,done:true,available:true,label:'1. sınıf 1. ünite'}],html=c.dmParkurSahne({steps,allSteps:steps,current:0});assert.equal((html.match(/class="rt-medal-frame"/g)||[]).length,1);assert.doesNotMatch(html,/class="rt-medal-papi"|class="rt-medal-start-label"/);assert.match(html,/aria-current="step"/);});
test('island dock sits above the real fullscreen route and below school quizzes',()=>{const css=fs.readFileSync('ingilizce/bilgi-islands.css','utf8'),html=fs.readFileSync('ingilizce/index.html','utf8');const dock=Number(css.match(/#bottomNavMobile#bottomNavMobile\.bottom-nav-mobile\{[^}]*z-index:\s*(\d+)/)[1]);const route=Number(fs.readFileSync('ingilizce/portal-world-extracted.css','utf8').match(/#tab-dunya\.dc-fullscreen-overlay\.active\s*\{[^}]*z-index:\s*(\d+)/)[1]);const quiz=Number(html.match(/\.bz-perde\{[^}]*z-index:\s*(\d+)/)[1]);assert(dock>route,'dock must be above the active native fullscreen route');assert(dock<quiz,'school question screen must stay above navigation');});

test('number chips identify finished, current and locked stages without touching XP',()=>{
 const {html,c}=render(7,20);
 const numbers=[...html.matchAll(/class="rt-medal-stop-number"[^>]*>(\d+)<\/span>/g)].map(m=>Number(m[1]));
 assert(numbers.length>=10,'visible route window must contain numbered stops');
 assert(numbers.includes(8),'current stage number is visible');
 assert(numbers.includes(7),'completed stage number is visible');
 assert(numbers.includes(9),'locked stage number is visible');
 assert.match(html,/class="rt-medal-stop rt-medal-start"[^]*?class="rt-medal-stop-number"[^>]*>8<\/span>/);
 assert.equal(c.yo.totalXp,12600);
 assert.equal(c.yo.altin,1273);
});
test('surprise egg landmark is removed from the route map (no egg button, no server polling hook)',()=>{
 for(const [done,total] of [[6,25],[7,25],[10,25]]){
  const html=render(done,total).html;
  assert.doesNotMatch(html,/rt-medal-egg|data-rt="egg"|Yumurtam/);assert.doesNotMatch(html,/rt-medal-chest/);
 }
 assert.equal(fs.existsSync('ingilizce/papi-yumurta.js'),false);
 assert.doesNotMatch(fs.readFileSync('ingilizce/index.html','utf8'),/papi-yumurta/);
});
test('finished stages are differentiated by color and a legible stop number',()=>{
 const css=fs.readFileSync('ingilizce/bilgi-islands.css','utf8');
 assert.match(css,/\.rt-medal-stop\.is-done \.rt-medal-disc\s*\{[^}]*background:/);
 assert.match(css,/\.rt-medal-stop-number\s*\{/);
});
