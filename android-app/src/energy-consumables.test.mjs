import test from 'node:test';
import assert from 'node:assert/strict';
import {createBilling} from './billing.js';
const make=(ready=false)=>{
 const calls=[], purchases=[];
 const win={document:{},sessionStorage:{getItem:()=> 'session'},localStorage:{getItem:()=>null},fetch:async(_,opts)=>{
   const body=JSON.parse(opts.body);calls.push(body);
   return {ok:true,json:async()=>({ok:true,role:'student',canBuy:true,accountRef:'ref',energySandboxReady:ready,paidEnergy:20})};
 },prompt:()=>null,dispatchEvent:()=>{},CustomEvent:class{}};
 const plugin={getProducts:async({ids})=>({products:ids.map(id=>({id,price:'₺19,99'}))}),purchase:async(x)=>{purchases.push(x);return {canceled:true}}};
 return {api:createBilling({plugin,win,endpoint:'https://example.invalid'}),calls,purchases};
};
test('gold catalog remains available, energy catalog closed by default',async()=>{const {api}=make();assert.equal((await api.goldProducts()).length,3);assert.deepEqual(await api.energyProducts(),[]);await assert.rejects(api.buyEnergy('diji_energy_20'),/Öğrenci/);});
test('sandbox enables only genuine catalogue SKUs and retains parental gate',async()=>{const {api,purchases}=make(true);assert.deepEqual((await api.energyProducts()).map(x=>x.id),['diji_energy_20','diji_energy_60','diji_energy_150']);await assert.rejects(api.buyEnergy('diji_gold_1000'),/başlatılamadı/);assert.deepEqual(await api.buyEnergy('diji_energy_20'),{canceled:true});assert.equal(purchases.length,0);});
