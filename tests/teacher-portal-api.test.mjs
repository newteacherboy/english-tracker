import {test} from 'node:test';import assert from 'node:assert/strict';
import {teacherPortalAPI,portalOperationAllowed,ownerTeacher} from '../supabase/functions/diji-api/teacher-portal.mjs';
import {DEMO_ID,DEMO_TEACHER_ID} from '../supabase/functions/diji-api/demo-account.ts';
const hash=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex');
async function fixture(){const digest=await hash('server-secret|teacher-portal|123456'),calls=[];
 const tables={teacher_portal_access:[{id:'grant',student_id:'personal',teacher_id:'teacher-one',state:'approved',branch_status:'english',version:3,code_digest:digest}],teachers:[{id:'teacher-one',username:'TeacherOne',active:true},{id:'owner-admin',username:'teacher',is_admin:true,active:true}],students:[{id:'personal',username:'TeacherOne',email:'one@example.test',email_verified_at:'2026-10-24',status:'approved'},{id:'alice',username:'Alice',email:'alice@example.test',teacher_id:'teacher-one',status:'approved'},{id:'bob',username:'Bob',teacher_id:'teacher-two',status:'approved'}],teacher_portal_guests:[],teacher_branch_resume_sessions:[],extra_data:[]};
 const db={from(table){const filters=[];let changes,columns;const result=single=>{let rows=(tables[table]||[]).filter(x=>filters.every(f=>f(x)));if(columns?.includes('totalXp:value->totalXp'))rows=rows.map(row=>({student_id:row.student_id,totalXp:row.value?.totalXp??null}));return {data:single?rows[0]??null:rows};};const q={select(value){columns=value;return this},update(values){changes=values;return this},upsert(values,options){
 const keys=options.onConflict.split(','),row=tables[table].find(x=>keys.every(k=>x[k]===values[k]));
 if(!row)tables[table].push({...values,...(table==='teacher_portal_access'?{id:'new-grant',state:'pending',version:1}:{})});else if(!options.ignoreDuplicates)Object.assign(row,values);
 return Promise.resolve({data:null,error:null});
 },or(){filters.push(x=>x.profile?.teacher_portal_guest!==true);return this},eq(k,v){filters.push(x=>x[k]===v);return this},is(k,v){filters.push(x=>(x[k]??null)===v);return this},gt(){return this},gte(){return this},order(){return this},limit(){return this},in(k,values){filters.push(x=>values.includes(x[k]));return this},maybeSingle(){return Promise.resolve(result(true))},then(r,j){const rows=result(false);if(changes)for(const row of rows.data)Object.assign(row,changes);return Promise.resolve({...rows,error:null}).then(r,j)}};return q;},async rpc(name,args){calls.push({name,args});if(name==='dm_teacher_signup_code'){const row=tables.teacher_portal_access.find(x=>x.id===args.grant_id);if(!row||row.code_digest)return {data:false};row.code_digest=args.new_digest;row.code_sent_at='2026-12-27T00:00:00Z';return {data:true};}if(name==='dm_teacher_branch_declare'){const row=tables.teacher_portal_access.find(x=>args.p_admin?x.id===args.p_grant:x.student_id===args.p_student);if(!row||!args.p_admin&&row.branch_status&&row.branch_status!=='pending'&&row.branch_status!==args.p_choice)return {error:{message:'invalid'}};row.branch_status=args.p_choice;return {data:{branchStatus:row.branch_status,teacherAccount:row.branch_status!=='other',state:row.state}};}if(name==='dm_teacher_portal_decide'){const row=tables.teacher_portal_access.find(x=>x.id===args.grant_id);if(row){row.state=args.decision;if(args.decision==='approved'&&!row.teacher_id){row.teacher_id='teacher-auto-'+row.id;tables.teachers.push({id:row.teacher_id,username:'AutoTeacher',active:true});}}return {data:{studentId:row?.student_id}};}if(name==='dm_teacher_portal_guest'){const id='classroom-self';tables.students.push({id,username:args.guest_alias+' · Öğretmen Denemesi',teacher_id:'teacher-one',status:'approved',profile:{teacher_portal_guest:true}});return {data:id};}return {data:true};}};
 const api=teacherPortalAPI({db,json:(d,status=200)=>new Response(JSON.stringify(d),{status}),hash,hashPassword:async s=>'hash:'+s,verifyPassword:async()=>false,issueSession:async(...args)=>{calls.push({session:args});return 'signed-session'},mailShell:(_,html)=>html,escape:s=>s,queue:async m=>calls.push({mail:m}),welcome:async s=>calls.push({welcome:s}),codeKey:'server-secret'});
 const teacher={role:'teacher',teacher_id:'teacher-one',teacher_portal_access_id:'grant',teacher_portal_version:3};
 return {api,calls,tables,teacher,async run(op,b={},a=null){const r=await api.handle(op,b,a,'POST');return {status:r.status,data:await r.json()};}};
}
test('only authenticated exact teacher owner can manage approvals, including other administrators',async()=>{const f=await fixture();assert.equal(ownerTeacher({role:'student',ogretmenKullanici:'teacher',yonetici:true}),false);for(const a of [null,{role:'teacher',ogretmenKullanici:'OtherAdmin',yonetici:true},f.teacher])assert.equal((await f.run('teacherPortalDecide',{id:'grant',decision:'approved',ogretmenKullanici:'teacher'},a)).status,403);assert.equal(f.calls.length,0);});
test('login uses a keyed digest, allows unverified teachers with flag, rejects invalid/inactive/frozen identities and issues scoped session',async()=>{const f=await fixture();assert.equal((await f.run('teacherPortalLogin',{code:'123abc'})).status,400);assert.equal((await f.run('teacherPortalLogin',{code:'000000'})).status,401);const ok=await f.run('teacherPortalLogin',{code:'123456'});assert.equal(ok.data.token,'signed-session');assert.equal(ok.data.emailVerified,true);assert.deepEqual(f.calls[0].session,['teacher',undefined,'teacher-one',{teacher_portal_access_id:'grant',teacher_portal_version:3}]);f.tables.students[0].email_verified_at=null;const unverified=await f.run('teacherPortalLogin',{code:'123456'});assert.equal(unverified.status,200);assert.equal(unverified.data.emailVerified,false);f.tables.students[0].frozen_at='2026-12-27';assert.equal((await f.run('teacherPortalLogin',{code:'123456'})).status,403);f.tables.students[0].frozen_at=null;f.tables.students[0].email_verified_at='yes';f.tables.teachers[0].active=false;assert.equal((await f.run('teacherPortalLogin',{code:'123456'})).status,403);});
test('participant selection binds only the owned pupil and never trusts supplied actor, role or teacher ID',async()=>{const f=await fixture();const bad=await f.run('teacherPortalParticipant',{studentId:'bob',teacher_id:'teacher-two',role:'teacher'},f.teacher);assert.equal(bad.status,403);assert.equal(f.calls.length,0);const ok=await f.run('teacherPortalParticipant',{studentId:'alice',actor:'bob'},f.teacher);assert.equal(ok.data.name,'Alice');assert.equal(f.calls[0].session[1],'alice');assert.equal(f.calls[0].session[3].teacher_portal_access_id,'grant');});
test('code changes need the current secret and never return a plaintext code',async()=>{const f=await fixture();assert.equal((await f.run('teacherPortalChangeCode',{currentCode:'000000',code:'999999'},f.teacher)).status,403);assert.equal(f.calls.length,0);const ok=await f.run('teacherPortalChangeCode',{currentCode:'123456',code:'999999'},f.teacher);assert.equal(ok.status,200);assert.equal(f.calls[0].name,'dm_teacher_portal_code');assert.equal(f.calls[0].args.new_digest,await hash('server-secret|teacher-portal|999999'));assert.ok(!JSON.stringify(ok.data).includes('999999'));});
test('classroom participant operations cannot modify personal accounts, admin access, shops or parkur',()=>{for(const [op,b]of [['kisiselBilgiGuncelle',{}],['sifreGuncelle',{}],['teacherPortalDecide',{}],['buyuSeviyeTamamla',{}],['ekonomi',{is:'karakterAl'}],['ekVeriKaydet',{anahtar:'placement_start_v1'}]])assert.equal(portalOperationAllowed(op,b),false,op);for(const [op,b]of [['verifiedGameStart',{}],['seviyeOyunOdulu',{}],['enerjiDegistir',{}],['companionDialogueAnswer',{}],['dersKonuDetayGetir',{}],['ekVeriKaydet',{anahtar:'yo'}]])assert.equal(portalOperationAllowed(op,b),true,op);});
test('owner code uses a private salted digest and requires the active exact owner',async()=>{
 const f=await fixture(),g={id:'owner-grant',student_id:null,teacher_id:'owner-admin',state:'approved',version:1};
 g.code_digest='owner:'+await hash(g.id+'|teacher-portal-owner|'+'87654321');f.tables.teacher_portal_access.push(g);
 const owner=f.tables.teachers.find(t=>t.id==='owner-admin');
 assert.equal((await f.run('teacherPortalLogin',{code:'87654321'})).status,200);
 assert.equal(f.calls[0].session[2],'owner-admin');assert.equal(f.calls[0].session[3].teacher_portal_access_id,'owner-grant');
 assert.equal((await f.run('teacherPortalLogin',{code:'87654320'})).status,401);
 owner.is_admin=false;assert.equal((await f.run('teacherPortalLogin',{code:'87654321'})).status,401);
 owner.is_admin=true;owner.frozen_at='2026-10-25';assert.equal((await f.run('teacherPortalLogin',{code:'87654321'})).status,401);
});
test('a null-linked grant never upgrades a regular teacher to owner',async()=>{
 const f=await fixture();f.tables.teacher_portal_access[0].student_id=null;
 assert.equal((await f.run('teacherPortalAppearance',{},f.teacher)).status,403);
});
test('short guest names return the exact three-letter guidance before any account is created',async()=>{
 for(const guestName of ['A','Al','  Al  ']){const f=await fixture(),r=await f.run('teacherPortalParticipant',{guestName},f.teacher);assert.equal(r.status,400);assert.equal(r.data.mesaj,'En az 3 harf girin.');assert.equal(f.calls.length,0);}
 const f=await fixture();await f.run('teacherPortalParticipant',{guestName:'Ali'},f.teacher);assert.equal(f.calls[0]?.name,'dm_teacher_portal_guest');
});

