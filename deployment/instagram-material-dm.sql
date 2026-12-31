-- First-party Instagram material DM integration. No raw comment contents or usernames are stored.
begin;
create table if not exists dm_private.instagram_dm_routes (
  account_id text not null check(account_id ~ '^[0-9]{1,30}$'),
  media_id text not null check(media_id ~ '^[0-9]{1,30}$'),
  label text not null check(length(label) between 1 and 150),
  keyword text not null check(keyword ~ '^[a-z0-9 ]{1,60}$'),
  material_url text not null check(material_url ~ '^https://dijimedu[.]com/[a-zA-Z0-9/_-]+/?$' and length(material_url)<=300),
  message text not null check(length(message) between 1 and 600),
  enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(account_id,media_id)
);
create table if not exists dm_private.instagram_dm_receipts (
  comment_hash text primary key check(comment_hash ~ '^[a-f0-9]{64}$'),
  account_id text not null,
  media_id text not null,
  sender_hash text not null check(sender_hash ~ '^[a-f0-9]{64}$'),
  status text not null default 'claimed' check(status in ('claimed','sent','failed','unknown')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(account_id,media_id,sender_hash),
  foreign key(account_id,media_id) references dm_private.instagram_dm_routes(account_id,media_id)
);
create index if not exists ig_dm_receipts_rate_idx on dm_private.instagram_dm_receipts(account_id,created_at);
alter table dm_private.instagram_dm_routes enable row level security;
alter table dm_private.instagram_dm_receipts enable row level security;
revoke all on dm_private.instagram_dm_routes,dm_private.instagram_dm_receipts from public,anon,authenticated;
grant usage on schema dm_private to service_role;
grant select,insert,update on dm_private.instagram_dm_routes,dm_private.instagram_dm_receipts to service_role;
create or replace function public.dm_ig_dm_admin(p_account text,p_op text,p_media text default null,p_label text default null,p_keyword text default null,p_url text default null,p_message text default null,p_enabled boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
 if p_op='save' then
   insert into dm_private.instagram_dm_routes(account_id,media_id,label,keyword,material_url,message,enabled)
   values(p_account,p_media,p_label,p_keyword,p_url,p_message,p_enabled)
   on conflict(account_id,media_id) do update set label=excluded.label,keyword=excluded.keyword,material_url=excluded.material_url,message=excluded.message,enabled=excluded.enabled,updated_at=now();
 elsif p_op='disable' then
   update dm_private.instagram_dm_routes set enabled=false,updated_at=now() where account_id=p_account and media_id=p_media;
 elsif p_op<>'list' then raise exception 'invalid op'; end if;
 select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object('sent',(select count(*) from dm_private.instagram_dm_receipts d where d.account_id=r.account_id and d.media_id=r.media_id and d.status='sent'),'failed',(select count(*) from dm_private.instagram_dm_receipts d where d.account_id=r.account_id and d.media_id=r.media_id and d.status in ('failed','unknown')),'pending',(select count(*) from dm_private.instagram_dm_receipts d where d.account_id=r.account_id and d.media_id=r.media_id and d.status='claimed')) order by r.updated_at desc),'[]'::jsonb) into result from dm_private.instagram_dm_routes r where r.account_id=p_account;
 return jsonb_build_object('ok',true,'routes',result);
end $$;
create or replace function public.dm_ig_dm_claim(p_account text,p_media text,p_keyword text,p_comment_hash text,p_sender_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r dm_private.instagram_dm_routes%rowtype; inserted_hash text;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('instagram-dm:'||p_account,0));
 select * into r from dm_private.instagram_dm_routes where account_id=p_account and media_id=p_media and enabled and keyword=p_keyword;
 if not found then return null; end if;
 if (select count(*) from dm_private.instagram_dm_receipts where account_id=p_account and created_at>now()-interval '1 hour')>=300 then return null; end if;
 insert into dm_private.instagram_dm_receipts(comment_hash,account_id,media_id,sender_hash)
 values(p_comment_hash,p_account,p_media,p_sender_hash) on conflict do nothing returning comment_hash into inserted_hash;
 if inserted_hash is null then return null; end if;
 return jsonb_build_object('message',r.message,'url',r.material_url);
end $$;
create or replace function public.dm_ig_dm_finish(p_comment_hash text,p_status text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_status not in ('sent','failed','unknown') then return false; end if;
 update dm_private.instagram_dm_receipts set status=p_status,updated_at=now() where comment_hash=p_comment_hash and status='claimed';
 return found;
end $$;
revoke all on function public.dm_ig_dm_admin(text,text,text,text,text,text,text,boolean),public.dm_ig_dm_claim(text,text,text,text,text),public.dm_ig_dm_finish(text,text) from public,anon,authenticated;
grant execute on function public.dm_ig_dm_admin(text,text,text,text,text,text,text,boolean),public.dm_ig_dm_claim(text,text,text,text,text),public.dm_ig_dm_finish(text,text) to service_role;
commit;
