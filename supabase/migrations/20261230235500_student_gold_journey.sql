create table if not exists public.dm_coin_receipts(
 provider text not null check(provider in ('google','apple')), receipt text not null, owner_id uuid not null,
 sku text not null, amount int not null, created_at timestamptz not null default now(),primary key(provider,receipt));
alter table public.dm_coin_receipts enable row level security;
revoke all on public.dm_coin_receipts from public,anon,authenticated;
create or replace function public.dm_coin_credit(p_actor uuid,p_provider text,p_receipt text,p_sku text)
returns jsonb language plpgsql set search_path='' as $$
declare v jsonb; n int; total numeric; fresh boolean;
begin
 n:=case p_sku when 'diji_gold_1000' then 1000 when 'diji_gold_3000' then 3000 when 'diji_gold_7500' then 7500 end;
 if n is null or coalesce(length(p_receipt),0)<6 then raise exception 'Unknown receipt';end if;
 perform 1 from public.students where id=p_actor and role='student' and status='approved' and frozen_at is null for update;
 if not found then raise exception 'Invalid student';end if;
 select value into strict v from public.extra_data where student_id=p_actor and key_name='yo' for update;
 if v is null or jsonb_typeof(v)<>'object' or v->>'altin' is null then raise exception 'Wallet unavailable';end if;
 insert into public.dm_coin_receipts(provider,receipt,owner_id,sku,amount) values(p_provider,p_receipt,p_actor,p_sku,n) on conflict do nothing;
 fresh:=found;
 total:=(v->>'altin')::numeric;
 if fresh then
 total:=total+n;
 v:=v||jsonb_build_object('altin',total,'dmRewardVersion',coalesce((v->>'dmRewardVersion')::bigint,0)+1,'guncelleme',floor(extract(epoch from clock_timestamp())*1000));
 update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
 update public.students set gold=total where id=p_actor;
 elsif not exists(select from public.dm_coin_receipts where provider=p_provider and receipt=p_receipt and owner_id=p_actor and sku=p_sku) then raise exception 'Receipt conflict';
 end if;
 return jsonb_build_object('ok',true,'added',case when fresh then n else 0 end,'gold',total,'yo',v);
