begin;
-- Read only approved, socially visible profile portraits in batches (same authorization as membership frames).
create or replace function public.dm_profile_portraits(p_token text,p_names text[])
returns table(name text,milestone int,karakter jsonb)
language sql volatile security definer set search_path='' as $$
 select a.name,
 case when c.milestone is not null and public.dm_student_level(
  case when e.value->>'totalXp' ~ '^[0-9]{1,15}(\.[0-9]{1,6})?$' then (e.value->>'totalXp')::numeric else 0 end
 ) >= c.milestone then c.milestone else 0 end,
 case when e.value->'karakter'->>'cins' in ('k','e') then
 jsonb_build_object('cins',e.value->'karakter'->>'cins','s',coalesce((
  select jsonb_object_agg(x.key,x.value)
  from jsonb_each(case when jsonb_typeof(e.value->'karakter'->'s')='object' then e.value->'karakter'->'s' else '{}'::jsonb end) x
  where x.key in ('ten','sac','sacRenk','goz','gozRenk','agiz','kiyafet','sapka','gozluk','dost','detay','arka','cerceve','govdeTip','durus','kas','burun','yuz','sakal','ayakkabi','pantolon','boy')
 ),'{}'::jsonb)) else null end
 from public.dm_avatar_membership_tiers(p_token,p_names) a
 join public.students s on dm_private.tr_ad(s.username)=dm_private.tr_ad(a.name)
 left join public.extra_data e on e.student_id=s.id and e.key_name='yo'
 left join dm_private.legend_choice c on c.student_id=s.id;
$$;
-- Explicitly change the student's own appearance. Never change account identity, points, inventory or earned milestones.
create or replace function public.dm_profile_character_select(p_token text,p_gender text)
returns jsonb
language plpgsql security definer set search_path='' as $$
declare st public.students; wallet jsonb; character jsonb;
begin
 if p_gender is null or p_gender not in ('k','e') then raise exception 'Geçerli karakteri seç.'; end if;
 st:=dm_private.rpc_ogrenci(p_token,'');
 if st.id is null then raise exception 'Öğrenci oturumu gerekli.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(st.id::text,17));
 perform 1 from public.students where id=st.id and role='student' and status='approved' and frozen_at is null for update;
 if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
 select value into wallet from public.extra_data where student_id=st.id and key_name='yo' for update;
 if wallet is null then raise exception 'Önce hesabının yüklenmesini bekle.'; end if;
 character:=case when jsonb_typeof(wallet->'karakter')='object' then wallet->'karakter' else '{}'::jsonb end;
 if character->>'cins' is distinct from p_gender then character:=jsonb_set(character,'{s}','{}'::jsonb); end if;
 character:=jsonb_set(character,'{cins}',to_jsonb(p_gender));
 character:=jsonb_set(character,'{papi}','"character"'::jsonb);
 if not (character ? 's') then character:=jsonb_set(character,'{s}','{}'::jsonb); end if;
 if not (character ? 'sahip') then character:=jsonb_set(character,'{sahip}','[]'::jsonb); end if;
 wallet:=jsonb_set(wallet-'profilKrk','{karakter}',character);
 update public.extra_data set value=wallet,updated_at=greatest(clock_timestamp(),updated_at+interval '1 millisecond')
 where student_id=st.id and key_name='yo';
 delete from dm_private.legend_choice where student_id=st.id;
 return wallet;
end;
$$;
revoke all on function public.dm_profile_portraits(text,text[]),public.dm_profile_character_select(text,text) from public,anon,authenticated;
grant execute on function public.dm_profile_portraits(text,text[]),public.dm_profile_character_select(text,text) to anon,authenticated;
commit;
