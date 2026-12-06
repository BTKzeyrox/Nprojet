// En-tête ordinateur / tablette : la recherche est une icône à côté de Dashboard ; au clic le champ s'élargit vers la gauche (BTK, 2026-12-06).
import { readFileSync } from 'node:fs';
let n = 0, fails = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fails++; console.log('ECHEC ' + m); } };
const top = readFileSync('src/components/TopBar.tsx', 'utf8'), css = readFileSync('src/index.css', 'utf8');
const i = (k: string) => top.indexOf(k);
ok(i('data-header-searchwrap') > i('data-header-shortcuts') && i('data-header-searchwrap') < i("'Centre de contrôle'"), 'recherche : icône dans le groupe d\'icônes, juste avant Dashboard');
ok(/\{dSearch && \(/.test(top) && /data-header-searchbox/.test(top), 'recherche : le champ n\'existe que si on a cliqué l\'icône');
ok(/dGeo\.left \? \{ right: 0 \} : \{ left: 0 \}/.test(top) && /roomLeft >= 220/.test(top), 'recherche : le champ s\'élargit vers la gauche (vers la droite seulement s\'il n\'y a pas de place)');
ok(/setDSearch\(false\)/.test(top) && /Escape/.test(top), 'recherche : Échap et clic à l\'extérieur la referment');
ok(/desktop\(\)\) \{ setDSearch\(true\)/.test(top), 'recherche : Ctrl+K et « / » ouvrent le champ');
ok(/df-search-grow/.test(css) && /prefers-reduced-motion/.test(css.slice(css.indexOf('df-search-grow'))), 'recherche : animation de 0,2 s, coupée si l\'utilisateur réduit les animations');
ok(!/\[data-header-searchbox\] \{\s*flex: 0 1 370px/.test(css), 'recherche : plus de grande barre fixe au milieu');
ok(/data-header-search\b[^-]/.test(top) && /md:hidden relative shrink-0 w-10 h-10/.test(top), 'téléphone : inchangé (icône qui étire la recherche)');
console.log(`\n${n - fails}/${n} contrôles réussis`);
if (fails) process.exit(1);
