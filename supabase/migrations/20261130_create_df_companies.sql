-- Entreprises du maître de contrôle (page Contrôle > Entreprises). Table df_companies : id text ; data = { id, name, status: active|suspended, hidden: texte des pages cachées, created_at }.
-- À appliquer sur la base `nprojet` APRÈS une sauvegarde (select public.df_take_backup();). Accord de BTK : « go » (2026-11-30).
-- Retour en arrière : drop table public.df_companies;  (la page Contrôle > Entreprises cesserait de répondre ; rien d'autre n'est touché)
-- Privé : personne n'y accède directement, seulement le serveur (df-api, service_role), et seulement pour le compte maître de contrôle.
create table if not exists public.df_companies (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.df_companies enable row level security;
revoke all on public.df_companies from anon, authenticated;
