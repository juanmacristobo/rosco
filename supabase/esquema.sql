-- Banco de palabras compartido de Rosco.
-- Pegar entero en Supabase: SQL Editor -> New query -> Run.
-- Cualquiera puede leer el banco; solo el dueño (con sesión iniciada) puede
-- agregar, editar o borrar sus entradas.

create table if not exists public.palabras (
  id uuid primary key default gen_random_uuid(),
  letra char(1) not null check (letra ~ '^[A-Z]$'),
  tipo text not null check (tipo in ('empieza', 'contiene')),
  pista text not null check (length(trim(pista)) > 0),
  respuesta text not null check (length(trim(respuesta)) > 0),
  respuesta_norm text not null,
  categorias text[] not null default '{}',
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists palabras_letra_idx on public.palabras (letra);

alter table public.palabras enable row level security;

drop policy if exists "palabras: lectura publica" on public.palabras;
create policy "palabras: lectura publica"
  on public.palabras for select
  to anon, authenticated
  using (true);

drop policy if exists "palabras: el dueno agrega" on public.palabras;
create policy "palabras: el dueno agrega"
  on public.palabras for insert
  to authenticated
  with check ((select auth.uid()) = owner);

drop policy if exists "palabras: el dueno edita" on public.palabras;
create policy "palabras: el dueno edita"
  on public.palabras for update
  to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);

drop policy if exists "palabras: el dueno borra" on public.palabras;
create policy "palabras: el dueno borra"
  on public.palabras for delete
  to authenticated
  using ((select auth.uid()) = owner);

grant select on public.palabras to anon, authenticated;
grant insert, update, delete on public.palabras to authenticated;
