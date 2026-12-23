-- Feedback button: short anonymous messages from students.
-- Run once in the Supabase SQL Editor. It adds one table and changes nothing that exists.
--
-- Privacy: only the rating, the text, the page, the language and the time are saved. No user id, name, email or IP.

create table if not exists public.app_feedback (
  id bigint generated always as identity primary key,
  rating text not null check (rating in ('good', 'ok', 'bad')),
  body text check (body is null or char_length(body) <= 1000),
  page text check (page is null or char_length(page) <= 80),
  lang text check (lang is null or lang in ('en', 'sq')),
  created_at timestamptz not null default now()
);

alter table public.app_feedback enable row level security;
revoke all on public.app_feedback from anon, authenticated;
grant insert (rating, body, page, lang) on public.app_feedback to anon, authenticated;

drop policy if exists "anyone can send feedback" on public.app_feedback;
create policy "anyone can send feedback" on public.app_feedback for insert to anon, authenticated with check (true);
-- No select policy: messages are only visible in the Supabase dashboard (Table Editor > app_feedback).
