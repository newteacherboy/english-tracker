import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

import {arcadeRewards} from '../supabase/functions/diji-api/arcade-rewards.mjs';
import {arcadeRounds,buyKafaPower} from '../supabase/functions/diji-api/arcade-rounds.mjs';
import {createPitch,matchSeed,matchSteps,replayKafa,stepSeconds} from '../ingilizce/papi-kafa-kupasi/pitch.mjs';

const run='01234567-1111-1111-1111-111111111111';
const winningControls='I'.repeat(60).concat('A'.repeat(60)).repeat(matchSteps/120);
const noJokers=[null,null];
const actor={student_id:'5c45d8e8-c8af-4c10-9edf-237d1f9df20a'};
const json=(body,status=200)=>({body,status});

function currentWinningControls(id,power=null){
  const player={side:1},rival={side:-1},ball={},scores=[0,0];
  const pitch=createPitch({player,rival,ball,level:1,seed:matchSeed(id),marketPower:power,effects:{goal(index){
    scores[index]++;
    pitch.kickoff((scores[0]+scores[1])%2?-1:1);
  }}});
  pitch.kickoff(1);
  let transcript='';
  for(let i=0;i<matchSteps;i++){
    const distance=ball.x-player.x;
    const controls=(Math.abs(distance-35)<6?0:distance<35?1:2)+(distance>=-8&&distance<68?8:0);
    transcript+=String.fromCharCode(65+controls);
    pitch.step(controls,(matchSteps-i-1)*stepSeconds);
  }
  return transcript;
}

test('browser and server simulate the same complete match',async()=>{
  const paths=['../ingilizce/papi-kafa-kupasi/pitch.mjs','../supabase/functions/diji-api/kafa-pitch.mjs'];
  const [browser,server]=await Promise.all(paths.map(path=>readFile(new URL(path,import.meta.url),'utf8')));
  assert.equal(browser,server);
  assert.deepEqual(replayKafa(1,run,{controls:currentWinningControls(run),jokers:noJokers}),[11,5]);
  assert.equal(replayKafa(1,run,{controls:winningControls.slice(1),jokers:noJokers}),null);
  assert.equal(replayKafa(1,run,{controls:winningControls,jokers:[{word:'goal',answer:'gol',power:'unknown'},null]}),null);
});

test('pay each win and reject retries, losses, draws and incomplete matches',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-08T19:00:00Z')});
  const rematchRun='01234567-2222-4222-8222-222222222222';
  const matchIds=[run,rematchRun];
  t.mock.method(crypto,'randomUUID',()=>matchIds.shift());
  const ledger=new Set();
  const db={async rpc(name,args){
    assert.equal(name,'dm_arcade_xp_claim');
    let xp=0;
    for(const receipt of args.p_receipts){
      if(ledger.has(receipt.key))continue;
      ledger.add(receipt.key);
      xp+=receipt.xp;
    }
    return {data:{xp}};
  }};
  const rounds=arcadeRounds('test-key');
  const started=await rounds.start(db,json,{game:'kafa',level:1},actor);
  assert.equal(started.status,200);
  const entry={game:'kafa',ticket:started.body.ticket,controls:winningControls,jokers:noJokers,xp:500};
  assert.equal(await rounds.validate(entry,actor),null);
  t.mock.timers.tick(45000);
  assert.equal(await rounds.validate(entry,{student_id:'another-account'}),null);
  const results=await arcadeRewards(db,json,{entries:[entry,{...entry,controls:'A'.repeat(matchSteps)},{...entry,controls:'A'}]},actor,rounds);
  assert.equal(results.body.xp,150);
  assert.deepEqual(results.body.rejectedIndices,[1,2]);
  const retry=await arcadeRewards(db,json,{entries:[entry]},actor,rounds);
  assert.equal(retry.body.xp,0);
  assert.deepEqual(retry.body.rejectedIndices,[]);
  const rematch=await rounds.start(db,json,{game:'kafa',level:1},actor);
  assert.equal(rematch.body.run,rematchRun);
  t.mock.timers.tick(45000);
  const drawingControls='B'.repeat(120).concat('A'.repeat(120)).repeat(matchSteps/240);
  assert.deepEqual(replayKafa(1,rematchRun,{controls:drawingControls,jokers:noJokers}),[0,0]);
  const draw=await arcadeRewards(db,json,{entries:[{...entry,ticket:rematch.body.ticket,controls:drawingControls}]},actor,rounds);
  assert.equal(draw.body.xp,0);
  const secondWin=await arcadeRewards(db,json,{entries:[{...entry,ticket:rematch.body.ticket}]},actor,rounds);
  assert.equal(secondWin.body.xp,150);
  assert.equal(ledger.size,2);
});


