begin;

-- ============================================================================
-- Papi ile Akıllı Tahta (Smartboard QR & Manual Code Pairing + Scoped Sessions)
-- ============================================================================

create table public.smartboard_pairings (
  id uuid primary key default gen_random_uuid(),
  pair_token_hash text not null unique,
  manual_code_hash text not null,
  board_secret_hash text not null,
  board_label text not null default 'Akıllı Tahta',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'claimed', 'expired', 'revoked')),
  expires_at timestamptz not null,
  approved_at timestamptz,
  approved_teacher_id uuid references public.teachers(id) on delete cascade,
  approved_access_id uuid references public.teacher_portal_access(id) on delete cascade,
  approved_access_version integer,
  approved_by_student_id uuid references public.students(id) on delete set null,
  claimed_at timestamptz,
  board_expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by text check (revoked_by is null or revoked_by in ('board', 'phone', 'expired')),
  created_at timestamptz not null default now()
);

alter table public.smartboard_pairings enable row level security;
revoke all on public.smartboard_pairings from public, anon, authenticated;
grant all on public.smartboard_pairings to service_role;

create unique index idx_smartboard_pairings_manual_pending
  on public.smartboard_pairings (manual_code_hash)
  where status = 'pending';

create index idx_smartboard_pairings_teacher_active
  on public.smartboard_pairings (approved_teacher_id, status, board_expires_at)
  where approved_teacher_id is not null;

create index idx_smartboard_pairings_pending_expires
  on public.smartboard_pairings (expires_at)
  where status = 'pending';

-- Scope portal_sessions so smartboard tokens are strictly separated from
-- standard phone/personal sessions and can be revoked independently.
alter table public.portal_sessions
  add column if not exists session_scope text not null default 'standard'
    check (session_scope in ('standard', 'smartboard')),
  add column if not exists smartboard_pairing_id uuid
    references public.smartboard_pairings(id) on delete set null;

create index if not exists idx_portal_sessions_smartboard_pairing
  on public.portal_sessions (smartboard_pairing_id)
  where smartboard_pairing_id is not null;

create index if not exists idx_portal_sessions_smartboard_teacher
  on public.portal_sessions (teacher_id, expires_at)
  where session_scope = 'smartboard';

