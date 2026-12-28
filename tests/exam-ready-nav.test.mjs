import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
test('ready library is isolated from legacy routes and revocation clears it',()=>{
 const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('ingilizce/exam-dashboard.js','utf8'),ctx);
 const ids=Object.fromEntries(['examHome','examLegacy','examRich','examListening','examSpeaking','examReady','examReadyShortcut','examToolbar','examRouteTitle','examAccess','examBack'].map(id=>[id,{hidden:false,textContent:''}]));
 const buttons=['rich','written','speak','listen','ready'].map(route=>({dataset:{examRoute:route},disabled:false}));
 let allowed=false,ready=false,open=0,left=[];
 const dash=ctx.DMExamDashboard.mount({querySelector:s=>ids[s.slice(1)],querySelectorAll:()=>buttons},{canUse:()=>allowed,canRich:()=>allowed,canReady:()=>ready,onReady:()=>{open++;return true;},onLegacy:()=>{throw Error('legacy route must not run');},onLeave:r=>left.push(r)});
 assert.equal(dash.navigate('ready'),false);allowed=true;dash.update();assert(buttons[4].disabled);assert(!dash.navigate('ready'));
 ready=true;dash.update();assert(!buttons[4].disabled);assert(dash.navigate('rich'));assert(!ids.examReadyShortcut.hidden);ids.examReadyShortcut.onclick();
 assert.equal(open,1);assert.equal(dash.route,'ready');assert(!ids.examReady.hidden);assert(ids.examRich.hidden&&ids.examLegacy.hidden);assert.equal(ids.examRouteTitle.textContent,'Hazır Yazılılar');
 ready=false;dash.update();assert.equal(dash.route,'home');assert(ids.examReady.hidden);assert.deepEqual(left,['rich','ready']);
});