test('guest participants from every teacher stay outside member selectors and cannot be selected as pupils',async()=>{
 const f=await fixture();f.tables.students.push({id:'guest',username:'Ali · Misafir a1b2c3d4',profile:{teacher_portal_guest:true},teacher_id:'teacher-one',status:'approved',role:'student'});f.tables.students[1].role='student';
 const list=await f.run('teacherPortalStudents',{},f.teacher);assert(!list.data.items.some(s=>s.id==='guest'));assert(list.data.items.some(s=>s.id==='alice'));
 const denied=await f.run('teacherPortalParticipant',{studentId:'guest'},f.teacher);assert.equal(denied.status,403);assert.equal(f.calls.length,0);
});

test('self play uses the authenticated teacher name and a hidden classroom identity, never a supplied pupil',async()=>{const f=await fixture();const r=await f.run('teacherPortalParticipant',{self:true,studentId:'bob',guestName:'Forged teacher'},f.teacher);assert.equal(r.status,200);assert.equal(r.data.self,true);assert.equal(r.data.displayName,'TeacherOne');assert.equal(r.data.preview,true);const guest=f.calls.find(x=>x.name==='dm_teacher_portal_guest');assert.equal(guest.args.guest_alias,'TeacherOne');assert.equal(guest.args.is_preview,true);assert.equal(f.calls.find(x=>x.session).session[1],'classroom-self');assert.equal((await f.run('teacherPortalParticipant',{self:true})).status,403);});

