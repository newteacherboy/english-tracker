-- Keep the verified device view, resolve its owning teacher through the portal session.
DO $fix$
DECLARE
  src text := pg_get_functiondef('public.dm_teacher_annual_push_service(text,jsonb)'::regprocedure);
BEGIN
  IF strpos(src,'where s.teacher_id = rec.teacher_id;') > 0 THEN
    EXECUTE replace(src,'where s.teacher_id = rec.teacher_id;',
      'join public.portal_sessions ps on ps.id = s.id
      where ps.teacher_id = rec.teacher_id;');
  ELSIF strpos(src,'where ps.teacher_id = rec.teacher_id;') = 0 THEN
    RAISE EXCEPTION 'Unexpected annual push function definition';
  END IF;
END
$fix$;
