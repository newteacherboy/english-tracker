-- Yenilmezler (15 günlük sıfırlanan sezon) takım sıralaması RPC'si.
-- Tüm Zamanlar mevcut dm_team_manage('ranking', {period:'all'}) ile kesintisiz devam eder.

create or replace function public.dm_team_cycle_ranking(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.students;
  info jsonb := dm_private.team_cycle_info(now());
  c_start timestamptz := (info->>'cycleStart')::timestamptz;
  c_end timestamptz := (info->>'cycleEnd')::timestamptz;
  rows jsonb;
begin
  s := dm_private.duel_session(p_token);
  if s.id is null then
    return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.');
  end if;
  if not public.dm_social_allowed(s.id, 'social') then
    return jsonb_build_object('ok', false, 'message', 'Takım özellikleri sosyal ayarlarında kapalı.');
  end if;

  select jsonb_agg(to_jsonb(x)) into rows
  from (
    select
      t.id,
      t.name,
      t.crest,
      sum(sc.points)::int as points
    from dm_private.teams t
    join dm_private.team_scores sc on sc.team_id = t.id
    where t.deleted_at is null
      and sc.created_at >= c_start
      and sc.created_at < c_end
    group by t.id, t.name, t.crest, t.created_at
    having sum(sc.points) > 0
    order by sum(sc.points) desc, t.created_at asc
    limit 50
  ) x;

  return jsonb_build_object(
    'ok', true,
    'cycleNo', (info->>'cycleNo')::int,
    'cycleStart', c_start,
    'cycleEnd', c_end,
    'rows', coalesce(rows, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.dm_team_cycle_ranking(text) from public;
grant execute on function public.dm_team_cycle_ranking(text) to anon, authenticated;

notify pgrst, 'reload schema';
