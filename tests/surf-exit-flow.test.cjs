const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('ingilizce/papi-dalga-sorfu.js','utf8');
const rounds=src.slice(src.indexOf('  const TIMED_SURF_SECONDS'),src.indexOf('  function useSurfMistake'))+
 src.slice(src.indexOf('  function useSurfMistake'),src.indexOf('  }',src.indexOf('    return true;',src.indexOf('  function useSurfMistake')))+3);
const surfViewport={teamEntry:true,surfW:300,surfH:500,surfDpr:1,surfHud:null,surfLast:null};
test('Surf keeps movement and controls responsive during reward verification while the next question remains playable',async()=>{
 const step=src.slice(src.indexOf('  function step(ts)'),src.indexOf('  function onKeyDown(e)'));
 const close=src.slice(src.indexOf('  function requestExit()'),src.indexOf('  function close()'));
 const state={running:true,paused:false,elapsed:0,lastFrame:0,lane:0,laneX:0,tilt:0,speed:.5,distance:0,timeLeft:20,shieldTime:5,shakeTime:0,landSquash:0,jumpY:0,jumpVy:0,wordsCaught:0,palms:[{z:.5}],objects:[{type:'log',lane:0,z:.14,hit:false}],spawnTimer:.01,ripples:[],spawnsSinceShield:0};
 let frames=0,renderDt=0,spawns=0,ended=0,closed=0,confirm,collisions=0;const notices=[];
 const dom={textContent:'',style:{},classList:{toggle(){},add(){},remove(){}}};
 const ctx={...surfViewport,state,root:{querySelector:()=>dom},document:{hidden:false},window:{devicePixelRatio:1,dmConfirmGameExit:c=>confirm=c,dmNoticeSurface:{gameReward:r=>notices.push(r)}},exitPending:false,exitRuns:[{token:'t',owner:'learner',confirmedXp:5,settled:Promise.resolve()}],rewardDrain:Promise.resolve(),surfToken:()=>'t',who:()=>'learner',canvas:{width:300,height:500,getBoundingClientRect:()=>({width:300,height:500})},ctx:{setTransform(){}},rewardSession:{pending:true},BASE_SPEED:.5,MAX_SPEED:1,ROUND_SECONDS:20,requestAnimationFrame:()=>++frames,rafId:0,renderScene:(c,w,h,dt)=>renderDt=dt,project:()=>({x:0,y:0,scale:1}),emitBoardSpray(){},sfx:{carve(){},jump(){},land(){},hit(){collisions++}},spawnNextSingle:()=>spawns++,endGame:()=>ended++,showToast(){},spawnBurst(){},isPremium:()=>false,togglePause:()=>state.paused=!state.paused,close:()=>closed++};
 vm.createContext(ctx);vm.runInContext(rounds+'\n'+step+'\n'+close,ctx);
 vm.runInContext('step(16);moveLane(1);triggerJump()',ctx);
 assert(state.distance>0);assert(renderDt>0);assert(state.timeLeft<20);assert(state.shieldTime<5);assert.equal(spawns,1);assert.equal(collisions,0);assert.equal(ended,0);assert.equal(state.lane,1);assert(state.jumpVy>0);
 state.objects=[];ctx.rewardSession.pending=false;vm.runInContext('step(32)',ctx);assert(state.timeLeft<20);assert(spawns>0);assert(renderDt>0);
 vm.runInContext('requestExit()',ctx);assert(state.paused);assert(confirm.message.includes('XP korunur'));confirm.onStay();assert(!state.paused);assert.equal(closed,0);vm.runInContext('requestExit()',ctx);await confirm.onExit();assert.equal(closed,1);assert.equal(notices.length,1);assert.equal(notices[0].xp,5);await confirm.onExit();assert.equal(notices.length,1);
});


