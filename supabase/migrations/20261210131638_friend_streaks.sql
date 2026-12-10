create table public.dm_friend_streaks (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.students(id) on delete cascade,
  starts_on date not null,
  unique (host_id, starts_on)
);

create table public.dm_friend_streak_members (
  streak_id uuid not null references public.dm_friend_streaks(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  accepted_at timestamptz,
  declined_at timestamptz,
  claimed_at timestamptz,
  primary key (streak_id, student_id)
);
create index on public.dm_friend_streak_members (student_id, streak_id);

create table public.dm_friend_streak_days (
  streak_id uuid not null,
  student_id uuid not null,
  day date not null,
  primary key (streak_id, student_id, day),
  foreign key (streak_id, student_id)
    references public.dm_friend_streak_members(streak_id, student_id) on delete cascade
);

alter table public.dm_friend_streaks enable row level security;
alter table public.dm_friend_streak_members enable row level security;
alter table public.dm_friend_streak_days enable row level security;
revoke all on public.dm_friend_streaks, public.dm_friend_streak_members, public.dm_friend_streak_days from public, anon, authenticated;
grant select, insert, update on public.dm_friend_streaks, public.dm_friend_streak_members, public.dm_friend_streak_days to service_role;

create function public.dm_note_friend_streak_day(actor uuid, practiced_at timestamptz)
returns void language sql security invoker set search_path = '' as $$
  insert into public.dm_friend_streak_days (streak_id, student_id, day)
  select s.id, actor, (practiced_at at time zone 'Europe/Istanbul')::date
  from public.dm_friend_streak_members m
  join public.dm_friend_streaks s on s.id = m.streak_id
  where m.student_id = actor and m.accepted_at <= practiced_at
    and (practiced_at at time zone 'Europe/Istanbul')::date between s.starts_on and s.starts_on + 6
  on conflict do nothing;
$$;
revoke execute on function public.dm_note_friend_streak_day(uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.dm_note_friend_streak_day(uuid,timestamptz) to service_role;

create function public.dm_friend_streak_activity()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_table_name = 'extra_data' then
    if new.value->>'lastReviewedAt' is distinct from old.value->>'lastReviewedAt'
        and new.value->>'lastCorrect' = 'true' then
      perform public.dm_note_friend_streak_day(new.student_id, statement_timestamp());
    end if;
  else
    perform public.dm_note_friend_streak_day(new.student_id, new.completed_at);
  end if;
  return new;
end;
$$;
revoke execute on function public.dm_friend_streak_activity() from public, anon, authenticated;
grant execute on function public.dm_friend_streak_activity() to service_role;
create trigger dm_school_friend_streak after insert on public.level_completions
  for each row execute function public.dm_friend_streak_activity();
create trigger dm_learning_friend_streak after insert on public.dm_route_mission_completions
  for each row execute function public.dm_friend_streak_activity();
create trigger dm_review_friend_streak after update of value on public.extra_data
  for each row when (new.key_name ~ '^review_word:[0-9a-f]{64}$') execute function public.dm_friend_streak_activity();

create function public.dm_friend_streak_request(
  p_token text, p_action text, p_streak uuid default null, p_username text default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  actor uuid;
  invitee uuid;
  selected public.dm_friend_streaks%rowtype;
  today date := (now() at time zone 'Europe/Istanbul')::date;
  entry public.dm_friend_streak_members%rowtype;
  points integer;
  top_points integer;
  players integer;
  wallet jsonb;
  version bigint;
  earned boolean := false;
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

  if p_action = 'invite' then
    perform pg_advisory_xact_lock(hashtextextended(actor::text, 17452));
    select st.id into invitee from public.students st
    where lower(st.username)=lower(trim(p_username)) and st.id<>actor
      and st.role='student' and st.status='approved' and st.frozen_at is null
      and st.username<>'dijimedu_demo' and not public.dm_blocked(st.id,actor)
      and not exists (select 1 from public.dm_social_controls c where c.student_id=st.id
        and (c.social_enabled is false or c.profile_visible is false or c.suspended_until>now()));
    if invitee is null then return jsonb_build_object('ok',false,'message','Bu hesaba davet gönderilemiyor.'); end if;
    select * into selected from public.dm_friend_streaks where host_id=actor and starts_on>today-7 order by starts_on desc limit 1;
    if selected.id is null then
      if exists(select 1 from public.dm_friend_streak_members m join public.dm_friend_streaks s on s.id=m.streak_id
        where m.student_id=actor and m.accepted_at is not null and s.starts_on>today-7) then
        return jsonb_build_object('ok',false,'message','Zaten devam eden bir serin var.');
      end if;
      insert into public.dm_friend_streaks(host_id,starts_on) values(actor,today) returning * into selected;
      insert into public.dm_friend_streak_members(streak_id,student_id,accepted_at) values(selected.id,actor,now());
    end if;
    insert into public.dm_friend_streak_members(streak_id,student_id) values(selected.id,invitee)
    on conflict do nothing;
    if not found then return jsonb_build_object('ok',false,'message','Bu kullanıcı için zaten bir davet var.'); end if;
    p_streak := selected.id;
  elsif p_action in ('accept','decline') then
    perform pg_advisory_xact_lock(hashtextextended(actor::text, 17452));
    if p_action='accept' and exists(select 1 from public.dm_friend_streak_members m
      join public.dm_friend_streaks s on s.id=m.streak_id
      where m.student_id=actor and m.accepted_at is not null and s.starts_on>today-7) then
      return jsonb_build_object('ok',false,'message','Zaten devam eden bir serin var.');
    end if;
    update public.dm_friend_streak_members m
      set accepted_at=case when p_action='accept' then now() end,
          declined_at=case when p_action='decline' then now() end
      from public.dm_friend_streaks s
      where s.id=m.streak_id and s.id=p_streak and m.student_id=actor
        and m.accepted_at is null and m.declined_at is null and today<s.starts_on+7
        and not public.dm_blocked(s.host_id,actor)
        and not exists (select 1 from public.dm_social_controls c where c.student_id=s.host_id
          and (c.social_enabled is false or c.suspended_until>now()));
    if not found then return jsonb_build_object('ok',false,'message','Bu davet artık geçerli değil.'); end if;
    if p_action='decline' then p_streak:=null; end if;
  elsif p_action = 'claim' then
    select * into entry from public.dm_friend_streak_members m
    where m.streak_id=p_streak and m.student_id=actor and m.accepted_at is not null for update;
    if entry.student_id is null then return jsonb_build_object('ok',false,'message','Bu yarışmaya katılmadın.'); end if;
    select * into selected from public.dm_friend_streaks s where s.id=p_streak;
    if today<selected.starts_on+7 then return jsonb_build_object('ok',false,'message','Yarışma henüz bitmedi.'); end if;
    select count(*) into players from public.dm_friend_streak_members
      where streak_id=p_streak and accepted_at is not null;
    select count(*) into points from public.dm_friend_streak_days where streak_id=p_streak and student_id=actor;
    select max(n) into top_points from (
      select count(*) n from public.dm_friend_streak_days where streak_id=p_streak group by student_id
    ) counts;
    if players<2 or points=0 or points<>top_points then return jsonb_build_object('ok',false,'message','Bu yarışmada kazanılmış ödül yok.'); end if;
    select value into wallet from public.extra_data where student_id=actor and key_name='yo' for update;
    if not found then return jsonb_build_object('ok',false,'message','Hesap ilerlemen hazırlanıyor. Biraz sonra tekrar dene.'); end if;
    if entry.claimed_at is null then
      version := greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,
        coalesce((wallet->>'guncelleme')::bigint,0)+1, coalesce((wallet->>'dmRewardVersion')::bigint,0)+1);
      wallet := wallet || jsonb_build_object(
        'totalXp',coalesce((wallet->>'totalXp')::numeric,0)+500,
        'altin',coalesce((wallet->>'altin')::numeric,0)+300,
        'guncelleme',version,'dmRewardVersion',version,'dmProgressProtocol',1);
      wallet := jsonb_set(wallet,'{xpGun}',jsonb_build_object('tarih',today,'xp',
        case when wallet#>>'{xpGun,tarih}'=today::text then coalesce((wallet#>>'{xpGun,xp}')::numeric,0)+500 else 500 end));
      wallet := jsonb_set(wallet,'{log}',coalesce(wallet->'log','{}'::jsonb));
      wallet := jsonb_set(wallet,array['log',today::text],to_jsonb(coalesce((wallet#>>array['log',today::text])::numeric,0)+500));
      update public.extra_data set value=wallet,updated_at=now() where student_id=actor and key_name='yo' returning value into wallet;
      update public.students set xp=greatest(coalesce(xp,0),(wallet->>'totalXp')::numeric) where id=actor;
      update public.dm_friend_streak_members set claimed_at=now() where streak_id=p_streak and student_id=actor;
      earned := true;
    end if;
  elsif p_action <> 'status' then
    return jsonb_build_object('ok',false,'message','İşlem geçersiz.');
  end if;

  return jsonb_build_object(
    'ok',true, 'selected',p_streak, 'today',today, 'earned',earned, 'yo',wallet,
    'streaks',coalesce((
      select jsonb_agg(t.data order by t.starts_on desc, t.id) from (
        select s.id,s.starts_on,jsonb_build_object(
          'id',s.id,'host',case when public.dm_blocked(s.host_id,actor) then 'Oyuncu' else h.username end,
          'mine',s.host_id=actor,'joined',m.accepted_at is not null,'claimed',m.claimed_at is not null,
          'finished',today>=s.starts_on+7,'day',least(7,greatest(1,today-s.starts_on+1)),
          'participants',case when m.accepted_at is null then '[]'::jsonb else coalesce((
            select jsonb_agg(jsonb_build_object(
              'name',case when public.dm_blocked(roster.student_id,actor) then 'Oyuncu' else roster.username end,
              'me',roster.student_id=actor,'points',roster.points,
              'today',case when roster.student_id=actor then roster.did_today else null end
            ) order by roster.points desc, roster.student_id)
            from (
              select r.student_id,st.username,count(d.day) points,coalesce(bool_or(d.day=today),false) did_today
              from public.dm_friend_streak_members r
              join public.students st on st.id=r.student_id
              left join public.dm_friend_streak_days d on d.streak_id=r.streak_id and d.student_id=r.student_id
              where r.streak_id=s.id and r.accepted_at is not null group by r.student_id,st.username
            ) roster
          ),'[]'::jsonb) end
        ) data from public.dm_friend_streak_members m
        join public.dm_friend_streaks s on s.id=m.streak_id
        join public.students h on h.id=s.host_id
        where m.student_id=actor and m.declined_at is null
          and (s.starts_on>today-7 or (m.accepted_at is not null and m.claimed_at is null and s.starts_on>today-37))
          and (m.accepted_at is not null or not public.dm_blocked(s.host_id,actor))
      ) t
    ),'[]'::jsonb)
  );
end;
$$;
revoke execute on function public.dm_friend_streak_request(text,text,uuid,text) from public, anon, authenticated;
grant execute on function public.dm_friend_streak_request(text,text,uuid,text) to service_role;