test('teacher registration activates English teacher grant immediately and issues one-time code',async()=>{
 const f=await fixture(),actor={role:'student',student_id:'alice'},student=f.tables.students[1];
 student.phone='05551234567';student.school='Amasya · Merkez · Örnek Ortaokulu';
 assert.equal((await f.run('teacherPortalStatus',{offerOnly:true},actor)).data.teacherAccount,false);
 const code=await f.api.trackSignup('alice');
 assert.match(code,/^\d{6}$/);
 const grant=f.tables.teacher_portal_access.find(row=>row.student_id==='alice');
 assert.equal(grant.state,'approved');assert.equal(grant.branch_status,'english');
 assert.equal(grant.code_digest,await hash('server-secret|teacher-portal|'+code));
 const after=await f.run('teacherPortalStatus',{offerOnly:true},actor);
 assert.equal(after.data.teacherAccount,true);assert.equal(after.data.codeReady,true);assert.equal(after.data.state,'approved');
 assert.equal((await f.run('teacherPortalLogin',{code})).status,200,'signup code can enter portal directly');
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,200,'personal session can enter portal directly');
 assert.equal(await f.api.trackSignup('alice'),null,'signup retry never leaks existing code');
 assert.equal(f.tables.teacher_portal_access.filter(row=>row.student_id==='alice').length,1);
});
test('approved account may enter using only its own personal session, even before email verification',async()=>{
 const f=await fixture();const personal={role:'student',student_id:'personal'};
 const entered=await f.run('teacherPortalEnter',{student_id:'alice'},personal);
 assert.equal(entered.status,200);assert.equal(entered.data.token,'signed-session');assert.equal(entered.data.emailVerified,true);
 assert.equal(f.calls[0].session[3].teacher_portal_access_id,'grant');
 assert.equal((await f.run('teacherPortalEnter',{}, {role:'student',student_id:'bob'})).status,403);
 f.tables.students[0].email_verified_at=null;
 const unverifiedEnter=await f.run('teacherPortalEnter',{},personal);
 assert.equal(unverifiedEnter.status,200);assert.equal(unverifiedEnter.data.emailVerified,false);
 f.tables.students[0].frozen_at='2026-12-27';
 assert.equal((await f.run('teacherPortalEnter',{},personal)).status,403);
 f.tables.students[0].frozen_at=null;f.tables.students[0].email_verified_at='2026-10-24';
 f.tables.teachers[0].active=false;
 assert.equal((await f.run('teacherPortalEnter',{},personal)).status,403);
});
test('demo enters its own approved teacher workspace without a code or personal email, and can return',async()=>{
 const f=await fixture();
 const personal=f.tables.students[0],grant=f.tables.teacher_portal_access[0];
 personal.id=DEMO_ID;personal.username='dijimedu_demo';personal.email_verified_at=null;grant.student_id=DEMO_ID;
 grant.teacher_id=DEMO_TEACHER_ID;f.tables.teachers[0].id=DEMO_TEACHER_ID;f.teacher.teacher_id=DEMO_TEACHER_ID;
 const actor={role:'student',student_id:DEMO_ID};
 const status=await f.run('teacherPortalStatus',{offerOnly:true},actor);
 assert.equal(status.data.state,'approved');assert.equal(status.data.codeReady,true);
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,200);
 assert.equal(f.calls.at(-1).session[2],DEMO_TEACHER_ID);
 assert.equal((await f.run('teacherPortalPersonalSession',{},f.teacher)).data.name,'dijimedu_demo');
 assert.equal(f.calls.at(-1).session[1],DEMO_ID);
 // Supplying the demo UUID in a body never upgrades another account.
 assert.equal((await f.run('teacherPortalEnter',{student_id:DEMO_ID},{role:'student',student_id:'bob'})).status,403);
 personal.frozen_at='2026-11-14';
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,403);
 assert.equal((await f.run('teacherPortalPersonalSession',{},f.teacher)).status,403);
 personal.frozen_at=null;grant.state='revoked';
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,403);
});
test('an existing pending applicant can complete missing school details without a duplicate grant',async()=>{
 const f=await fixture(),actor={role:'student',student_id:'alice'},student=f.tables.students[1];
 student.school='Örnek Ortaokulu';student.phone='05551234567';
 f.tables.teacher_portal_access.push({student_id:'alice',state:'pending',branch_status:'english'});
 const offer=(await f.run('teacherPortalStatus',{offerOnly:true},actor)).data;
 assert.equal(offer.offer,true);
 assert.equal(offer.school.school,student.school);
 assert.equal((await f.run('teacherPortalApply',{confirm:true},actor)).status,400);
 assert.equal((await f.run('teacherPortalApply',{confirm:true,englishTeacher:true,city:'Amasya',district:'Merkez'},actor)).data.state,'approved');
 assert.equal(student.school,'Amasya · Merkez · Örnek Ortaokulu');
 assert.equal(f.tables.teacher_portal_access.filter(row=>row.student_id==='alice').length,1);
});

