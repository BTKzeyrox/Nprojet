import { softReload } from '../../utils/softReload';
// Page « Contrôle » du maître de contrôle (compte `superadmin`) : entreprises, comptes, bugs, santé, activité et sauvegardes.
// Utilisé par : App.tsx (le compte super arrive ici et nulle part ailleurs). Le serveur refuse ces routes à tout autre compte.
// Bugs / Santé / Activité reprennent les pages existantes (journal des erreurs, santé du site, journal d'audit) ; la liste « Entreprise regardée » choisit laquelle (lecture, via l'en-tête x-df-company).
import { lazyRetry } from '../../utils/lazyRetry';
import React, {Suspense, useCallback, useEffect, useState} from 'react';
import { ShieldCheck, Building2, Bug, Activity, ScrollText, LogOut, Plus, ChevronDown, RefreshCw, UserPlus, Copy, Users, Database, Eye } from 'lucide-react';
import { db } from '../../db/store';
import { useApp } from '../../context/AppContext';
import { PagesPicker } from '../../components/PagesPicker';
import { AdminsPanel } from './AdminsPanel';
import { MaintenancePanel } from './MaintenancePanel';
import { BackupsSection } from '../../components/BackupsSection';
import { RestoreSection } from '../../components/RestoreSection';
import { WatchSettingsSection } from '../../components/WatchSettingsSection';
import { AuditSection } from '../../components/AuditSection';
import { hiddenCount, type SuperCompany } from '../../utils/superCompany';

const ErrorsLog = lazyRetry(() => import('../admin/ErrorsLog').then(m => ({ default: m.ErrorsLog })));
const HealthPage = lazyRetry(() => import('../admin/HealthPage').then(m => ({ default: m.HealthPage })));

type Tab = 'companies' | 'admins' | 'bugs' | 'health' | 'activity' | 'data';
const box = 'rounded-2xl border border-slate-700 bg-[#0f1722]';

