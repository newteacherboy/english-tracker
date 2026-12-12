create or replace function public.dm_papi_avatar(actor uuid, avatar_id text, action text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  parts text[];
  avatar_no integer;
  price integer;
  chosen_gender text;
  onboarding boolean;
  wallet jsonb;
  character jsonb;
  owned jsonb;
begin
  onboarding := action in ('start','start_k','start_e');
  chosen_gender := case action when 'start_k' then 'k' when 'start_e' then 'e' end;
  if action is null or action not in ('start','start_k','start_e','select','buy') then
    raise exception 'Geçerli bir Papi seç.';
  end if;
  if avatar_id is distinct from 'character' then
    parts := regexp_match(avatar_id, '^(free|level|gold)-([1-9][0-9]?)$');
    if parts is null then raise exception 'Geçerli bir Papi seç.'; end if;
    avatar_no := parts[2]::integer;
    if avatar_no > (case parts[1] when 'free' then 6 when 'gold' then 30 else 40 end) then
      raise exception 'Papi bulunamadı.';
    end if;
  elsif action='buy' then
    raise exception 'Bu görünüm satın alınamaz.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,17));
  perform 1 from public.students where id=actor and role='student' and status='approved' for update;
  if not found then raise exception 'Öğrenci oturumu gerekli.'; end if;
  select value into wallet from public.extra_data where student_id=actor and key_name='yo' for update;
  if wallet is null then raise exception 'Önce hesabının yüklenmesini bekle.'; end if;
  character := case when jsonb_typeof(wallet->'karakter')='object' then wallet->'karakter' else '{}'::jsonb end;
  owned := coalesce(character->'papiOwned','[]'::jsonb);
  if onboarding then
    if avatar_id <> 'character' and parts[1]<>'free' then raise exception 'Bir başlangıç Papi’si seç.'; end if;
    if action='start' and character ? 'papi' then return wallet; end if;
    if chosen_gender is not null then
      if character ? 'papi' and character->>'cins' in ('k','e') then return wallet; end if;
      if character->>'cins' is distinct from chosen_gender then
        character := jsonb_set(character,'{s}','{}'::jsonb);
      end if;
      character := jsonb_set(character,'{cins}',to_jsonb(chosen_gender));
      if not (character ? 's') then character := jsonb_set(character,'{s}','{}'::jsonb); end if;
      if not (character ? 'sahip') then character := jsonb_set(character,'{sahip}','[]'::jsonb); end if;
    end if;
  elsif action='buy' then
    if parts[1]<>'gold' then raise exception 'Bu Papi altınla alınamaz.'; end if;
    if owned ? avatar_id then return wallet; end if;
    price := 350 + 150 * ((avatar_no-1)/5);
    wallet := public.dm_progress_credit(actor,-price);
    character := jsonb_set(character,'{papiOwned}',owned || to_jsonb(avatar_id));
    insert into public.dm_progress_rewards(student_id,kind,reward_key,gold) values(actor,'purchase','papi:'||avatar_id,-price);
  elsif parts[1]='gold' and not (owned ? avatar_id) then
    raise exception 'Önce bu Papi’yi satın al.';
  elsif parts[1]='level' and public.dm_student_level(coalesce((wallet->>'totalXp')::numeric,0))<avatar_no then
    raise exception 'Papi % . seviyede açılır.',avatar_no;
  end if;
  if avatar_id='character' then
    if coalesce(character->>'cins','') not in ('k','e') then raise exception 'Önce karakterini seç.'; end if;
    wallet := wallet - 'profilKrk';
  end if;
  if action<>'buy' then character := jsonb_set(character,'{papi}',to_jsonb(avatar_id)); end if;
  wallet := jsonb_set(wallet,'{karakter}',character);
  update public.extra_data set value=wallet,updated_at=greatest(clock_timestamp(),updated_at+interval '1 millisecond')
    where student_id=actor and key_name='yo';
  return wallet;
end;
$$;
revoke all on function public.dm_papi_avatar(uuid,text,text) from public, anon, authenticated;
grant execute on function public.dm_papi_avatar(uuid,text,text) to service_role;
