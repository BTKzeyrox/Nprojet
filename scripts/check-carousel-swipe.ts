import { readFileSync } from 'node:fs';
const f = readFileSync('src/views/FeedView.tsx', 'utf8');
let bad = 0;
const ok = (c: boolean, m: string) => { if (!c) { bad++; console.error('ECHEC :', m); } else console.log('ok :', m); };
ok(/overscroll-x-contain/.test(f) && /overflow-y-hidden/.test(f), 'carrousel : le glissement de côté ne gêne pas le défilement de la page');
ok(/requestAnimationFrame/.test(f) && /cancelAnimationFrame/.test(f), 'carrousel : calcul de la page limité à une fois par image');
ok(/setCur\(c => \(c === n \? c : n\)\)/.test(f), 'carrousel : pas de redessin si la page ne change pas');
if (bad) process.exit(1);