test('owner approval emails the teacher once with verification and code-login instructions',async()=>{
 const f=await fixture();
 const owner={role:'teacher',teacher_id:'teacher-one',ogretmenKullanici:'teacher',yonetici:true};
 f.tables.teacher_portal_access[0].state='pending';
 const result=await f.run('teacherPortalDecide',{id:'grant',decision:'approved'},owner);
 assert.equal(result.status,200);
 assert.equal(result.data.approvalMailQueued,true);
 assert.equal(f.tables.teacher_portal_access[0].state,'approved');
 const sent=f.calls.filter(x=>x.mail).map(x=>x.mail);
 assert.equal(sent.length,1);
 assert.equal(sent[0].to_email,'one@example.test');
 assert.match(sent[0].subject,/Öğretmen onayınız tamamlandı/);
 assert.match(sent[0].text_body,/Öğretmen Girişi/);
 assert.match(sent[0].text_body,/e-posta adresinizi de doğrulamış/);
 assert.ok(!sent[0].text_body.includes('123456'),'do not leak saved code in email');
 const again=await f.run('teacherPortalDecide',{id:'grant',decision:'approved'},owner);
 assert.equal(again.status,200);
 assert.equal(f.calls.filter(x=>x.mail).length,1,'repeated approval is idempotent');
});

