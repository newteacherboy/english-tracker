-- The inbox uses the same class, branch and teacher scope as odevlerim.
create or replace function dm_private.center_homework(s public.students)
returns setof public.assignments language sql stable set search_path = '' as $$
 select a.*
 from public.assignments a
 where a.active and a.kind = 'ders' and a.class_no = s.class_no
   and (a.payload->>'contentType' is distinct from 'worksheet' or
       (a.teacher_id = s.teacher_id and (not (a.payload ? 'recipientIds') or
         (jsonb_typeof(a.payload->'recipientIds') = 'array' and (a.payload->'recipientIds') ? s.id::text))))
   and a.created_at >= now() - interval '30 days'
   and (a.branch = '' or dm_private.tr_ad(a.branch) = dm_private.tr_ad(s.branch))
   and (a.teacher_id is null or a.teacher_id = s.teacher_id
        or exists (select 1 from public.teachers t where t.id = a.teacher_id and t.is_admin and t.active))
$$;
revoke all on function dm_private.center_homework(public.students) from public, anon, authenticated;
