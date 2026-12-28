create table public.dm_site_metrics_daily (
 day date not null, visit uuid not null, page text not null check (char_length(page) between 1 and 220),
 views integer not null default 0 check (views between 0 and 500),
 downloads integer not null default 0 check (downloads between 0 and 500),
 last_seen timestamptz not null default now(), last_view timestamptz, last_download timestamptz,
 primary key(day,visit,page)
);
alter table public.dm_site_metrics_daily enable row level security;
revoke all on public.dm_site_metrics_daily from public, anon, authenticated;
grant select, insert, update, delete on public.dm_site_metrics_daily to service_role;
create index dm_site_metrics_seen_idx on public.dm_site_metrics_daily(last_seen);
create function public.dm_site_metric_record(p_visit uuid,p_page text,p_kind text) returns void
language plpgsql security invoker set search_path='' as $$
declare d date := (now() at time zone 'Europe/Istanbul')::date;
begin
 if p_visit is null or p_page is null or char_length(p_page)>220 or p_page !~ '^(blog|site|landing):/[a-z0-9/_-]*$' or p_kind not in ('view','heartbeat','download') then
  raise exception 'invalid metric';
 end if;
 if p_kind='heartbeat' then
  update public.dm_site_metrics_daily set last_seen=now() where day=d and visit=p_visit and page=p_page and last_seen<now()-interval '30 seconds';
  return;
 end if;
 insert into public.dm_site_metrics_daily(day,visit,page,views,downloads,last_view,last_download)
 values(d,p_visit,p_page,case when p_kind='view' then 1 else 0 end,case when p_kind='download' then 1 else 0 end,case when p_kind='view' then now() end,case when p_kind='download' then now() end)
 on conflict(day,visit,page) do update set
 last_seen=now(),
 views=least(500,dm_site_metrics_daily.views+case when p_kind='view' and (dm_site_metrics_daily.last_view is null or dm_site_metrics_daily.last_view<now()-interval '3 seconds') then 1 else 0 end),
 downloads=least(500,dm_site_metrics_daily.downloads+case when p_kind='download' and (dm_site_metrics_daily.last_download is null or dm_site_metrics_daily.last_download<now()-interval '2 seconds') then 1 else 0 end),
 last_view=case when p_kind='view' then now() else dm_site_metrics_daily.last_view end,
 last_download=case when p_kind='download' then now() else dm_site_metrics_daily.last_download end;
end $$;
revoke all on function public.dm_site_metric_record(uuid,text,text) from public,anon,authenticated;
grant execute on function public.dm_site_metric_record(uuid,text,text) to service_role;
create function public.dm_site_metric_report() returns jsonb
language sql stable security invoker set search_path='' as $$
with day_now as (select (now() at time zone 'Europe/Istanbul')::date d),
 today as (select count(distinct visit) visitors,coalesce(sum(views),0) views,coalesce(sum(downloads),0) downloads
 from public.dm_site_metrics_daily,day_now where day=d),
 timeline as (select gs::date as report_day,count(distinct m.visit) visitors,coalesce(sum(m.views),0) views from day_now cross join generate_series(d-6,d,interval '1 day') gs
 left join public.dm_site_metrics_daily m on m.day=gs::date group by gs order by gs),
 popular as (select page,sum(views) views,sum(downloads) downloads from public.dm_site_metrics_daily,day_now where day=d group by page order by sum(views) desc,page limit 10)
select jsonb_build_object('ok',true,'day',(select d from day_now),'active',(select count(distinct visit) from public.dm_site_metrics_daily where last_seen>=now()-interval '5 minutes'),
 'visitors',(select visitors from today),'views',(select views from today),'downloads',(select downloads from today),
 'timeline',(select coalesce(jsonb_agg(to_jsonb(timeline) order by report_day),'[]'::jsonb) from timeline),
 'popular',(select coalesce(jsonb_agg(to_jsonb(popular) order by views desc,page),'[]'::jsonb) from popular),'updatedAt',now());
$$;
revoke all on function public.dm_site_metric_report() from public,anon,authenticated;
grant execute on function public.dm_site_metric_report() to service_role;
select cron.schedule('dm-site-metrics-retention','17 2 * * *',$$delete from public.dm_site_metrics_daily where day < (now() at time zone 'Europe/Istanbul')::date - 30$$);