create function public.dm_team_invite_students(
  p_token text, p_query text default '', p_after text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor public.students;
  captain_team uuid;
  needle text := dm_private.tr_ad(left(p_query,80));
  cursor_name text := dm_private.tr_ad(p_after);
begin
  actor := dm_private.duel_session(p_token);
  if actor.id is null then
    return jsonb_build_object('ok',false,'message','Öğrenci oturumu gerekli.');
  end if;

  select t.id into captain_team
    from dm_private.teams t
    join dm_private.team_members m on m.team_id=t.id and m.student_id=actor.id
    where t.captain=actor.id and t.deleted_at is null;

  if captain_team is null or not public.dm_social_allowed(actor.id,'social') then
    return jsonb_build_object('ok',false,'message','Öğrenci listesi takım kaptanına açıktır.');
  end if;

  return (
    with candidates as (
      select u.id,u.username,dm_private.tr_ad(u.username) as name_key
      from public.students u
      where u.status='approved' and u.role='student' and u.frozen_at is null
        and u.username<>'dijimedu_demo'
        and coalesce(u.profile->>'teacher_portal_guest','')<>'true'
        and u.username !~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$'
        and strpos(dm_private.tr_ad(u.username),needle)>0
        and (u.id=actor.id or (
          public.dm_social_allowed(u.id,'profile') and not public.dm_blocked(actor.id,u.id)
        ))
    ), page as (
      select *,
        case when name_key=needle then 0 else 1 end as priority
      from candidates
      where p_after is null or
        (case when name_key=needle then 0 else 1 end,name_key collate "C",username collate "C")
          > (case when cursor_name=needle then 0 else 1 end,cursor_name collate "C",p_after collate "C")
      order by priority,name_key collate "C",username collate "C"
      limit 51
    ), rows as (
      select p.username,
        row_number() over (order by p.priority,p.name_key collate "C",p.username collate "C") as n,
        case
          when p.id=actor.id then 'self'
          when m.team_id=captain_team then 'member'
          when m.team_id is not null then 'other-team'
          when exists(
            select 1 from dm_private.team_requests r
            where r.team_id=captain_team and r.student_id=p.id and r.kind='invite'
              and r.created_at>now()-interval '24 hours'
          ) then 'pending'
          else 'available'
        end as state
      from page p
      left join dm_private.team_members m on m.student_id=p.id
    )
    select jsonb_build_object(
      'ok',true,
      'rows',coalesce(jsonb_agg(jsonb_build_object('name',username,'state',state) order by n)
        filter (where n<=50),'[]'::jsonb),
      'next',case when count(*)>50 then max(username) filter (where n=50) end
    ) from rows
  );
end;
$$;

revoke all on function public.dm_team_invite_students(text,text,text) from public;
grant execute on function public.dm_team_invite_students(text,text,text) to anon,authenticated;

-- A directory row supplies the canonical username. Prefer it when two accounts
-- have the same Turkish-normalized name, and retain the existing typed-name fallback.
do $$
declare
  definition text := pg_get_functiondef('public.dm_team_manage(text,text,jsonb)'::regprocedure);
  lookup text := $lookup$select * into target from public.students where dm_private.tr_ad(username)=dm_private.tr_ad(trim(left(p_data->>'name',80))) limit 1;$lookup$;
begin
  if strpos(definition,lookup)=0 then
    raise exception 'Expected team invitation username lookup is missing';
  end if;
  execute replace(definition,lookup,$lookup$select * into target from public.students
    where dm_private.tr_ad(username)=dm_private.tr_ad(trim(left(p_data->>'name',80)))
    order by (username=trim(left(p_data->>'name',80))) desc,id limit 1;$lookup$);
end;
$$;
