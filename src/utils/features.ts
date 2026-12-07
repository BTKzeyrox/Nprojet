// Fonctions que le maître (page Contrôle) peut couper pour une entreprise. Réglage rangé avec les pages cachées (modules.hidden) : mêmes droits par rôle.
// Pour modifier : la liste FEATURES (moduleSwitch.ts) donne les clés ; ici on lit seulement « cette fonction est-elle permise pour moi ? ».
import { db } from '../db/store';
import { readCompany } from './companyRules';
import { isViewHidden } from './moduleSwitch';

/** `featureOn('fn-news-likes')` : vrai si la fonction n'est pas coupée pour l'utilisateur connecté (tout est permis par défaut). */
export const featureOn = (key: string, role?: unknown): boolean => {
  try { return !isViewHidden(readCompany(db.getSettings().company).modules.hidden, key, role ?? db.getCurrentUser()?.role); } catch { return true; }
};
