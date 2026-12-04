// Mode fantôme / accès réel (maître de contrôle) : une petite icône dans l'en-tête (rien ne recouvre la page) ouvre un menu pour changer de mode ou quitter.
// En accès réel, un fin liseré rouge tout en haut de l'écran rappelle qu'on agit pour de vrai.
import React, { useEffect, useRef, useState } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';
import { db } from '../db/store';

const useGhost = () => {
  const [, tick] = useState(0);
  useEffect(() => db.subscribe(() => tick(n => n + 1)), []);
  return { on: !!db.ghost, real: !!db.ghostReal };
};

/** Liseré rouge de 3 px, accès réel seulement. Ne recouvre rien (ne reçoit aucun toucher). */
export const GhostEdge: React.FC = () => {
  const { on, real } = useGhost();
  if (!on || !real) return null;
  return <div aria-hidden="true" data-ghost-edge className="fixed top-0 left-0 right-0 h-[3px] bg-red-600 z-[60] pointer-events-none" />;
};

/** Icône de l'en-tête : œil bleu (fantôme) ou bouclier rouge (accès réel). */
export const GhostChip: React.FC = () => {
  const { on, real } = useGhost();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [name, setName] = useState('Support');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) { setOpen(false); setAsk(false); } };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); setAsk(false); } };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  if (!on) return null;
  const co = db.ghostName || 'entreprise';
  const label = real ? `Accès réel : ${co} — tu agis pour de vrai sous le nom « ${db.ghostAs} »` : `Mode fantôme : ${co} — rien n'est envoyé`;
  const run = (f: () => Promise<unknown>) => { setBusy(true); void f().finally(() => { setBusy(false); setAsk(false); setOpen(false); }); };
  const btn = 'w-full min-h-[44px] px-3 rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white cursor-pointer disabled:opacity-60';
  return (
    <div ref={box} data-ghost-chip data-ghost-real={real ? '1' : '0'} className="relative shrink-0">
      <button type="button" onClick={() => setOpen(v => !v)} title={label} aria-label={label} aria-expanded={open} data-ghost-icon
        className={`relative w-10 h-10 flex items-center justify-center rounded-full border cursor-pointer text-white ${real ? 'bg-red-700 border-red-400' : 'bg-sky-700 border-sky-400'}`}>
        {real ? <ShieldAlert className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
      </button>
      {open && (
        <div role="dialog" aria-label={label} data-ghost-menu className="fixed inset-x-3 top-[calc(var(--hdr,65px)+8px)] sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 z-[70] rounded-2xl border border-slate-600 bg-[#0f1722] p-3 space-y-2 shadow-2xl">
          <p className={`text-xs font-semibold ${real ? 'text-red-300' : 'text-sky-300'}`}>{label}</p>
          {!real && ask ? (
            <div className="space-y-2" data-ghost-confirm-real>
              <p className="text-xs text-slate-300">Agir pour de vrai ici ? Les employés verront ce que tu publies ou écris, sous ce nom :</p>
              <input value={name} maxLength={40} onChange={e => setName(e.target.value)} aria-label="Nom affiché" data-ghost-name className="w-full min-h-[44px] px-2 rounded-lg text-slate-900 text-sm" />
              <button type="button" disabled={busy} data-ghost-real-go onClick={() => run(() => db.setGhostReal(true, name))} className={btn}>Oui, activer</button>
              <button type="button" onClick={() => setAsk(false)} className={btn}>Annuler</button>
            </div>
          ) : (
            <>
              {real
                ? <button type="button" disabled={busy} data-ghost-back onClick={() => run(() => db.setGhostReal(false))} className={btn}>Revenir en fantôme</button>
                : <button type="button" disabled={busy} data-ghost-ask onClick={() => setAsk(true)} className={btn}>Accès réel</button>}
              <button type="button" disabled={busy} data-ghost-exit onClick={() => run(() => db.exitGhost())} className={btn}>Quitter</button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
