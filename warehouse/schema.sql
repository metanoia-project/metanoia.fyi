create table if not exists home_posts (
  id text primary key,
  author text not null,
  nick text not null default '',
  body text not null,
  wall text not null default 'home',
  yes integer not null default 0,
  no integer not null default 0,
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
