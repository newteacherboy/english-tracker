-- Pilot-only renderer lease; normal scheduled worker keeps its service-only entry points.
create or replace function public.dm_material_pilot_render(credential text, operation text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=dm_private.studio_actor(credential); j dm_private.teacher_material_jobs; branding jsonb; picked uuid; ok boolean;
begin
 if actor is null or not dm_private.studio_pilot_allowed(actor) then return '{"ok":false,"error":"unauthorized"}'; end if;
 picked:=(payload->>'id')::uuid;
 if operation='claim' then
  select a.* into j from dm_private.teacher_material_jobs a join dm_private.teacher_material_schedules b on b.id=a.schedule_id
  where a.id=picked and b.teacher_id=actor and a.due_at>now()-interval '25 days'
  and ((a.state='queued' and a.retry_at<=now()) or (a.state='running' and a.lease_until<=now() and a.attempt<3))
  for update of a skip locked;
  if not found then return '{"ok":false,"error":"busy"}'; end if;
  update dm_private.teacher_material_jobs set state='running',attempt=attempt+1,lease=gen_random_uuid(),lease_until=now()+interval '10 minutes' where id=j.id returning * into j;
  select i.profile||'{"enabled":true}'::jsonb into branding from dm_private.teacher_material_schedules h join dm_private.teacher_material_identity i on h.teacher_id=i.teacher_id where h.id=j.schedule_id and h.use_identity;
  return jsonb_build_object('ok',true,'job',jsonb_build_object('identity',branding,'id',j.id,'lease',j.lease,'kind',j.kind,'snapshot',j.snapshot,'title',j.title));
 elsif operation='finish' or operation='fail' then
  perform 1 from dm_private.teacher_material_jobs a join dm_private.teacher_material_schedules b on b.id=a.schedule_id where a.id=picked and b.teacher_id=actor for update of a;
  if not found then return '{"ok":false,"error":"not_found"}'; end if;
  if operation='finish' then
   ok:=public.dm_material_finish(picked,(payload->>'lease')::uuid,payload->'files',null);
  else
   ok:=public.dm_material_finish(picked,(payload->>'lease')::uuid,null,'PDF üretilemedi. Şablonu kontrol edin.');
  end if;
  return jsonb_build_object('ok',ok,'error',case when ok then null else 'not_ready' end);
 end if;
 return '{"ok":false,"error":"invalid"}';
exception when invalid_text_representation or numeric_value_out_of_range or check_violation then return '{"ok":false,"error":"invalid"}';
end $$;
revoke all on function public.dm_material_pilot_render(text,text,jsonb) from public;
grant execute on function public.dm_material_pilot_render(text,text,jsonb) to anon, authenticated;
