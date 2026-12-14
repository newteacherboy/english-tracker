select cron.schedule('dm-teacher-signup-mail','15 seconds',$job$
select net.http_post(
 url:='https://nxfqlutulxqzqgwewssd.supabase.co/functions/v1/dm-teacher-signup-mail',
 headers:=jsonb_build_object('Content-Type','application/json','x-papi-worker',(select secret from dm_private.dm_papi_worker_secret where key_name='mail_worker')),
 body:='{}'::jsonb, timeout_milliseconds:=60000
) where coalesce((select attempts from public.dm_mail_budget where day=(now() at time zone 'Europe/Istanbul')::date),0)<300
and exists(select 1 from public.mail_queue where kind='ogretmen_kayit' and subject='Diji-Medu · Öğretmen paneli giriş kodun' and sent_at is null and attempts<5 and send_after<=now());

$job$);
