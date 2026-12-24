-- No pupil data, attachments, download tokens or storage links in notifications.
create table dm_private.material_notifications(
 job uuid primary key references dm_private.teacher_material_jobs on delete cascade,
 event_id uuid unique default gen_random_uuid(), attempts int default 0,
 next_attempt timestamptz default now(), taken_at timestamptz
);
alter table dm_private.material_notifications enable row level security;
revoke all on dm_private.material_notifications from public,anon,authenticated;
create function dm_private.material_ready() returns trigger language plpgsql set search_path='' as $$
declare s dm_private.teacher_material_schedules;
begin
 select * into s from dm_private.teacher_material_schedules where id=new.schedule_id;
 if s.notify_mail then
 insert into public.mail_queue(to_email,subject,text_body,html)
 select trim(email),'DijiMedu • PDF hazır','Öğretmen panelinde İçerik Oluştur → Otomatik Materyaller bölümünden PDF belgenizi indirebilirsiniz.',
 '<p>Öğretmen panelinde <b>İçerik Oluştur → Otomatik Materyaller</b> bölümünden PDF belgenizi indirebilirsiniz.</p>'
 from public.teachers where id=s.teacher_id and trim(email)~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$';
 end if;
 if s.notify_push then insert into dm_private.material_notifications(job) values(new.id) on conflict do nothing;end if;
 return new;
end $$;
create trigger material_notification after update of state on dm_private.teacher_material_jobs
 for each row when (new.state='ready' and old.state='running') execute function dm_private.material_ready();
create function dm_private.notify_materials() returns void language plpgsql security definer set search_path='' as $$
declare n record;
begin
 for n in select * from dm_private.material_notifications where taken_at is null and attempts<4 and next_attempt<=now()
 order by next_attempt limit 40 for update skip locked loop
 update dm_private.material_notifications set attempts=attempts+1,next_attempt=now()+interval '5 minutes' where job=n.job;
 perform net.http_post(url:='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/push',
 body:=jsonb_build_object('action','materialReady','event',n.event_id),headers:='{"Content-Type":"application/json"}'::jsonb,timeout_milliseconds:=60000);
 end loop;
end $$;
create function public.dm_take_material_push(p_event uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 update dm_private.material_notifications n set taken_at=now()
 from dm_private.teacher_material_jobs j join dm_private.teacher_material_schedules s on s.id=j.schedule_id
 where n.job=j.id and n.event_id=p_event and n.taken_at is null and j.state='ready' and s.notify_push
 and j.finished_at>now()-interval '1 day' returning s.teacher_id into target;
 if not found then return null;end if;
 return coalesce((select jsonb_agg(jsonb_build_object('token',d.token,'platform',d.platform))
 from dm_private.teacher_push_devices d join dm_private.teacher_push_sessions v on v.id=d.session_id
 join public.portal_sessions p on p.id=v.id where p.teacher_id=target),'[]');
end $$;
revoke all on function dm_private.notify_materials(),dm_private.material_ready(),public.dm_take_material_push(uuid) from public,anon,authenticated;
grant execute on function public.dm_take_material_push(uuid) to service_role;
do $$ begin if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('dm-material-ready','*/2 * * * *','select dm_private.notify_materials()');
end if; end $$;
