// Les pages qu'on peut cacher, rangées comme le menu simplifié (Réglages > Général > Pages du menu). Règles PURES (aucun écran, aucun serveur), contrôlées par check:boutique.
import { ADMIN_GROUPS } from './menuGroups';

export interface Row { hide: string; fr: string; en: string }
/** Les onglets de la page Réglages : le maître peut cacher chacun (SettingsView lit `settings-<onglet>`). */
export const SETTINGS_SUB_ROWS: Row[] = [
  { hide: 'settings-general', fr: 'Onglet Général', en: 'General tab' }, { hide: 'settings-team', fr: 'Onglet Équipe', en: 'Team tab' }, { hide: 'settings-missions', fr: 'Onglet Missions', en: 'Missions tab' },
  { hide: 'settings-company', fr: 'Onglet Conditions', en: 'Conditions tab' }, { hide: 'settings-performance', fr: 'Onglet Performance', en: 'Performance tab' },
];
/** Les pages qu'on peut cacher, rangées par entrée du menu simplifié (une page qui apparaît deux fois, comme « stats », n'a qu'un interrupteur). */
export const MENU_ROWS: { group: string; fr: string; en: string; rows: Row[] }[] = (() => {
  const seen = new Set<string>();
  return ADMIN_GROUPS.map(g => ({
    group: g.id, fr: g.fr, en: g.en,
    rows: [...g.tabs.filter(t => t.hide && !seen.has(t.hide) && (seen.add(t.hide), true)).map(t => ({ hide: t.hide as string, fr: t.hide === 'stats' ? 'Statistiques et Finances' : t.fr, en: t.hide === 'stats' ? 'Statistics and Finances' : t.en })), ...(g.id === 'settings' ? SETTINGS_SUB_ROWS : [])],
  })).filter(g => g.rows.length > 0).concat([{ group: 'features', fr: 'Fonctions', en: 'Features', rows: [{ hide: 'fn-chat-files', fr: 'Messagerie : fichiers et images', en: 'Chat: files and images' }, { hide: 'fn-news-likes', fr: 'Publications : j’adore', en: 'Posts: likes' }, { hide: 'fn-news-comments', fr: 'Publications : commentaires', en: 'Posts: comments' }, { hide: 'fn-news-images', fr: 'Publications : photos et fichiers', en: 'Posts: photos and files' }, { hide: 'fn-news-employee', fr: 'Publications par les employés', en: 'Posts by employees' }, { hide: 'fn-assistant', fr: 'Assistant IA', en: 'AI assistant' }, { hide: 'fn-leave-requests', fr: 'Demandes de congé', en: 'Leave requests' }, { hide: 'fn-chat-new', fr: 'Messagerie : nouvelles conversations', en: 'Chat: new conversations' }, { hide: 'fn-export', fr: 'Exports (Excel, CSV) de la paie et de la comptabilité', en: 'Exports (Excel, CSV) for payroll and accounting' }, { hide: 'fn-offline', fr: 'Mode hors ligne', en: 'Offline mode' }, { hide: 'fn-notifications', fr: 'Sons et notifications (carte dans Réglages)', en: 'Sounds and notifications (Settings card)' }] }, { group: 'other', fr: 'Autres pages', en: 'Other pages', rows: [{ hide: 'dashboard', fr: 'Tableau de bord (Centre de contrôle)', en: 'Dashboard (Control center)' }, { hide: 'direction', fr: 'Direction', en: 'Direction' }, { hide: 'health', fr: 'Santé du site', en: 'Site health' }, { hide: 'errors', fr: 'Journal des erreurs', en: 'Error log' }, { hide: 'security', fr: 'Sécurité (surveillance)', en: 'Security (monitoring)' }] }, { group: 'operator', fr: 'Vue de l\'employé', en: 'Employee view', rows: [{ hide: 'my-performance', fr: 'Ma performance', en: 'My performance' }] }]);
})();
/** Les pages qu'on ne peut pas cacher (jamais) : pour le dire clairement à l'écran. */
export const ALWAYS_SHOWN = { fr: 'Contrôle (page du maître)', en: 'Control (master page)' };

