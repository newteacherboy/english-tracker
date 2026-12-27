-- Okcu play and invite both use a 600-hour countdown from starts_at.
update dm_private.okcu_launch set starts_at=timestamptz '2027-01-04 11:15+03'-interval '600 hours' where singleton;
update dm_private.rush_launch set starts_at=timestamptz '2027-01-22 14:00+03' where singleton;

create table dm_private.game_release_views (
 student_id uuid primary key references public.students(id) on delete cascade,
 seen text[] not null default '{}', last_shown timestamptz,
 pending text, lease uuid, expires timestamptz
);
alter table dm_private.game_release_views enable row level security;
revoke all on dm_private.game_release_views from public,anon,authenticated;
grant select,insert,update on dm_private.game_release_views to service_role;

create function public.dm_release_view(p_hash text,p_op text,p_games text[],p_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare
 actor uuid; v dm_private.game_release_views%rowtype; g text; ts timestamptz:=clock_timestamp();
begin
 if p_id is null or p_op is null or p_op not in ('reserve','shown','cancel') or
   coalesce(cardinality(p_games),0) not between 1 and 100 or
   exists(select from unnest(p_games) a where a is null or a !~ '^[a-zA-Z0-9_-]{1,100}$')
 then return jsonb_build_object('ok',false); end if;
 select s.id into actor from public.portal_sessions p join public.students s on s.id=p.student_id
 where p.token_hash=p_hash and p.role='student' and p.expires_at>ts and p.teacher_portal_access_id is null
 and p.session_scope is distinct from 'smartboard' and s.role='student' and s.status='approved'
 and s.frozen_at is null and s.username<>'dijimedu_demo'
 and not exists(select from public.teacher_portal_guests where student_id=s.id) limit 1;
 if actor is null then return jsonb_build_object('ok',false);end if;
 insert into dm_private.game_release_views(student_id) values(actor) on conflict do nothing;
 select * into strict v from dm_private.game_release_views where student_id=actor for update;
 if p_op='reserve' then
   if v.last_shown+interval '24 hours'>ts then
    return jsonb_build_object('ok',true,'wait',ceil(extract(epoch from v.last_shown+interval '24 hours'-ts)*1000));
   end if;
   if v.expires>ts then return jsonb_build_object('ok',true,'wait',60000); end if;
   select name into g from unnest(p_games) with ordinality as games(name,ord)
    where not(name=any(v.seen)) order by ord limit 1;
   if g is not null then
    update dm_private.game_release_views set pending=g,lease=p_id,expires=ts+interval '90 seconds' where student_id=actor;
   end if;
   return jsonb_build_object('ok',true,'game',g,'seen',v.seen);
 end if;
 if v.lease=p_id and v.pending=p_games[1] then
   update dm_private.game_release_views set pending=null,lease=null,expires=null,
    seen=case when p_op='shown' then array_append(seen,v.pending) else seen end,
    last_shown=case when p_op='shown' then ts else last_shown end where student_id=actor;
 end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.dm_release_view(text,text,text[],uuid) from public,anon,authenticated;
grant execute on function public.dm_release_view(text,text,text[],uuid) to service_role;
