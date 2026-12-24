create table dm_private.exam_development_snapshots (
 revision text primary key, created_at timestamptz not null default now(), 
 repository text not null, branch text not null, files jsonb not null check(jsonb_typeof(files)='object')
);
alter table dm_private.exam_development_snapshots enable row level security;
revoke all on dm_private.exam_development_snapshots from public,anon,authenticated;