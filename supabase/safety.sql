-- For the store apps: students can delete their account and report reviews or comments.
-- Run once in the Supabase SQL Editor, after community.sql. It adds one table and one function and changes nothing that exists.

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('review', 'comment', 'profile')),
  target_id text not null check (char_length(target_id) <= 80),
  target_user uuid,
  body text check (char_length(body) <= 1500),
  created_at timestamptz not null default now(),
  unique (reporter, kind, target_id)
);

alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant insert on public.reports to authenticated;

drop policy if exists "own report" on public.reports;
create policy "own report" on public.reports for insert to authenticated with check ((select auth.uid()) = reporter);
-- No select policy: reports are only visible in the Supabase dashboard (Table Editor > reports).

-- Deletes the account of the person who calls it. Their saved data, profile, likes, reviews and comments go with it.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
