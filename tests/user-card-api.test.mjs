import {test} from 'node:test';
import assert from 'node:assert/strict';
import {userCard,leagueWeek,currentStreak} from '../supabase/functions/diji-api/user-card.mjs';
import '../supabase/functions/diji-api/progression-catalog.js';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const now=new Date('2026-11-12T22:00:00Z');
function fixture({visible=true,guest=false,failed=false,level=18,xp=900,totalXp=12000,liveLevel=null}={}){
 const calls=[];
 const student={id:'friend',username:'Ece',role:'student',status:'approved',profile:guest?{teacher_portal_guest:true}:{},streak:999};
 const db={from(table){const call={table,filters:[]};calls.push(call);const q={select(s){call.select=s;return q},eq(k,v){call.filters.push([k,v]);return q},or(s){call.or=s;return q},is(){return q},order(){return q},limit(n){call.limit=n;return q},maybeSingle(){return run()},then(a,b){return run().then(a,b)}};async function run(){return {error:failed?'unavailable':null,data:table==='students'?student:table==='energy_transactions'?[]:call.select.includes('karakter')?{karakter:{cins:'k',s:{}},totalXp}:[{key_name:'member_login:2026-11-13'},{key_name:'streak_shield:2026-11-12'},{key_name:'energy_daily:2026-11-11'}]}}return q},rpc(op,args){calls.push({op,args});return Promise.resolve({data:xp})}};
 return {calls,call:(target='Ece')=>userCard(db,{target,viewer:'me',filterStudents:async rows=>visible?rows:[],publicParticipant:()=>true,level:liveLevel||(()=>level),now})};
}
test('one member only; current league, actual consecutive streak, no private fields or global badge queries',async()=>{const f=fixture(),d=await f.call();assert.equal(d.league,'super');assert.equal(d.streak,3);assert.equal(d.level,18);assert.equal(d.name,'Ece');assert(!('profile' in d));assert(!('totalXp' in d));assert.deepEqual(f.calls.find(x=>x.table==='students').filters,[['username','Ece'],['role','student'],['status','approved']]);for(const c of f.calls.filter(x=>['extra_data','energy_transactions'].includes(x.table)))assert(c.filters.some(([k,v])=>k==='student_id'&&v==='friend'));assert(!f.calls.some(x=>['badges','teacher_reports'].includes(x.table)));assert.equal(f.calls.find(x=>x.op==='dm_competitive_xp').args.week,'2026-11-09');});
test('privacy and guest exclusion happen before extra data queries',async()=>{for(const opts of [{visible:false},{guest:true}]){const f=fixture(opts);assert.equal((await f.call()).status,404);assert.equal(f.calls.length,1);}});
test('invalid names and query errors fail closed',async()=>{const f=fixture();assert.equal((await f.call('')).status,400);assert.equal(f.calls.length,0);await assert.rejects(fixture({failed:true}).call(),/alınamadı/);});
test('league thresholds match weekly league and no league before level five',async()=>{for(const [level,xp,league] of [[4,3000,null],[5,3000,'yerel'],[10,749,'yerel'],[10,750,'super'],[15,1800,'sampiyon']])assert.equal((await fixture({level,xp}).call()).league,league);});
test('Istanbul week rollover and streak gaps, duplicate evidence and shields',()=>{assert.equal(leagueWeek(new Date('2026-11-15T21:01:00Z')),'2026-11-16');assert.equal(currentStreak([{key_name:'member_login:2026-11-13'},{key_name:'energy_daily:2026-11-13'},{key_name:'member_login:2026-11-11'}],[],now),1);assert.equal(currentStreak([],[{created_at:'2026-11-12T22:00:00Z'}],now),1);});

test('profile card and learner app agree at every XP boundary through level 100',async()=>{
 const server=globalThis.DijiProgressionCatalog;
 const browser={};runInNewContext(readFileSync('ingilizce/progression-catalog.js','utf8'),browser);
 const client=browser.DijiProgressionCatalog;
 assert.equal(server.thresholds.length,100);
 assert.deepEqual(server.thresholds,Array.from(client.thresholds));
 for(let i=0;i<100;i++){
  const xp=server.thresholds[i];
  assert.equal(server.level(xp),i+1);
  if(i>0)assert.equal(server.level(xp-1),i);
 }
 for(const n of [40,41,42,43,100]){
  const d=await fixture({totalXp:server.thresholds[n-1],liveLevel:server.level}).call();
  assert.equal(d.level,n);
 }
 assert.equal(server.level(99999999),100);
});
