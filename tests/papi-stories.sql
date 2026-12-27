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
 x:=public.dm_moments_v1(tok,'publish',jsonb_build_object('card',100,'title',y->>'title','phrase',0,'theme',2));
 -- Opt-out model: students can link and share without prior guardian verification.
 z:=public.dm_moments_v1(b,'join',public.dm_moments_v1(tok,'code'));
 if z->>'ok' is distinct from 'true' then raise exception 'join %',z;end if;
 if public.dm_moments_v1(b,'list')->'posts'<>'[]'::jsonb then raise exception 'private';end if;
 fail:=false;
 begin perform public.dm_story_views_v1(b,'view',(x->>'id')::uuid);exception when others then fail:=true;end;
 if not fail then raise exception 'private view';end if;
 perform public.dm_moments_v1(tok,'remove',x);
 x:=public.dm_moments_v1(tok,'publish',jsonb_build_object('card',100,'title',y->>'title','phrase',0,'theme',2,'shared',true));
 if jsonb_array_length(public.dm_moments_v1(b,'list')->'posts')<>1 then raise exception 'list';end if;
 perform public.dm_story_views_v1(tok,'view',(x->>'id')::uuid);
 perform public.dm_story_views_v1(b,'view',(x->>'id')::uuid);
 perform public.dm_story_views_v1(b,'view',(x->>'id')::uuid);
 fail:=false;
 begin perform public.dm_story_views_v1(b,'insights',(x->>'id')::uuid);exception when others then fail:=true;end;
 if not fail then raise exception 'nonowner insights';end if;
 perform public.dm_moments_v1(b,'react',x||'{"emoji":1}'::jsonb);
 z:=public.dm_story_views_v1(tok,'insights',(x->>'id')::uuid);
 if z->>'views' is distinct from '1' or z#>>'{viewers,0,reaction}' is distinct from '1' or z#>>'{counts,1}' is distinct from '1' then raise exception 'analytics mismatch';end if;
 perform public.dm_moments_v1(b,'follow',x||'{"on":true}'::jsonb);
 if public.dm_moments_v1(tok,'list')#>>'{posts,0,counts,1}' is distinct from '1' then raise exception 'count';end if;
 perform public.dm_moments_v1(b,'report',x);
 if public.dm_moments_v1(b,'list')->'posts'<>'[]'::jsonb then raise exception 'report';end if;
 perform public.dm_moments_v1(tok,'remove',x);
 x:=public.dm_moments_v1(tok,'publish',jsonb_build_object('card',100,'title',y->>'title','phrase',0,'theme',2,'shared',true));
 -- Both directions see a linked peer; unlink revokes both sides.
 z:=public.dm_moments_v1(b,'cards');
 select e into y from jsonb_array_elements(z->'cards') e where e->>'id'='100';
 z:=public.dm_moments_v1(b,'publish',jsonb_build_object('card',100,'title',y->>'title','phrase',0,'theme',2,'shared',true));
 if not exists(select from jsonb_array_elements(public.dm_moments_v1(tok,'list')->'posts') e where e->>'id'=z->>'id') then raise exception 'reciprocal';end if;
 perform public.dm_moments_v1(b,'unlink',jsonb_build_object('key',public.dm_moments_v1(b,'circle')#>>'{0,key}'));
 if exists(select from jsonb_array_elements(public.dm_moments_v1(tok,'list')->'posts') e where e->>'id'=z->>'id') or exists(select from jsonb_array_elements(public.dm_moments_v1(b,'list')->'posts') e where e->>'id'=x->>'id') then raise exception 'unlink';end if;
 perform public.dm_moments_v1(b,'join',public.dm_moments_v1(tok,'code'));
 perform public.dm_moments_v1(b,'block',x);
 if exists(select from jsonb_array_elements(public.dm_moments_v1(b,'list')->'posts') e where e->>'id'=x->>'id') then raise exception 'blocked';end if;
 -- Guardian opt-out still disables story sharing and visibility when turned off.
 insert into public.dm_social_controls(student_id,social_enabled,profile_visible) values(u,false,true) on conflict(student_id) do update set social_enabled=false;
 if public.dm_moments_v1(tok,'cards')->>'ok' is distinct from 'false' then raise exception 'guardian disable social'; end if;
 update public.dm_social_controls set social_enabled=true,profile_visible=false where student_id=u;
 if public.dm_moments_v1(tok,'cards')->>'ok' is distinct from 'false' then raise exception 'guardian disable profile'; end if;
end $test$;
select 'passed' as result;
rollback;
