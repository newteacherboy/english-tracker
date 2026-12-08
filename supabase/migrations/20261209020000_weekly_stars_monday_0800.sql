-- Haftalık yıldızlar duyurusu yalnızca hafta bittikten sonra Pazartesi 08:00 (Europe/Istanbul)
-- itibarıyla ilk girişte 1 kez gösterilsin.
create or replace function public.dm_weekly_claim(actor uuid)
returns jsonb
language plpgsql
set search_path to ''
as $$
declare
  r public.dm_weekly_results;
  v jsonb;
  st public.students;
  ver bigint;
  week_boundary timestamp := date_trunc('week', now() at time zone 'Europe/Istanbul');
  release_at timestamptz := (week_boundary at time zone 'Europe/Istanbul') + interval '8 hours';
begin
  if not exists (
    select 1 from public.students where id = actor and status = 'approved' and role = 'student'
  ) then
    raise exception 'Öğrenci bulunamadı';
  end if;

  -- Hafta bittiğinde sonuç duyurusu Pazartesi sabah 08:00 (Europe/Istanbul) sonrası açılır.
  if now() < release_at then
    return null;
  end if;

  -- Yalnızca yeni biten haftanın (week_start = bu Pazartesi - 7 gün) henüz görülmemiş sonucunu döndür.
  select * into r
  from public.dm_weekly_results
  where student_id = actor
    and shown_at is null
    and week_start = week_boundary::date - 7
  order by week_start desc
  limit 1
  for update;

  if not found then
    return null;
  end if;

  if r.awarded_at is null then
    select * into st from public.students where id = actor for update;
    select value into v from public.extra_data where student_id = actor and key_name = 'yo' for update;
    v := coalesce(v, '{}'::jsonb);
    ver := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
    if r.gold > 0 or r.energy > 0 then
      v := jsonb_set(v, '{altin}', to_jsonb(greatest(coalesce((v->>'altin')::numeric, 0), st.gold) + r.gold));
      v := jsonb_set(v, '{guncelleme}', to_jsonb(ver));
      v := jsonb_set(v, '{dmRewardVersion}', to_jsonb(ver));
      insert into public.extra_data(student_id, key_name, value, updated_at)
      values (actor, 'yo', v, now())
      on conflict (student_id, key_name) do update
        set value = excluded.value, updated_at = excluded.updated_at;
      update public.students
      set gold = (v->>'altin')::numeric,
          energy = least(500, energy + r.energy)
      where id = actor;
      insert into public.energy_transactions(student_id, change_amount, balance_after, reason)
      values (actor, r.energy, least(500, st.energy + r.energy), 'Haftalık Şampiyonlar Ligi ' || r.week_start);
    end if;
    update public.dm_weekly_results
    set awarded_at = now()
    where student_id = actor and week_start = r.week_start;
  end if;

  select value into v from public.extra_data where student_id = actor and key_name = 'yo';
  return to_jsonb(r) || jsonb_build_object(
    'yo', v,
    'energyBalance', (select energy from public.students where id = actor)
  );
end;
$$;
