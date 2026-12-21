-- One welcome per authenticated account. No changes to lesson or reward state.
create table public.dm_papi_welcome_v2 (
  audience text not null, account_id uuid not null, opened_at timestamptz not null default now(),
  stops text[] not null default '{}', primary key (audience, account_id)
);
alter table public.dm_papi_welcome_v2 enable row level security;
revoke all on public.dm_papi_welcome_v2 from public, anon, authenticated;
create function public.dm_papi_welcome_v2_claim(credential text, channel text, milestone text default '')
returns text language plpgsql security definer set search_path='' as $$
declare
  h text; uid uuid; kind text; created timestamptz; visits int; launch constant timestamptz := '2026-12-21 21:44:26.169842+00';
begin
  if credential is null or length(credential) not between 12 and 1024 or milestone is null then return 'invalid'; end if;
  h:=encode(extensions.digest(credential,'sha256'),'hex');
  if channel='teacher' then
    select t.id,t.created_at,case when t.username='teacher' and t.is_admin is true then 'admin' else 'teacher' end
      into uid,created,kind from public.portal_sessions s join public.teachers t on t.id=s.teacher_id
      where s.token_hash=h and s.role='teacher' and s.session_scope='standard' and s.expires_at>now() and t.active and t.frozen_at is null;
  elsif channel='student' then
    select t.id,t.created_at,case when exists(select 1 from public.teacher_portal_access a where a.student_id=t.id) then 'educator' else 'student' end
      into uid,created,kind from public.portal_sessions s join public.students t on t.id=s.student_id
      where s.token_hash=h and s.role='student' and s.session_scope='standard' and s.expires_at>now() and t.frozen_at is null
      and coalesce(t.profile->>'teacher_portal_guest','false')<>'true' and coalesce(t.profile->>'teacher_preview','false')<>'true';
  elsif channel='parent' then
    select p.id,p.created_at,'parent' into uid,created,kind from public.dm_parent_sessions s join public.dm_parents p on p.id=s.parent_id
      where s.token_hash=h and s.expires_at>now() and p.verified_at is not null;
  end if;
  if uid is null then return 'invalid'; end if;
  if kind<>'admin' and (created is null or created<launch) then return 'old'; end if;
  if milestone='' then
    insert into public.dm_papi_welcome_v2(audience,account_id) values(channel,uid) on conflict do nothing;
    if found then return kind; end if;
    select cardinality(stops) into visits from public.dm_papi_welcome_v2 where audience=channel and account_id=uid;
    return case when channel='student' and visits<3 then 'resume'||visits::text else 'seen' end;
  end if;
  if channel='student' and milestone ~ '^(school|theme):[a-zA-Z0-9_-]{1,64}$' then
    update public.dm_papi_welcome_v2 set stops=array_append(stops,milestone)
      where audience=channel and account_id=uid and cardinality(stops)<3 and not (milestone=any(stops))
      returning cardinality(stops) into visits;
    if found then return 'stop'||visits::text; end if;
  end if;
  return 'seen';
end $$;
revoke all on function public.dm_papi_welcome_v2_claim(text,text,text) from public;
grant execute on function public.dm_papi_welcome_v2_claim(text,text,text) to anon,authenticated;
