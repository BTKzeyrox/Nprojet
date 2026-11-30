-- Étape 1 de la séparation par entreprise : un champ company_id (défaut 'c1' = « Entreprise 1 ») + un index sur chaque table de données.
-- Aucun changement visible : toutes les lignes existantes vont à c1, le serveur ne filtre pas encore.
-- Appliqué le 2026-11-30 après sauvegarde (df_take_backup n° 146), accord de BTK : « go étape 1 ».
-- Exclues : df_companies, df_backups, df_restore, df_login_attempts, df_credentials (globales).
-- Retour en arrière : pour chaque table concernée, « alter table public.<t> drop column company_id; » (l'index tombe avec).
do $$
declare t text;
begin
  for t in
    select table_name from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
      and table_name like 'df\_%'
      and table_name not in ('df_companies', 'df_backups', 'df_restore', 'df_login_attempts', 'df_credentials')
  loop
    execute format('alter table public.%I add column if not exists company_id text not null default %L', t, 'c1');
    execute format('create index if not exists %I on public.%I (company_id)', t || '_company_idx', t);
  end loop;
end $$;
