const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('ingilizce/papi-farm/farm-ui.js','utf8');
const code=source.slice(source.indexOf('function usableGuideTarget('),source.indexOf('function drawGuideHand('));
const make=()=>({isConnected:true,disabled:false,hidden:false,closest(){return this.hidden?this:null},contains(hit){return hit===this},getBoundingClientRect(){return {left:20,top:20,width:80,height:40}}});
function fixture(){
 const house=make(),barn=make(),plot=make(),shortcut=make(),plant=make(),water=make(),harvest=make(),market=make(),animals=make(),close=make(),intro=make(),modalTarget=make();
 const modal={hidden:true,querySelector:()=>intro,querySelectorAll:()=>[modalTarget]};
 let hit=null;const elements={'guide-action':shortcut,modal,'close-sheet':close};
 const ctx={state:{region:'spring',plots:[{}]},busy:false,sheetType:'',mode:'plant',F:{ready:()=>true},FarmScene:{meta:{}},structureButtons:{home:house,barn},plotButtons:[plot],innerWidth:320,innerHeight:568,$:id=>elements[id],getComputedStyle:()=>({visibility:'visible',display:'block'}),document:{hidden:false,elementFromPoint:()=>hit,querySelector:q=>({'[data-mode="plant"]':plant,'[data-mode="water"]':water,'[data-mode="harvest"]':harvest,'[data-panel="market"]':market,'[data-panel="animals"]':animals})[q]}};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,house,barn,plot,shortcut,plant,water,harvest,market,animals,close,intro,modal,modalTarget,target(g,el){hit=el;return ctx.chooseGuideTarget(g)?.el||null;}};
}
test('finger follows the visible first-time guide action and falls back to shortcut',()=>{
 const f=fixture();
 assert.equal(f.target({type:'structure',key:'home'},f.house),f.house);
 assert.equal(f.target({type:'structure',key:'barn'},f.barn),f.barn);
 assert.equal(f.target({type:'field',idx:0},f.plot),f.plot);
 assert.equal(f.target({type:'field',idx:0},f.shortcut),f.shortcut);
 assert.equal(f.target({type:'plant',idx:0},f.plot),f.plot);
 assert.equal(f.target({type:'water',idx:0},f.water),f.water);
 f.ctx.mode='water';assert.equal(f.target({type:'water',idx:0},f.plot),f.plot);
 f.ctx.F.ready=()=>false;assert.equal(f.target({type:'harvest',idx:0},f.harvest),null);
 f.ctx.F.ready=()=>true;assert.equal(f.target({type:'harvest',idx:0},f.harvest),f.harvest);
 f.ctx.mode='harvest';assert.equal(f.target({type:'harvest',idx:0},f.plot),f.plot);
 assert.equal(f.target({type:'sell'},f.market),f.market);assert.equal(f.target({type:'animal'},f.animals),f.animals);
});
test('finger moves into modal, ignores unavailable targets, disappears while busy or after guide',()=>{
 const f=fixture();f.modal.hidden=false;f.ctx.sheetType='intro';assert.equal(f.target({type:'structure'},f.intro),f.intro);
 f.ctx.sheetType='seed';assert.equal(f.target({type:'plant'},f.modalTarget),f.modalTarget);
 f.modalTarget.disabled=true;assert.equal(f.target({type:'plant'},f.close),f.close);
 f.ctx.busy=true;assert.equal(f.target({type:'plant'},f.close),null);f.ctx.busy=false;
 assert.equal(f.target(null,f.close),null);
});
test('intro explains farm rewards and does not modify game state',()=>{
 assert.match(source,/function welcomeFarm\(\)/);assert.match(source,/satılan her ürün için \+1 Farm XP/);
 assert.match(source,/ana uygulamadaki altın ve XP’den ayrıdır/);assert.match(source,/seen\.farmIntro=true/);
 const css=fs.readFileSync('ingilizce/papi-farm/farm.css','utf8');assert.match(css,/\.farm-guide-hand\{[^}]*pointer-events:none!important/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.farm-guide-hand/);
});
