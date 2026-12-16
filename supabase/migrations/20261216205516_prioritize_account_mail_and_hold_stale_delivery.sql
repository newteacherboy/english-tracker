set local lock_timeout='2s';
-- Keep the 300 daily ceiling and 200 bulk ceiling. Reserve 70 for account-critical messages.
CREATE OR REPLACE FUNCTION public.dm_mail_slot_for_message(mail_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  d date := (now() at time zone 'Europe/Istanbul')::date;
  n int;
  cap int;
begin
  select case when kind in ('dogrulama','veli_guvenlik','onay','ogretmen_kayit') or (kind='kayit' and (subject like 'Şifre yenileme – %' or subject like 'Şifre değiştirildi – %')) then 300 when kind='kayit' then 230 else 200 end into cap
  from public.mail_queue where id=mail_id and sent_at is null and attempts<5;
  if cap is null then return false; end if;
  insert into public.dm_mail_budget(day) values(d) on conflict do nothing;
  update public.dm_mail_budget set attempts=attempts+1 where day=d and attempts<cap returning attempts into n;
  return n is not null;
end;
$function$;
-- Retain original delivery dates for review and rollback. Do not send stale credentials.
create table if not exists dm_private.mail_delivery_review (
 mail_id bigint primary key references public.mail_queue(id) on delete cascade,
 original_due timestamptz not null, reason text not null, held_at timestamptz not null default now()
);
revoke all on dm_private.mail_delivery_review from public,anon,authenticated;
alter table dm_private.mail_delivery_review enable row level security;
with candidates as (
 select m.id,m.send_after,case
 when m.kind='kayit' and m.subject like 'Şifre yenileme – %' and m.created_at<now()-interval '1 hour' then 'expired_reset'
 when m.kind in ('kayit','rapor') and not exists(select 1 from public.students s where s.id=m.student_id and s.status='approved' and lower(trim(s.email))=lower(trim(m.to_email))) then 'recipient_review'
 when m.kind in ('kayit','rapor','ogretmen_kayit','ogretmen_kayit_yonetici') and m.created_at<now()-interval '7 days' then 'stale_review'
 end reason from public.mail_queue m where m.sent_at is null and m.attempts<5 and m.send_after<=now() and m.created_at<now()-interval '1 hour' for update of m skip locked
), held as (
 insert into dm_private.mail_delivery_review(mail_id,original_due,reason) select id,send_after,reason from candidates where reason is not null on conflict do nothing returning mail_id
)
update public.mail_queue m set send_after='infinity' where m.id in(select mail_id from held) and m.sent_at is null;
-- Keep teacher codes and resets ahead of administrative copies.
create or replace function dm_private.mail_admin_copy_priority() returns trigger language plpgsql set search_path='' as $$
begin
 if new.kind='ogretmen_kayit_yonetici' and new.priority=200 then new.priority:=-1; end if;
 return new;
end $$;
revoke execute on function dm_private.mail_admin_copy_priority() from public,anon,authenticated;
drop trigger if exists dm_prioritize_account_mail on public.mail_queue;
create trigger dm_prioritize_account_mail before insert on public.mail_queue for each row when(new.kind='ogretmen_kayit_yonetici') execute function dm_private.mail_admin_copy_priority();
update public.mail_queue set priority=-1 where kind='ogretmen_kayit_yonetici' and priority=200 and attempts<5 and sent_at is null and send_after<=now();
create index if not exists dm_mail_pending_priority on public.mail_queue(priority desc,id) where sent_at is null and attempts<5 and kind<>'yeni_ogrenci_yonetici';
