import { readFileSync } from 'node:fs';
const f = readFileSync('src/views/FeedView.tsx', 'utf8');
let bad = 0;
const ok = (c: boolean, m: string) => { if (!c) { bad++; console.error('ECHEC :', m); } else console.log('ok :', m); };
ok(/touchAction: 'pan-y'/.test(f) && /data-img-carousel/.test(f), 'carrousel : le téléphone ne garde que le défilement vers le bas (le côté est géré par le code)');
ok(/data-no-page-swipe/.test(f.slice(f.indexOf('data-img-carousel') - 40, f.indexOf('data-img-carousel') + 80)), 'carrousel : le glissement « Retour » de la page ne part pas dessus');
ok(/setPointerCapture/.test(f) && /lock: 'x'/.test(f) && /drag\.current = null; return; \}/.test(f), 'carrousel : geste verrouillé de côté, ou laissé à la page si le doigt descend');
ok(!/snap-mandatory/.test(f.slice(f.indexOf('const ImageCarousel'), f.indexOf('const timeAgo'))), "carrousel : plus d'aimant natif");
if (bad) process.exit(1);
