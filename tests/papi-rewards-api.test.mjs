// [17 Kas 2026] papi-rewards: yalnız geçerli öğrenci oturumu, yalnız bilinen eylemler; sayım ve ödül RPC'de.
// [24 Kas 2026] Sürpriz Yumurta kaldırıldı: yumurta eylemleri reddedilir ve veritabanına gidilmez.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {papiRewardsHandler,ACTIONS} from '../supabase/functions/papi-rewards/handler.ts';
function db({role='student',expires=Date.now()+60000,teacherAccess=null,username='ada',status='approved',rpcData={ok:true,feathers:2}}={}){
 const calls=[],reads=[];
 const row=(table)=>{reads.push(table);return {select:()=>({eq:()=>({maybeSingle:async()=>table==='portal_sessions'
  ?{data:{role,student_id:'s1',expires_at:new Date(expires).toISOString(),teacher_portal_access_id:teacherAccess},error:null}
  :{data:{id:'s1',username,role:'student',status,frozen_at:null},error:null}})})};};
 return {calls,reads,from:row,rpc:async(name,args)=>{calls.push([name,args]);return {data:rpcData,error:null};}};
}
const req=(body,token='tok')=>new Request('https://x.test/papi-rewards',{method:'POST',headers:{'x-diji-token':token,'content-type':'application/json'},body:JSON.stringify(body)});
test('daily gift and shield actions use the session student, while feathers are retired',async()=>{
 const d=db(),h=papiRewardsHandler(d);
 const retired=await h(req({action:'tuy'}));
 assert.equal((await retired.json()).retired,true);
 assert.deepEqual(d.calls,[]);
 for(const action of ['daily_status','daily_claim','shield_use']){
  assert.equal((await h(req({action,actor:'someone-else'}))).status,200);
  assert.deepEqual(d.calls.at(-1),['dm_daily_energy_shield',{actor:'s1',action}]);
 }
});
test('removed egg actions are refused without touching the database',async()=>{
 assert.deepEqual([...ACTIONS],['tuy','daily_status','daily_claim','shield_use']);
 const d=db(),h=papiRewardsHandler(d);
 for(const action of ['yumurta','yumurta_cat'])assert.equal((await h(req({action}))).status,400);
 assert.equal(d.calls.length,0);assert.equal(d.reads.length,0);
});
test('unknown actions, missing or expired tokens, teacher portal sessions and demo accounts are refused',async()=>{
 assert.equal((await papiRewardsHandler(db())(req({action:'gold'}))).status,400);
 assert.equal((await papiRewardsHandler(db())(req({action:'daily_status'},''))).status,401);
 assert.equal((await papiRewardsHandler(db({expires:Date.now()-1}))(req({action:'daily_status'}))).status,401);
 assert.equal((await papiRewardsHandler(db({teacherAccess:'g1'}))(req({action:'daily_status'}))).status,401);
 assert.equal((await papiRewardsHandler(db({role:'teacher'}))(req({action:'daily_status'}))).status,401);
 const demo=db({username:'dijimedu_demo'});assert.equal((await papiRewardsHandler(demo)(req({action:'daily_status'}))).status,403);assert.equal(demo.calls.length,0);
});
