-- Separate grant ledger. Never replace a store receipt or change its provider.
create table dm_private.teacher_monthly_gifts(
 teacher_id uuid not null references public.teachers on delete cascade,
 period date not null, student_id uuid references public.students on delete set null,
 granted_at timestamptz not null default now(), starts_at timestamptz not null, ends_at timestamptz not null,
 primary key(teacher_id,period)
);
create index monthly_gift_student on dm_private.teacher_monthly_gifts(student_id,ends_at);
alter table dm_private.teacher_monthly_gifts enable row level security;
revoke all on dm_private.teacher_monthly_gifts from public,anon,authenticated;
create or replace function public.dm_plan(actor uuid,account_role text default 'student')
returns text language sql stable security definer set search_path='' as $$
 select case when account_role='student' and (dm_private.personal_studio(actor)
 or exists(select from dm_private.teacher_monthly_gifts where student_id=actor and starts_at<=now() and ends_at>now()))
 then 'premium_pro' else dm_private.dm_plan(actor,account_role) end
$$;

create function public.dm_studio_gift(credential text,operation text,payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=dm_private.studio_actor(credential);
 m date:=date_trunc('month',now() at time zone 'Europe/Istanbul')::date;
 target uuid; begins timestamptz; result jsonb;
begin
 if actor_id is null then return '{"ok":false,"error":"unauthorized"}';end if;
 if not dm_private.studio_member(actor_id) then return '{"ok":false,"error":"premium"}';end if;
 if operation='grant' then
 if payload->>'period' is distinct from m::text then return '{"ok":false,"error":"refresh"}';end if;
 target:=(payload->>'id')::uuid;
 perform 1 from public.students s where s.id=target and s.teacher_id=actor_id and s.status='approved' and s.role='student'
 and s.frozen_at is null and exists(select from dm_private.hw_pupils where id=s.id)
 and not exists(select from public.teacher_portal_access a where a.student_id=s.id and a.state='approved') for update;
 if not found then return '{"ok":false,"error":"missing"}';end if;
 if exists(select from public.dm_entitlements where account_id=target and account_role='student' and state='active'
 and product_key in ('diji_premium_pro','premium','premium_plus','premium_max','diji_premium','diji_premium_plus','diji_premium_max') and valid_until is null)
 then return '{"ok":false,"error":"unlimited"}';end if;
 begins:=greatest(now(),
 (select max(valid_until) from public.dm_entitlements where account_id=target and account_role='student' and state='active'
 and product_key in ('diji_premium_pro','premium','premium_plus','premium_max','diji_premium','diji_premium_plus','diji_premium_max')),
 (select max(ends_at) from dm_private.teacher_monthly_gifts where student_id=target),
 (select max(expires) from dm_private.legend_premium where student_id=target),
 (select max(plus_until) from dm_private.chest14 h where h.actor=target),
 (select max(reward_ends_at) from dm_private.team_champion_cycles where target=any(member_ids) and cycle_end<=now()),
 case when dm_private.league_champion_access(target) then
 (date_trunc('week',now() at time zone 'Europe/Istanbul')+interval '24 hours 1 minute') at time zone 'Europe/Istanbul' end);
 insert into dm_private.teacher_monthly_gifts(teacher_id,period,student_id,starts_at,ends_at)
 values(actor_id,m,target,begins,begins+interval '120 hours') on conflict do nothing;
 if not found then return '{"ok":false,"error":"used"}';end if;
 update public.students set energy_max=energy_max where id=target;
 elsif operation is distinct from 'status' then return '{"ok":false,"error":"invalid"}'; end if;
 select jsonb_build_object('start',g.starts_at,'end',g.ends_at,'name',s.username) into result
 from dm_private.teacher_monthly_gifts g left join dm_private.hw_pupils s on s.id=g.student_id and s.teacher_id=actor_id
 where g.teacher_id=actor_id and g.period=m;
 return jsonb_build_object('ok',true,'period',m,'gift',result,'students',case when result is null then
 (select jsonb_agg(jsonb_build_object('id',s.id,'label',concat(s.class_no,' / ',s.branch,' · ',s.username)) order by s.class_no,s.branch,s.username)
 from dm_private.hw_pupils s where s.teacher_id=actor_id and not exists(select from public.teacher_portal_access a where a.student_id=s.id and a.state='approved')) end);
exception when invalid_text_representation then return '{"ok":false,"error":"invalid"}';
end $$;
revoke all on function public.dm_studio_gift(text,text,jsonb) from public;
grant execute on function public.dm_studio_gift(text,text,jsonb) to anon,authenticated;
