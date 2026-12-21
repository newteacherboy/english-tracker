begin;
create or replace function public.dm_student_level(x numeric) returns integer
language sql immutable set search_path='' as $$
 select count(*)::int from unnest(array[0,40,100,180,300,480,720,1040,1450,1950,2550,3250,4050,4950,5950,7000,8100,9250,10450,11700,13000,14350,15750,17200,18700,20250,21850,23500,25200,26950,29350,32150,35350,38950,42950,47350,52150,57350,62950,68950,83950,99950,116950,134950,153950,173950,194950,216950,239950,263950,288950,314950,341950,369950,398950,428950,459950,491950,524950,558950,593950,629950,666950,704950,743950,783950,824950,866950,909950,953950,998950,1044950,1091950,1139950,1188950,1238950,1289950,1341950,1394950,1448950,1503950,1559950,1616950,1674950,1733950,1793950,1854950,1916950,1979950,2043950,2108950,2174950,2241950,2309950,2378950,2448950,2519950,2591950,2664950,2738950]) t where t<=greatest(0,coalesce(x,0))
$$;
create table dm_private.legend_awards(
 student_id uuid references public.students(id) on delete cascade,
 lvl int check(lvl=0 or lvl between 41 and 100),
 gold int not null, premium_days int not null, granted_at timestamptz default now(),
 primary key(student_id,lvl));
create table dm_private.legend_founders(
 student_id uuid primary key references public.students(id) on delete cascade,
 eligible boolean not null);
revoke all on dm_private.legend_awards,dm_private.legend_founders from public,anon,authenticated;
-- Freeze eligibility once. Inconsistent balances require a manual review.
insert into dm_private.legend_founders
 select s.id,coalesce(s.xp>=68950 and (e.value->>'totalXp')::numeric>=68950,false)
 from public.students s join public.extra_data e on s.id=e.student_id and e.key_name='yo'
 where s.status='approved' and s.frozen_at is null and s.role='student'
 and greatest(s.xp,(e.value->>'totalXp')::numeric)>=68950;

create function public.dm_legend_journey(p_token text,p_levels int[] default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare st public.students; v jsonb; total numeric; n int; g int; d int; delta int:=0; days int:=0;
 pioneer boolean; claimed int[]:='{}'; wallet jsonb; until_at timestamptz;
begin
 st:=dm_private.rpc_ogrenci(p_token,'');
 if st.id is null or st.status is distinct from 'approved' or st.role is distinct from 'student'
 or st.frozen_at is not null or cardinality(p_levels)>61 then raise exception 'Invalid journey request';end if;
 perform pg_advisory_xact_lock(hashtextextended(st.id::text,17));
 perform 1 from public.students where id=st.id for update;
 select value into strict v from public.extra_data where student_id=st.id and key_name='yo' for update;
 total:=coalesce((v->>'totalXp')::numeric,0);
 pioneer:=exists(select 1 from dm_private.legend_founders where student_id=st.id and eligible);
 for n in select distinct unnest(p_levels) loop
  if n is null or not ((n=0 and pioneer) or n between 41 and public.dm_student_level(total)) then raise exception 'Locked reward'; end if;
  g:=case n when 0 then 1000 when 45 then 500 when 55 then 750 when 65 then 1000 when 85 then 1500
  else case when n%10=1 or n%5=0 then 0 else 25 end end;
  d:=case n when 50 then 3 when 70 then 7 when 90 then 15 when 100 then 30 else 0 end;
  insert into dm_private.legend_awards(student_id,lvl,gold,premium_days) values(st.id,n,g,d) on conflict do nothing;
  if found then delta:=delta+g;days:=days+d;claimed:=array_append(claimed,n);end if;
 end loop;
 if delta>0 then
  v:=public.dm_progress_credit(st.id,delta);
  wallet:=jsonb_build_object('altin',v->'altin','guncelleme',v->'guncelleme','dmRewardVersion',v->'dmRewardVersion');
 end if;
 if days>0 then
  select greatest(now(),max(valid_until)) into until_at from public.dm_entitlements
   where account_id=st.id and account_role='student' and state='active'
   and product_key in ('diji_premium_pro','premium','premium_plus','premium_max','diji_premium','diji_premium_plus','diji_premium_max');
  insert into dm_private.legend_premium(student_id,expires) values(st.id,until_at+make_interval(days=>days))
   on conflict(student_id) do update set expires=greatest(dm_private.legend_premium.expires,until_at)+make_interval(days=>days);
 end if;
 return jsonb_build_object('xp',total,'pioneer',pioneer,'name',st.username,'wallet',wallet,'claimed',claimed,
 'taken',array(select lvl from dm_private.legend_awards where student_id=st.id));
end $$;
revoke all on function public.dm_legend_journey(text,int[]) from public;
grant execute on function public.dm_legend_journey(text,int[]) to anon,authenticated;
create table dm_private.legend_premium(student_id uuid primary key references public.students(id) on delete cascade,expires timestamptz not null);
revoke all on dm_private.legend_premium from public,anon,authenticated;
create function dm_private.legend_access(actor uuid) returns boolean language sql stable security definer set search_path='' as $$
select exists(select from dm_private.legend_premium where student_id=actor and expires>now())
$$;
-- Keep the existing plan logic, including school and team grants. Abort on drift.
do $patch$
declare src text:=pg_get_functiondef('public.dm_plan(uuid,text)'::regprocedure);
begin
 if position('select case' in src)=0 or src like '%legend_access%' then raise exception 'Check dm_plan definition';end if;
 execute regexp_replace(src,'select case','select case when account_role=''student'' and dm_private.legend_access(actor) then ''premium_pro''');
end $patch$;
commit;
