create table if not exists guestbook (
  id text primary key,
  room text not null,
  author text not null,
  body text not null,
  hidden integer not null default 0,
  created_at text not null
);
create index if not exists guestbook_room_idx on guestbook (room, created_at);
