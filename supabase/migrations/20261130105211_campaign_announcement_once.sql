create table dm_private.campaign_announcement_receipts (
  campaign_key text not null references public.dm_campaigns(key) on delete cascade,
  account_role text not null check (account_role in ('student', 'teacher')),
  account_id uuid not null,
  primary key (campaign_key, account_role, account_id)
);
alter table dm_private.campaign_announcement_receipts enable row level security;

create function public.dm_campaign_announcement_once(p_token text, p_already_seen boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  viewer jsonb := dm_private.campaign_session(p_token);
  campaign public.dm_campaigns;
  viewer_role text := viewer->>'kind';
  viewer_id uuid;
  inserted int;
begin
  if viewer_role is null or viewer_role not in ('student', 'teacher')
    or coalesce((viewer->>'guest')::boolean, false) then
    return jsonb_build_object('seen', false);
  end if;
  viewer_id := (viewer->>(viewer_role || '_id'))::uuid;
  if viewer_id is null then return jsonb_build_object('seen', false); end if;

  select * into campaign from public.dm_campaigns where key = 'ogretmenimle-zirveye-2026';
  if not found or dm_private.campaign_phase(campaign) not in ('soon', 'live')
    or not (campaign.public or coalesce((viewer->>'admin')::boolean, false)
      or coalesce((viewer->>'username') = any(campaign.preview_usernames), false)) then
    return jsonb_build_object('seen', false);
  end if;

  insert into dm_private.campaign_announcement_receipts(campaign_key, account_role, account_id)
  values (campaign.key, viewer_role, viewer_id)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  return jsonb_build_object('seen', true, 'show', inserted = 1 and not coalesce(p_already_seen, false));
end;
$$;

revoke all on function public.dm_campaign_announcement_once(text, boolean) from public, anon, authenticated;
grant execute on function public.dm_campaign_announcement_once(text, boolean) to anon, authenticated;
