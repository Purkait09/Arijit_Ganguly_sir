-- Each class belongs to one of the four confirmed academic programmes.
-- Boards are not yet confirmed, so a class may be published without one.
alter table courses add column programme text not null default 'school'
  check (programme in ('school', 'higher_secondary', 'neet', 'undergraduate'));
alter table courses drop constraint if exists courses_board_check;
alter table courses alter column board set default '';
alter table courses add constraint courses_board_len check (length(board) <= 60);
create index on courses (programme) where published and active;
