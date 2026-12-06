// Entreprises vues par le maître de contrôle. Règles pures (pas d'écran, pas de serveur), contrôlées par scripts/check-super.ts.
import { HIDEABLE_MODULES } from './moduleSwitch';
export interface SuperCompany { id: string; name: string; status: 'active' | 'suspended'; hidden: string; code: string; created_at: string; users: number }

/** Lignes reçues du serveur → liste sûre (un champ faux ne plante jamais l'écran). */
export const cleanSuperCompanies = (raw: unknown): SuperCompany[] => {
  if (!Array.isArray(raw)) return [];
  const out: SuperCompany[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object' || typeof (r as any).id !== 'string') continue;
    const o = r as Record<string, unknown>;
    out.push({
      id: String(o.id), name: typeof o.name === 'string' ? o.name : String(o.id),
      status: o.status === 'suspended' ? 'suspended' : 'active',
      hidden: typeof o.hidden === 'string' ? o.hidden : '',
      code: typeof o.code === 'string' ? o.code : '',
      created_at: typeof o.created_at === 'string' ? o.created_at : '',
      users: Number.isFinite(Number(o.users)) ? Math.max(0, Math.trunc(Number(o.users))) : 0,
    });
  }
  return out;
};
/** Combien de pages sont cachées (pour tous ou pour certains rôles), sans compter les menus désactivés. */
export const hiddenCount = (csv: string): number => {
  const ids = new Set((csv || '').split(',').map(x => x.trim().split('@')[0]).filter(Boolean));
  return [...ids].filter(id => HIDEABLE_MODULES.some(m => m.id === id)).length;
};

/** Un admin d'entreprise vu par le maître de contrôle. */
export interface SuperAdmin { id: string; companyId: string; companyName: string; username: string; name: string; status: 'active' | 'blocked'; online: boolean }
export function cleanSuperAdmins(rows: unknown): SuperAdmin[] {
  if (!Array.isArray(rows)) return [];
  const out: SuperAdmin[] = [];
  for (const r of rows) {
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.companyId !== 'string' || !o.id || !o.companyId) continue;
    out.push({ id: o.id, companyId: o.companyId, companyName: typeof o.companyName === 'string' ? o.companyName : o.companyId, username: typeof o.username === 'string' ? o.username : '', name: typeof o.name === 'string' ? o.name : '', status: o.status === 'blocked' ? 'blocked' : 'active', online: o.online === true });
  }
  return out;
}

/** Compte d'entreprise vu par le maître : jamais de mot de passe ni de hash. */
export type SuperAccountRole = 'admin' | 'accountant' | 'team_lead' | 'employee';
export interface SuperAccount extends SuperAdmin { role: SuperAccountRole }
export function cleanSuperAccounts(rows: unknown): SuperAccount[] {
  if (!Array.isArray(rows)) return [];
  const out: SuperAccount[] = [];
  for (const r of rows) {
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.companyId !== 'string' || !o.id || !o.companyId) continue;
    if (!['admin', 'accountant', 'team_lead', 'employee'].includes(String(o.role))) continue;
    if (typeof o.username !== 'string' || !o.username) continue;
    out.push({ id: o.id, companyId: o.companyId, companyName: typeof o.companyName === 'string' ? o.companyName : o.companyId,
      username: o.username.slice(0, 30), name: typeof o.name === 'string' ? o.name.slice(0, 80) : o.username.slice(0, 80),
      role: o.role as SuperAccountRole, status: o.status === 'blocked' ? 'blocked' : 'active', online: o.online === true });
  }
  return out;
}

/** Secours et maintenance d'une entreprise (réglés par le maître de contrôle seulement). */
export interface CompanyMaintenance { maintenance_on: boolean; maintenance_message: string; err_max_per_session: number; retry_seconds: number; err_report_enabled: boolean; err_hide_details: boolean; err_report_button: boolean }
export function cleanMaintenance(x: unknown): CompanyMaintenance {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const n = (v: unknown, lo: number, hi: number, d: number) => { const k = Math.round(Number(v)); return Number.isFinite(k) ? Math.min(hi, Math.max(lo, k)) : d; };
  return {
    maintenance_on: o.maintenance_on === true,
    maintenance_message: typeof o.maintenance_message === 'string' ? o.maintenance_message.slice(0, 300) : '',
    err_max_per_session: n(o.err_max_per_session, 0, 20, 3),
    retry_seconds: n(o.retry_seconds, 5, 3600, 15),
    err_report_enabled: o.err_report_enabled !== false,
    err_hide_details: o.err_hide_details !== false,
    err_report_button: o.err_report_button !== false,
  };
}
