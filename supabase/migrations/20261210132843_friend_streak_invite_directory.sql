create function public.dm_friend_streak_directory(p_token text, p_search text, p_offset integer)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  actor uuid;
  streak uuid;
  today date := (now() at time zone 'Europe/Istanbul')::date;
  current_week date := date_trunc('week', today::timestamp)::date;
  search_term text := lower(left(trim(coalesce(p_search,'')),64));
  skip_rows integer := greatest(0,coalesce(p_offset,0));
begin
  select st.id into actor from public.portal_sessions ps
  join public.students st on st.id=ps.student_id
  where ps.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
    and ps.role='student' and ps.expires_at>now()
    and ps.teacher_portal_access_id is null and ps.session_scope is distinct from 'smartboard'
    and st.role='student' and st.status='approved' and st.frozen_at is null
    and st.username<>'dijimedu_demo';
  if actor is null then return jsonb_build_object('ok',false,'message','Kişisel öğrenci hesabınla giriş yap.'); end if;
  if exists(select 1 from public.dm_social_controls c where c.student_id=actor
    and (c.social_enabled is false or c.suspended_until>now())) then
    return jsonb_build_object('ok',false,'message','Arkadaş Serisi bu hesapta kapalı.');
  end if;

  select s.id into streak from public.dm_friend_streaks s
  where s.host_id=actor and s.starts_on>today-7 order by s.starts_on desc limit 1;

  return (
    with page as (
      select st.username, greatest(coalesce(w.xp,0),0) as xp,
        case when m.accepted_at is not null then 'joined'
             when m.declined_at is not null then 'declined'
             when m.student_id is not null then 'invited'
             else 'available' end as invite_state
      from public.students st
      left join public.dm_weekly_xp w on w.student_id=st.id and w.week_start=current_week
      left join public.dm_friend_streak_members m on m.student_id=st.id and m.streak_id=streak
      left join public.dm_social_controls c on c.student_id=st.id
      where st.id<>actor and st.role='student' and st.status='approved' and st.frozen_at is null
        and st.username<>'dijimedu_demo'
        and c.social_enabled is distinct from false and c.profile_visible is distinct from false
        and (c.suspended_until is null or c.suspended_until<=now())
        and (search_term='' or strpos(lower(st.username),search_term)>0)
        and not exists(select 1 from public.student_blocks b where
          (b.blocker_id=actor and b.blocked_id=st.id) or (b.blocker_id=st.id and b.blocked_id=actor))
      order by xp desc, lower(st.username), st.username
      offset skip_rows limit 26
    ), numbered as (
      select *, row_number() over (order by xp desc, lower(username), username) as pos from page
    )
    select jsonb_build_object('ok',true,
      'members',coalesce(jsonb_agg(jsonb_build_object('name',username,'xp',xp,'state',invite_state)
        order by pos) filter (where pos<=25),'[]'::jsonb),
      'next',case when count(*)>25 then skip_rows+25 end)
    from numbered
  );
end;
$$;
revoke execute on function public.dm_friend_streak_directory(text,text,integer) from public, anon, authenticated;
grant execute on function public.dm_friend_streak_directory(text,text,integer) to service_role;
