begin;
create table dm_private.legend_choice (
 student_id uuid primary key references public.students(id) on delete cascade,
 milestone int not null check(milestone in(5,10,20,30,40,41,51,61,71,81,91,100))
);
revoke all on dm_private.legend_choice from public,anon,authenticated;

create function public.dm_legend_select(p_token text,p_level int)
returns int language plpgsql security definer set search_path='' as $$
declare st public.students; earned int;
begin
 st:=dm_private.rpc_ogrenci(p_token,'');
 if st.id is null or st.status is distinct from 'approved' or st.frozen_at is not null or st.role is distinct from 'student' then raise exception 'Invalid session';end if;
 if p_level is null then return coalesce((select milestone from dm_private.legend_choice where student_id=st.id),0);end if;
 if p_level=0 then delete from dm_private.legend_choice where student_id=st.id;return 0;end if;
 select public.dm_student_level((value->>'totalXp')::numeric) into strict earned
 from public.extra_data where student_id=st.id and key_name='yo' for update;
 if p_level>earned or p_level not in(5,10,20,30,40,41,51,61,71,81,91,100) then raise exception 'Locked Papi';end if;
 insert into dm_private.legend_choice values(st.id,p_level) on conflict(student_id) do update set milestone=excluded.milestone;
 return p_level;
end $$;

create function public.dm_legend_portraits(p_token text,p_names text[])
returns table(name text,milestone int) language sql stable security definer set search_path='' as $$
 select a.name,c.milestone from public.dm_avatar_membership_tiers(p_token,p_names) a
 join public.students s on dm_private.tr_ad(s.username)=dm_private.tr_ad(a.name)
 join dm_private.legend_choice c on c.student_id=s.id
 join public.extra_data e on e.student_id=s.id and e.key_name='yo'
 where public.dm_student_level((e.value->>'totalXp')::numeric)>=c.milestone;
$$;
revoke all on function public.dm_legend_select(text,int),public.dm_legend_portraits(text,text[]) from public;
grant execute on function public.dm_legend_select(text,int),public.dm_legend_portraits(text,text[]) to anon,authenticated;
commit;
