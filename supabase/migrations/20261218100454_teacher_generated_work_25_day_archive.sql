create table if not exists dm_private.teacher_generated_work (
 teacher_id uuid not null references public.teachers(id) on delete cascade,
 id uuid not null,
 kind text not null check (kind in ('worksheet','lesson-book','theme-pack')),
 title text not null check (char_length(title) between 1 and 160),
 snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=1048576),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(teacher_id,id)
);
alter table dm_private.teacher_generated_work enable row level security;
revoke all on dm_private.teacher_generated_work from public,anon,authenticated;
create index if not exists teacher_generated_work_expiry on dm_private.teacher_generated_work(created_at);
create or replace function public.dm_generated_work(credential text, operation text, work_id uuid default null, work_kind text default null, work_title text default null, work_snapshot jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; entry dm_private.teacher_generated_work;
begin
 if credential is null or length(credential) not between 16 and 512 then return '{"ok":false,"error":"unauthorized"}'; end if;
 select t.id into owner_id from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
 where s.token_hash=encode(extensions.digest(credential,'sha256'),'hex') and s.expires_at>now()
 and s.role='teacher' and s.session_scope='standard' and t.active and t.frozen_at is null
 and (s.teacher_portal_access_id is null or exists(select 1 from public.teacher_portal_access a where a.id=s.teacher_portal_access_id and a.teacher_id=t.id and a.version=s.teacher_portal_version and a.state='approved'));
 if owner_id is null then return '{"ok":false,"error":"unauthorized"}'; end if;
 if operation='list' then return jsonb_build_object('ok',true,'items',coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'title',title,'createdAt',created_at,'updatedAt',updated_at,'expiresAt',created_at+interval '25 days') order by updated_at desc,id) from dm_private.teacher_generated_work where teacher_id=owner_id and created_at>now()-interval '25 days'),'[]'::jsonb)); end if;
 if operation='get' then select * into entry from dm_private.teacher_generated_work where teacher_id=owner_id and id=work_id and created_at>now()-interval '25 days';
 if not found then return '{"ok":false,"error":"not_found"}'; end if;
 return jsonb_build_object('ok',true,'snapshot',entry.snapshot,'id',entry.id,'kind',entry.kind,'title',entry.title); end if;
 if operation<>'save' or operation is null or work_id is null or work_kind not in ('worksheet','lesson-book','theme-pack') or work_title is null or length(trim(work_title)) not between 1 and 160 or work_snapshot is null or jsonb_typeof(work_snapshot)<>'object' or octet_length(work_snapshot::text)>1048576 then return '{"ok":false,"error":"invalid"}'; end if;
 insert into dm_private.teacher_generated_work(teacher_id,id,kind,title,snapshot) values(owner_id,work_id,work_kind,trim(work_title),work_snapshot)
 on conflict(teacher_id,id) do update set title=excluded.title,snapshot=excluded.snapshot,updated_at=now()
 where teacher_generated_work.created_at>now()-interval '25 days' and teacher_generated_work.kind=excluded.kind returning * into entry;
 if not found then return '{"ok":false,"error":"expired"}'; end if;
 return jsonb_build_object('ok',true,'id',entry.id,'expiresAt',entry.created_at+interval '25 days');
end $$;
revoke all on function public.dm_generated_work(text,text,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.dm_generated_work(text,text,uuid,text,text,jsonb) to anon,authenticated;
select cron.schedule('dm-generated-work-expire','15 2 * * *',$job$delete from dm_private.teacher_generated_work where created_at<=now()-interval '25 days'$job$);