// Favoris des Actualités : la liste de la personne, chargée une fois, mise à jour tout de suite à l'écran puis confirmée par le serveur.
// Utilisé par : views/FeedView.tsx. Pour modifier : la règle de tri / de limite est côté serveur (df-api, routes save-list / save-toggle).
import { useEffect, useState } from 'react';
import { db } from '../db/store';

let owner = '';
let ids: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());

export const useSavedPosts = (userId: string) => {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick(n => n + 1);
    listeners.add(f);
    if (owner !== userId) { owner = userId; ids = []; loaded = false; }
    if (!loaded) void db.savesFetch().then(r => { if (owner === userId && r) { ids = r; loaded = true; emit(); } });
    return () => { listeners.delete(f); };
  }, [userId]);
  const toggle = async (id: string): Promise<string> => {
    const before = ids;
    ids = ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id];
    emit();
    const r = await db.savesToggle(id);
    if (r.ok && r.ids) ids = r.ids; else ids = before;
    emit();
    return r.ok ? '' : r.error || 'Impossible d’enregistrer.';
  };
  return { saved: ids, isSaved: (id: string) => ids.includes(id), toggle };
};
