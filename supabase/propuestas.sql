-- Etapa 4 del plan 2: preguntas que proponen los amigos desde /sumar.
-- Correr una vez en el SQL Editor de Supabase.
-- Cualquiera puede proponer (insertar); solo el dueño (único usuario) las ve,
-- aprueba o borra. Los límites de largo frenan el spam.

create table if not exists public.propuestas (
  id uuid primary key default gen_random_uuid(),
  letra char(1) not null check (letra ~ '^[A-Z]$'),
  tipo text not null check (tipo in ('empieza', 'contiene')),
  pista text not null check (length(trim(pista)) between 1 and 300),
  respuesta text not null check (length(trim(respuesta)) between 1 and 60),
  categorias text[] not null default '{}' check (cardinality(categorias) <= 6),
  autor text not null default '' check (length(autor) <= 40),
  created_at timestamptz not null default now()
);

alter table public.propuestas enable row level security;

drop policy if exists "propuestas: cualquiera propone" on public.propuestas;
create policy "propuestas: cualquiera propone"
  on public.propuestas for insert
  to anon, authenticated
  with check (true);

drop policy if exists "propuestas: el dueno lee" on public.propuestas;
create policy "propuestas: el dueno lee"
  on public.propuestas for select
  to authenticated
  using ((select auth.uid()) is not null);

drop policy if exists "propuestas: el dueno borra" on public.propuestas;
create policy "propuestas: el dueno borra"
  on public.propuestas for delete
  to authenticated
  using ((select auth.uid()) is not null);

grant insert on public.propuestas to anon, authenticated;
grant select, delete on public.propuestas to authenticated;
