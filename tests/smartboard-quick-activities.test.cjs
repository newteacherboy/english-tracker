const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('ingilizce/tahta/remote.js','utf8');
const context={window:{}};
vm.runInNewContext(source.replace('window.dmBoardRemote={phone,board};','window.dmBoardRemote={buildRound,questionWords};'),context);
const {buildRound,questionWords}=context.window.dmBoardRemote;
const wordBank=count=>Array.from({length:count},(_,n)=>({ingilizce:'Word '+n,turkce:'Kelime '+n}));
const signatures=round=>Array.from(round,question=>question.signature);

test('matching covers the unit without word reuse when enough pairs exist and preserves a round on revisit',()=>{
  const bank=questionWords(wordBank(44));
  const target={game:'match',round:'round-one'};
  const one=buildRound(bank,target,[]);
  assert.equal(new Set(one.flatMap(question=>question.left.map(word=>word.key))).size,40);
  assert.equal(new Set(signatures(one)).size,10);
  assert.deepEqual(signatures(buildRound(bank,target,[])),signatures(one));
  const two=buildRound(bank,{...target,round:'round-two'},signatures(one));
  assert.equal(signatures(two).some(key=>signatures(one).includes(key)),false);
});

test('matching uses distinct meanings and no immediate set repeat in a small unit',()=>{
  const bank=questionWords([...wordBank(4),{ingilizce:'WORD 0',turkce:'Kelime 99'},{ingilizce:'Word 99',turkce:'kelime 1'}]);
  assert.equal(bank.length,4);
  const sets=signatures(buildRound(bank,{game:'match',round:'small-unit'},[]));
  assert.equal(new Set(sets).size,4);
  assert.ok(sets.slice(1).every((set,n)=>set!==sets[n]));
});

test('quiz, word and quick activities use fresh prompts first and keep exactly one correct choice',()=>{
  const bank=questionWords(wordBank(20));
  for(const game of ['quiz','word','quick']){
    const first=buildRound(bank,{game,round:'round-one'},[]);
    const second=buildRound(bank,{game,round:'round-two'},signatures(first));
    assert.equal(signatures(second).some(key=>signatures(first).includes(key)),false);
    for(const question of [...first,...second]){
      assert.equal(new Set(question.choices).size,4);
      const answer=game==='quiz'?question.word.ingilizce:question.word.turkce;
      assert.equal(question.choices.filter(choice=>choice===answer).length,1);
    }
  }
});
