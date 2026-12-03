// Liste des bugs corrigés. À CHAQUE correction d'un bug du Journal des erreurs, ajouter une ligne ici (la plus récente en haut).
// - match : morceau de texte (expression régulière, sans casse) à retrouver dans le message ou le détail technique de l'erreur ;
// - fixedAt : heure (UTC) où la correction est en ligne ; une erreur vue AVANT passe toute seule en « Corrigée » ;
//   la même erreur vue APRÈS reste « Ouverte » avec la mention « Revenue après correction » ;
// - version : numéro court du commit du correctif ; note : une phrase simple.
export interface BugFix { match: string; fixedAt: string; version: string; note: string }

export const BUG_FIXES: BugFix[] = [
  { match: "_result\\.default|reading 'default'", fixedAt: '2026-12-03T03:40:00Z', version: '1664c41', note: 'Page chargée à la demande reçue vide (iPhone) : nouvelle tentative, puis rechargement unique.' },
];
