alter table home_posts add column nick text not null default '';
alter table home_posts add column wall text not null default 'home';

create index if not exists home_posts_wall_created_at_idx
  on home_posts (wall, created_at desc);