test('teacher Parkur switch issues a normal learner session for the teacher-linked student only',async()=>{
 const f=await fixture();
 const response=await f.run('teacherPortalPersonalSession',{studentId:'bob',username:'Alice'},f.teacher);
 assert.equal(response.status,200);
 assert.equal(response.data.name,'TeacherOne');
 assert.equal(response.data.role,'ogrenci');
 assert.equal(f.calls.find(x=>x.session)?.session[0],'student');
 assert.equal(f.calls.find(x=>x.session)?.session[1],'personal');
 assert.equal(f.calls.find(x=>x.session)?.session[3],undefined,'personal token has no teacher preview grant');

 const forged=await f.run('teacherPortalPersonalSession',{studentId:'personal'},{...f.teacher,teacher_id:'other'});
 assert.equal(forged.status,403);
 f.tables.teacher_portal_access[0].state='revoked';
 assert.equal((await f.run('teacherPortalPersonalSession',{},f.teacher)).status,403);
 f.tables.teacher_portal_access[0].state='approved';
 f.tables.students[0].email_verified_at=null;
 assert.equal((await f.run('teacherPortalPersonalSession',{},f.teacher)).status,200);
 f.tables.students[0].frozen_at='2026-12-27';
 assert.equal((await f.run('teacherPortalPersonalSession',{},f.teacher)).status,403);
 f.tables.students[0].frozen_at=null;f.tables.students[0].email_verified_at='2026-10-24';
 f.tables.teacher_portal_access[0].student_id=null;
 assert.equal((await f.run('teacherPortalPersonalSession',{},f.teacher)).status,403);
});

