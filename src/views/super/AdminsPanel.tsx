// Contrôle > Comptes : identifiants visibles/modifiables, mot de passe réinitialisable ; blocage et activité restent réservés aux responsables.
// Le serveur vérifie à chaque appel l'entreprise et le compte visé ; le maître de contrôle n'est jamais une cible.
import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Ban, CheckCircle2, ScrollText, Copy, ChevronDown, Pencil, Save, X } from 'lucide-react';
import { db } from '../../db/store';
import { auditLabel, type AuditEntry } from '../../utils/auditRules';
import type { SuperAccount } from '../../utils/superCompany';

const box = 'rounded-2xl border border-slate-700 bg-[#0f1722]';
const btn = 'min-h-[40px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50';

export const AdminsPanel: React.FC<{ lang: 'fr' | 'en' }> = ({ lang }) => {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [rows, setRows] = useState<SuperAccount[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [made, setMade] = useState<{ id: string; username: string; password: string } | null>(null);
  const [act, setAct] = useState<{ id: string; rows: AuditEntry[] | null } | null>(null);
  const [editId, setEditId] = useState('');
  const [username, setUsername] = useState('');
  const load = useCallback(async () => {
    const r = await db.superAccounts();
    if (r.ok) { setRows(r.rows); setErr(''); } else { setRows([]); setErr(r.error || t('Erreur.', 'Error.')); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void load(); }, [load]);

  const reset = async (a: SuperAccount) => {
    if (!window.confirm(t(`Créer un nouveau mot de passe temporaire pour ${a.username} ? L'ancien ne marchera plus et sa session sera coupée.`, `Create a new temporary password for ${a.username}? The old one stops working and the session is closed.`))) return;
    setBusy(a.id); const r = await db.superAccountReset({ companyId: a.companyId, userId: a.id }); setBusy('');
    if (!r.ok || !r.password) { setErr(r.error || t('Changement impossible.', 'Could not change.')); return; }
    setErr(r.sessionClosed === false ? t('Mot de passe changé, mais la déconnexion automatique a échoué. La personne peut encore être connectée.', 'Password changed, but automatic sign-out failed. The person may still be signed in.') : '');
    setMade({ id: a.id, username: r.username || a.username, password: r.password });
  };
  const saveUsername = async (a: SuperAccount) => {
    const next = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,30}$/.test(next)) { setErr(t('Identifiant invalide : 3 à 30 lettres, chiffres, point, tiret ou souligné.', 'Invalid username: 3–30 letters, digits, dot, dash or underscore.')); return; }
    if (next === a.username) { setEditId(''); return; }
    if (!window.confirm(t(`Changer l’identifiant de ${a.username} en ${next} ? La personne devra se reconnecter avec le nouveau.`, `Change ${a.username}'s username to ${next}? They will need to sign in again with the new one.`))) return;
    setBusy(a.id); const r = await db.superAccountUsername({ companyId: a.companyId, userId: a.id, username: next }); setBusy('');
    if (!r.ok) { setErr(r.error || t('Modification impossible.', 'Could not change.')); return; }
    setErr(''); setEditId(''); setUsername(''); await load();
  };
  const block = async (a: SuperAccount) => {
    const to = a.status !== 'blocked';
    if (to && !window.confirm(t(`Bloquer ${a.username} ? Il ne pourra plus se connecter (les autres comptes de l'entreprise ne changent pas).`, `Block ${a.username}? They can no longer log in (other company accounts are unchanged).`))) return;
    setBusy(a.id); const r = await db.superAdminBlock({ companyId: a.companyId, userId: a.id, blocked: to }); setBusy('');
    if (!r.ok) { setErr(r.error || t('Changement impossible.', 'Could not change.')); return; }
    setErr(''); await load();
  };
  const activity = async (a: SuperAccount) => {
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
      {groups.length === 0 && <p className="text-sm text-slate-400">{t('Aucun compte de connexion pour le moment.', 'No sign-in accounts yet.')}</p>}
      {groups.map(g => (
        <section key={g.id} className={`${box} p-3 space-y-2`}>
          <h3 className="font-bold text-white text-sm">{g.name}</h3>
          {g.list.map(a => (
            <div key={a.id} className="rounded-xl border border-slate-700 bg-white/5 p-3 space-y-2" data-super-admin-row={a.id}>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-white">{a.name}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-200">{a.role === 'admin' ? t('Responsable', 'Manager') : a.role === 'employee' ? t('Employé', 'Employee') : a.role === 'accountant' ? t('Comptable', 'Accountant') : t('Chef d’équipe', 'Team lead')}</span>
                <span className="text-xs text-slate-300">{t('Identifiant', 'Username')} : <strong className="font-mono">{a.username}</strong></span>
                {a.status === 'blocked'
                  ? <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40">{t('Bloqué', 'Blocked')}</span>
                  : a.online && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">{t('En ligne', 'Online')}</span>}
              </div>
              {editId === a.id ? <div className="flex flex-wrap gap-2" data-super-account-edit={a.id}>
                <input value={username} maxLength={30} autoCapitalize="none" autoCorrect="off" onChange={e => setUsername(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void saveUsername(a); } }} aria-label={t('Nouvel identifiant de connexion', 'New sign-in username')} className="flex-1 min-w-[180px] min-h-[40px] px-3 rounded-lg bg-[#0b121b] border border-slate-600 text-sm text-white font-mono" />
                <button type="button" disabled={busy === a.id} onClick={() => void saveUsername(a)} className={`${btn} border-emerald-500/50 text-emerald-200`}><Save className="w-4 h-4" />{t('Enregistrer', 'Save')}</button>
                <button type="button" onClick={() => { setEditId(''); setUsername(''); }} className={`${btn} border-slate-600 text-slate-300`}><X className="w-4 h-4" />{t('Annuler', 'Cancel')}</button>
              </div> : <button type="button" onClick={() => { setEditId(a.id); setUsername(a.username); setErr(''); }} data-super-account-edit-open={a.id} className={`${btn} border-slate-600 text-slate-200`}><Pencil className="w-4 h-4 text-sky-300" />{t('Modifier l’identifiant', 'Edit username')}</button>}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy === a.id} onClick={() => void reset(a)} data-super-admin-reset={a.id} className={`${btn} border-slate-600 text-slate-200`}><KeyRound className="w-4 h-4 text-emerald-400" />{t('Nouveau mot de passe', 'New password')}</button>
                {a.role === 'admin' && <button type="button" disabled={busy === a.id} onClick={() => void block(a)} data-super-admin-block={a.id} className={`${btn} ${a.status === 'blocked' ? 'border-emerald-500/50 text-emerald-200' : 'border-red-500/50 text-red-200'}`}>{a.status === 'blocked' ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}{a.status === 'blocked' ? t('Débloquer', 'Unblock') : t('Bloquer', 'Block')}</button>}
                {a.role === 'admin' && <button type="button" onClick={() => void activity(a)} data-super-admin-activity={a.id} aria-expanded={act?.id === a.id} className={`${btn} border-slate-600 text-slate-200`}><ScrollText className="w-4 h-4 text-emerald-400" />{t('Ce qu\'il a fait', 'Activity')}<ChevronDown className={`w-4 h-4 transition-transform ${act?.id === a.id ? 'rotate-180' : ''}`} /></button>}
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
