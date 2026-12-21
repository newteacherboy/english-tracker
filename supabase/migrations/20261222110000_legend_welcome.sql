create table dm_private.legend_welcome (
 student_id uuid primary key references public.students(id) on delete cascade,
 seen_at timestamptz
);
revoke all on dm_private.legend_welcome from public,anon,authenticated;
insert into dm_private.legend_welcome(student_id)
select s.id from public.students s join public.extra_data e on s.id=e.student_id and e.key_name='yo'
where s.role='student' and s.status='approved' and s.frozen_at is null
and public.dm_student_level((e.value->>'totalXp')::numeric)>=5
on conflict do nothing;
create function public.dm_legend_welcome(p_token text,p_seen boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
declare st public.students;
begin
 st:=dm_private.rpc_ogrenci(p_token,'');
 if st.id is null then return false; end if;
 if p_seen then
  update dm_private.legend_welcome set seen_at=now() where student_id=st.id and seen_at is null;
  return false;
 end if;
 return exists(select 1 from dm_private.legend_welcome where student_id=st.id and seen_at is null);
end $$;
revoke all on function public.dm_legend_welcome(text,boolean) from public;
grant execute on function public.dm_legend_welcome(text,boolean) to anon,authenticated;