end;$$;
revoke all on function public.dm_coin_credit(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.dm_coin_credit(uuid,text,text,text) to service_role;
CREATE OR REPLACE FUNCTION public.dm_ad_claim(p_id uuid, p_transaction text, p_unit text, p_amount integer, p_event_at timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare i dm_ad_rewards.intents; st public.students; actor uuid; used integer; v jsonb; balance numeric; delta integer; expected text;
begin
 -- Called only by the service after validation of the AdMob callback.
 if exists(select from dm_private.teacher_daily_ad where id=p_id) then
  update dm_private.teacher_daily_ad set tx=p_transaction where id=p_id and tx is null
   and length(p_transaction) between 8 and 256 and p_transaction ~ '^[a-fA-F0-9]+$' and p_amount in (3,7)
   and p_unit in ('2306894202','7162953841','ca-app-pub-5025780881593375/2306894202','ca-app-pub-5025780881593375/7162953841')
   and p_event_at<=now()+interval '1 minute' and p_event_at between created-interval '30 seconds' and created+interval '15 minutes'
   and day=(now() at time zone 'Europe/Istanbul')::date and not exists(select from dm_ad_rewards.intents where transaction_id=p_transaction);
  return jsonb_build_object('credited',exists(select from dm_private.teacher_daily_ad where id=p_id and tx=p_transaction));
 end if;
 select student_id into actor from dm_ad_rewards.intents where id=p_id;
 if actor is null then return jsonb_build_object('credited',false,'reason','unknown_intent'); end if;
 -- Consistent lock order with create/status and existing wallet purchases.
 select * into st from public.students where id=actor for update;
 select * into i from dm_ad_rewards.intents where id=p_id for update;
 if i.claimed_at is not null then return jsonb_build_object('credited',true,'duplicate',true); end if;
 if st.status<>'approved' or st.role<>'student' or st.frozen_at is not null or st.username='dijimedu_demo'
 or coalesce(st.profile->>'teacher_portal_guest','false')='true' or st.username ~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$'
 then return jsonb_build_object('credited',false,'reason','inactive_student'); end if;
 expected:=case when i.kind in ('energy','shield') then '2306894202' else '7589517182' end;
 if p_transaction is null or (length(p_transaction) not between 8 and 256 or p_transaction !~ '^[a-fA-F0-9]+$') or p_event_at is null or p_unit is null or p_amount is null
 or p_unit not in (expected,'ca-app-pub-5025780881593375/'||expected,
        case when i.kind in ('energy','shield') then '7162953841' else '5948935360' end,
        'ca-app-pub-5025780881593375/'||case when i.kind in ('energy','shield') then '7162953841' else '5948935360' end)
 or p_amount<>all(case when i.kind in ('energy','shield') then array[3,7] else array[100] end)
 or p_event_at<i.created_at-interval '30 seconds' or p_event_at>i.expires_at
 or p_event_at>now()+interval '1 minute' or now()>i.expires_at+interval '24 hours'
 then return jsonb_build_object('credited',false,'reason','invalid_proof'); end if;
 if exists(select 1 from dm_ad_rewards.intents where transaction_id=p_transaction) then return jsonb_build_object('credited',false,'reason','used_transaction'); end if;
 select count(*) into used from dm_ad_rewards.intents where student_id=actor and kind=i.kind and (case when i.play_offer_id is null then play_offer_id is null else play_offer_id in (select id from dm_ad_rewards.premium_offers where game=(select game from dm_ad_rewards.premium_offers where id=i.play_offer_id)) end) and reward_day=i.reward_day and claimed_at is not null;
 if i.kind='gold' then used:=used+(select count(*) from dm_ios_ads.rewards where student_id=actor and reward_day=i.reward_day and kind='altin'); end if;
 if i.kind<>'shield' and used>=(case when i.kind in ('energy','shield') then 5 else 2 end) then return jsonb_build_object('credited',false,'reason','daily_limit'); end if;
 if i.play_offer_id is not null then
  if i.canceled_at is not null then return jsonb_build_object('credited',false,'reason','canceled'); end if;
  delta:=0;
 elsif i.kind='shield' then
  if i.canceled_at is not null then return jsonb_build_object('credited',false,'reason','canceled'); end if;
  if public.dm_plan(actor,'student')<>'free' then return jsonb_build_object('credited',false,'reason','ineligible_plan'); end if;
  select value into v from public.extra_data where student_id=actor and key_name='yo' for update;
  if v is null then return jsonb_build_object('credited',false,'reason','wallet_missing'); end if;
  if greatest(0,coalesce((v->>'dondurucu')::integer,0))>0 then
   return jsonb_build_object('credited',false,'reason','shield_already_owned');
  end if;
  delta:=1;
  perform dm_ad_rewards.write_shields(actor,v,delta);
 elsif i.kind='energy' then
  delta:=least(7,greatest(0,st.energy_max-st.energy));
  update public.students set energy=st.energy+delta where id=actor;
  insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(actor,delta,st.energy+delta,'admob:'||p_transaction);
 else
  select value into v from public.extra_data where student_id=actor and key_name='yo' for update;
  if v is null then return jsonb_build_object('credited',false,'reason','wallet_missing'); end if;
  delta:=case when used=0 then 300 else 400 end;
  balance:=greatest(0,coalesce((v->>'altin')::numeric,st.gold,0))+delta;
  v:=v||jsonb_build_object('dmRewardVersion',coalesce((v->>'dmRewardVersion')::bigint,0)+1);
  update public.extra_data set value=jsonb_set(jsonb_set(v,'{altin}',to_jsonb(balance)),'{guncelleme}',to_jsonb(floor(extract(epoch from clock_timestamp())*1000))),updated_at=now() where student_id=actor and key_name='yo';
  update public.students set gold=balance where id=actor;
 end if;
 update dm_ad_rewards.intents set claimed_at=now(),transaction_id=p_transaction,added=delta where id=p_id;
 return jsonb_build_object('credited',true,'duplicate',false,'added',delta);
end; $function$
;
CREATE OR REPLACE FUNCTION public.dm_ad_intent(p_actor uuid, p_action text, p_kind text DEFAULT NULL::text, p_id uuid DEFAULT NULL::uuid, p_request uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare st public.students; i dm_ad_rewards.intents; used integer; v jsonb; amount integer; offer uuid; purpose text; explicit_play boolean:=p_kind='play';
begin
 select * into st from public.students where id=p_actor for update;
 if not found or st.status<>'approved' or st.role<>'student' or st.frozen_at is not null
 or st.username='dijimedu_demo' or coalesce(st.profile->>'teacher_portal_guest','false')='true'
 or st.username ~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$' then raise exception 'Öğrenci oturumu gerekli'; end if;
 if p_action='create' then
  if explicit_play then p_kind:='energy'; end if;
  if p_kind is null or p_kind not in ('energy','gold','shield') or p_request is null then raise exception 'Geçersiz reklam isteği'; end if;
  update dm_ad_rewards.intents set canceled_at=clock_timestamp() where student_id=p_actor and claimed_at is null and canceled_at is null and created_at<clock_timestamp()-interval '4 minutes'; /* ad-stale-recovery-v1 */
 select * into i from dm_ad_rewards.intents where student_id=p_actor and request_key=p_request;
  if not found then
   if p_kind='shield' then
    if public.dm_plan(p_actor,'student')<>'free' then raise exception 'Reklamla seri kalkanı Free hesaplarda kullanılabilir'; end if;
    if exists(select 1 from public.dm_ad_settings where key='android'
      and (settings->>'enabled'='false' or settings->>'rewarded'='false')) then
     raise exception 'Ödüllü video şu anda kullanılamıyor';
    end if;
    select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
    if v is null then raise exception 'Öğrenci cüzdanı hazır değil'; end if;
    if not exists(select 1 from public.extra_data where student_id=p_actor and key_name='daily_shield_free_starter_v1')
       or greatest(0,coalesce((v->>'dondurucu')::integer,0))>0 then
     raise exception 'Önce çantandaki seri kalkanını kullan';
    end if;
   end if;
   if p_kind='energy' then
    select id,game into offer,purpose from dm_ad_rewards.premium_offers where student_id=p_actor and ad_id is null and expires_at>clock_timestamp() and (not explicit_play or id=p_id) order by created_at desc limit 1;
    if explicit_play and offer is null then raise exception 'Geçersiz oyun reklamı teklifi'; end if;
   end if;
   select count(*) into used from dm_ad_rewards.intents where student_id=p_actor and kind=p_kind and (case when offer is null then play_offer_id is null else play_offer_id in (select id from dm_ad_rewards.premium_offers where game=purpose) end) and reward_day=(now() at time zone 'Europe/Istanbul')::date
   and (claimed_at is not null or (canceled_at is null and expires_at>now()));
   if p_kind='gold' then used:=used+(select count(*) from dm_ios_ads.rewards where student_id=p_actor and reward_day=(now() at time zone 'Europe/Istanbul')::date and kind='altin'); end if;
   if p_kind<>'shield' and used>=(case p_kind when 'energy' then 5 else 2 end) then raise exception 'Bugünkü reklam hakkın tamamlandı'; end if;
   if exists(select 1 from dm_ad_rewards.intents where student_id=p_actor and claimed_at is null and canceled_at is null and expires_at>now()) then raise exception 'Bir reklam isteği zaten açık'; end if;
   if p_kind='energy' and st.energy>=st.energy_max and offer is null and not exists(select 1 from dm_ad_rewards.premium_offers where student_id=p_actor and ad_id is null and expires_at>clock_timestamp()) /* premium-ad-plays-v1 */ then raise exception 'Enerjin zaten dolu'; end if;
   if p_kind='gold' and not exists(select 1 from public.extra_data where student_id=p_actor and key_name='yo') then raise exception 'Öğrenci cüzdanı hazır değil'; end if;
   insert into dm_ad_rewards.intents(student_id,kind,request_key,play_offer_id) values(p_actor,p_kind,p_request,offer) returning * into i;
  end if;
 elsif p_action in ('status','cancel') then
  select * into i from dm_ad_rewards.intents where id=p_id and student_id=p_actor for update;
  if not found then raise exception 'Reklam isteği bulunamadı'; end if;
  if p_action='cancel' and i.claimed_at is null then update dm_ad_rewards.intents set canceled_at=coalesce(canceled_at,now()) where id=i.id; end if;
 else raise exception 'Geçersiz işlem'; end if;
 select value into v from public.extra_data where student_id=p_actor and key_name='yo';
 return jsonb_build_object('id',i.id,'kind',i.kind,'claimed',i.claimed_at is not null,'added',coalesce(i.added,0),'expiresAt',i.expires_at,
 'energy',st.energy,'gold',coalesce((v->>'altin')::numeric,st.gold,0));
end; $function$
;
CREATE OR REPLACE FUNCTION public.dm_ios_ad_reward(p_actor uuid, p_claim boolean DEFAULT false, p_kind text DEFAULT NULL::text, p_request uuid DEFAULT NULL::uuid, p_product jsonb DEFAULT NULL::jsonb, p_candidates jsonb DEFAULT '[]'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 st public.students; v jsonb; balance numeric; price integer:=0; energy_used integer; gold_used integer;
 last_claim timestamptz; lim jsonb; cap integer; today date:=(now() at time zone 'Europe/Istanbul')::date;
 existing dm_ios_ads.rewards; item public.dm_progress_items; delta integer:=0; allowed_gold boolean;
 candidates jsonb; choice text; h bigint:=0; ch text; first_buy boolean;
begin
 -- Same wallet advisory lock used by purchases, then student and wallet row locks.
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,17));
 select * into st from public.students where id=p_actor for update;
 if not found or st.status<>'approved' or st.role<>'student' or st.frozen_at is not null
 or lower(st.username) in ('dijimedu_demo','teacher')
 or coalesce(st.profile->>'teacher_portal_guest','false')='true'
 or st.username ~ ' · (Misafir|Öğretmen Denemesi) [a-f0-9]{8}$' then raise exception 'Öğrenci oturumu gerekli'; end if;
 -- Üyelik planları (4 Kasım 2026): reklamsız planda reklam ödülü yok; enerji sınırı öğrencinin kapasitesi (25/40/60).
 lim:=public.dm_plan_limits(public.dm_plan(p_actor,'student'));
 if coalesce((lim->>'ads')::boolean,true)=false then raise exception 'Planında reklam yok'; end if;
 cap:=coalesce(st.energy_max,(lim->>'energyMax')::int,25);
 select value into v from public.extra_data where student_id=p_actor and key_name='yo' for update;
 if v is null then raise exception 'Öğrenci cüzdanı hazır değil'; end if;
 balance:=greatest(0,coalesce((v->>'altin')::numeric,st.gold,0));
 select count(*) filter(where kind='enerji'),count(*) filter(where kind='altin') into energy_used,gold_used
 from dm_ios_ads.rewards where student_id=p_actor and reward_day=today;
 if p_product->>'tip'='kiyafet' then
  select * into item from public.dm_progress_items where id=p_product->>'id';
  if found and not(item.owned_keys <@ coalesce(v#>'{karakter,sahip}','[]')) then
   first_buy:=not coalesce((v->>'dolapIlkIndirimKullanildi')::boolean,false) and coalesce(v->'dolapIlkAlim','{}')='{}'::jsonb;
   select coalesce(jsonb_agg(x order by ord),'[]') into candidates
    from jsonb_array_elements(p_candidates) with ordinality e(x,ord)
    where (coalesce(x->>'gender','')='' or x->>'gender'=v#>>'{karakter,cins}')
      and not(coalesce(v#>'{karakter,sahip}','[]') ? ('d:'||(x->>'id')));
   for ch in select regexp_split_to_table(today::text||st.username,'') loop h:=mod(h*31+ascii(ch),4294967296);end loop;
   if jsonb_array_length(candidates)>0 then choice:=candidates->(mod(h,jsonb_array_length(candidates))::int)->>'id';end if;
   price:=case when first_buy then floor(item.price*.75+.5) when choice=item.id then floor(item.price*.7+.5) else item.price end;
  end if;
 else
  -- Price supplied only by service-role Edge code, resolved from its own catalog.
  price:=greatest(0,coalesce((p_product->>'price')::int,0));
 end if;
 gold_used:=gold_used+(select count(*) from dm_ad_rewards.intents where student_id=p_actor and kind='gold' and reward_day=today and claimed_at is not null);
 allowed_gold:=gold_used<2;
 if p_claim then
  if p_kind is null or p_kind not in ('enerji','altin') or p_request is null then raise exception 'Geçersiz reklam ödülü';end if;
  select * into existing from dm_ios_ads.rewards where student_id=p_actor and request_id=p_request;
  if found then
   if existing.kind<>p_kind then raise exception 'İstek türü değiştirilemez';end if;
   return jsonb_build_object('ok',true,'duplicate',true,'eklenen',existing.added,'enerjiKalan',st.energy,'altin',balance,'yo',v);
  end if;
  if (p_kind='enerji' and energy_used>=5) or (p_kind='altin' and gold_used>=2) then raise exception 'Bugünkü reklam hakkın tamamlandı';end if;
  select max(created_at) into last_claim from dm_ios_ads.rewards where student_id=p_actor;
  if last_claim>now()-interval '30 seconds' then raise exception 'İki ödül arasında en az 30 saniye beklemelisin';end if;
  if p_kind='enerji' then
   if st.energy>=cap then raise exception 'Enerjin zaten dolu';end if;
   delta:=least(7,greatest(0,cap-st.energy));st.energy:=st.energy+delta;
   update public.students set energy=st.energy where id=p_actor;
   insert into public.energy_transactions(student_id,change_amount,balance_after,reason) values(p_actor,delta,st.energy,'ios-admob:'||p_request);
   energy_used:=energy_used+1;
  else
   if not allowed_gold then raise exception 'Altın reklamı bu bakiye veya ürün için uygun değil';end if;
   delta:=case when gold_used=0 then 300 else 400 end;balance:=balance+delta;
   v:=jsonb_set(jsonb_set(jsonb_set(v,'{altin}',to_jsonb(balance)),'{guncelleme}',to_jsonb(floor(extract(epoch from clock_timestamp())*1000))),'{dmRewardVersion}',to_jsonb(coalesce((v->>'dmRewardVersion')::bigint,0)+1));
   update public.extra_data set value=v,updated_at=now() where student_id=p_actor and key_name='yo';
   update public.students set gold=balance where id=p_actor;
   gold_used:=gold_used+1;
  end if;
  insert into dm_ios_ads.rewards(student_id,request_id,kind,added) values(p_actor,p_request,p_kind,delta);
 end if;
 return jsonb_build_object('ok',true,'eklenen',delta,'enerjiKalan',st.energy,'altin',balance,'yo',case when p_claim then v else null end,
 'kalan',jsonb_build_object('enerji',greatest(0,5-energy_used),'altin',greatest(0,2-gold_used)),
 'uygun',jsonb_build_object('enerji',st.energy<cap,'altin',allowed_gold));
end; $function$
;
create or replace function public.dm_coin_status(p_actor uuid) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('ok',true,'watched',least(2,
(select count(*) from dm_ad_rewards.intents where student_id=p_actor and kind='gold' and claimed_at is not null and reward_day=(now() at time zone 'Europe/Istanbul')::date)
+(select count(*) from dm_ios_ads.rewards where student_id=p_actor and kind='altin' and reward_day=(now() at time zone 'Europe/Istanbul')::date)));
$$;
revoke all on function public.dm_coin_status(uuid) from public,anon,authenticated;
grant execute on function public.dm_coin_status(uuid) to service_role;
