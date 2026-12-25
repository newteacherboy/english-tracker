// Run ONLY against a disposable/staging project with separately provisioned test identities.
// Never log credentials or bank bodies. This script does not mutate the database.
import assert from 'node:assert/strict';
const url=new URL(process.env.DM_STAGING_URL||'https://invalid.example');
assert.equal(process.env.DM_STAGING_CONFIRMED,'1','Explicit staging confirmation is required');
assert.equal(url.protocol,'https:');assert.equal(url.pathname,'/');assert.equal(url.search,'');assert.equal(url.hash,'');
assert.notEqual(url.hostname,'nxfqlutulxqzqgwewssd.supabase.co','Production is forbidden');
assert(url.hostname.endsWith('.supabase.co'),'Use the exact staging Supabase project URL');
const key=process.env.DM_STAGING_PUBLISHABLE_KEY,admin=process.env.DM_STAGING_ADMIN_TOKEN,teacher=process.env.DM_STAGING_NONADMIN_TOKEN,expired=process.env.DM_STAGING_EXPIRED_TOKEN;
assert(key&&admin&&teacher&&expired,'Supply staging publishable key and three independent test sessions');
assert.equal(new Set([admin,teacher,expired]).size,3);
async function request(credential,payload={}){
 const r=await fetch(new URL('/rest/v1/rpc/dm_exam_bank',url),{method:'POST',cache:'no-store',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({credential,operation:'list',payload})});
 return r.json();
}
for(const credential of ['', 'invalid-fixture-credential',teacher,expired]){
 const r=await request(credential,{richProgram:'standard'});assert.equal(r.ok,false);assert(!r.richPractice&&!r.richPrograms);
}
const initial=await request(admin);assert.equal(initial.ok,true);assert(initial.practice);assert.equal(initial.richPractice,null);
const expected=process.env.DM_STAGING_EXPECT_ENABLED==='1';
assert.deepEqual(new Set(initial.richPrograms),new Set(expected?['standard','cyd']:[]));
for(const p of ['standard','cyd']){
 const r=await request(admin,{richProgram:p});assert.equal(r.ok,true);
 if(expected){assert.equal(r.richPractice.program??'standard',p);assert(r.richPractice.groups.length>0)}else assert.equal(r.richPractice,null);
}
const invalid=await request(admin,{richProgram:'all'});assert.equal(invalid.ok,false);assert(!invalid.richPractice);
const direct=await fetch(new URL('/rest/v1/exam_rich_practice?select=program',url),{headers:{apikey:key,Authorization:'Bearer '+key,'Accept-Profile':'dm_private'}});
assert(!direct.ok,'Private table must not be accessible through Data API');
console.log('Stage RPC access, disabled/active delivery, program isolation and private table denial passed.');