function instantFixture(teamEntry=true){
 const calls=[],resolvers=[],effects=[],node={textContent:''};
 const q=n=>({id:'question-'+n,en:'word'+n,correctPick:0,options:['right'+n,'wrong'+n]});
 const session={token:'token',owner:'learner',runId:'surf-run',question:q(1),questions:[q(2),q(3)],
  answered:new Set(),pending:false,pendingCount:0,closed:false,waiting:false,confirmedXp:0,settled:Promise.resolve()};
 const state={running:true,objects:[],wordsCaught:0,streak:0,bestStreak:0,laneX:0,xp:0};
 const ctx={teamEntry,rewardSession:session,state,root:{querySelector:()=>node},rewardCall:(op,t,p)=>new Promise(resolve=>{calls.push(p);resolvers.push(resolve)}),
  surfToken:()=>'token',who:()=>'learner',window:{dmApplyRewardState:()=>effects.push('wallet')},
  canvas:{getBoundingClientRect:()=>({width:390,height:844})},project:()=>({x:0,y:0,scale:1}),
  sfx:{good:()=>effects.push('good'),wrong:()=>effects.push('wrong')},spawnBurst(){},emitBoardSpray(){},
  showToast:()=>effects.push('toast'),nextWord:()=>effects.push('next'),
  endGame:reason=>{effects.push(reason);state.running=false;}};
 vm.createContext(ctx);
 vm.runInContext(rounds+'\n'+src.slice(src.indexOf('  function receiveQuestions('),src.indexOf('  function adStatus(')),ctx);
 return {ctx,session,state,calls,resolvers,effects,q};
}
test('correct response and next word are immediate even before the network request starts',async()=>{
 const f=instantFixture();
 const pending=f.ctx.verifyCatch({type:'buoy',pick:0,question:f.session.question});
 assert.deepEqual(f.effects,['good','toast','next']);
 assert.equal(f.session.question.id,'question-2');
 assert.equal(f.state.wordsCaught,1);
 assert.equal(f.state.xp,0,'XP stays authoritative until acknowledgment');
 await new Promise(setImmediate);
 assert.equal(f.calls.length,1);
 f.resolvers[0]({ok:true,correct:true,runXp:5,question:f.q(2),questions:[f.q(3),f.q(4)],yo:{}});
 await pending;
 assert.equal(f.state.xp,5);
 assert.equal(f.session.question.id,'question-2','ack never rewinds the displayed question');
 assert.deepEqual(Array.from(f.session.questions,q=>q.id),['question-3','question-4']);
 assert.equal(f.effects.filter(x=>x==='good').length,1);
});
test('wrong next choice fails immediately while the previous correct answer is still saving',async()=>{
 const f=instantFixture();
 const priorQuestion=f.session.question;
 const first=f.ctx.verifyCatch({type:'buoy',pick:0,question:priorQuestion});
 f.ctx.verifyCatch({type:'buoy',pick:1,question:priorQuestion});
 assert.equal(f.state.running,true,'buoy from the previous question never counts as an answer');
 const second=f.ctx.verifyCatch({type:'buoy',pick:1,question:f.session.question});
 assert.equal(f.state.running,false);
 assert(f.effects.includes('wrong'));
 assert(f.effects.some(x=>x.includes('Yanlış kelime!')));
 await new Promise(setImmediate);
 assert.equal(f.calls.length,1,'requests are sent in question order');
 f.resolvers[0]({ok:true,correct:true,runXp:5,question:f.q(2),questions:[f.q(3)]});
 await first;await new Promise(setImmediate);
 assert.equal(f.calls[1].questionId,'question-2');
 f.resolvers[1]({ok:true,correct:false,runXp:5,question:null});
 await second;
 assert.equal(f.session.confirmedXp,5);
 assert.equal(f.session.pending,false);
});
test('depleted lookahead gives immediate feedback and resumes when the buffer is replenished',async()=>{
 const f=instantFixture();f.session.questions=[];
 const pending=f.ctx.verifyCatch({type:'buoy',pick:0,question:f.session.question});
 assert(f.effects.includes('good'));assert(f.session.waiting);
 await new Promise(setImmediate);
 f.resolvers[0]({ok:true,correct:true,runXp:5,question:f.q(2),questions:[f.q(3)]});
 await pending;
 assert.equal(f.session.waiting,false);assert.equal(f.session.question.id,'question-2');
 assert.equal(f.effects.filter(x=>x==='next').length,1);
});
test('obstacles and current answers still collide while old buoys drift off-screen',()=>{
 const step=src.slice(src.indexOf('  function step(ts)'),src.indexOf('  function moveLane('));
 const isCurrent=src.slice(src.indexOf('  function isCurrentBuoy('),src.indexOf('  function renderScene('));
 let collisions=0, answers=0;
 const oldQuestion={id:'previous'},question={id:'current'};
 const oldBuoy={type:'buoy',lane:0,z:.125,question:oldQuestion,hit:false};
 const newBuoy={type:'buoy',lane:0,z:.125,question,hit:false};
 const node={textContent:'',style:{},classList:{toggle(){},remove(){}}};
 const state={running:true,paused:false,lastFrame:0,lane:0,laneX:0,tilt:0,speed:.5,distance:0,
  elapsed:0,wordsCaught:0,timeLeft:20,shieldTime:5,shakeTime:0,landSquash:0,jumpY:0,jumpVy:0,
  palms:[],objects:[oldBuoy,newBuoy,{type:'log',lane:0,z:.125,hit:false}],spawnTimer:1};
 const ctx={...surfViewport,state,rewardSession:{pending:true,waiting:false,question},root:{querySelector:()=>node},document:{hidden:false},
  window:{devicePixelRatio:1},canvas:{width:300,height:500,getBoundingClientRect:()=>({width:300,height:500})},
  ctx:{setTransform(){}},BASE_SPEED:.5,MAX_SPEED:1,ROUND_SECONDS:20,requestAnimationFrame(){},rafId:0,
  project:()=>({x:0,y:0,scale:1}),emitBoardSpray(){},sfx:{shieldSave:()=>collisions++},endGame(){},verifyCatch:()=>answers++,spawnBurst(){},showToast(){},
  spawnNextSingle(){},renderScene(){}};
 vm.createContext(ctx);vm.runInContext(rounds+'\n'+isCurrent+step+';step(16)',ctx);
 assert.equal(collisions,1);
 assert.equal(answers,1);
 assert(state.objects.includes(oldBuoy));
 assert(oldBuoy.z<.12,'the old buoy keeps moving past Papi without counting as an answer');
 assert.equal(oldBuoy.hit,false);
 for(let ts=32;ts<=700;ts+=16)vm.runInContext(`step(${ts})`,ctx);
 assert(!state.objects.includes(oldBuoy),'the old buoy leaves using the normal off-screen cleanup');
});

