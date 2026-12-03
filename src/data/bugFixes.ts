// Liste des bugs corrigés. À CHAQUE correction d'un bug du Journal des erreurs, ajouter une ligne ici (la plus récente en haut).
// - match : morceau de texte (expression régulière, sans casse) à retrouver dans le message ou le détail technique de l'erreur ;
// - fixedAt : heure (UTC) où la correction est en ligne ; une erreur vue AVANT passe toute seule en « Corrigée » ;
//   la même erreur vue APRÈS reste « Ouverte » avec la mention « Revenue après correction » ;
// - version : numéro court du commit du correctif ; note : une phrase simple.
export interface BugFix { match: string; fixedAt: string; version: string; note: string }

export const BUG_FIXES: BugFix[] = [
  { match: "Échec de chargement d'une page après mise à jour", fixedAt: '2026-12-03T04:00:00Z', version: '2dda060', note: 'Rechargement automatique remis à zéro après 30 s : chaque mise à jour peut recharger une fois.' },
  { match: "null is not an object \\(evaluating '\\w+\\.current\\.x'\\)", fixedAt: '2026-11-21T08:20:00Z', version: '9b3b4f5', note: 'Visionneuse d\'images : position de départ du geste lue après la fin du geste (plantage sur iPhone).' },
  { match: "_result\\.default|reading 'default'", fixedAt: '2026-12-03T03:40:00Z', version: '1664c41', note: 'Page chargée à la demande reçue vide (iPhone) : nouvelle tentative, puis rechargement unique.' },
];
