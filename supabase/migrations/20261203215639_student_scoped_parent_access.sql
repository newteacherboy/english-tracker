begin;

alter table public.dm_parents
  add column code_student_id uuid unique references public.students(id) on delete cascade,
  alter column email drop not null,
  alter column password_hash drop not null,
  alter column pin_hash drop not null,
  add constraint dm_parent_credentials check (
    (code_student_id is null and email is not null and password_hash is not null and pin_hash is not null)
    or (code_student_id is not null and email is null and password_hash is null and pin_hash is null)
  );

create table public.dm_parent_access_codes (
  student_id uuid primary key references public.students(id) on delete cascade,
  seed uuid not null,
  code_hash text not null unique
);
alter table public.dm_parent_access_codes enable row level security;
revoke all on public.dm_parent_access_codes from public, anon, authenticated;
grant select, insert, update on public.dm_parent_access_codes to service_role;

create function public.dm_parent_redeem_access_code(p_code_hash text, p_token_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare
  pupil uuid;
  parent uuid;
begin
  select c.student_id into pupil
  from public.dm_parent_access_codes c join public.students s on s.id = c.student_id
  where c.code_hash = p_code_hash and s.status = 'approved' and s.role = 'student' and s.frozen_at is null
  for share of c;
  if not found then return false; end if;

  insert into public.dm_parents (code_student_id, name, verified_at)
  values (pupil, 'Veli', now())
  on conflict (code_student_id) do nothing;
  select id into strict parent from public.dm_parents where code_student_id = pupil;

  insert into public.dm_parent_links (parent_id, student_id)
  values (parent, pupil) on conflict do nothing;
  insert into public.dm_parent_sessions (token_hash, parent_id, expires_at)
  values (p_token_hash, parent, 'infinity'::timestamptz);
  return true;
end;
$$;
revoke all on function public.dm_parent_redeem_access_code(text, text) from public, anon, authenticated;
grant execute on function public.dm_parent_redeem_access_code(text, text) to service_role;

commit;
