begin;
do $test$
declare tok text:=gen_random_uuid()::text; b text:=gen_random_uuid()::text; u uuid; v uuid; x jsonb; y jsonb; z jsonb; fail boolean:=false;
begin
 insert into public.students(username,password_hash,status,role) values('storyqa'||left(tok,7),gen_random_uuid()::text,'approved','student') returning id into u;
 insert into public.students(username,password_hash,status,role) values('storyqa'||left(b,7),gen_random_uuid()::text,'approved','student') returning id into v;
 insert into public.portal_sessions(token_hash,student_id,role,expires_at) values(encode(sha256(convert_to(tok,'UTF8')),'hex'),u,'student',now()+interval '1 minute'),(encode(sha256(convert_to(b,'UTF8')),'hex'),v,'student',now()+interval '1 minute');
 x:=public.dm_moments_v1(tok,'cards');
 if x->>'ok' is distinct from 'true' then raise exception 'default opt-out ok'; end if;
 select e into y from jsonb_array_elements(x->'cards') e where e->>'id'='100';
 if y is null then raise exception 'no profile'; end if;
 begin perform public.dm_moments_v1(tok,'publish','{"card":45,"title":"x","theme":2,"phrase":0}');exception when others then fail:=true;end;
 if not fail then raise exception 'unearned';end if;
 -- Student u can share immediately without needing codes or followers yet.
 x:=public.dm_moments_v1(tok,'publish',jsonb_build_object('card',100,'title',y->>'title','phrase',0,'theme',2,'shared',true));
 -- An explicitly private legacy story remains private after following.
 insert into dm_private.story_posts(owner_id,card,title,theme,phrase,shared) values(u,99,'Test özel',2,0,false);
 -- Non-follower v does not see u's story.
 if public.dm_moments_v1(b,'list')->'posts'<>'[]'::jsonb then raise exception 'nonfollower visible';end if;
 -- Once v follows u via normal feed_events (takip), v immediately sees u's story.
 insert into public.feed_events(student_id,target_student_id,event_type,payload) values(v,u,'takip',jsonb_build_object('target_name','storyqa'||left(tok,7)));
 if jsonb_array_length(public.dm_moments_v1(b,'list')->'posts')<>1 then raise exception 'follower list';end if;
 perform public.dm_story_views_v1(b,'view',(x->>'id')::uuid);
 perform public.dm_story_views_v1(b,'view',(x->>'id')::uuid);
 fail:=false;
 begin perform public.dm_story_views_v1(b,'insights',(x->>'id')::uuid);exception when others then fail:=true;end;
 if not fail then raise exception 'nonowner insights';end if;
 perform public.dm_moments_v1(b,'react',x||'{"emoji":1}'::jsonb);
 z:=public.dm_story_views_v1(tok,'insights',(x->>'id')::uuid);
 if z->>'views' is distinct from '1' or z#>>'{viewers,0,reaction}' is distinct from '1' or z#>>'{counts,1}' is distinct from '1' then raise exception 'analytics mismatch';end if;
 if (select e#>>'{counts,1}' from jsonb_array_elements(public.dm_moments_v1(tok,'list')->'posts') e where e->>'id'=x->>'id') is distinct from '1' then raise exception 'count';end if;
 -- Unlinking from circle unfollows directly.
 perform public.dm_moments_v1(b,'unlink',jsonb_build_object('key',public.dm_moments_v1(b,'circle')#>>'{0,key}'));
 if exists(select from jsonb_array_elements(public.dm_moments_v1(b,'list')->'posts') e where e->>'id'=x->>'id') then raise exception 'unlink';end if;
 -- Re-follow and test report + block.
 insert into public.feed_events(student_id,target_student_id,event_type,payload) values(v,u,'takip',jsonb_build_object('target_name','storyqa'||left(tok,7)));
 perform public.dm_moments_v1(b,'report',x);
 if public.dm_moments_v1(b,'list')->'posts'<>'[]'::jsonb then raise exception 'report';end if;
 perform public.dm_moments_v1(tok,'remove',x);
 x:=public.dm_moments_v1(tok,'publish',jsonb_build_object('card',100,'title',y->>'title','phrase',0,'theme',2,'shared',true));
 perform public.dm_moments_v1(b,'block',x);
 if exists(select from jsonb_array_elements(public.dm_moments_v1(b,'list')->'posts') e where e->>'id'=x->>'id') then raise exception 'blocked';end if;
 -- Guardian opt-out still disables story sharing when turned off.
 insert into public.dm_social_controls(student_id,social_enabled,profile_visible) values(u,false,true) on conflict(student_id) do update set social_enabled=false;
 if public.dm_moments_v1(tok,'cards')->>'ok' is distinct from 'false' then raise exception 'guardian disable social'; end if;
 update public.dm_social_controls set social_enabled=true,profile_visible=false where student_id=u;
 if public.dm_moments_v1(tok,'cards')->>'ok' is distinct from 'false' then raise exception 'guardian disable profile'; end if;
end $test$;
select 'passed' as result;
rollback;
