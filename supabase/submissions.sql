-- "Add an opportunity" page: companies, universities and students send in entries, which are checked before they appear.
-- Run once in the Supabase SQL Editor. It adds one table, one function and one trigger, and changes nothing that exists.
--
-- Privacy: no name, email, account or IP is saved, only what the form asks about the opportunity.

create table if not exists public.submissions (
  id bigint generated always as identity primary key,
  sender text not null check (sender in ('company', 'university', 'organisation', 'student')),
  kind text not null check (kind in ('opportunity', 'event', 'programme', 'correction')),
  organisation text not null check (char_length(btrim(organisation)) between 2 and 120),
  title text not null check (char_length(btrim(title)) between 3 and 160),
  link text not null check (char_length(link) <= 500 and link ~* '^https?://[^[:space:]]+$'),
  deadline date,
  details text check (details is null or char_length(details) <= 1500),
  lang text check (lang is null or lang in ('en', 'sq')),
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;
revoke all on public.submissions from anon, authenticated;
grant insert (sender, kind, organisation, title, link, deadline, details, lang) on public.submissions to anon, authenticated;

drop policy if exists "anyone can send an entry" on public.submissions;
create policy "anyone can send an entry" on public.submissions for insert to anon, authenticated with check (true);
-- No select policy: entries are only visible in the Supabase dashboard (Table Editor > submissions).

-- At most 40 entries an hour from everybody together, so nobody can fill the table with a script.
create or replace function public.limit_submissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.submissions where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'too many entries, try again later';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_submissions() from public, anon, authenticated;

drop trigger if exists limit_submissions on public.submissions;
create trigger limit_submissions before insert on public.submissions for each row execute function public.limit_submissions();
