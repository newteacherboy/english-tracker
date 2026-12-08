import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {arcadeReceipt} from '../supabase/functions/diji-api/arcade-rewards.mjs';
import banks from '../supabase/functions/diji-api/arcade-words.json' with {type:'json'};

test('arcade verification uses the same answers as both games', () => {
 for (const [game, folder] of [['vinc','papi-vinc-operatoru'],['balikci','papi-kelime-avi']]) {
   const page = readFileSync(new URL('../ingilizce/'+folder+'/index.html',import.meta.url),'utf8');
   assert.deepEqual(JSON.parse(page.match(/^const wordBank=(.+);$/m)[1]),banks[game]);
 }
});
test('crane computes the fixed placement and build awards from the verified answer', () => {
 const placement={game:'vinc',level:0,step:20,answer:banks.vinc[0][20][1]};
 assert.deepEqual(arcadeReceipt({...placement,xp:999999}),{key:'arcade:vinc:0:20',game:'vinc',xp:35});
 assert.equal(arcadeReceipt({...placement,answer:'yanlış'}),null);
 assert.equal(arcadeReceipt({...placement,step:63}),null);
 assert.equal(arcadeReceipt({...placement,step:21,answer:banks.vinc[0][7][1]}).xp,5);
});
test('fishing requires eight distinct correct answers and grants a fixed chapter award', () => {
 const answers=banks.balikci[1].slice(0,8);
 assert.deepEqual(arcadeReceipt({game:'balikci',level:1,answers}),{key:'arcade:balikci:1',game:'balikci',xp:46});
 assert.equal(arcadeReceipt({game:'balikci',level:1,answers:Array(8).fill(answers[0])}),null);
 assert.equal(arcadeReceipt({game:'balikci',level:1,answers:answers.slice(0,7)}),null);
});
