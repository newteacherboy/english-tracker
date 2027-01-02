-- Paid energy is a distinct non-expiring balance. Do not activate store sales
-- until all legacy energy spend paths have been migrated to the same transaction.
create table if not exists public.dm_paid_energy_wallets (
  student_id uuid primary key references public.students(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
alter table public.dm_paid_energy_wallets enable row level security;
revoke all on public.dm_paid_energy_wallets from public,anon,authenticated;
grant select,insert,update on public.dm_paid_energy_wallets to service_role;

-- Use the same global provider/receipt uniqueness as gold. No client-side receipt grant.
create or replace function public.dm_paid_energy_credit(p_actor uuid,p_provider text,p_receipt text,p_sku text)
returns jsonb language plpgsql set search_path='' as $$
declare n int; fresh boolean; total bigint;
begin
 n:=case p_sku when 'diji_energy_20' then 20 when 'diji_energy_60' then 60 when 'diji_energy_150' then 150 end;
 if n is null or p_provider is null or p_provider not in ('google','apple') or coalesce(length(p_receipt),0) not between 6 and 128 then raise exception 'Unknown receipt'; end if;
 perform 1 from public.students where id=p_actor and role='student' and status='approved' and frozen_at is null for update;
 if not found then raise exception 'Invalid student'; end if;
 insert into public.dm_coin_receipts(provider,receipt,owner_id,sku,amount) values(p_provider,p_receipt,p_actor,p_sku,n) on conflict do nothing;
 fresh:=found;
 if not fresh and not exists(select 1 from public.dm_coin_receipts where provider=p_provider and receipt=p_receipt and owner_id=p_actor and sku=p_sku) then raise exception 'Receipt conflict'; end if;
 insert into public.dm_paid_energy_wallets(student_id,balance) values(p_actor,case when fresh then n else 0 end)
 on conflict(student_id) do update set balance=public.dm_paid_energy_wallets.balance+excluded.balance,updated_at=now()
 returning balance into total;
 return jsonb_build_object('ok',true,'added',case when fresh then n else 0 end,'paidEnergy',total);
end;$$;
revoke all on function public.dm_paid_energy_credit(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.dm_paid_energy_credit(uuid,text,text,text) to service_role;

-- Cost policy for verified server game handlers. The SKU balance is not yet
-- exposed to production or debited by existing game handlers.
create or replace function public.dm_energy_v2_cost(p_activity text)
returns integer language sql immutable set search_path='' as $$
 select case p_activity when 'live_duel' then 8 when 'papi_duel' then 5 when 'free_game' then 5 when 'formerly_limited_game' then 15 when 'route_question' then 1 else null end
$$;
revoke all on function public.dm_energy_v2_cost(text) from public,anon,authenticated;
grant execute on function public.dm_energy_v2_cost(text) to service_role;

-- Idempotent server-only paid-first fallback AFTER free energy, for eligible
-- verified activity starts. No premium entitlement or access check is replaced.
create table if not exists public.dm_energy_v2_spends (
 student_id uuid not null references public.students(id) on delete cascade,
 request_id uuid not null, activity text not null, regular_spent integer not null check(regular_spent>=0),
 paid_spent integer not null check(paid_spent>=0), created_at timestamptz not null default now(),
 primary key(student_id,request_id)
);
alter table public.dm_energy_v2_spends enable row level security;
revoke all on public.dm_energy_v2_spends from public,anon,authenticated;
grant select,insert on public.dm_energy_v2_spends to service_role;
-- A verified gameplay handler must lock/check eligibility and call this once with
-- a stable event UUID. Legacy callers must NOT additionally debit the same event.
create or replace function public.dm_energy_v2_spend(p_actor uuid,p_request uuid,p_activity text)
returns jsonb language plpgsql set search_path='' as $$
declare s public.students; old public.dm_energy_v2_spends; n integer; paid bigint; free_n integer; paid_n integer; regular_after integer; paid_after bigint; available integer; ticks integer; stamp timestamptz;
begin
 n:=public.dm_energy_v2_cost(p_activity);
 if n is null or p_request is null then raise exception 'Invalid activity'; end if;
 select * into s from public.students where id=p_actor and role='student' and status='approved' and frozen_at is null for update;
 if not found then raise exception 'Invalid student'; end if;
 select * into old from public.dm_energy_v2_spends where student_id=p_actor and request_id=p_request;
 insert into public.dm_paid_energy_wallets(student_id) values(p_actor) on conflict do nothing;
 select balance into paid from public.dm_paid_energy_wallets where student_id=p_actor for update;
 if old.request_id is not null then
  if old.activity<>p_activity then raise exception 'Request conflict'; end if;
  return jsonb_build_object('ok',true,'duplicate',true,'regularSpent',old.regular_spent,'paidSpent',old.paid_spent,'energy',s.energy,'paidEnergy',paid);
 end if;
 ticks:=greatest(0,floor(extract(epoch from clock_timestamp()-coalesce(s.energy_updated_at,clock_timestamp()))/900));
 available:=case when s.energy>=s.energy_max then s.energy else least(s.energy_max,coalesce(s.energy,0)+ticks) end;
 stamp:=case when available>=s.energy_max then clock_timestamp() else coalesce(s.energy_updated_at,clock_timestamp())+ticks*interval '15 minutes' end;
 -- Preserve existing Premium Pro unlimited energy benefit.
 if public.dm_plan(s.id,'student')='premium_pro' then free_n:=0; paid_n:=0;
 else
  if available+paid<n then return jsonb_build_object('ok',false,'reason','insufficient_energy','energy',s.energy,'paidEnergy',paid); end if;
  free_n:=least(available,n); paid_n:=n-free_n;
 end if;
 regular_after:=available-free_n; paid_after:=paid-paid_n;
 if available<>s.energy or free_n>0 then
  update public.students set energy=regular_after,energy_updated_at=stamp where id=p_actor returning energy into regular_after;
  if available>s.energy then insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,available-s.energy,available,'dolum'); end if;
  if free_n>0 then insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,-free_n,regular_after,'energy-v2:'||p_request); end if;
 end if;
 if paid_n>0 then update public.dm_paid_energy_wallets set balance=paid_after,updated_at=now() where student_id=p_actor; end if;
 insert into public.dm_energy_v2_spends(student_id,request_id,activity,regular_spent,paid_spent) values(p_actor,p_request,p_activity,free_n,paid_n);
 return jsonb_build_object('ok',true,'duplicate',false,'regularSpent',free_n,'paidSpent',paid_n,'energy',regular_after,'paidEnergy',paid_after);
end;$$;
revoke all on function public.dm_energy_v2_spend(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.dm_energy_v2_spend(uuid,uuid,text) to service_role;
