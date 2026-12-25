import test from 'node:test';import assert from 'node:assert/strict';
import {availableRichPrograms,requestRichProgram,createRichLoadGate} from '../ingilizce/exam-rich-transport.mjs';
const fixture=program=>({program,term:1,exam:2,status:'editorial-draft',groups:[{id:"synthetic"}],scenarios:{}});
test('availability requires successful server response and only known program IDs',()=>{
 assert.deepEqual(availableRichPrograms({ok:true,richPrograms:['cyd','bad','standard','cyd']}),['standard','cyd']);
 for(const r of [null,{richPrograms:['standard']},{ok:false,richPrograms:['cyd']},{ok:true,richPrograms:'cyd'}])assert.deepEqual(availableRichPrograms(r),[]);
});
test('one explicit program request, no credentials or alternate bank in client payload',async()=>{
 const bank=fixture('cyd');const result=await requestRichProgram(async(op,payload)=>{assert.equal(op,'list');assert.deepEqual(payload,{richProgram:'cyd'});return {ok:true,richPrograms:['standard','cyd'],richPractice:bank}},'cyd');
 assert.equal(result,bank);
});
test('unauthorized, disabled, malformed or mixed program responses fail closed',async()=>{
 for(const response of [{ok:false,richPractice:fixture('cyd')},{ok:true,richPrograms:[],richPractice:fixture('cyd')},{ok:true,richPrograms:['cyd'],richPractice:fixture('standard')},{ok:true,richPrograms:['cyd'],richPractice:{...fixture('cyd'),status:'published'}},{ok:true,richPrograms:['cyd']}])await assert.rejects(requestRichProgram(async()=>response,'cyd'));
 let called=false;await assert.rejects(requestRichProgram(async()=>{called=true},'all'));assert.equal(called,false);
});
test('stale responses, changed account, import, disposal cannot restore preview',()=>{
 let authorized=true;const gate=createRichLoadGate(()=>authorized);
 const a=gate.begin(),b=gate.begin();assert.equal(gate.current(a),false);assert.equal(gate.current(b),true);
 gate.invalidate();assert.equal(gate.current(b),false);const c=gate.begin();authorized=false;assert.equal(gate.current(c),false);assert.throws(()=>gate.begin());
 authorized=true;const d=gate.begin();gate.dispose();assert.equal(gate.current(d),false);assert.throws(()=>gate.begin());
});