-- Atomic approval: FOR UPDATE ensures that even if two phones approve
-- simultaneously or the same QR is scanned twice, only ONE approval succeeds.
create or replace function public.dm_smartboard_approve(
  p_pair_token_hash text,
  p_manual_code_hash text,
  p_teacher_id uuid,
  p_access_id uuid,
  p_access_version integer,
  p_student_id uuid
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  row_rec public.smartboard_pairings;
begin
  if p_pair_token_hash is not null then
    select * into row_rec
    from public.smartboard_pairings
    where pair_token_hash = p_pair_token_hash
    for update;
  elsif p_manual_code_hash is not null then
    select * into row_rec
    from public.smartboard_pairings
    where manual_code_hash = p_manual_code_hash
    order by created_at desc
    limit 1
    for update;
  else
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  if row_rec.status in ('approved', 'claimed') then
    return jsonb_build_object('ok', false, 'code', 'already_used', 'pairingId', row_rec.id);
  end if;

  if row_rec.status = 'revoked' then
    return jsonb_build_object('ok', false, 'code', 'revoked', 'pairingId', row_rec.id);
  end if;

  if row_rec.status = 'expired' or row_rec.expires_at <= now() then
    if row_rec.status = 'pending' then
      update public.smartboard_pairings
      set status = 'expired'
      where id = row_rec.id;
    end if;
    return jsonb_build_object('ok', false, 'code', 'expired', 'pairingId', row_rec.id);
  end if;

  update public.smartboard_pairings
  set status = 'approved',
      approved_at = now(),
      approved_teacher_id = p_teacher_id,
      approved_access_id = p_access_id,
      approved_access_version = p_access_version,
      approved_by_student_id = p_student_id
  where id = row_rec.id
    and status = 'pending';

  return jsonb_build_object(
    'ok', true,
    'pairingId', row_rec.id,
    'boardLabel', row_rec.board_label,
    'approvedAt', now()
  );
end;
$$;

revoke all on function public.dm_smartboard_approve(text, text, uuid, uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.dm_smartboard_approve(text, text, uuid, uuid, integer, uuid) to service_role;

-- Atomic claim: ONLY the exact smartboard browser that created the QR (proven
-- by board_secret_hash) can complete the pairing and receive the scoped session.
create or replace function public.dm_smartboard_claim(
  p_pairing_id uuid,
  p_board_secret_hash text,
  p_session_minutes integer default 60
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  row_rec public.smartboard_pairings;
  ttl_mins integer := greatest(5, least(240, coalesce(p_session_minutes, 60)));
  v_board_expires timestamptz;
begin
  select * into row_rec
  from public.smartboard_pairings
  where id = p_pairing_id
  for update;

  if not found or row_rec.board_secret_hash <> p_board_secret_hash then
    return jsonb_build_object('ok', false, 'code', 'unauthorized');
  end if;

  if row_rec.status = 'pending' then
    if row_rec.expires_at <= now() then
      update public.smartboard_pairings set status = 'expired' where id = row_rec.id;
      return jsonb_build_object('ok', false, 'code', 'expired');
    end if;
    return jsonb_build_object('ok', false, 'code', 'pending', 'expiresAt', row_rec.expires_at);
  end if;

  if row_rec.status = 'expired' then
    return jsonb_build_object('ok', false, 'code', 'expired');
  end if;

  if row_rec.status = 'revoked' then
    return jsonb_build_object('ok', false, 'code', 'revoked');
  end if;

  if row_rec.status = 'claimed' then
    return jsonb_build_object('ok', false, 'code', 'already_claimed');
  end if;

  if row_rec.approved_at is null or row_rec.approved_at < now() - interval '3 minutes' then
    update public.smartboard_pairings set status = 'expired' where id = row_rec.id;
    return jsonb_build_object('ok', false, 'code', 'expired');
  end if;

  v_board_expires := now() + make_interval(mins => ttl_mins);

  update public.smartboard_pairings
  set status = 'claimed',
      claimed_at = now(),
      board_expires_at = v_board_expires
  where id = row_rec.id
    and status = 'approved';

  return jsonb_build_object(
    'ok', true,
    'pairingId', row_rec.id,
    'boardLabel', row_rec.board_label,
    'teacherId', row_rec.approved_teacher_id,
    'accessId', row_rec.approved_access_id,
    'accessVersion', row_rec.approved_access_version,
    'studentId', row_rec.approved_by_student_id,
    'boardExpiresAt', v_board_expires
  );
end;
$$;

revoke all on function public.dm_smartboard_claim(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.dm_smartboard_claim(uuid, text, integer) to service_role;

-- Atomic revoke: ends ONLY the target smartboard's sessions (teacher + classroom
-- guest participant). Never touches the teacher's phone session or other boards.
create or replace function public.dm_smartboard_revoke(
  p_pairing_id uuid,
  p_teacher_id uuid,
  p_actor text default 'phone'
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  row_rec public.smartboard_pairings;
  v_actor text := case when p_actor in ('board', 'phone', 'expired') then p_actor else 'phone' end;
  v_deleted integer := 0;
begin
  select * into row_rec
  from public.smartboard_pairings
  where id = p_pairing_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  if p_teacher_id is not null and row_rec.approved_teacher_id is not null and row_rec.approved_teacher_id <> p_teacher_id then
    return jsonb_build_object('ok', false, 'code', 'forbidden');
  end if;

  if row_rec.status <> 'revoked' then
    update public.smartboard_pairings
    set status = 'revoked',
        revoked_at = now(),
        revoked_by = v_actor
    where id = row_rec.id;
  end if;

  delete from public.portal_sessions
  where smartboard_pairing_id = row_rec.id
    and session_scope = 'smartboard';

  get diagnostics v_deleted = row_count;

  return jsonb_build_object(
    'ok', true,
    'pairingId', row_rec.id,
    'revokedSessions', v_deleted
  );
end;
$$;

revoke all on function public.dm_smartboard_revoke(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.dm_smartboard_revoke(uuid, uuid, text) to service_role;

commit;
