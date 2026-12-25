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
