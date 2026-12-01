create function public.dm_avatar_membership_tiers(p_token text, p_names text[])
returns table(name text, tier text)
language plpgsql security definer set search_path = '' as $$
declare
  viewer public.students;
begin
  if coalesce(cardinality(p_names), 0) not between 1 and 100 then
    return;
  end if;
  viewer := dm_private.rpc_ogrenci(p_token, '');
  if viewer.id is null then
    return;
  end if;

  return query
    select distinct requested.name, public.dm_plan(student.id, 'student')
    from unnest(p_names) as requested(name)
    join public.students student on dm_private.tr_ad(student.username) = dm_private.tr_ad(requested.name)
    where length(requested.name) between 1 and 100
      and student.status = 'approved' and student.role = 'student' and student.frozen_at is null
      and (
        student.id = viewer.id
        or (
          public.dm_social_allowed(viewer.id, 'social')
          and public.dm_social_allowed(student.id, 'profile')
          and not public.dm_blocked(viewer.id, student.id)
        )
      );
end;
$$;

revoke all on function public.dm_avatar_membership_tiers(text, text[]) from public;
grant execute on function public.dm_avatar_membership_tiers(text, text[]) to anon, authenticated;
