import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
await db.exec(`create role anon; create role authenticated;create schema dm_private;create schema extensions;
create function extensions.digest(text,text) returns bytea language sql as 'select convert_to($1,''UTF8'')';
create table teachers(id uuid primary key default gen_random_uuid(),is_admin boolean,active boolean default true,frozen_at timestamptz);
create table portal_sessions(token_hash text,teacher_id uuid,expires_at timestamptz,role text default 'teacher',session_scope text default 'standard',teacher_portal_access_id uuid,teacher_portal_version int);
create table teacher_portal_access(id uuid,teacher_id uuid,version int,state text);
insert into teachers(is_admin) values(true),(false);
insert into portal_sessions(token_hash,teacher_id,expires_at) select encode(extensions.digest(case when is_admin then repeat('a',20) else repeat('b',20) end,'sha256'),'hex'),id,now()+interval '1 day' from teachers;`)
await db.exec(fs.readFileSync('supabase/migrations/20261224014500_teacher_exam_bank.sql','utf8'))
const call=async(user,op='list',data={})=>(await db.query('select dm_exam_bank($1,$2,$3) as result',[user.repeat(20),op,JSON.stringify(data)])).rows[0].result
assert.equal((await call('c')).error,'unauthorized')
assert.equal((await call('b')).error,'premium')
await db.exec("insert into dm_private.teacher_exam_access select id,now()+interval '1 year' from teachers where not is_admin;set role anon")
const rec=await call('a','submit',{g:5,c:'ENG.5.1.R2',q:['Q','A','a;b']})
const id=rec.items[0].id
assert.equal((await call('b')).items.length,0)
assert.equal((await call('b','approve',{id})).error,'forbidden')
await call('a','approve',{id})
assert.equal((await call('b')).items.length,1)
await call('a','retire',{id})
assert.equal((await call('b')).items.length,0)
console.log('DB checks passed')
await db.close()
