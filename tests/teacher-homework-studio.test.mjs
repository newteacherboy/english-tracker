import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const context = vm.createContext({window:{}});
vm.runInContext(readFileSync(new URL('../ingilizce/teacher-homework-studio.js', import.meta.url),'utf8'), context);
const validate = context.dmHomeworkValidate;
const today = '2026-12-25';
const valid = {grade:5,branch:'A',label:'Haftalık tekrar',mode:'rotate',topics:['topic-1'],code:null,start:'2026-12-25',end:'2027-01-22',time:'16:00',duration:3,days:[1],holidays:[],approval:true,remind:false};
test('valid rotate, weak and annual plans keep the existing payload',()=>{
  assert.equal(validate(valid,today),'');
  assert.equal(validate({...valid, mode:'weak'},today),'');
  assert.equal(validate({...valid,mode:'annual',code:'P01',topics:[null,'topic-1']},today),'');
});
test('rejects missing class, blank label, unknown mode and empty topics',()=>{
  for(const patch of [{branch:''},{label:' '},{mode:'bad'},{topics:[]},{topics:[null]},{mode:'annual'}]) assert.notEqual(validate({...valid,...patch},today),'');
});
test('rejects invalid dates, reversed period, past end, time and duration',()=>{
  for(const patch of [{start:'2026-02-30'},{end:'2026-12-24'},{start:'2027-02-01'},{time:'24:00'},{time:'23:56'},{duration:0},{duration:1.5},{duration:31}]) assert.notEqual(validate({...valid,...patch},today),'');
});
test('rejects no weekdays, invalid holiday, no eligible day, and too-short reminder',()=>{
  for(const patch of [{days:[]},{days:[9]},{holidays:['2027-02-30']},{end:'2026-12-26'},{end:'2026-12-28',holidays:['2026-12-28']},{duration:1,remind:true}]) assert.notEqual(validate({...valid,...patch},today),'');
});
test('existing plans started in the past can be edited while the period is active',()=>{
  assert.equal(validate({...valid,start:'2026-12-01'},today),'');
});
test('verified annual matching uses exact week description and unique catalog target; changed rows remain blank',()=>{
 const week={hafta:1,aciklama:"Karakter isimleri (Marie, Maskman, Monty) ve tanışma kalıpları (Hello, Goodbye, What's your name?)."};
 const catalog=[{id:'welcome',level:'A1',category:'comm',topic_name:'Greetings and introductions — Selamlaşma ve Tanışma'}];
 const plan={code:'P01',weeks:[week,{hafta:2,aciklama:'Unverified text'}]};
 let rows=context.dmHomeworkSuggest(plan,catalog,1,3);
 assert.equal(rows[0].id,'welcome');assert.equal(rows[1].id,null);assert.equal(rows[2].id,null);
 assert.equal(context.dmHomeworkSuggest({...plan,code:'unknown'},catalog,1,1)[0].id,null);
 assert.equal(context.dmHomeworkSuggest(plan,[...catalog,{...catalog[0],id:'duplicate'}],1,1)[0].id,null);
 assert.equal(context.dmHomeworkSuggest(plan,catalog,2,1)[0].id,null);
});
test('first eligible annual send is relative to program start, skipping blank slots and holidays',()=>{
 const p={...valid,mode:'annual',code:'P01',start:'2026-12-28',end:'2027-01-18',days:[1],topics:[null,'topic-1','topic-2',null],holidays:['2027-01-04']};
 assert.equal(context.dmHomeworkFirstDate(p,today),'2027-01-11');
 assert.equal(context.dmHomeworkFirstDate({...p,topics:[null,null,null,null]},today),null);
 assert.equal(context.dmHomeworkFirstDate({...valid,start:'2026-12-28',end:'2027-01-18'},today),'2026-12-28');
});
test('server limit of 480 calendar days is enforced by editor',()=>assert.notEqual(validate({...valid,end:'2028-12-25'},today),''));
test('reopening the content tool can load the script again without redeclaration error',()=>{
 assert.doesNotThrow(()=>vm.runInContext(readFileSync(new URL('../ingilizce/teacher-homework-studio.js',import.meta.url),'utf8'),context));
});
