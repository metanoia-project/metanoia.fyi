create table if not exists home_posts (
  id text primary key,
  author text not null,
  nick text not null default '',
  body text not null,
  wall text not null default 'home',
  yes integer not null default 0,
  no integer not null default 0,
  archived integer not null default 0,
  created_at text not null
);

create index if not exists home_posts_author_created_at_idx
  on home_posts (author, created_at desc);

create index if not exists home_posts_wall_created_at_idx
  on home_posts (wall, created_at desc);

create table if not exists square_ballots (
  post_id text not null,
  voter text not null,
  side text not null,
  primary key (post_id, voter)
);
create table if not exists follows (
  follower text not null,
  followee text not null,
  created_at text not null,
  primary key (follower, followee)
);

create index if not exists follows_followee_idx on follows (followee);
create table if not exists contacts (
  address text primary key,
  email text not null,
  verified integer not null default 0,
  updated_at text not null
);
create table if not exists rooms (
  address text primary key,
  layout text not null,
  v integer not null,
  updated_at text not null
);
create table if not exists guestbook (
  id text primary key,
  room text not null,
  author text not null,
  body text not null,
  hidden integer not null default 0,
  created_at text not null
);
create index if not exists guestbook_room_idx on guestbook (room, created_at);
