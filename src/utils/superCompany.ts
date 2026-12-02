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
