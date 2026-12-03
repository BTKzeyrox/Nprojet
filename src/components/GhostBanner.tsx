// Bandeau du mode fantôme (maître de contrôle) : rappelle dans quelle entreprise il est, et permet de quitter.
import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { db } from '../db/store';

export const GhostBanner: React.FC = () => {
  const [busy, setBusy] = useState(false);
  if (!db.ghost) return null;
  return (
    <div role="status" data-ghost-banner className="sticky top-0 z-50 flex items-center gap-2 px-3 py-1.5 bg-sky-700 text-white text-xs font-semibold shadow">
      <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">Mode fantôme : {db.ghostName || 'entreprise'} — rien n'est envoyé</span>
      <button type="button" disabled={busy} data-ghost-exit onClick={() => { setBusy(true); void db.exitGhost().finally(() => setBusy(false)); }} className="shrink-0 min-h-[32px] px-3 rounded-full bg-white/20 hover:bg-white/30 font-bold cursor-pointer disabled:opacity-60">Quitter</button>
    </div>
  );
};
