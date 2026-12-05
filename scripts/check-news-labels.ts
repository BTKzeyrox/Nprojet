// Actualités : les boutons J'adore / Commenter / Partager ont leur texte visible, pas seulement une icône (BTK, 2026-12-05).
import { readFileSync } from 'node:fs';
let n = 0, fails = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fails++; console.log('ECHEC ' + m); } };
const f = readFileSync('src/views/FeedView.tsx', 'utf8'), d = readFileSync('src/demo/demoData.ts', 'utf8');
for (const t of ['J’adore', 'Commenter', 'Partager']) ok(new RegExp(`<span data-btn-label>${t}</span>`).test(f), `publication : le texte « ${t} » est visible`);
ok(/min-h-\[44px\]/.test(f) && /max-\[379px\]:hidden/.test(f), 'publication : zone de toucher de 44 px, icônes cachées sous 380 px pour laisser la place au texte');
ok((d.match(/id: 'demo_n\d+'/g) || []).length >= 10 && (d.match(/id: 'demo_nc\d+'/g) || []).length >= 20, 'démo : au moins 10 publications et 20 commentaires');
ok(/id: 'demo_n1'.*Bienvenue dans Gestion Pro/.test(d) && /Nouvelle règle de justificatif/.test(d) && /Objectif du mois atteint/.test(d), 'démo : les 4 publications d\'origine sont gardées');
ok(/news\.sort\(/.test(d), 'démo : les plus récentes d\'abord');
ok(/data-count="loves"[^\n]*<\/span>\}<span data-btn-label>J’adore/.test(f) && /data-count="comments"[^\n]*<\/span>\}<span data-btn-label>Commenter/.test(f) && /data-count="shares"[^\n]*<\/span>\}<span data-btn-label>Partager/.test(f), 'publication : le chiffre est avant le texte');
console.log(`\n${n - fails}/${n} contrôles réussis`);
if (fails) process.exit(1);
