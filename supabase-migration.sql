-- PORTAL CAFCA v2 — migração idempotente para Supabase
-- Execute no SQL Editor do projeto portal-cafca.
-- A chave publishable fica no navegador; NUNCA use service_role/secret no frontend.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','admin','collaborator')),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists role text not null default 'student';

create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 event_date timestamptz, location text, published boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.events add column if not exists title text;
alter table public.events add column if not exists description text;
alter table public.events add column if not exists event_date timestamptz;
alter table public.events add column if not exists location text;
alter table public.events add column if not exists published boolean not null default false;
alter table public.events add column if not exists created_at timestamptz not null default now();

create table if not exists public.books (
 id uuid primary key default gen_random_uuid(), title text not null, author text, publisher text,
 publication_year integer, category text, code text, status text not null default 'Disponível',
 created_at timestamptz not null default now()
);
alter table public.books add column if not exists title text;
alter table public.books add column if not exists author text;
alter table public.books add column if not exists publisher text;
alter table public.books add column if not exists publication_year integer;
alter table public.books add column if not exists category text;
alter table public.books add column if not exists code text;
alter table public.books add column if not exists status text not null default 'Disponível';
alter table public.books add column if not exists created_at timestamptz not null default now();

create table if not exists public.documents (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 file_url text, published boolean not null default false, created_at timestamptz not null default now()
);
alter table public.documents add column if not exists title text;
alter table public.documents add column if not exists description text;
alter table public.documents add column if not exists file_url text;
alter table public.documents add column if not exists published boolean not null default false;
alter table public.documents add column if not exists created_at timestamptz not null default now();

create table if not exists public.news (
 id uuid primary key default gen_random_uuid(), title text not null, category text, content text not null,
 published boolean not null default false, created_at timestamptz not null default now()
);
alter table public.news add column if not exists title text;
alter table public.news add column if not exists category text;
alter table public.news add column if not exists content text;
alter table public.news add column if not exists published boolean not null default false;
alter table public.news add column if not exists created_at timestamptz not null default now();

create table if not exists public.student_requests (
 id uuid primary key default gen_random_uuid(), name text, contact text, category text, message text not null,
 created_at timestamptz not null default now()
);
alter table public.student_requests add column if not exists name text;
alter table public.student_requests add column if not exists contact text;
alter table public.student_requests add column if not exists category text;
alter table public.student_requests add column if not exists message text;
alter table public.student_requests add column if not exists created_at timestamptz not null default now();

create table if not exists public.occurrences (
 id uuid primary key default gen_random_uuid(), name text, contact text, category text, location text,
 description text not null, status text not null default 'Recebida', private_notes text,
 created_at timestamptz not null default now()
);
alter table public.occurrences add column if not exists name text;
alter table public.occurrences add column if not exists contact text;
alter table public.occurrences add column if not exists category text;
alter table public.occurrences add column if not exists location text;
alter table public.occurrences add column if not exists description text;
alter table public.occurrences add column if not exists status text not null default 'Recebida';
alter table public.occurrences add column if not exists private_notes text;
alter table public.occurrences add column if not exists created_at timestamptz not null default now();

create table if not exists public.book_loans (
 id uuid primary key default gen_random_uuid(), book_id uuid references public.books(id) on delete set null,
 borrower_name text not null, borrower_contact text, status text not null default 'Solicitado',
 loan_date date, due_date date, returned_at timestamptz, created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;

-- Perfil automático para novos usuários (papel inicial sempre student).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin insert into public.profiles(id,full_name,role) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''), 'student') on conflict(id) do nothing; return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- RLS e políticas: leitura pública apenas do conteúdo publicado; ocorrências nunca são públicas.
do $$ declare t text; begin
 foreach t in array array['profiles','events','books','documents','news','student_requests','occurrences','book_loans'] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

drop policy if exists "Public published events" on public.events;
create policy "Public published events" on public.events for select to anon,authenticated using (published=true or public.is_admin());
drop policy if exists "Admin manage events" on public.events;
create policy "Admin manage events" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read books" on public.books;
create policy "Public read books" on public.books for select to anon,authenticated using (true);
drop policy if exists "Admin manage books" on public.books;
create policy "Admin manage books" on public.books for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public published documents" on public.documents;
create policy "Public published documents" on public.documents for select to anon,authenticated using (published=true or public.is_admin());
drop policy if exists "Admin manage documents" on public.documents;
create policy "Admin manage documents" on public.documents for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public published news" on public.news;
create policy "Public published news" on public.news for select to anon,authenticated using (published=true or public.is_admin());
drop policy if exists "Admin manage news" on public.news;
create policy "Admin manage news" on public.news for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public submit requests" on public.student_requests;
create policy "Public submit requests" on public.student_requests for insert to anon,authenticated with check (true);
drop policy if exists "Admin read requests" on public.student_requests;
create policy "Admin read requests" on public.student_requests for select to authenticated using (public.is_admin());
drop policy if exists "Admin delete requests" on public.student_requests;
create policy "Admin delete requests" on public.student_requests for delete to authenticated using (public.is_admin());

drop policy if exists "Public submit occurrences" on public.occurrences;
create policy "Public submit occurrences" on public.occurrences for insert to anon,authenticated with check (true);
drop policy if exists "Admin read occurrences" on public.occurrences;
create policy "Admin read occurrences" on public.occurrences for select to authenticated using (public.is_admin());
drop policy if exists "Admin manage occurrences" on public.occurrences;
create policy "Admin manage occurrences" on public.occurrences for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin delete occurrences" on public.occurrences;
create policy "Admin delete occurrences" on public.occurrences for delete to authenticated using (public.is_admin());

drop policy if exists "Admin manage profiles" on public.profiles;
create policy "Admin manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "User read own profile" on public.profiles;
create policy "User read own profile" on public.profiles for select to authenticated using (id=auth.uid());

drop policy if exists "Admin manage loans" on public.book_loans;
create policy "Admin manage loans" on public.book_loans for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Storage para documentos públicos; upload e remoção somente por administrador.
insert into storage.buckets(id,name,public) values('cafca-documents','cafca-documents',true)
on conflict(id) do update set public=true;
drop policy if exists "Public read CAFCA documents" on storage.objects;
create policy "Public read CAFCA documents" on storage.objects for select to anon,authenticated using (bucket_id='cafca-documents');
drop policy if exists "Admin upload CAFCA documents" on storage.objects;
create policy "Admin upload CAFCA documents" on storage.objects for insert to authenticated with check (bucket_id='cafca-documents' and public.is_admin());
drop policy if exists "Admin delete CAFCA documents" on storage.objects;
create policy "Admin delete CAFCA documents" on storage.objects for delete to authenticated using (bucket_id='cafca-documents' and public.is_admin());

-- Ao final, promova apenas o usuário administrativo já identificado manualmente:
-- update public.profiles set role='admin' where id='UUID_DO_USUARIO_ADMIN';
