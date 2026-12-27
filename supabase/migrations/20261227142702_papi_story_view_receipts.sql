-- Story view receipts; unique per viewer/story. Retained only for the life of the story.
create table dm_private.story_views(
 post uuid not null references dm_private.story_posts(id) on delete cascade,
 viewer uuid not null references public.students(id) on delete cascade,
 viewed_at timestamptz not null default now(),
 primary key(post,viewer)
);
alter table dm_private.story_views enable row level security;
revoke all on dm_private.story_views from public,anon,authenticated;

create function public.dm_story_views_v1(p_token text,p_action text,p_post uuid) returns jsonb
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
   or not exists(select from dm_private.story_links where actor=u and peer=s.owner_id)
   or exists(select from dm_private.story_flags where actor=u and post=p_post)
   then raise exception 'Erişim yok';end if;
  insert into dm_private.story_views(post,viewer) values(p_post,u) on conflict do nothing;
  return '{"ok":true}';
 elsif p_action='insights' and s.owner_id=u then
  -- Use the same pseudonymous identity as the existing story strip.
  -- Exclude revocations, blocked, removed and unapproved peers from the identity list.
  select count(*) into n from dm_private.story_views where post=p_post;
  select coalesce(jsonb_agg(jsonb_build_object('name','Papi '||upper(left(md5(v.viewer::text),6)),'reaction',r.emoji) order by v.viewed_at desc),'[]'::jsonb)
  into items from dm_private.story_views v
  left join dm_private.story_reactions r on r.post=v.post and r.actor=v.viewer
  where v.post=p_post and dm_private.story_ok(u) and dm_private.story_ok(v.viewer)
   and not public.dm_blocked(u,v.viewer)
   and exists(select from dm_private.story_links where actor=u and peer=v.viewer);
  select coalesce(jsonb_object_agg(emoji,num),'{}'::jsonb) into counts from
   (select emoji,count(*) num from dm_private.story_reactions where post=p_post group by emoji) x;
  return jsonb_build_object('views',n,'viewers',items,'counts',counts);
 end if;
 raise exception 'Erişim yok';
end $$;
revoke all on function public.dm_story_views_v1(text,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_story_views_v1(text,text,uuid) to anon,authenticated;
