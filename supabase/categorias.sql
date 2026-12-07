-- Etapa 2 del plan 2: categorías en el banco compartido.
-- Correr una vez en el SQL Editor de Supabase.
alter table public.palabras
  add column if not exists categorias text[] not null default '{}';
