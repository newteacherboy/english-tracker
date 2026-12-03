import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import { parentCenterAPI } from '../supabase/functions/diji-api/parent-center.mjs';

const studentId = '11111111-1111-4111-8111-111111111111';
const otherId = '22222222-2222-4222-8222-222222222222';
const request = {method: 'POST'};
const json = (body, status = 200) => ({body, status});
const rate = async () => null;

test('a student without an e-mail address gets the same code until choosing to renew it', async () => {
 let stored,writes=0;
 const hash=value=>createHash('sha256').update(value).digest('hex');
 const db={from(table){
  assert.equal(table,'dm_parent_access_codes');
  let change=null;
  const query={
   select(){
    if(!change)return query;
    stored={...stored,...change};writes++;
    return {data:[{seed:stored.seed}]};
   },
   eq:()=>query,
   limit:async()=>({data:stored?[stored]:[]}),
   upsert(value){change=value;return query;},
   update(value){change=value;return query;},
  };
  return query;
 }};
 const api=parentCenterAPI({
  db,json,hash,secret:'test',
  auth:async(_req,body)=>body.t==='personal'?{role:'student',student_id:studentId}:null,
  eligibleForParentCode:()=>true,
 });
 const get=extra=>api.handle(request,'parentStudentAccessCode',{t:'personal',studentId:otherId,...extra},rate,'test-ip');
 const {body:{code}}=await get();
 assert.match(code,/^[2-9A-HJ-NP-Z]{12}$/);
 assert.equal(stored.student_id,studentId);
 assert.equal(stored.code_hash,hash('test|parent-center|access:'+code));
 assert.equal((await get()).body.code,code);
 assert.equal(writes,1);
 const renewed=(await get({renew:true})).body.code;
 assert.notEqual(renewed,code);
 assert.equal((await get()).body.code,renewed);
 assert.equal(writes,2);
 assert.equal((await api.handle(request,'parentStudentAccessCode',{},rate,'test-ip')).status,401);
});

test('code login normalizes typed codes and hashes the session before redemption', async () => {
 const calls = [];
 const api = parentCenterAPI({
  db: {async rpc(name, args) {calls.push([name, args]);return {data: calls.length === 1};}},
  json, hash: async value => 'hash:' + value, secret: 'test',
 });
 const result = await api.handle(request, 'parentCodeLogin', {code: '2345-abcd-efgh'}, rate, 'test-ip');
 assert.equal(result.status, 200);
 assert.deepEqual(calls[0], ['dm_parent_redeem_access_code', {p_code_hash: 'hash:test|parent-center|access:2345ABCDEFGH', p_token_hash: 'hash:' + result.body.token}]);
 assert.equal((await api.handle(request, 'parentCodeLogin', {code: '2345ABCDEFGH'}, rate, 'test-ip')).status, 403);
 assert.equal((await api.handle(request, 'parentSignup', {}, rate, 'test-ip')).status, 410);
});

test('a code session cannot open another child or create a student session', async () => {
 const reads = [];
 const records = {
  dm_parent_sessions: [{parent_id: 'parent', expires_at: 'infinity'}],
  dm_parents: [{id: 'parent', code_student_id: studentId, verified_at: new Date().toISOString()}],
 };
 const api = parentCenterAPI({
  db: {from(table) {
   reads.push(table);
   const query = {select: () => query, eq: () => query, limit: async () => ({data: records[table]})};
   return query;
  }},
  json, hash: async value => value, secret: 'test', issueSession: () => assert.fail('unexpected student session'),
 });
 const body = {parentToken: 'x'.repeat(72), studentId: otherId};
 assert.match((await api.handle(request, 'parentDashboard', body, rate, 'test-ip')).body.mesaj, /erişim yetkin yok/);
 for(const operation of ['parentSwitchStudent', 'parentLink']){
  assert.equal((await api.handle(request, operation, {...body, studentId}, rate, 'test-ip')).status, 403);
 }
 assert(reads.every(table => table === 'dm_parent_sessions' || table === 'dm_parents'));
});

test('a parent homework request returns only the scoped student’s current assignments and completion', async () => {
 const reads=[];
 const records={
  dm_parent_sessions:[{parent_id:'parent',expires_at:'infinity'}],
  dm_parents:[{id:'parent',code_student_id:studentId,verified_at:new Date().toISOString()}],
  dm_parent_links:[{student_id:studentId}],
  students:[{id:studentId,class_no:8,branch:'I',teacher_id:'teacher-1',status:'approved'}],
  assignments:[
   {id:1,class_no:8,branch:'ı',teacher_id:'teacher-1',kind:'ders',title:'The Red Scarf',payload:{contentType:'hikaye'},due_date:'2026-12-03'},
   {id:2,class_no:8,branch:'i',teacher_id:'teacher-1',title:'Another branch'},
   {id:3,class_no:8,branch:'',teacher_id:'admin',kind:'ders',title:'General assignment'},
   {id:4,class_no:8,branch:'ı',teacher_id:'teacher-2',title:'Another teacher'},
  ],
  assignment_status:[{assignment_id:1,score:80,stars:2,done_at:'2026-12-03T17:45:00Z'}],
 };
 const api=parentCenterAPI({
  db:{from(table){
   let fields=[];
   const data=()=>({data:records[table].map(row=>Object.fromEntries(fields.filter(key=>key in row).map(key=>[key,row[key]])))});
   const q={select:columns=>{fields=columns==='*'?Object.keys(records[table][0]):columns.split(',');return q;},eq:(key,value)=>{reads.push([table,key,value]);return q;},order:()=>q,limit:async()=>data(),in:async(key,values)=>{reads.push([table,key,values]);return data();}};
   return q;
  }},
  getAssignmentAdminIds:async()=>new Set(['admin']),json,hash:async value=>value,secret:'test',
 });
 const body={parentToken:'x'.repeat(72),studentId};
 const result=await api.handle(request,'parentHomeworks',body,rate,'test-ip');
 assert.equal(result.status,200);
 assert.deepEqual(result.body.homeworks.map(({id,kind,done})=>({id,kind,done})),[{id:1,kind:'hikaye',done:true},{id:3,kind:'ders',done:false}]);
 assert.equal(result.body.homeworks[0].stars,2);
 assert(reads.some(([table,key,value])=>table==='assignments'&&key==='active'&&value===true));
 assert(reads.some(([table,key,value])=>table==='assignment_status'&&key==='student_id'&&value===studentId));
 const before=reads.length;
 const denied=await api.handle(request,'parentHomeworks',{...body,studentId:otherId},rate,'test-ip');
 assert.match(denied.body.mesaj,/erişim yetkin yok/);
 assert(!reads.slice(before).some(([table])=>table==='assignments'));
});
