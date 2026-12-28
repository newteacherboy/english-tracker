const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{stripTypeScriptTypes}=require('node:module');
const src=fs.readFileSync(__dirname+'/../supabase/functions/diji-api/index.ts','utf8');
const authCode=stripTypeScriptTypes(src.slice(src.indexOf('async function auth('),src.indexOf('/* [v4.0]')), {mode:'transform'});
function fixture() {
 const session={id:'session',role:'teacher',teacher_id:'t1',student_id:null,expires_at:'2099-01-01',last_seen_at:new Date().toISOString(),teacher_portal_access_id:'g1',teacher_portal_version:2};
 const grant={id:'g1',teacher_id:'t1',student_id:'s1',state:'approved',branch_status:'english',version:2};
 const teacher={username:'teacher_one',active:true,is_admin:false};
 const student={status:'approved',email_verified_at:null};
 const pupil={role:'student',teacher_id:'t1',status:'approved'};
 const tables={portal_sessions:session,teacher_portal_access:grant,teachers:teacher,smartboard_pairings:{status:'claimed',board_expires_at:'2099-01-01'}};
 const db={from(table){let id;return {select(){return this},eq(k,v){id=v;return this},maybeSingle:async()=>({data:table==='students'?(id==='s1'?student:pupil):tables[table],error:null}),delete(){return this},update(){return this}}}};
 const auth=new Function('supabase','sha256','loginData','isDemoTeacherGrant','isClassroomGuest',authCode+';return auth;')(db,async()=> 'hashed',r=>r.data,()=>false,()=>false);
 const run=()=>auth({headers:new Headers()},{t:'test-token'},new URLSearchParams());
 return {session,grant,teacher,student,pupil,run};
}
test('approved unverified teacher session opens the real portal without another code',async()=>{
 const f=fixture();assert.equal((await f.run()).role,'teacher');
 f.student.email_verified_at='2026-12-28';assert.equal((await f.run()).role,'teacher');
});
test('unverified teachers can use their own classroom preview, never another teacher pupil',async()=>{
 const f=fixture();f.session.role='student';f.session.student_id='pupil';assert.equal((await f.run()).role,'student');
 f.pupil.teacher_id='other';assert.equal(await f.run(),null);
});
test('pending, revoked, mismatched, frozen, and expired grants remain denied',async()=>{
 for(const mutate of [
 f=>f.grant.state='pending',f=>f.grant.state='revoked',f=>f.grant.version=3,
 f=>f.grant.branch_status='other',f=>f.student.status='rejected',f=>f.student.frozen_at='2026-12-28',
 f=>f.teacher.active=false,f=>f.teacher.frozen_at='2026-12-28',f=>f.session.teacher_id='other',
 f=>f.session.expires_at='2000-01-01'
 ]){const f=fixture();mutate(f);assert.equal(await f.run(),null);}
});
test('smartboard still requires email confirmation for ordinary teachers',async()=>{
 const f=fixture();f.session.session_scope='smartboard';f.session.smartboard_pairing_id='pair';
 assert.equal(await f.run(),null);f.student.email_verified_at='2026-12-28';assert.equal((await f.run()).role,'teacher');
});
