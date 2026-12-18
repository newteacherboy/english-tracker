CREATE OR REPLACE FUNCTION public.dm_smartboard_claim(p_pairing_id uuid, p_board_secret_hash text, p_session_minutes integer DEFAULT 80)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  row_rec public.smartboard_pairings;
  ttl_mins integer := case when p_session_minutes is null or p_session_minutes=60 then 80 else greatest(5, least(240, p_session_minutes)) end;
  v_board_expires timestamptz;
begin
  select * into row_rec
  from public.smartboard_pairings
  where id = p_pairing_id
  for update;

  if not found or row_rec.board_secret_hash <> p_board_secret_hash then
    return jsonb_build_object('ok', false, 'code', 'unauthorized');
  end if;

  if row_rec.status = 'pending' then
    if row_rec.expires_at <= now() then
      update public.smartboard_pairings set status = 'expired' where id = row_rec.id;
      return jsonb_build_object('ok', false, 'code', 'expired');
    end if;
    return jsonb_build_object('ok', false, 'code', 'pending', 'expiresAt', row_rec.expires_at);
  end if;

  if row_rec.status = 'expired' then
    return jsonb_build_object('ok', false, 'code', 'expired');
  end if;

  if row_rec.status = 'revoked' then
    return jsonb_build_object('ok', false, 'code', 'revoked');
  end if;

  if row_rec.status = 'claimed' then
    return jsonb_build_object('ok', false, 'code', 'already_claimed');
  end if;

  if row_rec.approved_at is null or row_rec.approved_at < now() - interval '3 minutes' then
    update public.smartboard_pairings set status = 'expired' where id = row_rec.id;
    return jsonb_build_object('ok', false, 'code', 'expired');
  end if;

  v_board_expires := now() + make_interval(mins => ttl_mins);

  update public.smartboard_pairings
  set status = 'claimed',
      claimed_at = now(),
      board_expires_at = v_board_expires
  where id = row_rec.id
    and status = 'approved';

  return jsonb_build_object(
    'ok', true,
    'pairingId', row_rec.id,
    'boardLabel', row_rec.board_label,
    'teacherId', row_rec.approved_teacher_id,
    'accessId', row_rec.approved_access_id,
    'accessVersion', row_rec.approved_access_version,
    'studentId', row_rec.approved_by_student_id,
    'boardExpiresAt', v_board_expires
  );
end;
$function$