test('teacher portal email status and resend work for authenticated teachers',async()=>{
 const f=await fixture();
 assert.equal((await f.run('teacherPortalEmailStatus',{},f.teacher)).data.emailVerified,true);
 f.tables.students[0].email_verified_at=null;
 const st=await f.run('teacherPortalEmailStatus',{},f.teacher);
 assert.equal(st.status,200);assert.equal(st.data.emailVerified,false);assert.equal(st.data.email,'one@example.test');
 const resent=await f.run('teacherPortalEmailResend',{},f.teacher);
 assert.equal(resent.status,200);assert.equal(f.calls.filter(c=>c.welcome).length,1);
 assert.equal((await f.run('teacherPortalEmailStatus',{},null)).status,403);
});

test('existing unconfirmed accounts must declare before entering; code login returns only personal account',async()=>{
 const f=await fixture(),g=f.tables.teacher_portal_access[0],actor={role:'student',student_id:'personal'};
 g.branch_status='pending';
 const status=await f.run('teacherPortalStatus',{offerOnly:true},actor);
 assert.equal(status.data.branchStatus,'pending');assert.equal(status.data.teacherAccount,true);
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,403);
 const login=await f.run('teacherPortalLogin',{code:'123456'});
 assert.equal(login.data.personal,true);assert.equal(login.data.name,'TeacherOne');assert.deepEqual(f.calls.at(-1).session,['student','personal']);
 const declared=await f.run('teacherPortalBranchDeclare',{choice:'english'},actor);
 assert.equal(declared.data.branchStatus,'english');assert.equal(g.state,'approved');
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,200);
});
test('other declaration keeps personal identity, hides switch and denies teacher access; only owner may correct',async()=>{
 const f=await fixture(),g=f.tables.teacher_portal_access[0],actor={role:'student',student_id:'personal'};g.branch_status='pending';
 const before=JSON.stringify(f.tables.students);
 assert.equal((await f.run('teacherPortalBranchDeclare',{choice:'other'},actor)).data.teacherAccount,false);
 assert.equal((await f.run('teacherPortalStatus',{},actor)).data.branchStatus,'other');
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,403);
 assert.equal((await f.run('teacherPortalLogin',{code:'123456'})).status,401);
 assert.equal((await f.run('teacherPortalBranchDeclare',{choice:'english'},actor)).status,409);
 assert.equal((await f.run('teacherPortalBranchCorrect',{id:g.id,choice:'english'},actor)).status,403);
 assert.equal(JSON.stringify(f.tables.students),before);assert.equal(g.state,'approved');
 assert.equal((await f.run('teacherPortalBranchCorrect',{id:g.id,choice:'english'},{role:'teacher',teacher_id:'owner',ogretmenKullanici:'teacher',yonetici:true})).data.branchStatus,'english');
});
test('pending admin review remains pending after English declaration; normal learner has no grant',async()=>{
 const f=await fixture(),g=f.tables.teacher_portal_access[0],actor={role:'student',student_id:'personal'};g.branch_status='pending';g.state='pending';g.branch_review_required=true;
 assert.equal((await f.run('teacherPortalBranchDeclare',{choice:'english'},actor)).data.state,'pending');
 assert.equal((await f.run('teacherPortalEnter',{},actor)).status,403);
 assert.equal((await f.run('teacherPortalStatus',{}, {role:'student',student_id:'alice'})).data.teacherAccount,false);
});

test('saved teacher session resumes the exact linked personal identity without issuing teacher authority',async()=>{
 const f=await fixture(),g=f.tables.teacher_portal_access[0];
 g.branch_status='pending';f.tables.teacher_branch_resume_sessions.push({token_hash:await hash('saved-teacher-session'),access_id:g.id,version:g.version,expires_at:'2099-01-01'});
 const r=await f.run('teacherPortalBranchResume',{t:'saved-teacher-session'});
 assert.equal(r.data.personal,true);assert.equal(r.data.branchStatus,'pending');assert.deepEqual(f.calls.at(-1).session,['student','personal']);
});

