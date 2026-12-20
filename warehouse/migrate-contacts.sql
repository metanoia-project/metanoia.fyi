create table if not exists contacts (
  address text primary key,
  email text not null,
  verified integer not null default 0,
  updated_at text not null
);
