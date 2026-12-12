-- Paste once in Supabase → SQL Editor → Run.
-- Public read: anyone visiting a home sees that inhabitant's posts.
-- Insert: connected wallet address written by the app.

create table if not exists public.home_posts (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint home_posts_author_addr check (author ~ '^0x[a-fA-F0-9]{40}$'),
  constraint home_posts_body_len check (char_length(body) between 1 and 500)
);

create index if not exists home_posts_author_created_at_idx
  on public.home_posts (lower(author), created_at desc);

alter table public.home_posts enable row level security;

drop policy if exists "home_posts select" on public.home_posts;
create policy "home_posts select"
  on public.home_posts for select
  using (true);

drop policy if exists "home_posts insert" on public.home_posts;
create policy "home_posts insert"
  on public.home_posts for insert
  with check (
    char_length(body) between 1 and 500
    and author ~ '^0x[a-fA-F0-9]{40}$'
  );

grant select, insert on public.home_posts to anon, authenticated;
