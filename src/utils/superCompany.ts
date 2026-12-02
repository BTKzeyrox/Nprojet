// Entreprises vues par le maître de contrôle. Règles pures (pas d'écran, pas de serveur), contrôlées par scripts/check-super.ts.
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
/** Combien de pages sont cachées (pour tous ou pour certains rôles) : « 3 cachées ». */
export const hiddenCount = (csv: string): number => (csv || '').split(',').map(x => x.trim()).filter(Boolean).length;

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
