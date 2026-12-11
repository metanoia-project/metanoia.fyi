alter table home_posts add column yes integer not null default 0;
alter table home_posts add column no integer not null default 0;

create table if not exists square_ballots (
  post_id text not null,
  voter text not null,
  side text not null,
  primary key (post_id, voter)
);
