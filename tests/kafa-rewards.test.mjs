import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

import {arcadeRewards} from '../supabase/functions/diji-api/arcade-rewards.mjs';
import {arcadeRounds} from '../supabase/functions/diji-api/arcade-rounds.mjs';
import {matchSteps,replayKafa} from '../ingilizce/papi-kafa-kupasi/pitch.mjs';

const run='01234567-1111-1111-1111-111111111111';
const winningControls='I'.repeat(60).concat('A'.repeat(60)).repeat(matchSteps/120);
const noJokers=[null,null];
const actor={student_id:'5c45d8e8-c8af-4c10-9edf-237d1f9df20a'};
const json=(body,status=200)=>({body,status});

test('browser and server simulate the same complete match',async()=>{
  const paths=['../ingilizce/papi-kafa-kupasi/pitch.mjs','../supabase/functions/diji-api/kafa-pitch.mjs'];
  const [browser,server]=await Promise.all(paths.map(path=>readFile(new URL(path,import.meta.url),'utf8')));
  assert.equal(browser,server);
  assert.deepEqual(replayKafa(1,run,{controls:winningControls,jokers:noJokers}),[4,1]);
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
