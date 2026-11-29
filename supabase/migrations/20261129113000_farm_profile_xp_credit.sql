create or replace function public.dm_farm_profile_credit(p_actor uuid,p_xp bigint)
returns void language plpgsql security invoker set search_path='' as $$
declare st public.students; v jsonb; prior bigint; gain bigint; ver bigint;
 day text:=to_char(now() at time zone 'Europe/Istanbul','YYYY-MM-DD');
begin
 select * into st from public.students where id=p_actor for update;
 if not found or st.role<>'student' or st.status<>'approved' or st.frozen_at is not null then return;end if;
 select coalesce((value->>'xp')::bigint,0) into prior from public.extra_data where student_id=p_actor and key_name='farm_profile_xp_v1';
 gain:=greatest(0,p_xp-coalesce(prior,0));
 if gain=0 then return;end if;
 insert into public.extra_data(student_id,key_name,value) values(p_actor,'yo',jsonb_build_object('totalXp',0,'altin',coalesce(st.gold,0))) on conflict do nothing;
 select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
 ver:=greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,coalesce((v->>'guncelleme')::bigint,0)+1,coalesce((v->>'dmRewardVersion')::bigint,0)+1);
 v:=v||jsonb_build_object('totalXp',coalesce((v->>'totalXp')::numeric,0)+gain,'guncelleme',ver,'dmRewardVersion',ver,'dmProgressProtocol',1);
 v:=jsonb_set(v,'{xpGun}',case when v#>>'{xpGun,tarih}'=day then v->'xpGun' else jsonb_build_object('tarih',day,'xp',0) end);
 v:=jsonb_set(v,'{xpGun,xp}',to_jsonb(coalesce((v#>>'{xpGun,xp}')::numeric,0)+gain));
 v:=jsonb_set(v,'{log}',coalesce(v->'log','{}'));
 v:=jsonb_set(v,array['log',day],to_jsonb(coalesce((v#>>array['log',day])::numeric,0)+gain));
 update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
 insert into public.extra_data(student_id,key_name,value) values(p_actor,'farm_profile_xp_v1',jsonb_build_object('xp',p_xp))
 on conflict(student_id,key_name) do update set value=excluded.value,updated_at=now();
end;$$;
revoke all on function public.dm_farm_profile_credit(uuid,bigint) from public,anon,authenticated;
grant execute on function public.dm_farm_profile_credit(uuid,bigint) to service_role;
create or replace function public.dm_papi_farm_write(p_actor uuid,p_revision integer,p_action uuid,p_state jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 perform 1 from public.students where id=p_actor for update;
 if p_revision=0 then
  insert into public.dm_papi_farms(student_id,state,revision,last_action) values(p_actor,p_state,1,p_action) on conflict do nothing;
 else
  update public.dm_papi_farms set state=p_state,revision=revision+1,last_action=p_action,updated_at=now()
  where student_id=p_actor and revision=p_revision and last_action<>p_action;
 end if;
 get diagnostics n=row_count;
 if n=1 then perform public.dm_farm_profile_credit(p_actor,coalesce((p_state->>'xp')::bigint,0));end if;
 return n=1;
end;$$;
-- Credit saved farm XP once, including farms created before this migration.
do $$declare f record;begin
 for f in select student_id,state from public.dm_papi_farms order by student_id loop
  perform public.dm_farm_profile_credit(f.student_id,coalesce((f.state->>'xp')::bigint,0));
 end loop;
end;$$;