-- One short reservation per student across devices. A reservation is not an impression.
create table dm_private.maden_invites (
  student_id uuid primary key references public.students(id) on delete cascade,
  views smallint not null default 0 check(views between 0 and 7),
  last_day date,
  premium_seen boolean not null default false,
  lease uuid,
  reserved_at timestamptz,
  reserved_premium boolean not null default false,
  last_receipt uuid,
  check ((views = 0) = (last_day is null))
);
alter table dm_private.maden_invites enable row level security;
revoke all on dm_private.maden_invites from public, anon, authenticated;
grant select, insert, update on dm_private.maden_invites to service_role;

create function public.dm_maden_invite(p_token_hash text, p_op text, p_lease uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $invite$
declare
  starts constant timestamptz := '2026-12-26T08:33:00+03:00';
  ends constant timestamptz := starts + interval '168 hours';
  ts timestamptz := clock_timestamp();
  actor uuid;
  membership text;
  opening timestamptz;
  today date;
  previous dm_private.maden_invites%rowtype;
  result jsonb;
  finished boolean;
begin
  if p_op is null or p_op not in ('reserve','shown') or p_lease is null or
     p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('ok',false,'code','request');
  end if;
  if ts < starts or ts >= ends then
    return jsonb_build_object('ok',true,'show',false,'ended',ts >= ends);
  end if;
  select s.id into actor from public.portal_sessions p
    join public.students s on s.id=p.student_id
    where p.token_hash=p_token_hash and p.role='student' and p.expires_at>ts
    and p.teacher_portal_access_id is null and p.session_scope is distinct from 'smartboard'
    and s.role='student' and s.status='approved' and s.frozen_at is null and s.username<>'dijimedu_demo'
    and not exists (select 1 from public.teacher_portal_guests g where g.student_id=s.id)
    limit 1;
  if actor is null then return jsonb_build_object('ok',false,'code','account'); end if;

  if p_op='reserve' then
    insert into dm_private.maden_invites(student_id) values (actor)
      on conflict(student_id) do nothing;
  end if;
  select * into previous from dm_private.maden_invites where student_id=actor for update;
  ts := clock_timestamp();
  if ts >= ends then return jsonb_build_object('ok',true,'show',false,'ended',true); end if;
  if p_op='shown' then
    if previous.last_receipt=p_lease then return jsonb_build_object('ok',true); end if;
    if previous.lease is distinct from p_lease then
      return jsonb_build_object('ok',false,'code','lease');
    end if;
    update dm_private.maden_invites set
      views=views+1, last_day=(reserved_at at time zone 'Europe/Istanbul')::date,
      premium_seen=premium_seen or reserved_premium,
      last_receipt=p_lease, lease=null, reserved_at=null, reserved_premium=false
      where student_id=actor;
    return jsonb_build_object('ok',true);
  end if;

  today := (ts at time zone 'Europe/Istanbul')::date;
  membership := public.dm_plan(actor,'student');
  if membership is null or membership not in ('free','pro','premium_pro') then
    return jsonb_build_object('ok',false,'code','account');
  end if;
  -- Switching plans must not restart a campaign or reset the daily budget.
  finished := previous.premium_seen or previous.views >= 7 or (membership='premium_pro' and previous.views>0);
  result := jsonb_build_object('ok',true,'day',today,'done',finished,'show',false);
  if finished or previous.last_day=today or previous.last_receipt=p_lease then return result; end if;
  if previous.lease is not null and previous.lease<>p_lease and previous.reserved_at > ts-interval '90 seconds' then
    return result || jsonb_build_object('busy',true);
  end if;
  select starts_at+interval '360 hours' into opening from dm_private.maden_launch where singleton;
  if opening is null then return jsonb_build_object('ok',false,'code','launch'); end if;
  update dm_private.maden_invites set lease=p_lease,reserved_at=ts,reserved_premium=(membership='premium_pro')
    where student_id=actor;
  return result || jsonb_build_object('show',true,'plan',membership,'serverNow',ts,
    'launchAt',opening,'endAt',ends,'done',membership='premium_pro' or previous.views=6);
end $invite$;
revoke all on function public.dm_maden_invite(text,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_maden_invite(text,text,uuid) to service_role;
