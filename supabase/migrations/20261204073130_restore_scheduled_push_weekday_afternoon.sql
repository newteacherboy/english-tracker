select cron.alter_job((select jobid from cron.job where jobname = 'dm-push-auto-weekday-morning'), schedule := '15 14 * * 1-5');

-- Allow only one worker to start delivery for a slot on a given Istanbul date.
create table if not exists dm_private.push_auto_claims (
  run_date_trt date not null,
  slot text not null,
  primary key (run_date_trt, slot)
);

create or replace function public.dm_claim_auto_push(p_date date, p_slot text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_date is distinct from (now() at time zone 'Europe/Istanbul')::date
     or p_slot not in ('weekday_morning','weekday_evening','weekend_morning','weekend_evening')
     or exists (select 1 from dm_private.push_auto_runs where run_date_trt=p_date and slot=p_slot) then
    return false;
  end if;
  insert into dm_private.push_auto_claims values (p_date,p_slot) on conflict do nothing;
  return found;
end;
$$;
revoke all on function public.dm_claim_auto_push(date,text) from public, anon, authenticated;
grant execute on function public.dm_claim_auto_push(date,text) to service_role;
