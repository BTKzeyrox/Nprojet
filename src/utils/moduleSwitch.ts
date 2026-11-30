// Interrupteur de modules : le responsable peut CACHER des pages du menu (rien n'est supprimé, les données restent).
// Règles pures : pas d'écran, pas de serveur. Contrôlé par `npm run check:modules`.
// Jamais cachables : Actualités (feed), Réglages (settings), Santé du site, Journal des erreurs, Équipe / Mon profil (comptes).
export interface HideableModule { id: string; fr: string; en: string; group: 'work' | 'money' | 'team' | 'talk' }

export const HIDEABLE_MODULES: HideableModule[] = [
  { id: 'dashboard', fr: 'Tableau de bord', en: 'Dashboard', group: 'work' },
  { id: 'validations', fr: 'Validations', en: 'Validations', group: 'work' },
  { id: 'history', fr: 'Historique', en: 'History', group: 'work' },
  { id: 'active-post', fr: 'Missions (Ma mission)', en: 'Missions (My mission)', group: 'work' },
  { id: 'grid', fr: 'Contrats', en: 'Contracts', group: 'work' },
  { id: 'clients', fr: 'Clients', en: 'Clients', group: 'money' },
  { id: 'invoices', fr: 'Facturation', en: 'Invoicing', group: 'money' },
  { id: 'purchasing', fr: 'Achats', en: 'Purchasing', group: 'money' },
  { id: 'pos', fr: 'Caisse', en: 'Cash register', group: 'money' },
  { id: 'storage', fr: 'Stockage', en: 'Storage', group: 'money' },
  { id: 'advances', fr: 'Paie', en: 'Payroll', group: 'money' },
  { id: 'stats', fr: 'Statistiques', en: 'Statistics', group: 'money' },
  { id: 'direction', fr: 'Direction', en: 'Direction', group: 'money' },
  { id: 'charts', fr: 'Graphiques', en: 'Charts', group: 'money' },
  { id: 'performance', fr: 'Performance', en: 'Performance', group: 'team' },
  { id: 'my-performance', fr: 'Ma performance', en: 'My performance', group: 'team' },
  { id: 'hr', fr: 'Ressources humaines', en: 'Human resources', group: 'team' },
  { id: 'sheets', fr: 'Tableaux', en: 'Tables', group: 'team' },
  { id: 'chat', fr: 'Messagerie', en: 'Messaging', group: 'talk' },
  { id: 'calendar', fr: 'Calendrier', en: 'Calendar', group: 'talk' },
];

const IDS = new Set(HIDEABLE_MODULES.map(m => m.id));

/** Rôles pour lesquels une page peut être cachée « seulement pour eux » (l'administrateur voit toujours tout, sauf page cachée pour tous). */
export const SCOPE_ROLES = ['team_lead', 'employee', 'accountant'] as const;
export type ScopeRole = typeof SCOPE_ROLES[number];

/** Règles complètes : `all` = cachées pour tous ; `roles[id]` = cachées seulement pour ces rôles. Format texte : « clients,pos@employee+accountant ». */
export interface HideRules { all: string[]; roles: Record<string, ScopeRole[]> }
export const parseRules = (csv: unknown): HideRules => {
  const out: HideRules = { all: [], roles: {} };
  if (typeof csv !== 'string') return out;
  for (const raw of csv.split(',')) {
    const [idRaw, rolesRaw] = raw.trim().split('@');
    const id = (idRaw || '').trim();
    if (!IDS.has(id)) continue;
    if (rolesRaw === undefined) { if (!out.all.includes(id)) out.all.push(id); continue; }
    const rs = rolesRaw.split('+').map(r => r.trim()).filter((r): r is ScopeRole => (SCOPE_ROLES as readonly string[]).includes(r));
    if (rs.length) out.roles[id] = [...new Set([...(out.roles[id] || []), ...rs])];
  }
  out.roles = Object.fromEntries(Object.entries(out.roles).filter(([id]) => !out.all.includes(id))); // « pour tous » l'emporte
  return out;
};
export const rulesToCsv = (r: HideRules): string => {
  const all = r.all.filter(id => IDS.has(id));
  const roles = Object.entries(r.roles).filter(([id, rs]) => IDS.has(id) && !all.includes(id) && rs.length).map(([id, rs]) => `${id}@${SCOPE_ROLES.filter(x => rs.includes(x)).join('+')}`);
  return [...new Set(all), ...roles].join(',');
};

/** « a,b,c » → pages cachées. Sans rôle : seulement celles cachées pour tous. Avec un rôle : + celles cachées pour ce rôle. */
export const parseHidden = (csv: unknown, role?: unknown): string[] => {
  const r = parseRules(csv);
  const extra = typeof role === 'string' ? Object.entries(r.roles).filter(([, rs]) => (rs as string[]).includes(role)).map(([id]) => id) : [];
  return [...r.all, ...extra];
};
export const hiddenToCsv = (ids: string[]): string => parseRules(ids.join(',')).all.join(',');
/** Cette page est-elle cachée par le responsable ? (feed, settings… : toujours visibles) */
export const isViewHidden = (csv: unknown, view: string, role?: unknown): boolean => parseHidden(csv, role).includes(view);

// Préréglage « Boutique » (M22.9) : un petit commerce garde Stock, Clients, Argent, Messages ; le reste est caché (rien n'est supprimé).
// Toujours visibles quand même : Actualités, Équipe (Opérateurs), Argent > Trésorerie / Comptabilité, Contrôle (réglages, santé).
export const BOUTIQUE_KEEP = ['clients', 'invoices', 'pos', 'storage', 'purchasing', 'stats', 'chat', 'calendar'] as const;
export const boutiqueHidden = (): string => hiddenToCsv(HIDEABLE_MODULES.map(m => m.id).filter(id => !(BOUTIQUE_KEEP as readonly string[]).includes(id)));
/** La liste cachée actuelle est-elle exactement « Boutique » ? (même ordre ou non) */
export const isBoutique = (csv: unknown): boolean => { const a = parseHidden(csv).slice().sort().join(), b = boutiqueHidden().split(',').sort().join(); return a === b; };