const Companies: React.FC<{ lang: 'fr' | 'en' }> = ({ lang }) => {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [rows, setRows] = useState<SuperCompany[] | null>(null);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState(false);
  const [adm, setAdm] = useState<{ id: string; user: string; name: string } | null>(null);
  const [made, setMade] = useState<{ id: string; username: string; password: string } | null>(null);
  const [ask, setAsk] = useState('');
  const [delName, setDelName] = useState('');
  const [visits, setVisits] = useState<{ at: string; company_name: string; mode: string; action: string; label: string }[]>([]);
  useEffect(() => { void db.superGhostLog().then(r => setVisits(r.rows)); }, []);
  const goGhost = async (c: SuperCompany) => { setBusy(true); const ok = await db.enterGhost(c.id, c.name); setBusy(false); setAsk(''); if (!ok) setErr(t('Entrée impossible.', 'Could not enter.')); };
  const load = useCallback(async () => {
    const r = await db.superCompanies();
    if (r.ok) { setRows(r.rows); setErr(''); } else { setRows([]); setErr(r.error || t('Erreur.', 'Error.')); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void load(); }, [load]);
  const save = async (b: Parameters<typeof db.superCompanySave>[0]): Promise<boolean> => {
    setBusy(true);
    try {
      const r = await db.superCompanySave(b);
      if (!r.ok) { setErr(r.error || t('Enregistrement impossible.', 'Could not save.')); return false; }
      setErr(''); await load(); return true;
    } catch {
      setErr(t('Enregistrement impossible.', 'Could not save.')); return false;
    } finally { setBusy(false); }
  };
  const del = async (c: SuperCompany) => {
    setBusy(true); const r = await db.superCompanyDelete(c.id, delName); setBusy(false);
    if (!r.ok) { setErr(r.error || t('Suppression impossible.', 'Could not delete.')); return; }
    setErr(''); setDelName(''); await load(); void db.superGhostLog().then(x => setVisits(x.rows));
  };
  const makeAdmin = async () => {
    if (!adm) return;
    setBusy(true); const r = await db.superCompanyAdmin({ companyId: adm.id, username: adm.user.trim(), name: adm.name.trim() }); setBusy(false);
    if (!r.ok || !r.password) { setErr(r.error || t('Création impossible.', 'Could not create.')); return; }
    setErr(''); setMade({ id: adm.id, username: r.username || adm.user, password: r.password }); setAdm(null); await load();
  };
  const create = async () => { if (name.trim().length < 2) { setErr(t('Écris le nom de l\'entreprise.', 'Type the company name.')); return; } if (await save({ name: name.trim(), status: 'active', hidden: '' })) setName(''); };

  return (
    <div className="space-y-4" data-super-companies>
      <section className={`${box} p-4 space-y-3`}>
        <h3 className="font-bold text-white flex items-center gap-2"><Plus className="w-4 h-4 text-emerald-400" />{t('Créer une entreprise', 'Create a company')}</h3>
        <div className="flex gap-2">
          <input value={name} maxLength={80} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void create(); } }} placeholder={t('Nom de l\'entreprise', 'Company name')} aria-label={t('Nom de l\'entreprise', 'Company name')} data-super-new-name className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-white/5 border border-slate-600 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500" />
          <button type="button" disabled={busy} onClick={() => void create()} data-super-create className="h-11 px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer disabled:opacity-50">{t('Créer', 'Create')}</button>
        </div>
        <p className="text-[11px] text-slate-400">{t('Après la création, ajoute son responsable (bouton « Créer l\'admin »). Chaque entreprise ne voit que ses propres données.', 'After creating it, add its manager ("Create admin" button). Each company only sees its own data.')}</p>
      </section>
      {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
      {visits.length > 0 && (
        <details className={`${box} p-3`} data-ghost-log><summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold text-slate-200">{t('Mes visites et actions (visibles par moi seul)', 'My visits and actions (only I can see them)')}</summary>
          <ul className="pt-1 space-y-1 text-xs text-slate-300">{visits.map((v, i) => <li key={i}>{new Date(v.at).toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Indian/Antananarivo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} — {v.company_name}{v.mode === 'real' ? (v.action === 'enter' ? ` (${t('accès réel', 'real access')})` : ` · ${v.action}${v.label ? ` ${v.label}` : ''}`) : ''}</li>)}</ul>
        </details>
      )}
      {rows === null && <p className="text-sm text-slate-400">{t('Chargement…', 'Loading…')}</p>}
      {rows?.map(c => (
        <section key={c.id} data-super-company={c.id} data-status={c.status} className={`${box} p-4 space-y-3 ${c.status === 'suspended' ? 'opacity-80 border-amber-500/40' : ''}`}>
          <div className="flex items-center gap-3">
            <span className="shrink-0 w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center"><Building2 className="w-5 h-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-100 truncate">{c.name}</div>
              <div className="text-[11px] font-mono text-slate-400">{c.users} {t('comptes', 'accounts')} · {hiddenCount(c.hidden)} {t('pages cachées', 'hidden pages')}{c.status === 'suspended' ? ` · ${t('Suspendue', 'Suspended')}` : ''}</div>
            </div>
            <button type="button" role="switch" aria-checked={c.status === 'active'} aria-label={t('Active', 'Active')} data-super-status={c.id} disabled={busy} onClick={() => void save({ id: c.id, status: c.status === 'active' ? 'suspended' : 'active' })} className={`relative shrink-0 w-14 h-8 rounded-full transition-colors cursor-pointer ${c.status === 'active' ? 'bg-emerald-500' : 'bg-slate-600'}`}>
              <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${c.status === 'active' ? 'translate-x-6' : ''}`} />
            </button>
          </div>
          <button type="button" aria-expanded={open === c.id} data-super-pages-toggle={c.id} onClick={() => setOpen(open === c.id ? '' : c.id)} className="w-full min-h-[44px] px-3 rounded-lg bg-white/5 border border-slate-600 text-sm font-semibold text-slate-200 flex items-center justify-between cursor-pointer">
            {t('Pages de cette entreprise', 'Pages of this company')}<ChevronDown className={`w-4 h-4 transition-transform ${open === c.id ? 'rotate-180' : ''}`} />
          </button>
          <button type="button" data-super-admin-open={c.id} onClick={() => { setMade(null); setAdm(adm?.id === c.id ? null : { id: c.id, user: '', name: '' }); }} className="w-full min-h-[44px] px-3 rounded-lg bg-white/5 border border-slate-600 text-sm font-semibold text-slate-200 flex items-center gap-2 cursor-pointer"><UserPlus className="w-4 h-4 text-emerald-400" />{t('Créer l\'admin', 'Create admin')}</button>
          {adm?.id === c.id && (
            <div className="space-y-2" data-super-admin-form>
              <input value={adm.user} maxLength={30} autoCapitalize="none" autoCorrect="off" onChange={e => setAdm({ ...adm, user: e.target.value })} placeholder={t('Pseudo de l\'admin (ex. marie)', 'Admin username (e.g. marie)')} aria-label={t('Pseudo', 'Username')} data-super-admin-user className="w-full h-11 px-3 rounded-xl bg-white/5 border border-slate-600 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500" />
              <input value={adm.name} maxLength={80} onChange={e => setAdm({ ...adm, name: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void makeAdmin(); } }} placeholder={t('Nom complet (facultatif)', 'Full name (optional)')} aria-label={t('Nom complet', 'Full name')} className="w-full h-11 px-3 rounded-xl bg-white/5 border border-slate-600 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500" />
              <button type="button" disabled={busy} onClick={() => void makeAdmin()} data-super-admin-create className="h-11 px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer disabled:opacity-50">{t('Créer', 'Create')}</button>
            </div>
          )}
          {made?.id === c.id && (
            <div className="rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-3 space-y-1" role="status" data-super-admin-made>
              <p className="text-xs text-emerald-200 font-bold">{t('Admin créé. Note ce mot de passe : il ne sera plus montré.', 'Admin created. Write this password down: it will not be shown again.')}</p>
              <div className="font-mono text-sm text-white break-all">{made.username} / <span data-super-admin-pw>{made.password}</span></div>
              <button type="button" onClick={() => { try { void navigator.clipboard.writeText(`${made.username} / ${made.password}`); } catch { /* ignore */ } }} className="h-9 px-3 rounded-lg border border-emerald-500/50 text-emerald-100 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"><Copy className="w-3.5 h-3.5" />{t('Copier', 'Copy')}</button>
            </div>
          )}
          {ask === c.id ? (
            <div className="rounded-xl border border-sky-500/50 bg-sky-950/40 p-3 space-y-2" data-ghost-confirm={c.id}>
              <p className="text-sm text-sky-100 font-semibold">{t(`Entrer dans « ${c.name} » en mode fantôme ? Personne ne le saura. Tu vois tout, tes essais restent sur ton écran et rien n'est envoyé.`, `Enter "${c.name}" in ghost mode? Nobody will know. You see everything, your tries stay on your screen and nothing is sent.`)}</p>
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={() => void goGhost(c)} data-ghost-go={c.id} className="h-11 px-4 rounded-xl bg-sky-600 text-white text-sm font-bold cursor-pointer disabled:opacity-50">{t('Oui, entrer', 'Yes, enter')}</button>
                <button type="button" onClick={() => setAsk('')} className="h-11 px-4 rounded-xl border border-slate-600 text-slate-200 text-sm font-semibold cursor-pointer">{t('Annuler', 'Cancel')}</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAsk(c.id)} data-ghost-enter={c.id} className="min-h-[44px] px-4 rounded-xl border border-sky-500/60 text-sky-200 text-sm font-bold cursor-pointer hover:bg-sky-500/10 flex items-center gap-2"><Eye className="w-4 h-4" />{t('Accéder (mode fantôme)', 'Access (ghost mode)')}</button>
          )}
          {c.id !== 'c1' && (
            <details className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-3" data-super-delete-box={c.id}><summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold text-rose-200">{t('Supprimer cette entreprise', 'Delete this company')}</summary>
              <div className="pt-2 space-y-2">
                <p className="text-xs text-rose-100">{t(`Efface DÉFINITIVEMENT « ${c.name} » : comptes, publications, messages, sessions, tout. Impossible à annuler. Pour confirmer, tape son nom exact :`, `Permanently erases "${c.name}": accounts, posts, messages, sessions, everything. Cannot be undone. To confirm, type its exact name:`)}</p>
                <input value={delName} onChange={e => setDelName(e.target.value)} aria-label={t('Nom de l\'entreprise à supprimer', 'Company name to delete')} data-super-delete-name className="w-full min-h-[44px] px-3 rounded-xl bg-white/5 border border-rose-500/50 text-sm text-slate-100 focus:outline-none focus:border-rose-400" />
                <button type="button" disabled={busy || delName.trim() !== c.name.trim()} onClick={() => void del(c)} data-super-delete={c.id} className="h-11 px-4 rounded-xl bg-rose-600 text-white text-sm font-bold cursor-pointer disabled:opacity-40">{t('Supprimer définitivement', 'Delete permanently')}</button>
              </div>
            </details>
          )}
          <details className="rounded-xl border border-slate-700 bg-white/5 p-3" data-super-maint-open={c.id}><summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold text-slate-200">{t('Secours et maintenance', 'Recovery and maintenance')}</summary><div className="pt-2"><MaintenancePanel companyId={c.id} lang={lang} /></div></details>
          {open === c.id && <PagesPicker csv={c.hidden} lang={lang} saving={busy} onChange={next => { void save({ id: c.id, hidden: next }); }} />}
        </section>
      ))}
    </div>
  );
};

