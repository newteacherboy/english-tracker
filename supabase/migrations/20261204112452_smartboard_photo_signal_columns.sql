alter table public.smartboard_pairings add column if not exists remote_photo_offer jsonb, add column if not exists remote_photo_answer jsonb, add column if not exists remote_photo_until timestamptz;
