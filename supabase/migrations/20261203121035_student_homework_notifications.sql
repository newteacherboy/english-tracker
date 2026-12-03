-- The inbox uses the same class, branch and teacher scope as odevlerim.
create or replace function dm_private.center_homework(s public.students)
returns setof public.assignments language sql stable set search_path = '' as $$
 select a.*
 from public.assignments a
 where a.active and a.kind = 'ders' and a.class_no = s.class_no
   and a.created_at >= now() - interval '30 days'
   and (a.branch = '' or dm_private.tr_ad(a.branch) = dm_private.tr_ad(s.branch))
   and (a.teacher_id is null or a.teacher_id = s.teacher_id
        or exists (select 1 from public.teachers t where t.id = a.teacher_id and t.is_admin and t.active))
$$;
revoke all on function dm_private.center_homework(public.students) from public, anon, authenticated;

create or replace function public.dm_notification_center(p_token text, p_action text default 'list', p_id uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.students; items jsonb; unseen integer;
begin
 s := dm_private.rpc_ogrenci(p_token, '');
 if s.id is null or s.username = 'dijimedu_demo' then
  return jsonb_build_object('ok', false, 'message', 'Oturum gerekli.');
 end if;
 if p_action is null or p_action not in ('list', 'read', 'read_all') then
  return jsonb_build_object('ok', false, 'message', 'Geçersiz işlem.');
 end if;

 perform dm_private.center_sync_announcements(s);
 insert into public.notifications(id, recipient_student_id, type, title, message, payload, created_at)
 select md5('center-v1:' || s.id::text || ':homework:' || a.id::text)::uuid,
        s.id, 'odev', 'Öğretmeninden yeni ödev', a.title,
        jsonb_build_object('assignmentId', a.id, 'routeTab', 'gorev'), a.created_at
 from dm_private.center_homework(s) a
 where not exists (select 1 from public.notifications n where n.id = md5('center-v1:' || s.id::text || ':homework:' || a.id::text)::uuid)
 on conflict (id) do nothing;

 if p_action = 'read' then
  update public.notifications set read_at = now() where recipient_student_id = s.id and id = p_id and read_at is null;
 elsif p_action = 'read_all' then
  update public.notifications set read_at = now() where recipient_student_id = s.id and read_at is null;
 end if;

 select coalesce(jsonb_agg(e.note || jsonb_build_object(
  'title', n.title, 'duelId', n.payload->>'duelId', 'opponent', n.payload->>'opponent',
  'virtualBot', n.payload->>'virtualBot', 'matchId', n.payload->>'matchId', 'routeTab', n.payload->>'routeTab',
  'noticeId', n.payload->>'noticeId', 'badgeId', n.payload->>'badgeId', 'chestIndex', n.payload->>'chestIndex',
  'assignmentId', a.id,
  'homeworkPopup', a.id is not null and n.read_at is null
    and not (n.payload @> '{"homeworkPopupSeen":true}'::jsonb)
    and not exists (select 1 from public.assignment_status d where d.assignment_id = a.id and d.student_id = s.id)
    and (a.due_date is null or a.due_date >= (now() at time zone 'Europe/Istanbul')::date)
 ) order by n.created_at desc), '[]'::jsonb)
 into items
 from jsonb_array_elements(dm_private.bildirim_liste(s.id,true)) e(note)
 join public.notifications n on n.id = (e.note->>'sat')::uuid and n.recipient_student_id = s.id
 left join dm_private.center_homework(s) a on n.type = 'odev' and n.payload->>'assignmentId' = a.id::text
 where n.created_at >= now() - interval '30 days'
   and (n.type is distinct from 'odev' or not (n.payload ? 'assignmentId') or a.id is not null);

 select count(*) into unseen
 from jsonb_array_elements(dm_private.bildirim_liste(s.id,false)) e(note)
 join public.notifications n on n.id = (e.note->>'sat')::uuid and n.recipient_student_id = s.id
 left join dm_private.center_homework(s) a on n.type = 'odev' and n.payload->>'assignmentId' = a.id::text
 where n.created_at >= now() - interval '30 days'
   and (n.type is distinct from 'odev' or not (n.payload ? 'assignmentId') or a.id is not null);

 return jsonb_build_object('ok', true, 'items', items, 'unread', unseen);
end $$;
revoke all on function public.dm_notification_center(text,text,uuid) from public, anon, authenticated;
grant execute on function public.dm_notification_center(text,text,uuid) to anon, authenticated;

-- Display receipts are independent of whether the student opens the inbox item.
create or replace function public.dm_homework_notice_seen(p_token text, p_ids uuid[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.students;
begin
 s := dm_private.rpc_ogrenci(p_token, '');
 if s.id is null or s.username = 'dijimedu_demo' then
  return jsonb_build_object('ok', false);
 end if;
 if coalesce(cardinality(p_ids), 0) not between 1 and 200 then
  return jsonb_build_object('ok', false);
 end if;
 update public.notifications n
 set payload = n.payload || '{"homeworkPopupSeen":true}'::jsonb
 from dm_private.center_homework(s) a
 where n.recipient_student_id = s.id and n.id = any(p_ids) and n.type = 'odev'
   and n.payload->>'assignmentId' = a.id::text and not (n.payload @> '{"homeworkPopupSeen":true}'::jsonb);
 return jsonb_build_object('ok', true);
end $$;
revoke all on function public.dm_homework_notice_seen(text,uuid[]) from public, anon, authenticated;
grant execute on function public.dm_homework_notice_seen(text,uuid[]) to anon, authenticated;
notify pgrst, 'reload schema';
