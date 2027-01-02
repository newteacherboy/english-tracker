import test from 'node:test';
import assert from 'node:assert/strict';
import {consumable,canVerifyConsumable,replayMatches} from './consumables.mjs';
test('gold SKUs retain current amounts',()=>{for(const n of [1000,3000,7500])assert.deepEqual(consumable('diji_gold_'+n),{kind:'gold',amount:n});});
test('energy SKUs are explicit and exact',()=>{for(const n of [20,60,150])assert.deepEqual(consumable('diji_energy_'+n),{kind:'energy',amount:n}); for(const s of ['__proto__','constructor','diji_energy_999','diji_gold_150'])assert.equal(consumable(s),null);});
test('energy is fail-closed, even in sandbox unless enabled',()=>{for(const opts of [{},{sandboxOnly:true},{energySandboxEnabled:true},{sandboxOnly:false,energySandboxEnabled:true}])assert.equal(canVerifyConsumable('diji_energy_20',opts),false);assert.equal(canVerifyConsumable('diji_energy_20',{sandboxOnly:true,energySandboxEnabled:true}),true);assert.equal(canVerifyConsumable('diji_gold_1000'),true);});
test('consumed receipts can only be retried by original account and SKU',()=>{const row={owner_id:'a',sku:'diji_gold_1000'};assert.equal(replayMatches(row,{actor:'a',sku:row.sku}),true);assert.equal(replayMatches(row,{actor:'b',sku:row.sku}),false);assert.equal(replayMatches(row,{actor:'a',sku:'diji_gold_3000'}),false);assert.equal(replayMatches(null,{actor:'a',sku:row.sku}),false);});
