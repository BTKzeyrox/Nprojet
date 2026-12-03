-- Suppression DÉFINITIVE d'une entreprise (appelée seulement par le serveur, pour le maître de contrôle).
-- Efface toutes les lignes de l'entreprise dans chaque table df_* qui a une colonne company_id, ses identifiants de connexion et sa fiche.
-- Refuse l'Entreprise 1 (c1) et le journal réservé du maître (sys). Les sauvegardes de nuit (df_backups) ne sont pas touchées.
create or replace function public.df_delete_company(p_company text) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if p_company is null or p_company in ('c1', 'sys', '') then raise exception 'entreprise protégée'; end if;
  if not exists (select 1 from public.df_companies where id = p_company) then raise exception 'entreprise introuvable'; end if;
  delete from public.df_credentials where user_id in (select id from public.df_users where company_id = p_company);
  for r in select table_name from information_schema.columns where table_schema = 'public' and column_name = 'company_id' and table_name like 'df\_%' loop
    execute format('delete from public.%I where company_id = %L', r.table_name, p_company);
  end loop;
  delete from public.df_companies where id = p_company;
end $$;
revoke all on function public.df_delete_company(text) from public, anon, authenticated;
grant execute on function public.df_delete_company(text) to service_role;
