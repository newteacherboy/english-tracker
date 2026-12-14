alter table public.teacher_board_edition_pages drop constraint teacher_board_edition_pages_book_check,
add constraint teacher_board_edition_pages_book_check check (book in ('4m','7m','8m','11','11y','12','8bk'));
