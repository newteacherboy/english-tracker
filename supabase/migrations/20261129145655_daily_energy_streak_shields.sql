-- The daily gift and verified ads share the existing shield wallet.
create function dm_ad_rewards.write_shields(actor uuid, wallet jsonb, balance integer)
returns void language sql set search_path='' as $$
 update public.extra_data
 set value=wallet||jsonb_build_object(
   'dondurucu',balance,
   'ekoSurum',coalesce((wallet->>'ekoSurum')::bigint,0)+1,
   'guncelleme',greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,
                       coalesce((wallet->>'guncelleme')::bigint,0)+1)
 ), updated_at=clock_timestamp()
 where student_id=actor and key_name='yo'
$$;
revoke all on function dm_ad_rewards.write_shields(uuid,jsonb,integer) from public,anon,authenticated;
grant execute on function dm_ad_rewards.write_shields(uuid,jsonb,integer) to service_role;

create function public.dm_daily_energy_shield(actor uuid, action text)
returns jsonb language plpgsql set search_path='' as $$
declare
 today date:=(now() at time zone 'Europe/Istanbul')::date;
 plan text; limit_shields integer; grant_key text; granted integer; previous_grant integer; newly_granted integer:=0;
 wallet jsonb; balance integer; gift jsonb; last_day date; missed integer;
 protected_today boolean; previous_day integer;
begin
 if action is null or action not in ('daily_status','daily_claim','shield_use') then
  return jsonb_build_object('ok',false,'code','invalid');
 end if;
 perform 1 from public.students
 where id=actor and role='student' and status='approved' and frozen_at is null
 and username<>'dijimedu_demo' and coalesce(profile->>'teacher_portal_guest','false')<>'true'
 and username !~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$'
 for update;
 if not found then return jsonb_build_object('ok',false,'code','auth'); end if;

 plan:=public.dm_plan(actor,'student');
 limit_shields:=coalesce((public.dm_plan_limits(plan)->>'monthlyShields')::integer,0);
 select value into wallet from public.extra_data where student_id=actor and key_name='yo' for update;
 balance:=greatest(0,coalesce((wallet->>'dondurucu')::integer,0));
 if wallet is not null then
  grant_key:=case when plan='free' then 'daily_shield_free_starter_v1'
                  when limit_shields>0 then 'plan_shields:'||to_char(today,'YYYY-MM') end;
  if grant_key is not null then
   granted:=case when plan='free' then 1 else limit_shields end;
   select coalesce((value->>'count')::integer,0) into previous_grant
   from public.extra_data where student_id=actor and key_name=grant_key;
   newly_granted:=greatest(0,granted-coalesce(previous_grant,0));
   if newly_granted>0 then
    insert into public.extra_data(student_id,key_name,value)
    values(actor,grant_key,jsonb_build_object('count',granted,'plan',plan))
    on conflict(student_id,key_name) do update set value=excluded.value,updated_at=now();
    balance:=balance+newly_granted;
    perform dm_ad_rewards.write_shields(actor,wallet,balance);
    select value into wallet from public.extra_data where student_id=actor and key_name='yo';
   end if;
  end if;
 end if;

 select value into gift from public.extra_data where student_id=actor and key_name='daily_energy_gift_v2';
 last_day:=nullif(gift->>'lastDay','')::date;
 previous_day:=greatest(0,least(15,coalesce((gift->>'cycleDay')::integer,0)));
 missed:=greatest(0,coalesce(today-last_day-1,0));
 protected_today:=exists(select 1 from public.extra_data where student_id=actor
   and key_name='daily_energy_shield:'||(today-1)::text);

 if action='shield_use' then
  if protected_today then
   return public.dm_daily_energy_gift_v2(actor,false)||jsonb_build_object(
    'shieldCount',balance,'shieldGranted',newly_granted,'plan',plan,'monthlyShields',limit_shields,
    'missedDays',0,'lastCycleDay',previous_day,'shieldUsed',true);
  end if;
  if missed<>1 or balance<1 or previous_day<1 then
   return jsonb_build_object('ok',false,'code','shield_unavailable');
  end if;
  balance:=balance-1;
  perform dm_ad_rewards.write_shields(actor,wallet,balance);
  -- Carry the completed cycle forward by one date without paying the missed day's gift.
  update public.extra_data set value=jsonb_set(gift,'{lastDay}',to_jsonb(today-1)),updated_at=clock_timestamp()
  where student_id=actor and key_name='daily_energy_gift_v2';
  insert into public.extra_data(student_id,key_name,value) values
   (actor,'daily_energy_shield:'||(today-1)::text,jsonb_build_object('usedOn',today)),
   (actor,'streak_shield:'||(today-1)::text,jsonb_build_object('source','daily_energy','at',now()))
  on conflict(student_id,key_name) do nothing;
  missed:=0;
  protected_today:=true;
 end if;

 return public.dm_daily_energy_gift_v2(actor,action='daily_claim')||jsonb_build_object(
  'shieldCount',balance,'shieldGranted',newly_granted,'plan',plan,'monthlyShields',limit_shields,
  'missedDays',case when action='daily_claim' then 0 else missed end,
  'lastCycleDay',previous_day,'shieldUsed',protected_today);
