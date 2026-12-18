import assert from 'node:assert/strict';import {verifyRun} from '../../supabase/functions/papi-efsane/engine.js';
assert.equal(verifyRun(1,1,[['fire',0],['shield',0],['fire',0]]).won,true);
assert.equal(verifyRun(1,1,[['fire',0],['fire',0]]),null);
assert.equal(verifyRun(1,1,[['fire',0],['shield',0],['fire',0],['pass']]),null);
assert.equal(verifyRun(1,1,[['sun',0]]),null);
assert.equal(verifyRun(1,1,[['fire',1],['pass']]),null);
assert.equal(verifyRun(1,1,Array.from({length:10},()=>['pass'])),null);
console.log('Replay tests passed');
