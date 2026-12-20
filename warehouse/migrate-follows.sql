create table if not exists follows (
  follower text not null,
  followee text not null,
  created_at text not null,
  primary key (follower, followee)
);

create index if not exists follows_followee_idx on follows (followee);
