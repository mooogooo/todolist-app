-- Only for an empty Supabase project. Existing projects use migrate.sql.
begin;
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  title text not null,
  completed boolean default false,
  created_at timestamptz default now(),
  status text not null default 'inbox' check (status in
    ('inbox','web','ai','video','3d','ppt','tools','design','misc'))
);
create index todos_owner_created on public.todos(user_id, created_at desc);
alter table public.todos enable row level security;
revoke all on public.todos from public, anon, authenticated;
grant select, insert, update, delete on public.todos to authenticated;
create policy own_skills on public.todos for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
do $$
begin
  if exists (select from pg_publication where pubname='supabase_realtime')
     and not exists (select from pg_publication_tables where pubname='supabase_realtime'
                     and schemaname='public' and tablename='todos') then
    alter publication supabase_realtime add table public.todos;
  end if;
end $$;
commit;
