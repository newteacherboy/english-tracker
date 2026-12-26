import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const code=fs.readFileSync(new URL('../ingilizce/exam-dashboard.js',import.meta.url),'utf8');
function fixture(){
 const ctx={};vm.createContext(ctx);vm.runInContext(code,ctx);
 const ids=Object.fromEntries(['examHome','examLegacy','examRich','examToolbar','examRouteTitle','examAccess','examBack'].map(id=>[id,{hidden:false,textContent:''}]));
 const buttons=['rich','written','speak'].map(route=>({dataset:{examRoute:route},disabled:false}));
 let allowed=false,advanced=false,reject=false,legacy=[],left=[];
 const root={querySelector:s=>ids[s.slice(1)],querySelectorAll:()=>buttons};
 const dash=ctx.DMExamDashboard.mount(root,{canUse:()=>allowed,canRich:()=>advanced,onLegacy:r=>{legacy.push(r);return !reject},onLeave:r=>left.push(r)});
 return {ids,buttons,dash,legacy,left,set:(a,b,c=false)=>{allowed=a;advanced=b;reject=c}};
}
test('initial screen prevents all actions before authorized portal access',()=>{
 const f=fixture();assert.equal(f.dash.route,'home');assert(f.buttons.every(b=>b.disabled));assert(f.ids.examLegacy.hidden&&f.ids.examRich.hidden);
 assert.equal(f.dash.navigate('rich'),false);assert.equal(f.dash.navigate('written'),false);
});
test('legacy tools remain accessible independently of rich pilot and navigate back',()=>{
 const f=fixture();f.set(true,false);f.dash.update();assert(f.buttons[0].disabled);assert(f.buttons.slice(1).every(b=>!b.disabled));
 for(const route of ['written','speak']){assert(f.dash.navigate(route));assert(!f.ids.examLegacy.hidden&&f.ids.examRich.hidden);f.ids.examBack.onclick();assert.equal(f.dash.route,'home')}
 assert.deepEqual(f.legacy,['written','speak']);assert.equal(f.dash.navigate('listen'),false);
});
test('rich route and remote availability persist on return and fail closed on revoked access',()=>{
 const f=fixture();f.set(true,true);f.dash.update({remote:true});assert(f.dash.navigate('rich'));assert(!f.ids.examRich.hidden&&f.ids.examLegacy.hidden);
 f.ids.examBack.onclick();assert(f.ids.examAccess.textContent.includes('sunucu'));
 assert(f.dash.navigate('rich'));f.set(false,false);f.dash.update();assert.equal(f.dash.route,'home');assert(f.ids.examRich.hidden&&f.ids.examLegacy.hidden);assert(f.buttons.every(b=>b.disabled));
});
test('cancelled changes preserve current screen',()=>{
 const f=fixture();f.set(true,true);f.dash.update();assert(f.dash.navigate('written'));f.set(true,true,true);assert.equal(f.dash.navigate('speak'),false);assert.equal(f.dash.route,'written');
});
