begin;
set local lock_timeout='5s';
lock table public.todos in access exclusive mode;
create schema skilltree_backup;
revoke all on schema skilltree_backup from public,anon,authenticated;
create table skilltree_backup.todos as table public.todos;
alter table skilltree_backup.todos enable row level security;
create table skilltree_backup.policies as select * from pg_policies where schemaname='public' and tablename='todos';
alter table skilltree_backup.policies enable row level security;
create table skilltree_backup.grants_before as select * from information_schema.table_privileges where table_schema='public' and table_name='todos';
alter table skilltree_backup.grants_before enable row level security;
revoke all on all tables in schema skilltree_backup from public,anon,authenticated;
alter table public.todos drop constraint fk_user;
do $$
declare src uuid; dst uuid;
begin
select id into strict src from public.users where username='OLD_USERNAME';
select id into strict dst from auth.users where lower(email)=lower('VERIFIED_EMAIL') and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now());
if (select count(*) from skilltree_backup.todos)<>41 or exists(select from skilltree_backup.todos where user_id is distinct from src) then raise exception 'Source changed'; end if;
update public.todos set user_id=dst where user_id=src;
if exists(select from public.todos t full join skilltree_backup.todos b using(id) where t.user_id is distinct from dst or (to_jsonb(t)-'user_id') is distinct from (to_jsonb(b)-'user_id')) then raise exception 'Data mismatch'; end if;
end $$;
alter table public.todos alter column user_id set not null, add constraint todos_auth_owner foreign key(user_id) references auth.users(id);
drop policy "Enable all access for todos" on public.todos;
drop policy "Enable all operations for all users" on public.todos;
drop policy "Enable read access for all users" on public.todos;
alter table public.todos enable row level security;
revoke all on public.todos from public,anon,authenticated;
grant select,insert,update,delete on public.todos to authenticated;
create policy own_skills on public.todos for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index todos_owner_created on public.todos(user_id,created_at desc);
do $$
begin
if (select count(*) from pg_class where relnamespace='skilltree_backup'::regnamespace and relkind='r' and relrowsecurity)<>3 or (select count(*) from pg_policies where schemaname='public' and tablename='todos')<>1 or has_schema_privilege('anon','skilltree_backup','usage') or has_schema_privilege('authenticated','skilltree_backup','usage') then raise exception 'Review permissions'; end if;
if exists(select from pg_publication where pubname='supabase_realtime') and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='todos') then alter publication supabase_realtime add table public.todos; end if;
end $$;
commit;
