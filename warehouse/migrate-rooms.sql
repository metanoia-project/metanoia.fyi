create table if not exists rooms (
  address text primary key,
  layout text not null,
  v integer not null,
  updated_at text not null
);
