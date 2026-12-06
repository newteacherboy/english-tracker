import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {createMatch,replayMatch,MAX_STEPS} from '../ingilizce/papi-kafa-kupasi/match-engine.mjs';

function play(seed,maskAt){
 const match=createMatch(seed,1),inputs=[],answers=[];
 let previous=0;
 while(!match.ended&&match.steps<MAX_STEPS){
  if(match.quiz){
   const {options,answer}=match.quiz;
   const pick=options.indexOf(answer);
   answers.push([pick,0]);
   assert.equal(match.resolveQuiz(pick,0),true);
  }
  const mask=maskAt(match);
  if(mask!==previous){inputs.push([match.steps,mask]);previous=mask;}
  match.step(mask);
 }
 assert.equal(match.ended,true);
 return {inputs,answers,scores:match.scores};
}
test('a complete match replays to the same score with its two recorded joker choices',()=>{
 const seed=5;
 const run=play(seed,({ball,player})=>(ball.x>player.x+20?2:ball.x<player.x-35?1:0)|8|(ball.y<player.y-60?4:0));
 assert.ok(run.scores[0]>run.scores[1]);
 assert.deepEqual(replayMatch(seed,1,run.inputs,run.answers),run.scores);
 assert.equal(run.answers.length,2);
});
test('replay rejects missing answers, invalid powers and overlapping input steps',()=>{
 const seed=432;
 const {inputs,answers}=play(seed,()=>10);
 assert.equal(replayMatch(seed,1,inputs,[]),null);
 assert.equal(replayMatch(seed,1,inputs,[[answers[0][0],-1],answers[1]]),null);
 assert.equal(replayMatch(seed,1,[[0,8],[0,10]],answers),null);
 assert.equal(replayMatch(seed,1,[[0,48]],answers),null);
 assert.equal(replayMatch(seed,1,[[MAX_STEPS,8]],answers),null);
});
