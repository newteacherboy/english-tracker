-- 2026-2027 Öğretmen Yıllık Planları & Haftalık Kazanımlar:
-- Ders programı, bildirim saati ve günde 1 kez açılış penceresi tercihleri + ders günü push gönderimi.
begin;

create table if not exists dm_private.teacher_annual_plan_prefs (
  teacher_id uuid primary key,
  popup_enabled boolean not null default false,
  push_enabled boolean not null default false,
  notify_time text not null default '08:00',
  schedule jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint teacher_annual_notify_time_chk check (notify_time ~ '^([01][0-9]|2[0-3]):(00|15|30|45)$')
);

create table if not exists dm_private.teacher_annual_push_log (
  teacher_id uuid not null,
  day_tr date not null,
  notify_time text not null,
  sent integer not null default 0,
  failed integer not null default 0,
  sent_at timestamptz not null default now(),
  primary key (teacher_id, day_tr, notify_time)
);

revoke all on dm_private.teacher_annual_plan_prefs from public, anon, authenticated;
revoke all on dm_private.teacher_annual_push_log from public, anon, authenticated;

-- Öğretmen Premium Pro RPC: Ders programı ve bildirim tercihlerini okur/kaydeder.
create or replace function public.dm_studio_annual_plans(
  credential text,
  operation text,
  payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := dm_private.studio_actor(credential);
  rec dm_private.teacher_annual_plan_prefs;
  v_popup boolean;
  v_push boolean;
  v_time text;
  v_sched jsonb;
begin
  if actor is null or not dm_private.studio_pilot_allowed(actor) then
    return '{"ok":false,"error":"unauthorized"}'::jsonb;
  end if;

  if operation = 'get' then
    select * into rec from dm_private.teacher_annual_plan_prefs where teacher_id = actor;
    if not found then
      return jsonb_build_object(
        'ok', true,
        'prefs', jsonb_build_object(
          'popup_enabled', false,
          'push_enabled', false,
          'notify_time', '08:00',
          'schedule', '[]'::jsonb
        )
      );
    end if;
    return jsonb_build_object(
      'ok', true,
      'prefs', jsonb_build_object(
        'popup_enabled', rec.popup_enabled,
        'push_enabled', rec.push_enabled,
        'notify_time', rec.notify_time,
        'schedule', rec.schedule,
        'updated_at', rec.updated_at
      )
    );
  elsif operation = 'save' then
    v_popup := coalesce((payload->>'popup_enabled')::boolean, false);
    v_push := coalesce((payload->>'push_enabled')::boolean, false);
    v_time := coalesce(nullif(trim(payload->>'notify_time'), ''), '08:00');
    if v_time !~ '^([01][0-9]|2[0-3]):(00|15|30|45)$' then
      return '{"ok":false,"error":"invalid_time"}'::jsonb;
    end if;
    v_sched := coalesce(payload->'schedule', '[]'::jsonb);
    if jsonb_typeof(v_sched) <> 'array' or jsonb_array_length(v_sched) > 25 then
      return '{"ok":false,"error":"invalid_schedule"}'::jsonb;
    end if;

    insert into dm_private.teacher_annual_plan_prefs(teacher_id, popup_enabled, push_enabled, notify_time, schedule, updated_at)
    values (actor, v_popup, v_push, v_time, v_sched, now())
    on conflict (teacher_id) do update
      set popup_enabled = excluded.popup_enabled,
          push_enabled = excluded.push_enabled,
          notify_time = excluded.notify_time,
          schedule = excluded.schedule,
          updated_at = now()
    returning * into rec;

    return jsonb_build_object(
      'ok', true,
      'prefs', jsonb_build_object(
        'popup_enabled', rec.popup_enabled,
        'push_enabled', rec.push_enabled,
        'notify_time', rec.notify_time,
        'schedule', rec.schedule,
        'updated_at', rec.updated_at
      )
    );
  end if;

  return '{"ok":false,"error":"invalid"}'::jsonb;
exception when invalid_text_representation or numeric_value_out_of_range or check_violation then
  return '{"ok":false,"error":"invalid"}'::jsonb;
end
$$;

revoke all on function public.dm_studio_annual_plans(text, text, jsonb) from public;
grant execute on function public.dm_studio_annual_plans(text, text, jsonb) to anon, authenticated;

-- Service-only RPC: Ders günü bildirimi zamanı gelen öğretmenleri atomik olarak claim eder.
create or replace function public.dm_teacher_annual_push_service(
  op text,
  arg jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  now_tr timestamp := now() at time zone 'Europe/Istanbul';
  today_tr date := now_tr::date;
  dow_tr integer := extract(isodow from now_tr)::integer;
  hhmm_tr text := to_char(now_tr, 'HH24:') || lpad(((extract(minute from now_tr)::integer / 15) * 15)::text, 2, '0');
  holidays date[] := array[
    date '2026-10-29',
    date '2026-11-16', date '2026-11-17', date '2026-11-18', date '2026-11-19', date '2026-11-20',
    date '2027-01-01',
    date '2027-01-25', date '2027-01-26', date '2027-01-27', date '2027-01-28', date '2027-01-29',
    date '2027-02-01', date '2027-02-02', date '2027-02-03', date '2027-02-04', date '2027-02-05',
    date '2027-03-08', date '2027-03-09', date '2027-03-10', date '2027-03-11', date '2027-03-12',
    date '2027-04-23',
    date '2027-05-01',
    date '2027-05-16', date '2027-05-17', date '2027-05-18', date '2027-05-19'
  ];
  rec record;
  out_items jsonb := '[]'::jsonb;
  today_classes jsonb;
  dev_list jsonb;
begin
  if op = 'claim' then
    -- Resmî tatillerde ve ara tatillerde ders günü bildirimi gönderilmez.
    if today_tr = any(holidays) then
      return jsonb_build_object('ok', true, 'holiday', true, 'items', '[]'::jsonb);
    end if;

    for rec in
      select p.teacher_id, p.notify_time, p.schedule
      from dm_private.teacher_annual_plan_prefs p
      where p.push_enabled = true
        and p.notify_time = hhmm_tr
        and jsonb_array_length(p.schedule) > 0
        and not exists (
          select 1 from dm_private.teacher_annual_push_log l
          where l.teacher_id = p.teacher_id
            and l.day_tr = today_tr
            and l.notify_time = hhmm_tr
        )
    loop
      -- Bugünkü haftanın gününe (1=Pzt..7=Paz) eşleşen dersleri filtrele
      select coalesce(jsonb_agg(elem), '[]'::jsonb) into today_classes
      from jsonb_array_elements(rec.schedule) elem
      where elem->'days' @> to_jsonb(dow_tr);

      if jsonb_array_length(today_classes) = 0 then
        continue;
      end if;

      -- Öğretmenin aktif push cihazlarını topla
      select coalesce(jsonb_agg(distinct jsonb_build_object('token', d.token, 'platform', d.platform)), '[]'::jsonb)
      into dev_list
      from dm_private.teacher_push_devices d
      join dm_private.teacher_push_sessions s on s.id = d.session_id
      where s.teacher_id = rec.teacher_id;

      if jsonb_array_length(dev_list) = 0 then
        continue;
      end if;

      insert into dm_private.teacher_annual_push_log(teacher_id, day_tr, notify_time)
      values (rec.teacher_id, today_tr, hhmm_tr)
      on conflict do nothing;

      if found then
        out_items := out_items || jsonb_build_array(jsonb_build_object(
          'teacher_id', rec.teacher_id,
          'day_tr', today_tr,
          'notify_time', hhmm_tr,
          'classes', today_classes,
          'devices', dev_list
        ));
      end if;
    end loop;

    return jsonb_build_object('ok', true, 'slot', hhmm_tr, 'items', out_items);

  elsif op = 'finish' then
    update dm_private.teacher_annual_push_log
    set sent = coalesce((arg->>'sent')::integer, 0),
        failed = coalesce((arg->>'failed')::integer, 0)
    where teacher_id = (arg->>'teacher_id')::uuid
      and day_tr = (arg->>'day_tr')::date
      and notify_time = (arg->>'notify_time');
    return '{"ok":true}'::jsonb;
  end if;

  return '{"ok":false,"error":"invalid"}'::jsonb;
end
$$;

revoke all on function public.dm_teacher_annual_push_service(text, jsonb) from public, anon, authenticated;
grant execute on function public.dm_teacher_annual_push_service(text, jsonb) to service_role;

-- Her 15 dakikada bir öğretmenlerin seçtiği bildirim saatlerini kontrol eder.
select cron.schedule(
  'dm-teacher-annual-push',
  '*/15 * * * *',
  $job$select net.http_post(
    url := 'https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/teacher-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-papi-worker', (select secret from dm_private.dm_papi_worker_secret where key_name = 'push_cron')
    ),
    body := jsonb_build_object('action', 'dispatch_annual'),
    timeout_milliseconds := 30000
  )$job$
);

commit;
