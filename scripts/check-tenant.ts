// Séparation par entreprise : garde-fous lus dans le code du serveur et la migration (sans réseau). Lancer : npm run check:tenant
import fs from 'node:fs';
const r = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let ok = 0, bad = 0;
const t = (n: string, c: boolean) => { if (c) ok++; else { bad++; console.log('ECHEC ' + n); } };
const srv = r('supabase/functions/df-api/index.ts');
const mig = r('supabase/migrations/20261130_company_scoped_keys_and_functions.sql');
const set = srv.match(/const COMPANY_RPCS = new Set\(\[([^\]]*)\]/)?.[1].match(/"[a-z_]+"/g)?.map(x => x.replace(/"/g, '')) || [];
t('filtre : lecture, modification et suppression filtrées par entreprise', /prop === "select"\) return \(\.\.\.a: any\[\]\) => t\.select\(\.\.\.a\)\.eq\("company_id", co\)/.test(srv) && /prop === "update"[^\n]*\.eq\("company_id", co\)/.test(srv) && /prop === "delete"[^\n]*\.eq\("company_id", co\)/.test(srv));
t('filtre : insertion et upsert posent l\'entreprise (celle du client est écrasée)', /prop === "insert"[^\n]*stampRows/.test(srv) && /prop === "upsert"[^\n]*stampRows/.test(srv) && /\{ \.\.\.x, company_id: co \}/.test(srv));
t('filtre : fixé juste après l\'authentification, par requête (ALS.run, jamais enterWith)', /if \(!me\) return res\.status\(401\)[^\n]*\n\s*return await ALS\.run\(\{ company: String\(me\.company_id/.test(srv) && !/ALS\.enterWith\(\{/.test(srv));
t('filtre : l\'entreprise vient de la colonne de la base', /select\('data, company_id'\)[\s\S]{0,200}company_id: data\.company_id/.test(srv));
t('filtre : tables communes = celles exclues de la migration', ['df_companies', 'df_backups', 'df_restore', 'df_login_attempts', 'df_credentials'].every(x => srv.includes(`"${x}"`) && mig.includes(`'${x}'`)));
// chaque fonction SQL du serveur qui touche des données d'entreprise doit recevoir p_company
const used = [...new Set([...srv.matchAll(/sb\.rpc\(['"](df_[a-z_]+)['"]/g)].map(m => m[1]))];
const needs = ['df_cancel_invoice', 'df_invoice_ref_check', 'df_issue_invoice', 'df_pay_invoice', 'df_post_entries', 'df_reverse_entry', 'df_void_invoice_payment', 'df_rename_employee'];
t('fonctions : toutes celles qui touchent des données reçoivent p_company', needs.every(f => set.includes(f) && used.includes(f)));
t('fonctions : chacune a p_company dans la migration', set.every(f => new RegExp(`function public\\.${f}\\([^)]*p_company text default 'c1'`).test(mig)));
t('clés : (company_id, id) dans la migration', /add primary key \(company_id, id\)/.test(mig));
t('upsert : plus de onConflict sur id seul', !/onConflict:\s*['"]id['"]/.test(srv));
t('sauvegarde et restauration : réservées au maître dès 2 entreprises', /BACKUP_ROUTES/.test(srv) && /backupAllowed\(action, me\)/.test(srv) && /count \?\? 1\) > 1\) return null/.test(r('supabase/functions/df-restore/index.ts')));
t('maître : jamais visible ni modifiable par les autres', /recs\.filter\(\(u: any\) => u && u\.id !== SUPER_ID\)/.test(srv));
t('connexion : la suite se fait dans l\'entreprise du compte (sinon sa ligne est recréée dans c1)', /const ownerCo = String\(ownerRow\.data\?\.\[0\]\?\.company_id \|\| 'c1'\);\s*return await ALS\.run\(\{ company: ownerCo \}/.test(srv));
console.log(`${ok}/${ok + bad} contrôles OK`);
process.exit(bad ? 1 : 0);
