begin;

create table if not exists public.dm_kafa_match_runs (
  student_id uuid primary key references public.students(id) on delete cascade,
  run_id uuid not null,
  level integer not null check (level between 1 and 5),
  seed bigint not null check (seed between 0 and 4294967295),
  started_at timestamptz not null default now()
);
alter table public.dm_kafa_match_runs enable row level security;
revoke all on public.dm_kafa_match_runs from public, anon, authenticated;
grant select, insert, update on public.dm_kafa_match_runs to service_role;

create or replace function public.dm_kafa_match_start(actor uuid, match_id uuid, match_level integer, match_seed bigint)
returns jsonb language plpgsql set search_path='' as $$
declare ticket public.dm_kafa_match_runs;
begin
  insert into public.dm_kafa_match_runs as active(student_id,run_id,level,seed)
  values(actor,match_id,match_level,match_seed)
  on conflict(student_id) do update
    set run_id=excluded.run_id,level=excluded.level,seed=excluded.seed,started_at=now()
    where active.run_id is distinct from excluded.run_id
  returning * into ticket;
  if not found then
    select * into ticket from public.dm_kafa_match_runs where student_id=actor and run_id=match_id;
  end if;
  return jsonb_build_object('ok',true,'seed',ticket.seed);
end $$;

create or replace function public.dm_kafa_match_reward(actor uuid, match_id uuid, validated_win boolean)
returns jsonb language plpgsql set search_path='' as $$
declare
  ticket public.dm_kafa_match_runs;
  receipt public.dm_game_reward_runs;
  wallet jsonb;
  version bigint;
  day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
  reward_key text:='kafa:'||match_id::text;
  grant_xp constant integer:=300;
  grant_gold constant integer:=40;
begin
  perform 1 from public.students where id=actor for no key update;
  select * into ticket from public.dm_kafa_match_runs where student_id=actor for update;
  select * into receipt from public.dm_game_reward_runs where student_id=actor and run_id=reward_key;
  if found then
    select value into wallet from public.extra_data where student_id=actor and key_name='yo';
    return jsonb_build_object('ok',true,'xp',receipt.xp,'gold',receipt.gold,'yo',wallet);
  end if;
  if not validated_win or ticket.run_id is distinct from match_id
    or now()-ticket.started_at not between interval '40 seconds' and interval '24 hours' then
    return jsonb_build_object('ok',false,'mesaj','Galibiyet doğrulanamadı.');
  end if;

  select value into wallet from public.extra_data where student_id=actor and key_name='yo' for update;
  if wallet is null then
    return jsonb_build_object('ok',false,'retry',true,'mesaj','Hesap bilgileri yüklenemedi.');
  end if;
  version:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((wallet->>'guncelleme')::bigint,0)+1);
  wallet:=wallet||jsonb_build_object(
    'totalXp',coalesce((wallet->>'totalXp')::numeric,0)+grant_xp,
    'altin',coalesce((wallet->>'altin')::numeric,0)+grant_gold,
    'guncelleme',version,'dmRewardVersion',version,'dmProgressProtocol',1);
  wallet:=jsonb_set(wallet,'{xpGun}',case when wallet#>>'{xpGun,tarih}'=day then wallet->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
  wallet:=jsonb_set(wallet,'{xpGun,xp}',to_jsonb(coalesce((wallet#>>'{xpGun,xp}')::numeric,0)+grant_xp));
  wallet:=jsonb_set(wallet,'{log}',coalesce(wallet->'log','{}'));
  wallet:=jsonb_set(wallet,array['log',day],to_jsonb(coalesce((wallet#>>array['log',day])::numeric,0)+grant_xp));
  update public.extra_data set value=wallet,updated_at=now() where student_id=actor and key_name='yo';
  update public.students set gold=(wallet->>'altin')::numeric where id=actor;
  insert into public.dm_game_reward_runs(student_id,run_id,game_key,class_no,units,xp,gold)
    values(actor,reward_key,'papi-kafa-kupasi',0,'{}',grant_xp,grant_gold);
  return jsonb_build_object('ok',true,'xp',grant_xp,'gold',grant_gold,'yo',wallet);
end $$;

revoke all on function public.dm_kafa_match_start(uuid,uuid,integer,bigint) from public, anon, authenticated;
revoke all on function public.dm_kafa_match_reward(uuid,uuid,boolean) from public, anon, authenticated;
grant execute on function public.dm_kafa_match_start(uuid,uuid,integer,bigint) to service_role;
grant execute on function public.dm_kafa_match_reward(uuid,uuid,boolean) to service_role;
commit;