test('rejected applicants without a teacher record never receive branch verification; existing teachers and pending applications still do',async()=>{
 const f=await fixture(),g=f.tables.teacher_portal_access[0],actor={role:'student',student_id:'personal'};
 const existingTeacher=g.teacher_id;
 g.branch_status='pending';g.state='rejected';g.teacher_id=null;
 const refused=await f.run('teacherPortalStatus',{offerOnly:true},actor);
 assert.equal(refused.data.teacherAccount,false);
 assert.equal(refused.data.offer,false);
 assert.equal(refused.data.branchStatus,undefined);
 assert.equal(g.state,'rejected');assert.equal(g.branch_status,'pending');
 g.state='pending';
 const awaiting=await f.run('teacherPortalStatus',{offerOnly:true},actor);
 assert.equal(awaiting.data.teacherAccount,true);assert.equal(awaiting.data.branchStatus,'pending');
 g.state='revoked';g.teacher_id=existingTeacher;
 const formerTeacher=await f.run('teacherPortalStatus',{offerOnly:true},actor);
 assert.equal(formerTeacher.data.teacherAccount,true);assert.equal(formerTeacher.data.branchStatus,'pending');
});

test('owned student and classroom reports use the current account XP, preserving legacy fallback',async()=>{
 const f=await fixture();
 const classId='10000000-0000-4000-8000-000000000000';
 const currentId='10000000-0000-4000-8000-000000000001';
 const zeroId='10000000-0000-4000-8000-000000000002';
 const legacyId='10000000-0000-4000-8000-000000000003';
 const otherId='10000000-0000-4000-8000-000000000004';
 const pupil={class_no:4,branch:'A',status:'approved',teacher_id:'teacher-one'};
 f.tables.dm_teacher_classes=[{id:classId,...pupil}];
 f.tables.students.push(
  {...pupil,id:currentId,username:'Current',xp:100},
  {...pupil,id:zeroId,username:'Zero',xp:700},
  {...pupil,id:legacyId,username:'Legacy',xp:30},
  {...pupil,id:otherId,username:'Other',xp:500,teacher_id:'teacher-two'}
 );
 f.tables.extra_data.push(
  {student_id:currentId,key_name:'yo',value:{totalXp:450}},
  {student_id:zeroId,key_name:'yo',value:{totalXp:0}},
  {student_id:otherId,key_name:'yo',value:{totalXp:500}}
 );
 const run=(op,body)=>f.run(op,body,f.teacher);
 assert.equal((await run('teacherPortalStudentReport',{studentId:currentId})).data.student.xp,450);
 assert.equal((await run('teacherPortalStudentReport',{studentId:legacyId})).data.student.xp,30);
 assert.equal((await run('teacherPortalStudentReport',{studentId:otherId})).status,403);
 const {data}=await run('teacherPortalClassAnalytics',{classId});
 assert.deepEqual(data.students.map(p=>p.xp),[450,0,30]);
 assert.equal(data.summary.averageXp,160);
});

test('the former classroom announcement endpoint rejects ordinary teachers and other administrators',async()=>{
 const f=await fixture();
 const body={classId:'00000000-0000-4000-8000-000000000001',title:'Duyuru',message:'Ders saati değişti',ogretmenKullanici:'teacher',yonetici:true};
 for(const account of [f.teacher,{...f.teacher,yonetici:true,ogretmenKullanici:'OtherAdmin'}]){
  const result=await f.run('teacherPortalAnnouncement',body,account);
  assert.equal(result.status,403);
  assert.match(result.data.mesaj,/teacher yönetici/);
 }
});

test('declared teacher with no code recovers automatically before email verification, once', async()=>{
 const f=await fixture(),actor={role:'student',student_id:'alice'};
 f.tables.students[1].email_verified_at=null;
 f.tables.teacher_portal_access.push({id:'waiting',student_id:'alice',state:'pending',branch_status:'english',branch_declared_at:'2026-12-29',version:1});
 for(let n=0;n<2;n++){
  const result=await f.run('teacherPortalStatus',{},actor);
  assert.equal(result.data.state,'approved');
  assert.equal(result.data.codeReady,true);
 }
 assert.equal(f.calls.filter(x=>x.name==='dm_teacher_signup_code').length,1);
 assert.equal(f.calls.filter(x=>x.name==='dm_teacher_portal_decide').length,1);
 assert.equal(f.tables.students[1].email_verified_at,null);
});
