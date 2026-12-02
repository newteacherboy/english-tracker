create table dm_private.team_energy_gifts (
  sender_id uuid not null references public.students(id) on delete cascade,
  recipient_id uuid not null references public.students(id) on delete cascade,
  team_id uuid not null references dm_private.teams(id),
  gift_day date not null,
  amount smallint not null check (amount in (3, 5)),
  primary key (sender_id, recipient_id, gift_day),
  check (sender_id <> recipient_id)
);
create index dm_team_energy_gifts_recipient on dm_private.team_energy_gifts(recipient_id);
alter table dm_private.team_energy_gifts enable row level security;
revoke all on table dm_private.team_energy_gifts from public, anon, authenticated;

create function dm_private.team_energy_gift(p_token text, p_recipient uuid, p_amount integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  sender public.students;
  recipient public.students;
  team uuid;
  today date := dm_private.team_today();
  amount integer;
  sent_amount integer;
  base_energy integer;
  reserve_energy integer;
  base_credit integer;
  result jsonb;
begin
  sender := dm_private.duel_session(p_token);
  if sender.id is null then
    return jsonb_build_object('ok', false, 'message', 'Öğrenci oturumu gerekli.');
  end if;
  if p_recipient is null or sender.id = p_recipient then
    return jsonb_build_object('ok', true, 'eligible', false);
  end if;

  -- Serialize sends with roster changes. All balance writes also lock the recipient row.
  if p_amount is not null then
    perform pg_advisory_xact_lock(19732026);
  end if;
  select tm.id into team
  from dm_private.team_members me
  join dm_private.team_members peer on peer.team_id = me.team_id
  join dm_private.teams tm on tm.id = me.team_id
  where me.student_id = sender.id and peer.student_id = p_recipient and tm.deleted_at is null;

  if team is null
    or not public.dm_social_allowed(sender.id, 'gifts')
    or not public.dm_social_allowed(p_recipient, 'gifts')
    or public.dm_blocked(sender.id, p_recipient) then
    return jsonb_build_object('ok', true, 'eligible', false);
  end if;

  if p_amount is not null then
    select * into recipient from public.students where id = p_recipient for update;
  else
    select * into recipient from public.students where id = p_recipient;
  end if;
  if recipient.id is null or recipient.status <> 'approved' or recipient.role <> 'student'
    or recipient.frozen_at is not null then
    return jsonb_build_object('ok', true, 'eligible', false);
  end if;

  select g.amount into sent_amount from dm_private.team_energy_gifts g
  where g.sender_id = sender.id and g.recipient_id = p_recipient and g.gift_day = today;
  if sent_amount is not null then
    return jsonb_build_object('ok', true, 'eligible', true, 'sent', true, 'amount', sent_amount);
  end if;

  select case when coalesce(sum(s.points), 0) >= 200 then 5 else 3 end into amount
  from dm_private.team_scores s where s.team_id = team and s.week = dm_private.team_week(today);

  base_energy := public.dm_pwm_energy(recipient);
  select coalesce((select remaining from dm_private.team_bonus_energy where student_id = p_recipient), 0)
    into reserve_energy;
  base_credit := least(amount, greatest(0, recipient.energy_max - base_energy));
  result := jsonb_build_object('ok', true, 'eligible', true, 'sent', false, 'amount', amount);

  if amount - base_credit > 10 - reserve_energy then
    return result || jsonb_build_object('message', 'Takım arkadaşının enerji alanı dolu. Biraz sonra tekrar deneyebilirsin.');
  end if;
  if p_amount is null then
    return result;
  end if;
  if p_amount <> amount then
    return result || jsonb_build_object('changed', true, 'message', 'Hediye miktarı güncellendi. Göndermek için tekrar dokun.');
  end if;

  insert into dm_private.team_energy_gifts(sender_id, recipient_id, team_id, gift_day, amount)
    values (sender.id, p_recipient, team, today, amount);

  if base_credit > 0 then
    update public.students set energy = base_energy + base_credit, energy_updated_at = now()
      where id = p_recipient;
    insert into public.energy_transactions(student_id, change_amount, balance_after, reason)
      values (p_recipient, base_credit, base_energy + base_credit, 'dm_team_gift:' || team || ':' || today);
  end if;
  if amount > base_credit then
    insert into dm_private.team_bonus_energy(student_id, remaining)
      values (p_recipient, reserve_energy + amount - base_credit)
      on conflict (student_id) do update set remaining = excluded.remaining;
  end if;

  perform dm_private.center_event(p_recipient, 'team-energy-gift:' || sender.id || ':' || today,
    'gorev', 'Takımından enerji hediyesi', sender.username || ' sana ' || amount || ' enerji hediye etti.',
    jsonb_build_object('routeTab', 'tab-meduakis'), sender.id);
  return result || jsonb_build_object('sent', true);
end
$$;

create function public.dm_team_energy_gift(p_token text, p_recipient uuid, p_amount integer default null)
returns jsonb language sql security definer set search_path = '' as $$
  select dm_private.team_energy_gift(p_token, p_recipient, p_amount);
$$;
revoke all on function dm_private.team_energy_gift(text, uuid, integer),
  public.dm_team_energy_gift(text, uuid, integer) from public, anon, authenticated;
grant execute on function public.dm_team_energy_gift(text, uuid, integer) to anon, authenticated;
