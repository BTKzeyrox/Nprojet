// Contrôle du mode fantôme du maître de contrôle (lecture de toute une entreprise, essais sans rien envoyer, visite notée seulement chez lui).
import { readFileSync } from 'node:fs';
const r = (f: string) => readFileSync(f, 'utf8');
const srv = r('supabase/functions/df-api/index.ts'), store = r('src/db/store.ts'), ctl = r('src/views/super/ControlView.tsx'), app = r('src/App.tsx'), ban = r('src/components/GhostBanner.tsx');
let ok = 0, bad = 0;
const t = (n: string, v: boolean) => { if (v) { ok++; console.log('OK   ', n); } else { bad++; console.log('ECHEC', n); } };
t('serveur : en-tête x-df-ghost lu', /ghost: request\.headers\.get\("x-df-ghost"\)/.test(srv) && /x-df-ghost/.test(srv.match(/Access-Control-Allow-Headers[^\n]*/)?.[0] || ''));
t('serveur : fantôme = maître seulement, entreprise qui existe, jamais sur les routes super-*', /validWant = !!want && want !== co && isSuperUser\(me\)/.test(srv) && /req\.headers\.ghost === "view" && !action\.startsWith\("super-"\)/.test(srv));
t('serveur : toute écriture refusée en mode fantôme (sauf lecture en POST de la liste)', /req\.method !== "GET" && !GHOST_READ_POST\.has\(action\)\) return res\.status\(403\)\.json\(\{ error: "Mode fantôme : lecture seule\." \}\)/.test(srv) && /GHOST_READ_POST = new Set\(\["report-list"\]\)/.test(srv));
t('serveur : visite écrite dans une « entreprise » réservée (aucun admin ne la voit), lue par le maître seul', /company_id: GHOST_LOG_CO/.test(srv) && /GHOST_LOG_CO = "sys"/.test(srv) && /action === "super-ghost-log"/.test(srv) && !/auditLog\(me, "ghost/.test(srv));
t('client : en mode fantôme, aucune écriture ne part (faux serveur local), photos gardées dans la page', /this\.ghost && init\?\.method && init\.method !== 'GET' && !route\.startsWith\('super-'\) && route !== 'report-list'\) return this\.ghostApi/.test(store) && /route === 'upload'|=== 'upload'\) \{ let url/.test(store));
t('client : en-tête x-df-ghost seulement en mode fantôme', /this\.ghost \? \{ 'x-df-ghost': 'view' \}/.test(store));
t('client : le maître reste vu comme admin de l\'entreprise après chaque actualisation', /me0 && this\.ghost \? \{ \.\.\.me0, super: false \}/.test(store));
t('client : déconnexion et session finie quittent le mode fantôme', (store.match(/this\.ghost = ''; this\.ghostName = ''; this\.ghostBack = null;/g) || []).length >= 3);
t('écran : bouton « Accéder » avec confirmation, bandeau avec « Quitter »', /data-ghost-enter/.test(ctl) && /data-ghost-confirm/.test(ctl) && /data-ghost-go/.test(ctl) && /data-ghost-exit/.test(ban) && /<GhostBanner \/>/.test(app));
console.log(`${ok}/${ok + bad} contrôles OK`); process.exit(bad ? 1 : 0);
