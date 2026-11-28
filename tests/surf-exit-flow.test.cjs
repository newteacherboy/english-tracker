const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('ingilizce/papi-dalga-sorfu.js','utf8');
test('Surf keeps movement and controls responsive during reward verification without consuming next question time',()=>{
 const step=src.slice(src.indexOf('  function step(ts)'),src.indexOf('  function onKeyDown(e)'));
 const close=src.slice(src.indexOf('  function requestExit()'),src.indexOf('  function close()'));
 const state={running:true,paused:false,elapsed:0,lastFrame:0,lane:0,laneX:0,tilt:0,speed:.5,distance:0,timeLeft:20,shieldTime:5,shakeTime:0,landSquash:0,jumpY:0,jumpVy:0,wordsCaught:0,palms:[{z:.5}],objects:[{type:'log',lane:0,z:.14,hit:false}],spawnTimer:.01,ripples:[],spawnsSinceShield:0};
 let frames=0,renderDt=0,spawns=0,ended=0,closed=0,confirm,collisions=0;
 const dom={textContent:'',style:{},classList:{toggle(){},add(){},remove(){}}};
 const ctx={state,root:{querySelector:()=>dom},document:{hidden:false},window:{devicePixelRatio:1,dmConfirmGameExit:c=>confirm=c},canvas:{width:300,height:500,getBoundingClientRect:()=>({width:300,height:500})},ctx:{setTransform(){}},rewardSession:{pending:true},BASE_SPEED:.5,MAX_SPEED:1,ROUND_SECONDS:20,requestAnimationFrame:()=>++frames,rafId:0,renderScene:(c,w,h,dt)=>renderDt=dt,project:()=>({x:0,y:0,scale:1}),emitBoardSpray(){},sfx:{carve(){},jump(){},land(){},hit(){collisions++}},spawnNextSingle:()=>spawns++,endGame:()=>ended++,showToast(){},spawnBurst(){},isPremium:()=>false,togglePause:()=>state.paused=!state.paused,close:()=>closed++};
 vm.createContext(ctx);vm.runInContext(step+'\n'+close,ctx);
 vm.runInContext('step(16);moveLane(1);triggerJump()',ctx);
 assert(state.distance>0);assert(renderDt>0);assert.equal(state.timeLeft,20);assert.equal(state.shieldTime,5);assert.equal(spawns,0);assert.equal(collisions,0);assert.equal(ended,0);assert.equal(state.lane,1);assert(state.jumpVy>0);
 state.objects=[];ctx.rewardSession.pending=false;vm.runInContext('step(32)',ctx);assert(state.timeLeft<20);assert(spawns>0);assert(renderDt>0);
 vm.runInContext('requestExit()',ctx);assert(state.paused);assert(confirm.message.includes('XP korunur'));confirm.onStay();assert(!state.paused);assert.equal(closed,0);vm.runInContext('requestExit()',ctx);confirm.onExit();assert.equal(closed,1);
});
