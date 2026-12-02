// Page « Contrôle » du maître de contrôle (compte `superadmin`) : Entreprises, Bugs, Santé, Activité.
// Utilisé par : App.tsx (le compte super arrive ici et nulle part ailleurs). Le serveur refuse ces routes à tout autre compte.
// Bugs / Santé / Activité reprennent les pages existantes (journal des erreurs, santé du site, journal d'audit) ; la liste « Entreprise regardée » choisit laquelle (lecture, via l'en-tête x-df-company).
import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Building2, Bug, Activity, ScrollText, LogOut, Plus, ChevronDown, RefreshCw, UserPlus, Copy } from 'lucide-react';
import { db } from '../../db/store';
import { useApp } from '../../context/AppContext';
import { PagesPicker } from '../../components/PagesPicker';
import { AuditSection } from '../../components/AuditSection';
import { hiddenCount, type SuperCompany } from '../../utils/superCompany';

const ErrorsLog = lazy(() => import('../admin/ErrorsLog').then(m => ({ default: m.ErrorsLog })));
const HealthPage = lazy(() => import('../admin/HealthPage').then(m => ({ default: m.HealthPage })));

type Tab = 'companies' | 'bugs' | 'health' | 'activity';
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
  const load = useCallback(async () => {
    const r = await db.superCompanies();
    if (r.ok) { setRows(r.rows); setErr(''); } else { setRows([]); setErr(r.error || t('Erreur.', 'Error.')); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void load(); }, [load]);
  const save = async (b: Parameters<typeof db.superCompanySave>[0]): Promise<boolean> => {
    setBusy(true); const r = await db.superCompanySave(b); setBusy(false);
    if (!r.ok) { setErr(r.error || t('Enregistrement impossible.', 'Could not save.')); return false; }
    setErr(''); await load(); return true;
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
          {c.code && (
            <div className="rounded-xl border border-slate-600 bg-white/5 p-3 space-y-2" data-super-code={c.id}>
              <p className="text-xs text-slate-400">{t('Code d\'inscription (à donner à l\'admin de cette entreprise)', 'Signup code (give it to this company\'s admin)')}</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-bold text-white tracking-widest">{c.code}</span>
                <button type="button" onClick={() => { try { void navigator.clipboard.writeText(`${window.location.origin}/?code=${c.code}`); } catch { /* ignore */ } }} className="h-9 px-3 rounded-lg border border-slate-600 text-slate-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"><Copy className="w-3.5 h-3.5" />{t('Copier le lien', 'Copy link')}</button>
                <button type="button" disabled={busy} onClick={() => { if (window.confirm(t('Créer un nouveau code ? L\'ancien code ne marchera plus.', 'Create a new code? The old one will stop working.'))) void save({ id: c.id, regenCode: true }); }} className="h-9 px-3 rounded-lg border border-slate-600 text-slate-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"><RefreshCw className="w-3.5 h-3.5" />{t('Nouveau code', 'New code')}</button>
              </div>
            </div>
          )}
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
          {open === c.id && <PagesPicker csv={c.hidden} lang={lang} onChange={next => { void save({ id: c.id, hidden: next }); }} />}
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
  const tabs: [Tab, string, React.ElementType][] = [['companies', t('Entreprises', 'Companies'), Building2], ['bugs', 'Bugs', Bug], ['health', t('Santé', 'Health'), Activity], ['activity', t('Activité', 'Activity'), ScrollText]];
  return (
    <div className="min-h-screen" data-super-page>
      <header className="sticky top-0 z-30 bg-[#0b121b] border-b border-slate-700 px-3 sm:px-6 py-3 flex items-center gap-3">
        <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5" /></span>
        <div className="min-w-0 flex-1"><div className="font-extrabold text-white leading-tight">{t('Contrôle', 'Control')}</div><div className="text-[11px] text-slate-400">{t('Maître de contrôle', 'Master control')}</div></div>
        <button type="button" onClick={() => window.location.reload()} title={t('Actualiser', 'Refresh')} aria-label={t('Actualiser', 'Refresh')} className="w-10 h-10 rounded-full border border-slate-600 text-slate-300 flex items-center justify-center cursor-pointer"><RefreshCw className="w-4 h-4" /></button>
        <button type="button" onClick={onLogout} data-super-logout className="h-10 px-3 rounded-full border border-slate-600 text-slate-200 text-sm font-semibold flex items-center gap-2 cursor-pointer"><LogOut className="w-4 h-4" />{t('Quitter', 'Log out')}</button>
      </header>
      <nav className="px-3 sm:px-6 pt-4 flex gap-2 overflow-x-auto" role="tablist" data-super-tabs>
        {tabs.map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} data-super-tab={id} onClick={() => setTab(id)} className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-semibold border flex items-center gap-2 cursor-pointer ${tab === id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white/5 text-slate-200 border-slate-600'}`}><Icon className="w-4 h-4" />{label}</button>
        ))}
      </nav>
      <main className="px-3 sm:px-6 py-4 max-w-5xl mx-auto">
        {tab !== 'companies' && cos.length > 0 && (
          <label className="mb-3 flex items-center gap-2 text-sm text-slate-300" data-super-view-company>
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />{t('Entreprise regardée', 'Company viewed')}
            <select value={viewCo || cos[0].id} disabled={switching} onChange={e => void pick(e.target.value)} aria-label={t('Entreprise regardée', 'Company viewed')} className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#0f1722] border border-slate-600 text-sm text-slate-100 focus:outline-none focus:border-emerald-500">
              {cos.map(c => <option key={c.id} value={c.id}>{c.name}{c.status === 'suspended' ? ` (${t('suspendue', 'suspended')})` : ''}</option>)}
            </select>
          </label>
        )}
        <Suspense fallback={<p className="text-sm text-slate-400">…</p>}>
          {tab === 'companies' ? <Companies lang={l} />
            : switching ? <p className="text-sm text-slate-400">…</p>
            : tab === 'bugs' ? <ErrorsLog key={viewCo} />
            : tab === 'health' ? <HealthPage key={viewCo} />
            : <AuditSection key={viewCo} lang={l} />}
        </Suspense>
      </main>
    </div>
  );
};
