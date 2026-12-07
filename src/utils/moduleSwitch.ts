// Interrupteur de modules : le maître peut cacher une page ou désactiver un menu complet (rien n'est supprimé, les données restent).
// Règles pures : pas d'écran, pas de serveur. Contrôlé par `npm run check:modules`.
// Le maître (page Contrôle) peut tout cacher, y compris Actualités, Employés, Trésorerie, Comptabilité et Réglages (rien n'est supprimé, il peut les rendre). Santé du site, Journal des erreurs et Sécurité ont leur propre interrupteur (groupe « Autres pages »). Seul le profil reste toujours visible.
export interface HideableModule { id: string; fr: string; en: string; group: 'work' | 'money' | 'team' | 'talk' }

export const HIDEABLE_MODULES: HideableModule[] = [
  { id: 'feed', fr: 'Actualités', en: 'News', group: 'talk' },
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
  { id: 'employees', fr: 'Employés', en: 'Employees', group: 'team' },
  { id: 'treasury', fr: 'Trésorerie', en: 'Treasury', group: 'money' },
  { id: 'accounting', fr: 'Comptabilité', en: 'Accounting', group: 'money' },
  { id: 'worksheet', fr: 'Feuille du jour', en: 'Daily sheet', group: 'work' },
  { id: 'settings', fr: 'Réglages', en: 'Settings', group: 'talk' },
  { id: 'settings-general', fr: 'Réglages › Général', en: 'Settings › General', group: 'talk' },
  { id: 'settings-team', fr: 'Réglages › Équipe', en: 'Settings › Team', group: 'talk' },
  { id: 'settings-missions', fr: 'Réglages › Missions', en: 'Settings › Missions', group: 'talk' },
  { id: 'settings-company', fr: 'Réglages › Conditions', en: 'Settings › Conditions', group: 'talk' },
  { id: 'settings-performance', fr: 'Réglages › Performance', en: 'Settings › Performance', group: 'talk' },
  { id: 'fn-chat-files', fr: 'Messagerie : fichiers et images', en: 'Chat: files and images', group: 'talk' },
  { id: 'fn-news-likes', fr: 'Publications : j’adore', en: 'Posts: likes', group: 'talk' },
  { id: 'fn-news-comments', fr: 'Publications : commentaires', en: 'Posts: comments', group: 'talk' },
  { id: 'fn-news-images', fr: 'Publications : photos et fichiers', en: 'Posts: photos and files', group: 'talk' },
  { id: 'fn-news-employee', fr: 'Publications par les employés', en: 'Posts by employees', group: 'talk' },
  { id: 'fn-assistant', fr: 'Assistant IA', en: 'AI assistant', group: 'talk' },
  { id: 'fn-leave-requests', fr: 'Demandes de congé', en: 'Leave requests', group: 'talk' },
  { id: 'fn-chat-new', fr: 'Messagerie : nouvelles conversations', en: 'Chat: new conversations', group: 'talk' },
  { id: 'fn-export', fr: 'Exports (Excel, CSV) de la paie et de la comptabilité', en: 'Exports (Excel, CSV) for payroll and accounting', group: 'talk' },
  { id: 'fn-offline', fr: 'Mode hors ligne', en: 'Offline mode', group: 'talk' },
  { id: 'fn-notifications', fr: 'Sons et notifications (carte dans Réglages)', en: 'Sounds and notifications (Settings card)', group: 'talk' },
  { id: 'health', fr: 'Santé du site', en: 'Site health', group: 'work' },
  { id: 'errors', fr: 'Journal des erreurs', en: 'Error log', group: 'work' },
  { id: 'security', fr: 'Sécurité (surveillance)', en: 'Security (monitoring)', group: 'work' },
];

/** Menus contenant au moins une page réglable. Réglage distinct des interrupteurs de pages. */
export const HIDEABLE_MENU_GROUPS = ['feed', 'settings', 'missions', 'team', 'clients', 'money', 'stock', 'charts', 'messages', 'calendar'] as const;
export type HideableMenuGroup = typeof HIDEABLE_MENU_GROUPS[number];
export const menuRuleId = (group: string): string => `menu-${group}`;
const MENU_IDS = new Set(HIDEABLE_MENU_GROUPS.map(menuRuleId));
const IDS = new Set([...HIDEABLE_MODULES.map(m => m.id), ...MENU_IDS]);

const VIEW_MENU_GROUPS: Record<string, string[]> = {
  validations: ['missions'], grid: ['missions'], history: ['missions'], worksheet: ['missions'],
  employees: ['team'], operator: ['team'], 'active-post': ['team'], sessions: ['team'], performance: ['team'], hr: ['team'], advances: ['team'], sheets: ['team'], 'my-performance': ['team'],
  clients: ['clients'], invoices: ['clients'], stats: ['missions', 'money'], treasury: ['money'], accounting: ['money'],
  feed: ['feed'], settings: ['settings'], pos: ['stock'], storage: ['stock'], purchasing: ['stock'], charts: ['charts'], chat: ['messages'], calendar: ['calendar'],
};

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

/** « a,b,c » → pages et menus cachés. Sans rôle : seulement ceux cachés pour tous. Avec un rôle : + ceux cachés pour ce rôle. */
export const parseHidden = (csv: unknown, role?: unknown): string[] => {
  const r = parseRules(csv);
  const extra = typeof role === 'string' ? Object.entries(r.roles).filter(([, rs]) => (rs as string[]).includes(role)).map(([id]) => id) : [];
  return [...r.all, ...extra];
};
export const hiddenToCsv = (ids: string[]): string => parseRules(ids.join(',')).all.join(',');
/** Cette page est-elle cachée par le responsable ? Un menu désactivé masque aussi ses pages directes. */
export const isViewHidden = (csv: unknown, view: string, role?: unknown, menuGroup?: string): boolean => {
  const hidden = parseHidden(csv, role);
  if (hidden.includes(view)) return true;
  const groups = menuGroup ? [menuGroup] : (VIEW_MENU_GROUPS[view] || []);
  return groups.length > 0 && groups.every(group => hidden.includes(menuRuleId(group)));
};

// Préréglage « Boutique » (M22.9) : un petit commerce garde Stock, Clients, Argent, Messages ; le reste est caché (rien n'est supprimé).
// Toujours visibles quand même : Actualités, Équipe (Employés), Argent > Trésorerie / Comptabilité, Contrôle (réglages, santé).
export const BOUTIQUE_KEEP = ['fn-chat-new', 'fn-export', 'fn-offline', 'fn-notifications', 'fn-chat-files', 'fn-news-likes', 'fn-news-comments', 'fn-news-images', 'fn-news-employee', 'fn-assistant', 'fn-leave-requests', 'settings-general', 'settings-team', 'settings-missions', 'settings-company', 'settings-performance', 'health', 'errors', 'security', 'feed', 'employees', 'treasury', 'accounting', 'worksheet', 'settings', 'clients', 'invoices', 'pos', 'storage', 'purchasing', 'stats', 'chat', 'calendar'] as const;
export const boutiqueHidden = (): string => hiddenToCsv(HIDEABLE_MODULES.map(m => m.id).filter(id => !(BOUTIQUE_KEEP as readonly string[]).includes(id)));
/** La liste cachée actuelle est-elle exactement « Boutique » ? (même ordre ou non) */
export const isBoutique = (csv: unknown): boolean => { const a = parseHidden(csv).slice().sort().join(), b = boutiqueHidden().split(',').sort().join(); return a === b; };
