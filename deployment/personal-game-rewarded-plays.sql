-- Existing per-game verified video ledger, extended to additional personal games.
alter table dm_ad_rewards.premium_offers drop constraint premium_offers_game_check;
alter table dm_ad_rewards.premium_offers add constraint premium_offers_game_check check(game in ('word-match','papizzle','cloud-flight','word-blocks','tower','word-goal','rally','duel-live','duel-papi','dalga-sorfu','race-live','race-papi','sapan-duel','sapan-firtinasi','kartopu','dortnala','zirve','maden','kristal','okcu','kusatma','football'));
alter table dm_private.football_user add column if not exists daily_plays integer not null default 0;
create or replace function dm_private.personal_ad_credits(actor uuid, game_key text, day_key date) returns integer language sql stable security invoker set search_path='' as $$ select count(*)::int from dm_ad_rewards.premium_offers where student_id=actor and game=game_key and reward_day=day_key and redeemed_at is not null $$;
revoke all on function dm_private.personal_ad_credits(uuid,text,date) from public,anon,authenticated;
grant execute on function dm_private.personal_ad_credits(uuid,text,date) to service_role;
do $install$
declare src text; g text; sig regprocedure;
begin
 foreach g in array array['zirve','maden','kristal','okcu'] loop
  sig:=format('public.dm_%s_play(uuid,text,uuid,integer,jsonb)',g)::regprocedure;
  src:=pg_get_functiondef(sig);
  if position('personal_ad_credits' in src)=0 then
   if position('  response:=jsonb_build_object(''ok'',true,''plan'',plan,''limit'',cap' in src)=0 then raise exception 'quota contract %',g; end if;
   execute replace(src,'  response:=jsonb_build_object(''ok'',true,''plan'',plan,''limit'',cap',format('  if cap is not null and plan=''free'' then cap:=cap+dm_private.personal_ad_credits(p_actor,%L,local_day); end if; %s response:=jsonb_build_object(''ok'',true,''plan'',plan,''limit'',cap',g,chr(10)));
  end if;
 end loop;
 src:=pg_get_functiondef('public.dm_kartopu_play(uuid,text,uuid,uuid,integer)'::regprocedure);
 if position('personal_ad_credits' in src)=0 then
  if position('  if now()<opens_at' in src)=0 then raise exception 'kartopu quota contract';end if;
  execute replace(src,'  if now()<opens_at', E'  if cap is not null and plan=''free'' then cap:=cap+dm_private.personal_ad_credits(p_actor,''kartopu'',today); end if;\n  if now()<opens_at');
 end if;
 src:=pg_get_functiondef('public.dm_dortnala(uuid,text,uuid,integer,integer,jsonb)'::regprocedure);
 if position('personal_ad_credits' in src)=0 then
  if position('  select count(*) into v_used' in src)=0 then raise exception 'dortnala quota contract';end if;
  execute replace(src,'  select count(*) into v_used', E'  if v_plan=''free'' then v_limit:=v_limit+dm_private.personal_ad_credits(p_actor,''dortnala'',(v_now at time zone ''Europe/Istanbul'')::date); end if;\n  select count(*) into v_used');
 end if;
 src:=pg_get_functiondef('public.dm_kusatma_play(uuid,text,uuid,integer,jsonb,text)'::regprocedure);
 if position('personal_ad_credits' in src)=0 then
  if position(' used:=case' in src)=0 then raise exception 'kusatma quota contract';end if;
  execute replace(src,' used:=case', E' if plan=''free'' then quota:=quota+dm_private.personal_ad_credits(p_actor,''kusatma'',today); end if;\n used:=case');
 end if;
 src:=pg_get_functiondef('public.dm_football(text,text,uuid,text,integer,text,integer,integer)'::regprocedure);
 if position('personal_ad_credits' in src)=0 then
  if position('''left'',case when u.played=today then 0 else 1 end' in src)=0 or position('if not premium and u.played=today then' in src)=0 or position('where actor=who and played=today)' in src)=0 or position('set played=today where actor=who' in src)=0 then raise exception 'football quota contract';end if;
  src:=replace(src,'''left'',case when u.played=today then 0 else 1 end','''plan'',public.dm_plan(s.id,''student''),''left'',greatest(0,1+case when public.dm_plan(s.id,''student'')=''free'' then dm_private.personal_ad_credits(s.id,''football'',today) else 0 end-case when u.played=today then greatest(1,u.daily_plays) else 0 end)');
  src:=replace(src,'if not premium and u.played=today then','if not premium and (info->>''left'')::int<=0 then');
  src:=replace(src,'where actor=who and played=today)','where actor=who and played=today and greatest(1,daily_plays)>=1+case when public.dm_plan(who,''student'')=''free'' then dm_private.personal_ad_credits(who,''football'',today) else 0 end)');
  src:=replace(src,'set played=today where actor=who','set daily_plays=case when played=today then greatest(1,daily_plays)+1 else 1 end,played=today where actor=who');
  execute src;
 end if;
end $install$;
create or replace function dm_private.personal_ad_access(actor uuid, game_key text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare a jsonb; d date:=(now() at time zone 'Europe/Istanbul')::date; n int; cap int; p text:=public.dm_plan(actor,'student');
begin
 case game_key
 when 'zirve' then a:=public.dm_zirve_play(actor,'status',null,null,null);
 when 'maden' then a:=public.dm_maden_play(actor,'status',null,null,null);
 when 'kristal' then a:=public.dm_kristal_play(actor,'status',null,null,null);
 when 'okcu' then a:=public.dm_okcu_play(actor,'status',null,null,null);
 when 'kartopu' then a:=public.dm_kartopu_play(actor,'status',null,null,null);
 when 'dortnala' then
  select count(*)::int into n from public.dm_dortnala_runs where student_id=actor and started_at>=d::timestamp at time zone 'Europe/Istanbul';
  cap:=2+dm_private.personal_ad_credits(actor,game_key,d); a:=jsonb_build_object('ok',true,'remaining',greatest(0,cap-n));
 when 'kusatma' then
  if now()<timestamptz '2027-01-12 00:30:00+03' then return jsonb_build_object('ok',false); end if;
  select coalesce((select plays from public.dm_kusatma where student_id=actor and day_key=d),0) into n;
  a:=jsonb_build_object('ok',true,'remaining',greatest(0,1+dm_private.personal_ad_credits(actor,game_key,d)-n));
 when 'football' then
  if now()<timestamptz '2027-01-01 00:00:00+03' then return jsonb_build_object('ok',false); end if;
  select coalesce((select greatest(1,daily_plays) from dm_private.football_user where football_user.actor=personal_ad_access.actor and played=d),0) into n;
  a:=jsonb_build_object('ok',true,'remaining',greatest(0,1+dm_private.personal_ad_credits(actor,game_key,d)-n));
 else raise exception 'Geçersiz oyun.';
 end case;
 return a||jsonb_build_object('plan',p);
end $$;
revoke all on function dm_private.personal_ad_access(uuid,text) from public,anon,authenticated;
grant execute on function dm_private.personal_ad_access(uuid,text) to service_role;
do $offer$
declare src text;
begin
 src:=pg_get_functiondef('public.dm_premium_ad_offer(uuid,text,text,uuid)'::regprocedure);
 if position('personal_ad_access' in src)=0 then
  if position('''dalga-sorfu'',''sapan-firtinasi'') or game_key is null' in src)=0 or position(' if op=''prepare'' then' in src)=0 or position('if (access->>''remaining'')::int>0 then' in src)=0 then raise exception 'offer contract changed';end if;
  src:=replace(src,'''dalga-sorfu'',''sapan-firtinasi'') or game_key is null','''dalga-sorfu'',''sapan-firtinasi'',''kartopu'',''dortnala'',''zirve'',''maden'',''kristal'',''okcu'',''kusatma'',''football'') or game_key is null');
  src:=replace(src,E' if op=''prepare'' then\n  access:=case', E' if exists(select 1 from public.teacher_portal_guests where student_id=actor) then raise exception ''Öğrenci oturumu gerekli.''; end if;\n if game_key in (''kartopu'',''dortnala'',''zirve'',''maden'',''kristal'',''okcu'',''kusatma'',''football'') and public.dm_plan(actor,''student'') is distinct from ''free'' then raise exception ''Geçersiz teklif. Free hesabı gerekli.''; end if;\n if op=''prepare'' then\n  access:=case when game_key in (''kartopu'',''dortnala'',''zirve'',''maden'',''kristal'',''okcu'',''kusatma'',''football'') then dm_private.personal_ad_access(actor,game_key)');
  src:=replace(src,'if (access->>''remaining'')::int>0 then','if coalesce((access->>''ok'')::boolean,true)=false or (access->>''remaining'') is null or (access->>''remaining'')::int>0 then');
  src:=replace(src,'case when game_key in (''dalga-sorfu'',''sapan-firtinasi'') then ''{}''::jsonb','case when game_key in (''kartopu'',''dortnala'',''zirve'',''maden'',''kristal'',''okcu'',''kusatma'',''football'') then dm_private.personal_ad_access(actor,game_key) when game_key in (''dalga-sorfu'',''sapan-firtinasi'') then ''{}''::jsonb');
  src:=replace(src,'game_key not in (''dalga-sorfu'',''sapan-firtinasi'')','game_key not in (''dalga-sorfu'',''sapan-firtinasi'',''kartopu'',''dortnala'',''zirve'',''maden'',''kristal'',''okcu'',''kusatma'',''football'')');
  execute src;
 end if;
end $offer$;
