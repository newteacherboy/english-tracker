create table public.teacher_board_edition_pages (
 book text not null check (book in ('4m','7m','8m','11','11y','12')),
 page smallint not null check(page between 1 and 200),
 webp bytea not null check(octet_length(webp) between 64 and 1048576),
 primary key(book,page)
);
alter table public.teacher_board_edition_pages enable row level security;
revoke all on public.teacher_board_edition_pages from public, anon, authenticated;
grant select on public.teacher_board_edition_pages to service_role;