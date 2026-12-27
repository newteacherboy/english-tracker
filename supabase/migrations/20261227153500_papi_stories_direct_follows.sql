-- Switch Papi Stories from 10-minute mutual follow codes to direct Diji-Medu follows
-- (public.feed_events where event_type = 'takip').
-- When a student shares a story, all of their followers see it directly in Parkur.
-- When a student follows someone, that person's stories appear directly in their Parkur.

create index if not exists feed_events_takip_pair_idx
 on public.feed_events (student_id, target_student_id)
 where event_type = 'takip' and target_student_id is not null;

create or replace function public.dm_moments_v1(p_token text, p_action text, p_arg jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st public.students; u uuid; permitted boolean; result jsonb; s dm_private.story_posts;
 card_id int; msg text; other uuid; rid uuid; share boolean;
begin
 if octet_length(p_arg::text)>1500 or not exists(select from public.portal_sessions where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') and session_scope='standard' and role='student' and expires_at>now()) then raise exception 'Oturum gerekli';end if;
 st:=dm_private.rpc_ogrenci(p_token,'');u:=st.id;
 if u is null or st.profile->>'teacher_preview'='true' then raise exception 'Oturum gerekli';end if;
 permitted:=dm_private.story_ok(u);

 if p_action='list' then
  select jsonb_agg(jsonb_build_object(
   'id',p.id,
   'mine',p.owner_id=u,
   'name',case when p.owner_id=u then 'Hikâyem' else coalesce(os.username,'Papi '||upper(left(md5(p.owner_id::text),6))) end,
   'card',p.card,
   'title',p.title,
   'theme',p.theme,
   'phrase',p.phrase,
   'time',p.created_at,
   'shared',p.shared,
   'following',p.owner_id<>u,
   'reaction',(select emoji from dm_private.story_reactions where post=p.id and actor=u),
   'counts',case when p.owner_id=u then (select jsonb_object_agg(emoji,num) from (select emoji,count(*) num from dm_private.story_reactions where post=p.id group by emoji) counts) end
  ) order by p.created_at desc) into result
  from dm_private.story_posts p
  left join public.students os on os.id=p.owner_id
  where not p.removed and p.created_at>now()-interval '24 hours' and (
   p.owner_id=u or (
    permitted and p.shared and dm_private.story_ok(p.owner_id) and not public.dm_blocked(u,p.owner_id)
    and exists(select 1 from public.feed_events f where f.student_id=u and f.target_student_id=p.owner_id and f.event_type='takip')
    and not exists(select 1 from dm_private.story_flags where actor=u and post=p.id)
   )
  );
  return jsonb_build_object('posts',coalesce(result,'[]'),'ok',permitted);

 elsif p_action='cards' then
  select jsonb_agg(jsonb_build_object('id',v.k,'title',v.title,'at',v.stamp,'used',used) order by used,v.stamp desc nulls last,v.k) into result
  from (select c.*,exists(select from dm_private.story_posts p where owner_id=u and p.card=c.k and created_at>now()-interval '24 hours') used from dm_private.story_cards(p_token,u) c) v;
  return jsonb_build_object(
   'cards',result,
   'ok',permitted,
   'friends',(select count(distinct f.target_student_id) from public.feed_events f where f.student_id=u and f.event_type='takip' and f.target_student_id is not null and dm_private.story_ok(f.target_student_id) and not public.dm_blocked(u,f.target_student_id))
  );

 elsif p_action='publish' then
  perform pg_advisory_xact_lock(hashtextextended(u::text,731));
  delete from dm_private.story_posts where owner_id=u and created_at<=now()-interval '24 hours';
  card_id:=(p_arg->>'card')::int;share:=coalesce((p_arg->>'shared')::boolean,true);
  if share and not permitted then raise exception 'Çevre izni gerekli';end if;
  if (select count(*) from dm_private.story_posts where owner_id=u)>=20 then raise exception 'Günlük sınır';end if;
  select c.title into msg from dm_private.story_cards(p_token,u) c where c.k=card_id;
  if msg is null or msg is distinct from p_arg->>'title' then raise exception 'Başarı değişti';end if;
  if exists(select from dm_private.story_posts where owner_id=u and card=card_id and not removed and title=msg) then raise exception 'Zaten paylaşıldı';end if;
  insert into dm_private.story_posts(owner_id,card,title,theme,phrase,shared) values(u,card_id,msg,(p_arg->>'theme')::int,(p_arg->>'phrase')::int,share) returning id into rid;
  return jsonb_build_object('id',rid);

 elsif p_action='circle' then
  return coalesce((
   select jsonb_agg(jsonb_build_object('name',os.username,'key',os.id::text) order by os.username)
   from (
    select distinct f.target_student_id
    from public.feed_events f
    where f.student_id=u and f.event_type='takip' and f.target_student_id is not null
   ) fl
   join public.students os on os.id=fl.target_student_id
   where os.status='approved' and os.frozen_at is null and not public.dm_blocked(u,os.id)
  ),'[]'::jsonb);

 elsif p_action='unlink' then
  if coalesce(p_arg->>'key','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
   other:=(p_arg->>'key')::uuid;
   delete from public.feed_events where student_id=u and target_student_id=other and event_type='takip';
  end if;
  return '{}'::jsonb;

 elsif p_action in ('code','join') then
  return jsonb_build_object('error','Kodla takip kaldırıldı. Arkadaşlar bölümünden doğrudan takip edebilirsin.');

 elsif p_action='remove' then
  update dm_private.story_posts set removed=true where owner_id=u and id=(p_arg->>'id')::uuid;
  return '{"ok":true}';
 end if;

 select * into s from dm_private.story_posts where id=(p_arg->>'id')::uuid and shared and not removed and created_at>now()-interval '24 hours' for share;
 other:=s.owner_id;
 if other is null or not permitted or not dm_private.story_ok(other) or public.dm_blocked(u,other)
  or not exists(select 1 from public.feed_events f where f.student_id=u and f.target_student_id=other and f.event_type='takip')
  or exists(select 1 from dm_private.story_flags where actor=u and post=s.id)
  then raise exception 'Erişim yok';end if;

 case p_action
  when 'follow' then
   null;
  when 'react' then
   if p_arg->>'emoji'='0' then delete from dm_private.story_reactions where post=s.id and actor=u;
   else insert into dm_private.story_reactions values(s.id,u,(p_arg->>'emoji')::int) on conflict(post,actor) do update set emoji=excluded.emoji;end if;
  when 'block' then
   perform public.dm_social_action(u,other,'block','');
   delete from public.feed_events where event_type='takip' and ((student_id=u and target_student_id=other) or (student_id=other and target_student_id=u));
  when 'report' then
   rid:=public.dm_safety_report_create(u,(select username from public.students where id=other),'user',null,'other','Papi Stories • '||s.title,gen_random_uuid());
   update public.dm_safety_reports set snapshot=jsonb_build_object('story',s.id,'card',s.card,'title',s.title,'theme',s.theme,'phrase',s.phrase) where id=rid;
   insert into dm_private.story_flags values(s.id,u) on conflict do nothing;
  else raise exception 'Geçersiz işlem';
 end case;
 return '{"ok":true}';
end $$;

create or replace function public.dm_story_views_v1(p_token text, p_action text, p_post uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare st public.students; u uuid; s dm_private.story_posts; n bigint; items jsonb; counts jsonb;
begin
 if p_token is null or length(p_token) not between 20 and 200 or not exists(
  select from public.portal_sessions where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') and session_scope='standard' and role='student' and expires_at>now()
 ) then raise exception 'Oturum gerekli';end if;
 st:=dm_private.rpc_ogrenci(p_token,'');u:=st.id;
 if u is null or st.profile->>'teacher_preview'='true' then raise exception 'Oturum gerekli';end if;
 select * into s from dm_private.story_posts where id=p_post and not removed and created_at>now()-interval '24 hours' for share;
 if s.owner_id is null then raise exception 'Hikâye bulunamadı';end if;

 if p_action='view' then
  if s.owner_id=u then return '{"ok":true}';end if;
  if not s.shared or not dm_private.story_ok(u) or not dm_private.story_ok(s.owner_id) or public.dm_blocked(u,s.owner_id)
   or not exists(select 1 from public.feed_events f where f.student_id=u and f.target_student_id=s.owner_id and f.event_type='takip')
   or exists(select 1 from dm_private.story_flags where actor=u and post=p_post)
   then raise exception 'Erişim yok';end if;
  insert into dm_private.story_views(post,viewer) values(p_post,u) on conflict do nothing;
  return '{"ok":true}';

 elsif p_action='insights' and s.owner_id=u then
  select count(*) into n from dm_private.story_views where post=p_post;
  select coalesce(jsonb_agg(jsonb_build_object(
   'name',coalesce(vs.username,'Papi '||upper(left(md5(v.viewer::text),6))),
   'reaction',r.emoji
  ) order by v.viewed_at desc),'[]'::jsonb)
  into items from dm_private.story_views v
  left join public.students vs on vs.id=v.viewer
  left join dm_private.story_reactions r on r.post=v.post and r.actor=v.viewer
  where v.post=p_post and dm_private.story_ok(u) and dm_private.story_ok(v.viewer)
   and not public.dm_blocked(u,v.viewer)
   and exists(select 1 from public.feed_events f where f.student_id=v.viewer and f.target_student_id=u and f.event_type='takip');
  select coalesce(jsonb_object_agg(emoji,num),'{}'::jsonb) into counts from
   (select emoji,count(*) num from dm_private.story_reactions where post=p_post group by emoji) x;
  return jsonb_build_object('views',n,'viewers',items,'counts',counts);
 end if;
 raise exception 'Erişim yok';
end $$;

revoke all on function public.dm_moments_v1(text,text,jsonb), public.dm_story_views_v1(text,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_moments_v1(text,text,jsonb), public.dm_story_views_v1(text,text,uuid) to anon,authenticated;
