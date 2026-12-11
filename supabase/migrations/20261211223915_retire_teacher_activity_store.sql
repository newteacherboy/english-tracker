-- The teacher activity studio has been retired. Keep existing activity records for retention.
revoke execute on function public.dm_teacher_activity_store(text, text, jsonb)
  from public, anon, authenticated;
