// Calendrier sur mobile / tablette : Vacation, Statut du mois, Congés et Mission sont des champs fermés (feuille au toucher) (BTK, 2026-12-05).
import { readFileSync } from 'node:fs';
let n = 0, fails = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fails++; console.log('ECHEC ' + m); } };
const cal = readFileSync('src/views/CalendarView.tsx', 'utf8'), fp = readFileSync('src/components/FilterPicker.tsx', 'utf8');
for (const t of ['Vacation', 'Statut du mois', 'Congés', 'Mission']) ok(new RegExp(`<FilterPicker[^>]*title="${t}"`).test(cal), `calendrier : « ${t} » est un champ fermé`);
ok((cal.match(/<FilterPicker className="lg:hidden"/g) || []).length === 3 && (cal.match(/hidden lg:flex flex-wrap gap-1\.5/g) || []).length === 3, 'calendrier : boutons visibles seulement sur grand écran, champs fermés dessous');
ok(!/<select aria-label="Filtrer par client"/.test(cal), 'calendrier : plus de liste simple du navigateur pour la mission');
ok(/min-h-\[48px\]/.test(fp) && /min-h-\[44px\]/.test(fp) && /aria-selected/.test(fp) && /Escape/.test(fp) && /createPortal/.test(fp), 'champ : lignes de 48 px, bouton de 44 px, choix coché, Échap ferme');
ok(/setOpen\(false\)\; \}\}/.test(fp) || /onChange\(o\.value\); setOpen\(false\)/.test(fp), 'champ : le choix s\'applique et la feuille se ferme');
console.log(`\n${n - fails}/${n} contrôles réussis`);
if (fails) process.exit(1);