end $$;
revoke all on function public.dm_daily_energy_shield(uuid,text) from public,anon,authenticated;
grant execute on function public.dm_daily_energy_shield(uuid,text) to service_role;

alter table dm_ad_rewards.intents drop constraint intents_kind_check;
alter table dm_ad_rewards.intents add constraint intents_kind_check check(kind in ('energy','gold','shield'));

-- Extend the existing verified AdMob flow while retaining its energy, gold and game-play handling.
create function pg_temp.dm_shield_patch(target regprocedure, old_text text, new_text text)
returns void language plpgsql as $$
declare definition text:=pg_get_functiondef(target);
begin
 if position(old_text in definition)=0 then raise exception 'Shield migration could not patch %',target; end if;
 execute replace(definition,old_text,new_text);
end $$;

select pg_temp.dm_shield_patch('public.dm_ad_intent(uuid,text,text,uuid,uuid)',
 $old$p_kind not in ('energy','gold')$old$,$new$p_kind not in ('energy','gold','shield')$new$);
select pg_temp.dm_shield_patch('public.dm_ad_intent(uuid,text,text,uuid,uuid)',
 $old$if not found then
   if p_kind='energy' then$old$,
 $new$if not found then
   if p_kind='shield' then
    if public.dm_plan(p_actor,'student')<>'free' then raise exception 'Reklamla seri kalkanı Free hesaplarda kullanılabilir'; end if;
    if exists(select 1 from public.dm_ad_settings where key='android'
      and (settings->>'enabled'='false' or settings->>'rewarded'='false')) then
     raise exception 'Ödüllü video şu anda kullanılamıyor';
    end if;
    select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
    if v is null then raise exception 'Öğrenci cüzdanı hazır değil'; end if;
    if not exists(select 1 from public.extra_data where student_id=p_actor and key_name='daily_shield_free_starter_v1')
       or greatest(0,coalesce((v->>'dondurucu')::integer,0))>0 then
     raise exception 'Önce çantandaki seri kalkanını kullan';
    end if;
   end if;
   if p_kind='energy' then$new$);
select pg_temp.dm_shield_patch('public.dm_ad_intent(uuid,text,text,uuid,uuid)',
 $old$if used>=($old$,$new$if p_kind<>'shield' and used>=($new$);

select pg_temp.dm_shield_patch('public.dm_ad_claim(uuid,text,text,integer,timestamptz)',
 $old$case i.kind when 'energy' then$old$,$new$case when i.kind in ('energy','shield') then$new$);
select pg_temp.dm_shield_patch('public.dm_ad_claim(uuid,text,text,integer,timestamptz)',
 $old$if used>=($old$,$new$if i.kind<>'shield' and used>=($new$);
select pg_temp.dm_shield_patch('public.dm_ad_claim(uuid,text,text,integer,timestamptz)',
 $old$elsif i.kind='energy' then$old$,
 $new$elsif i.kind='shield' then
  if i.canceled_at is not null then return jsonb_build_object('credited',false,'reason','canceled'); end if;
  if public.dm_plan(actor,'student')<>'free' then return jsonb_build_object('credited',false,'reason','ineligible_plan'); end if;
  select value into v from public.extra_data where student_id=actor and key_name='yo' for update;
  if v is null then return jsonb_build_object('credited',false,'reason','wallet_missing'); end if;
  if greatest(0,coalesce((v->>'dondurucu')::integer,0))>0 then
   return jsonb_build_object('credited',false,'reason','shield_already_owned');
  end if;
  delta:=1;
  perform dm_ad_rewards.write_shields(actor,v,delta);
 elsif i.kind='energy' then$new$);