export const ControlView: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const { lang } = useApp();
  const l = lang === 'en' ? 'en' : 'fr';
  const t = (fr: string, en: string) => (l === 'en' ? en : fr);
  const [tab, setTab] = useState<Tab>('companies');
  const [cos, setCos] = useState<SuperCompany[]>([]);
  const [viewCo, setViewCo] = useState('');
  const [switching, setSwitching] = useState(false);
  useEffect(() => { void db.superCompanies().then(r => { if (r.ok) setCos(r.rows); }); }, [tab]);
  useEffect(() => () => { void db.setViewCompany(''); }, []);
  const pick = async (id: string) => { setSwitching(true); setViewCo(id); await db.setViewCompany(id === (cos[0]?.id || 'c1') ? '' : id); setSwitching(false); };
  const tabs: [Tab, string, React.ElementType][] = [['companies', t('Entreprises', 'Companies'), Building2], ['admins', t('Comptes', 'Accounts'), Users], ['bugs', 'Bugs', Bug], ['health', t('Santé', 'Health'), Activity], ['activity', t('Activité', 'Activity'), ScrollText], ['data', t('Sauvegardes', 'Backups'), Database]];
  return (
    <div className="min-h-screen" data-super-page>
      <header className="sticky top-0 z-30 bg-[#0b121b] border-b border-slate-700 px-3 sm:px-6 py-3 flex items-center gap-3">
        <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5" /></span>
        <div className="min-w-0 flex-1"><div className="font-extrabold text-white leading-tight">{t('Contrôle', 'Control')}</div><div className="text-[11px] text-slate-400">{t('Maître de contrôle', 'Master control')}</div></div>
        <button type="button" onClick={() => softReload({ text: t('Actualisation…', 'Refreshing…') })} title={t('Actualiser', 'Refresh')} aria-label={t('Actualiser', 'Refresh')} className="w-10 h-10 rounded-full border border-slate-600 text-slate-300 flex items-center justify-center cursor-pointer"><RefreshCw className="w-4 h-4" /></button>
        <button type="button" onClick={onLogout} data-super-logout className="h-10 px-3 rounded-full border border-slate-600 text-slate-200 text-sm font-semibold flex items-center gap-2 cursor-pointer"><LogOut className="w-4 h-4" />{t('Quitter', 'Log out')}</button>
      </header>
      <nav className="px-3 sm:px-6 pt-4 flex gap-2 overflow-x-auto" role="tablist" data-super-tabs>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} data-super-tab={id} onClick={() => setTab(id)} className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-semibold border flex items-center gap-2 cursor-pointer ${tab === id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white/5 text-slate-200 border-slate-600'}`}><Icon className="w-4 h-4" />{label}</button>
        ))}
      </nav>
      <main className="px-3 sm:px-6 py-4 max-w-5xl mx-auto">
        {tab !== 'companies' && tab !== 'admins' && tab !== 'data' && cos.length > 0 && (
          <label className="mb-3 flex items-center gap-2 text-sm text-slate-300" data-super-view-company>
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />{t('Entreprise regardée', 'Company viewed')}
            <select value={viewCo || cos[0].id} disabled={switching} onChange={e => void pick(e.target.value)} aria-label={t('Entreprise regardée', 'Company viewed')} className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#0f1722] border border-slate-600 text-sm text-slate-100 focus:outline-none focus:border-emerald-500">
              {cos.map(c => <option key={c.id} value={c.id}>{c.name}{c.status === 'suspended' ? ` (${t('suspendue', 'suspended')})` : ''}</option>)}
            </select>
          </label>
        )}
        <Suspense fallback={<p className="text-sm text-slate-400">…</p>}>
          {tab === 'companies' ? <Companies lang={l} />
            : tab === 'admins' ? <AdminsPanel lang={l} />
            : switching ? <p className="text-sm text-slate-400">…</p>
            : tab === 'bugs' ? <ErrorsLog key={viewCo} />
            : tab === 'health' ? <div className="space-y-4"><HealthPage key={viewCo} /><WatchSettingsSection /></div>
            : tab === 'data' ? <div className="space-y-4"><BackupsSection /><RestoreSection /></div>
            : <AuditSection key={viewCo} lang={l} />}
        </Suspense>
      </main>
    </div>
  );
};