test('Surf schedules voice independently and ignores audio events after pause',()=>{
 const voice=src.slice(src.indexOf('  let surfUtterance'),src.indexOf('  /* ===== DOM OVERLAY'));
 const timers=[],ducking=[];
 let cancels=0;
 const synth={speak(line){ctx.window.dmCurrentUtterance=line;},cancel(){cancels++;}};
 const ctx={state:{running:true,paused:false},muted:false,voiceSerial:0,voiceTimer:0,
  setTimeout:fn=>timers.push(fn),clearTimeout(){},duckMusic:value=>ducking.push(value),
  window:{SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},speechSynthesis:synth}};
 vm.createContext(ctx);
 vm.runInContext(voice,ctx);
 ctx.speakWord('apple');
 assert.equal(ctx.window.dmCurrentUtterance,undefined);
 timers[0]();
 const line=ctx.window.dmCurrentUtterance;
 assert.equal(line.text,'apple');
 line.onstart();
 assert.equal(ducking.at(-1),true);
 ctx.state.paused=true;
 ctx.stopSurfVoice();
 assert.equal(cancels,1);
 line.onstart();
 assert.equal(ducking.at(-1),false);
});

test('personal Surf gives one first-tour retry and advances after five correct catches',async()=>{
 const f=instantFixture(false);
 const question=f.session.question;
 f.ctx.verifyCatch({type:'buoy',pick:1,question});
 assert(f.state.running);
 assert.equal(f.calls.length,0,'first wrong choice does not close the official run');
 f.state.wordsCaught=4;
 const saved=f.ctx.verifyCatch({type:'buoy',pick:0,question});
 assert.equal(vm.runInContext('tour',f.ctx),2);
 assert.equal(vm.runInContext('tourTime',f.ctx),60);
 await new Promise(setImmediate);
 f.resolvers[0]({ok:true,correct:true,runXp:5,question:f.q(2)});
 await saved;
});
