-- Favoris des Actualités (« Enregistrer »). Table df_post_saves : id = identifiant de la personne ; data = { ids: [identifiants de publications] }.
-- À appliquer sur la base `nprojet` APRÈS une sauvegarde (select public.df_take_backup();). Accord de BTK : « Go » (2026-11-29).
-- Retour en arrière : drop table public.df_post_saves;  (aucune autre table touchée ; le bouton Enregistrer cesserait simplement de répondre)
-- Privé : chacun ne voit que ses favoris. Personne n'y accède directement : seulement le serveur (df-api, service_role).
create table if not exists public.df_post_saves (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.df_post_saves enable row level security;
revoke all on public.df_post_saves from anon, authenticated;
