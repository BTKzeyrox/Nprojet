// Bandeau du mode fantôme / accès réel (maître de contrôle) : dit dans quelle entreprise il est, permet de changer de mode et de quitter.
import React, { useState } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';
import { db } from '../db/store';

export const GhostBanner: React.FC = () => {
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [name, setName] = useState('Support');
  if (!db.ghost) return null;
  const real = db.ghostReal;
  const run = (f: () => Promise<unknown>) => { setBusy(true); void f().finally(() => { setBusy(false); setAsk(false); }); };
  const btn = 'shrink-0 min-h-[32px] px-3 rounded-full bg-white/20 hover:bg-white/30 font-bold cursor-pointer disabled:opacity-60';
  return (
    <div role="status" data-ghost-banner data-ghost-real={real ? '1' : '0'} className={`sticky top-0 z-50 px-3 py-1.5 text-white text-xs font-semibold shadow ${real ? 'bg-red-700' : 'bg-sky-700'}`}>
      <div className="flex flex-wrap items-center gap-2">
        {real ? <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />}
        <span className="min-w-0 flex-1 truncate">{real ? `Accès réel : ${db.ghostName || 'entreprise'} — tu agis pour de vrai sous le nom « ${db.ghostAs} »` : `Mode fantôme : ${db.ghostName || 'entreprise'} — rien n'est envoyé`}</span>
        {real
          ? <button type="button" disabled={busy} data-ghost-back onClick={() => run(() => db.setGhostReal(false))} className={btn}>Revenir en fantôme</button>
          : !ask && <button type="button" disabled={busy} data-ghost-ask onClick={() => setAsk(true)} className={btn}>Accès réel</button>}
        <button type="button" disabled={busy} data-ghost-exit onClick={() => run(() => db.exitGhost())} className={btn}>Quitter</button>
      </div>
      {!real && ask && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2" data-ghost-confirm-real>
          <span className="w-full sm:w-auto">Agir pour de vrai ici ? Les employés verront ce que tu publies ou écris, sous ce nom :</span>
          <input value={name} maxLength={40} onChange={e => setName(e.target.value)} aria-label="Nom affiché" data-ghost-name className="min-h-[32px] px-2 rounded-lg text-slate-900 text-xs w-40" />
          <button type="button" disabled={busy} data-ghost-real-go onClick={() => run(() => db.setGhostReal(true, name))} className={btn}>Oui, activer</button>
          <button type="button" onClick={() => setAsk(false)} className={btn}>Annuler</button>
        </div>
      )}
    </div>
  );
};
