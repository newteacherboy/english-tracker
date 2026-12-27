create or replace function public.dm_moments_v1(p_token text,p_action text,p_arg jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st public.students; u uuid; permitted boolean; result jsonb; s dm_private.story_posts;
 card_id int; msg text; other uuid; rid uuid; pin uuid; n int; share boolean;
begin
 if octet_length(p_arg::text)>1500 or not exists(select from public.portal_sessions where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') and session_scope='standard' and role='student' and expires_at>now()) then raise exception 'Oturum gerekli';end if;
 st:=dm_private.rpc_ogrenci(p_token,'');u:=st.id;
 if u is null or st.profile->>'teacher_preview'='true' then raise exception 'Oturum gerekli';end if;
 permitted:=dm_private.story_ok(u);
 if p_action='list' then
 select jsonb_agg(jsonb_build_object('id',p.id,'mine',p.owner_id=u,'name',case when p.owner_id=u then 'Hikâyem' else 'Papi '||upper(left(md5(p.owner_id::text),6)) end,
 'card',p.card,'title',p.title,'theme',p.theme,'phrase',p.phrase,'time',p.created_at,'shared',p.shared,
 'following',coalesce(l.favorite,false),'reaction',(select emoji from dm_private.story_reactions where post=p.id and actor=u),
 'counts',case when p.owner_id=u then (select jsonb_object_agg(emoji,num) from (select emoji,count(*) num from dm_private.story_reactions where post=p.id group by emoji) counts) end
 ) order by p.created_at desc) into result from dm_private.story_posts p
 left join dm_private.story_links l on l.actor=u and l.peer=p.owner_id
 where not p.removed and p.created_at>now()-interval '24 hours' and (p.owner_id=u or
 (permitted and p.shared and l.peer is not null and dm_private.story_ok(p.owner_id) and not public.dm_blocked(u,p.owner_id)
 and not exists(select from dm_private.story_flags where actor=u and post=p.id)));
 return jsonb_build_object('posts',coalesce(result,'[]'),'ok',permitted);
 elsif p_action='cards' then
 select jsonb_agg(jsonb_build_object('id',v.k,'title',v.title,'at',v.stamp,'used',used) order by used,v.stamp desc nulls last,v.k) into result
 from (select c.*,exists(select from dm_private.story_posts p where owner_id=u and p.card=c.k and created_at>now()-interval '24 hours') used from dm_private.story_cards(p_token,u) c) v;
 return jsonb_build_object('cards',result,'ok',permitted,'friends',(select count(*) from dm_private.story_links where actor=u and dm_private.story_ok(peer) and not public.dm_blocked(u,peer)));
 elsif p_action='publish' then
 perform pg_advisory_xact_lock(hashtextextended(u::text,731));
 delete from dm_private.story_posts where owner_id=u and created_at<=now()-interval '24 hours';
 card_id:=(p_arg->>'card')::int;share:=coalesce((p_arg->>'shared')::boolean,false);
 if share and (not permitted or not exists(select from dm_private.story_links where actor=u and dm_private.story_ok(peer) and not public.dm_blocked(u,peer))) then raise exception 'Çevre izni gerekli';end if;
 if (select count(*) from dm_private.story_posts where owner_id=u)>=20 then raise exception 'Günlük sınır';end if;
 select c.title into msg from dm_private.story_cards(p_token,u) c where c.k=card_id;
 if msg is null or msg is distinct from p_arg->>'title' then raise exception 'Başarı değişti';end if;
 if exists(select from dm_private.story_posts where owner_id=u and card=card_id and not removed and title=msg) then raise exception 'Zaten paylaşıldı';end if;
 insert into dm_private.story_posts(owner_id,card,title,theme,phrase,shared) values(u,card_id,msg,(p_arg->>'theme')::int,(p_arg->>'phrase')::int,share) returning id into rid;
 return jsonb_build_object('id',rid);
 elsif p_action='circle' then
 return coalesce((select jsonb_agg(jsonb_build_object('name','Papi '||upper(left(md5(peer::text),6)),'key',md5(peer::text||u::text))) from dm_private.story_links where actor=u),'[]'::jsonb);
 elsif p_action='unlink' then
 select peer into other from dm_private.story_links where actor=u and md5(peer::text||u::text)=p_arg->>'key';
 delete from dm_private.story_links where (actor=u and peer=other) or (actor=other and peer=u);return '{}'::jsonb;
 elsif p_action='code' and permitted then
 insert into dm_private.story_codes(actor) values(u) on conflict(actor) do update set issued=now(),code=gen_random_uuid() returning code into pin;
 return jsonb_build_object('code',left(replace(pin::text,'-',''),12));
 elsif p_action='join' and permitted then
 insert into dm_private.story_codes(actor,attempts,issued) values(u,1,now()-interval '1 hour') on conflict(actor) do update set attempts=dm_private.story_codes.attempts+1 returning attempts into n;
 if n>100 then return jsonb_build_object('error','Kod deneme sınırına ulaştın.');end if;
 select actor into other from dm_private.story_codes where actor<>u and issued>now()-interval '10 minutes' and left(replace(code::text,'-',''),12)=lower(p_arg->>'code') for update;
 if other is null or not dm_private.story_ok(other) or public.dm_blocked(u,other) then return jsonb_build_object('error','Kod geçersiz veya süresi dolmuş.');end if;
 update dm_private.story_codes set issued=now()-interval '1 hour' where actor=other;
 insert into dm_private.story_links(actor,peer) values(u,other),(other,u) on conflict do nothing;
 return '{"ok":true}';
 elsif p_action='remove' then
 update dm_private.story_posts set removed=true where owner_id=u and id=(p_arg->>'id')::uuid;return '{"ok":true}';
 end if;
 select * into s from dm_private.story_posts where id=(p_arg->>'id')::uuid and shared and not removed and created_at>now()-interval '24 hours' for share;
 other:=s.owner_id;
 if other is null or not permitted or not dm_private.story_ok(other) or public.dm_blocked(u,other)
 or not exists(select from dm_private.story_links where actor=u and peer=other)
 or exists(select from dm_private.story_flags where actor=u and post=s.id) then raise exception 'Erişim yok';end if;
 case p_action
 when 'follow' then update dm_private.story_links set favorite=(p_arg->>'on')::boolean where actor=u and peer=other;
 when 'react' then
  if p_arg->>'emoji'='0' then delete from dm_private.story_reactions where post=s.id and actor=u;
  else insert into dm_private.story_reactions values(s.id,u,(p_arg->>'emoji')::int) on conflict(post,actor) do update set emoji=excluded.emoji;end if;
 when 'block' then
  perform public.dm_social_action(u,other,'block','');
  delete from dm_private.story_links where (actor=u and peer=other) or (actor=other and peer=u);
 when 'report' then
  rid:=public.dm_safety_report_create(u,(select username from public.students where id=other),'user',null,'other','Papi Stories • '||s.title,gen_random_uuid());
  update public.dm_safety_reports set snapshot=jsonb_build_object('story',s.id,'card',s.card,'title',s.title,'theme',s.theme,'phrase',s.phrase) where id=rid;
  insert into dm_private.story_flags values(s.id,u) on conflict do nothing;
 else raise exception 'Geçersiz işlem';
 end case;
 return '{"ok":true}';
end $$;
