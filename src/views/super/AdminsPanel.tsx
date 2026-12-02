// Contrôle > Admins : le maître de contrôle voit les admins de TOUTES les entreprises, change un mot de passe, bloque / débloque, voit ce qu'un admin a fait.
// Le serveur vérifie à chaque appel que le compte visé est bien un admin de l'entreprise donnée (jamais le maître lui-même).
import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Ban, CheckCircle2, ScrollText, Copy, ChevronDown } from 'lucide-react';
import { db } from '../../db/store';
import { auditLabel, type AuditEntry } from '../../utils/auditRules';
import type { SuperAdmin } from '../../utils/superCompany';

const box = 'rounded-2xl border border-slate-700 bg-[#0f1722]';
const btn = 'min-h-[40px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50';

export const AdminsPanel: React.FC<{ lang: 'fr' | 'en' }> = ({ lang }) => {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [rows, setRows] = useState<SuperAdmin[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [made, setMade] = useState<{ id: string; username: string; password: string } | null>(null);
  const [act, setAct] = useState<{ id: string; rows: AuditEntry[] | null } | null>(null);
  const load = useCallback(async () => {
    const r = await db.superAdmins();
    if (r.ok) { setRows(r.rows); setErr(''); } else { setRows([]); setErr(r.error || t('Erreur.', 'Error.')); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void load(); }, [load]);

  const reset = async (a: SuperAdmin) => {
    if (!window.confirm(t(`Donner un nouveau mot de passe à ${a.username} ? L'ancien ne marchera plus et sa session sera coupée.`, `Give ${a.username} a new password? The old one stops working and the session is closed.`))) return;
    setBusy(a.id); const r = await db.superAdminReset({ companyId: a.companyId, userId: a.id }); setBusy('');
    if (!r.ok || !r.password) { setErr(r.error || t('Changement impossible.', 'Could not change.')); return; }
    setErr(''); setMade({ id: a.id, username: r.username || a.username, password: r.password });
  };
  const block = async (a: SuperAdmin) => {
    const to = a.status !== 'blocked';
    if (to && !window.confirm(t(`Bloquer ${a.username} ? Il ne pourra plus se connecter (les autres comptes de l'entreprise ne changent pas).`, `Block ${a.username}? They can no longer log in (other company accounts are unchanged).`))) return;
    setBusy(a.id); const r = await db.superAdminBlock({ companyId: a.companyId, userId: a.id, blocked: to }); setBusy('');
    if (!r.ok) { setErr(r.error || t('Changement impossible.', 'Could not change.')); return; }
    setErr(''); await load();
  };
  const activity = async (a: SuperAdmin) => {
    if (act?.id === a.id) { setAct(null); return; }
    setAct({ id: a.id, rows: null });
    const r = await db.superAdminActivity({ companyId: a.companyId, userId: a.id });
    setAct({ id: a.id, rows: r.ok ? r.rows : [] });
    if (!r.ok) setErr(r.error || t('Erreur.', 'Error.'));
  };

  if (rows === null) return <p className="text-sm text-slate-400">…</p>;
  const groups = Array.from(new Set(rows.map(r => r.companyId))).map(id => ({ id, name: rows.find(r => r.companyId === id)!.companyName, list: rows.filter(r => r.companyId === id) }));
  return (
    <div className="space-y-4" data-super-admins>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      {groups.length === 0 && <p className="text-sm text-slate-400">{t('Aucun admin pour le moment.', 'No admins yet.')}</p>}
      {groups.map(g => (
        <section key={g.id} className={`${box} p-3 space-y-2`}>
          <h3 className="font-bold text-white text-sm">{g.name}</h3>
          {g.list.map(a => (
            <div key={a.id} className="rounded-xl border border-slate-700 bg-white/5 p-3 space-y-2" data-super-admin-row={a.id}>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-white">{a.name}</span>
                <span className="text-xs text-slate-400">@{a.username}</span>
                {a.status === 'blocked'
                  ? <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40">{t('Bloqué', 'Blocked')}</span>
                  : a.online && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">{t('En ligne', 'Online')}</span>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy === a.id} onClick={() => void reset(a)} data-super-admin-reset={a.id} className={`${btn} border-slate-600 text-slate-200`}><KeyRound className="w-4 h-4 text-emerald-400" />{t('Nouveau mot de passe', 'New password')}</button>
                <button type="button" disabled={busy === a.id} onClick={() => void block(a)} data-super-admin-block={a.id} className={`${btn} ${a.status === 'blocked' ? 'border-emerald-500/50 text-emerald-200' : 'border-red-500/50 text-red-200'}`}>{a.status === 'blocked' ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}{a.status === 'blocked' ? t('Débloquer', 'Unblock') : t('Bloquer', 'Block')}</button>
                <button type="button" onClick={() => void activity(a)} data-super-admin-activity={a.id} aria-expanded={act?.id === a.id} className={`${btn} border-slate-600 text-slate-200`}><ScrollText className="w-4 h-4 text-emerald-400" />{t('Ce qu\'il a fait', 'Activity')}<ChevronDown className={`w-4 h-4 transition-transform ${act?.id === a.id ? 'rotate-180' : ''}`} /></button>
              </div>
              {made?.id === a.id && (
                <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-3 space-y-1" role="status" data-super-admin-made>
                  <p className="text-xs text-emerald-200 font-bold">{t('Note ce mot de passe : il ne sera plus montré.', 'Write this password down: it will not be shown again.')}</p>
                  <div className="font-mono text-sm text-white break-all">{made.username} / <span data-super-admin-pw>{made.password}</span></div>
                  <button type="button" onClick={() => { try { void navigator.clipboard.writeText(`${made.username} / ${made.password}`); } catch { /* ignore */ } }} className={`${btn} border-emerald-500/50 text-emerald-100`}><Copy className="w-3.5 h-3.5" />{t('Copier', 'Copy')}</button>
                </div>
              )}
              {act?.id === a.id && (
                <div className="rounded-xl border border-slate-700 bg-[#0b121b] p-2 max-h-72 overflow-y-auto" data-super-admin-log>
                  {act.rows === null ? <p className="text-xs text-slate-400 p-1">…</p>
                    : act.rows.length === 0 ? <p className="text-xs text-slate-400 p-1">{t('Rien à montrer.', 'Nothing to show.')}</p>
                    : <ul className="divide-y divide-slate-800">{act.rows.map(e => (
                      <li key={e.id} className="py-1.5 px-1 text-xs text-slate-300">
                        <span className="text-slate-500">{new Date(e.at).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Nairobi', dateStyle: 'short', timeStyle: 'short' })}</span>{' '}
                        <span className="font-semibold text-slate-100">{auditLabel(e.action, lang)}</span>
                        {e.target_label ? <span> · {e.target_label}</span> : null}{e.detail ? <span className="text-slate-400"> — {e.detail}</span> : null}
                      </li>))}</ul>}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
};
