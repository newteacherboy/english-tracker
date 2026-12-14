create table public.teacher_board_edition_audio (
  book text not null,
  track smallint not null check (track between 1 and 200),
  mp3 bytea not null,
  primary key (book, track)
);
alter table public.teacher_board_edition_audio enable row level security;
revoke all on public.teacher_board_edition_audio from public, anon, authenticated;
grant select on public.teacher_board_edition_audio to service_role;
