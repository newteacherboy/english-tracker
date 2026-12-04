CREATE OR REPLACE FUNCTION public.dm_board_photo(pair_id uuid, credential text, operation text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  auth_state jsonb;
  board_role boolean;
  changed integer;
begin
  auth_state:=public.dm_board_remote(pair_id,credential,'read',-1,'{}');
  if auth_state->>'ended'='true' then return '{"ended":true}'::jsonb; end if;
  select session_scope='smartboard' into board_role from public.portal_sessions
    where token_hash=encode(extensions.digest(credential,'sha256'),'hex') and expires_at>now();
  if not found then return '{"ended":true}'::jsonb; end if;
  if operation='clear' and not board_role then
    update public.smartboard_pairings set remote_photo_offer=null,remote_photo_answer=null,remote_photo_until=null
      where id=pair_id and remote_photo_offer->>'id'=payload->>'id';
    return '{"ok":true}'::jsonb;
  end if;
  if coalesce(payload->>'id','') !~ '^[a-f0-9-]{36}$' then return '{"invalid":true}'::jsonb; end if;
  if coalesce(length(payload->>'sdp'),0)<20 then return '{"invalid":true}'::jsonb; end if;
  if length(payload->>'sdp')>16000 then return '{"invalid":true}'::jsonb; end if;
  if left(payload->>'sdp',3)<>'v=0' then return '{"invalid":true}'::jsonb; end if;
  if operation='offer' and not board_role then
    update public.smartboard_pairings set remote_photo_offer=jsonb_build_object('id',payload->>'id','sdp',payload->>'sdp'),
      remote_photo_answer=null,remote_photo_until=now()+interval '45 seconds'
      where id=pair_id and status='claimed' and board_expires_at>now()
      and (remote_photo_until is null or remote_photo_until<now()+interval '40 seconds');
  elsif operation='answer' and board_role then
    update public.smartboard_pairings set remote_photo_answer=jsonb_build_object('id',payload->>'id','sdp',payload->>'sdp')
      where id=pair_id and status='claimed' and board_expires_at>now() and remote_photo_until>now()
      and remote_photo_offer->>'id'=payload->>'id' and remote_photo_answer is null;
  else return '{"invalid":true}'::jsonb;
  end if;
  get diagnostics changed=row_count;
  return jsonb_build_object('ok',changed=1);
end;
$function$;
revoke all on function public.dm_board_photo(uuid,text,text,jsonb) from public;
grant execute on function public.dm_board_photo(uuid,text,text,jsonb) to anon,authenticated;