test('normal and lob shots lift off the turf, and a squeezed ball escapes above both players',()=>{
  const simulate=(controls,setup)=>{
    const player={side:1},rival={side:-1},ball={};
    const pitch=createPitch({player,rival,ball,level:1,seed:12});
    pitch.kickoff(1);
    setup(player,rival,ball);
    pitch.step(controls,38);
    return {ball,player,rival};
  };
  const atFoot=(player,rival,ball)=>Object.assign(ball,{x:player.x+37,y:390,vx:0,vy:0});
  assert.ok(simulate(8,atFoot).ball.vy<-220);
  assert.ok(simulate(16,atFoot).ball.vy<-450);
  const squeezed=simulate(2,(player,rival,ball)=>{
    player.x=475;rival.x=503;
    Object.assign(ball,{x:487,y:383,vx:0,vy:0});
  });
  assert.ok(squeezed.rival.x-squeezed.player.x>=62);
  assert.ok(squeezed.ball.y<squeezed.player.y-80);
  assert.ok(squeezed.ball.vy<0);
});

test('market uses the server price, charges once on retry and binds the power to the reward replay',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-12T10:00:00Z')});
  t.mock.method(crypto,'randomUUID',()=>run);
  const wallet={altin:65};
  const rounds=arcadeRounds('market-key',{
    readWallet:async()=>wallet,
    updateEconomy:async(_owner,apply)=>{
      const result=apply(wallet);
      return result.hata?result:{...result,ok:true,y:wallet};
    }
  });
  const body={game:'kafa',level:1,physicsVersion:2,power:'rocket',purchaseId:'33333333-4444-4555-8666-777777777777',purchaseAt:Date.now(),price:1};
  const bought=await rounds.start({},json,body,actor);
  assert.equal(bought.body.gold,21);
  assert.equal((await rounds.market(json,actor)).body.gold,21);
  const again=await rounds.start({},json,body,actor);
  assert.equal(again.body.ticket,bought.body.ticket);
  assert.equal(wallet.altin,21);
  const changed=await rounds.start({},json,{...body,power:'chip'},actor);
  assert.equal(changed.status,400);
  const exceeds=await rounds.start({},json,{...body,purchaseId:'44444444-4444-4555-8666-777777777777'},actor);
  assert.equal(exceeds.status,400);
  assert.equal(wallet.altin,21);
  t.mock.timers.tick(45000);
  const controls=currentWinningControls(run,'rocket');
  const entry={game:'kafa',ticket:bought.body.ticket,controls,jokers:noJokers,power:'freeze'};
  assert.ok(await rounds.validate(entry,actor));
  assert.equal(await rounds.validate(entry,{student_id:'another-account'}),null);
  assert.equal(buyKafaPower({altin:0},{id:body.purchaseId,issued:Date.now(),power:'rocket',level:1}).hata,'Bu güç için yeterli altının yok.');
});

test('duel finish accepts only a completed participant transcript and replays with no bought power',async()=>{
  const {submitKafaDuel}=await import('../supabase/functions/diji-api/kafa-duel.mjs');
  const host={role:'student',student_id:actor.student_id};
  const game={id:run,host_id:host.student_id,guest_id:'guest',status:'matched',kafa_host_started_at:new Date(Date.now()-45_000).toISOString()};
  const db={
    from(){return {select(){return this},eq(){return this},async maybeSingle(){return {data:game}}}},
    async rpc(name,args){return {data:{name,args}}}
  };
  const body={duel:run,controls:currentWinningControls(run),jokers:noJokers,goals:999,power:'rocket'};
  const result=await submitKafaDuel(db,json,body,host);
  assert.equal(result.body.name,'dm_kafa_duel_score');
  assert.equal(result.body.args.p_goals,11);
  assert.equal(result.body.args.p_conceded,5);
  assert.equal((await submitKafaDuel(db,json,body,{role:'student',student_id:'stranger'})).status,404);
  assert.equal((await submitKafaDuel(db,json,body,{role:'student',student_id:'guest'})).status,409);
  assert.equal((await submitKafaDuel(db,json,{...body,controls:'x'.repeat(matchSteps)},host)).status,400);
});
