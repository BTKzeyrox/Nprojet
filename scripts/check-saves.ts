// Favoris (Enregistrer) + compteurs dans les boutons des publications. Lancer : npm run check:saves
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log('ECHEC', m); } else console.log('OK   ', m); };
const feed = readFileSync('src/views/FeedView.tsx', 'utf8');
const api = readFileSync('supabase/functions/df-api/index.ts', 'utf8');
const sql = readFileSync('supabase/migrations/20261129_create_df_post_saves.sql', 'utf8');
ok(!/J’adore`\s*:\s*''/.test(feed) && !/commentaire\$\{post\.comments\.length > 1/.test(feed), 'publication : plus de ligne de compteurs séparée au-dessus des boutons');
ok(/data-count="loves"/.test(feed) && /data-count="comments"/.test(feed) && /data-count="shares"/.test(feed), 'compteurs J\'adore / Commenter / Partager dans les boutons');
ok(/data-save-toggle/.test(feed) && /data-feed-filter/.test(feed) && /Enregistrées \(/.test(feed), 'bouton Enregistrer + filtre Enregistrées');
ok(/action === "save-list" && req\.method === "GET"/.test(api) && /action === "save-toggle" && req\.method === "POST"/.test(api), 'serveur : routes save-list et save-toggle');
ok(/canSeeNews\(row\.data, me\)/.test(api.slice(api.indexOf('async function saveToggle'))), 'serveur : on ne peut enregistrer qu\'une publication qu\'on a le droit de voir');
ok(/enable row level security/.test(sql) && /revoke all on public\.df_post_saves from anon, authenticated/.test(sql), 'table df_post_saves privée (serveur seulement)');
console.log(fails ? `\n${fails} échec(s)` : '\nTout est bon.'); process.exit(fails ? 1 : 0);
