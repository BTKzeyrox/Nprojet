// Contrôle > Entreprises > « Secours et maintenance » d'UNE entreprise : maintenance, rapports d'erreur, bouton « Signaler un problème ».
// Les admins d'entreprise n'ont plus ces réglages : seul le maître de contrôle les change (le serveur refuse tout autre).
import React, { useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { db } from '../../db/store';
import { cleanMaintenance, type CompanyMaintenance } from '../../utils/superCompany';

const inputCls = 'w-full min-h-[44px] px-3 rounded-xl bg-white/5 border border-slate-600 text-sm text-slate-100 focus:outline-none focus:border-emerald-500';

export const MaintenancePanel: React.FC<{ companyId: string; lang: 'fr' | 'en' }> = ({ companyId, lang }) => {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [s, setS] = useState<CompanyMaintenance | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { let on = true; void db.superCompanyMaintenance(companyId).then(r => { if (on) { if (r.ok && r.settings) setS(r.settings); else setMsg(r.error || t('Erreur.', 'Error.')); } }); return () => { on = false; }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);
  if (!s) return <p className="text-xs text-slate-400">{msg || '…'}</p>;
  const set = <K extends keyof CompanyMaintenance>(k: K, v: CompanyMaintenance[K]) => { setS({ ...s, [k]: v }); setMsg(''); };
  const save = async () => {
    setBusy(true); const r = await db.superCompanyMaintenance(companyId, cleanMaintenance(s)); setBusy(false);
    if (r.ok && r.settings) { setS(r.settings); setMsg(t('Enregistré.', 'Saved.')); } else setMsg(r.error || t('Enregistrement impossible.', 'Could not save.'));
  };
  return (
    <div className="space-y-3" data-super-maintenance={companyId}>
      <h4 className="font-bold text-white text-sm flex items-center gap-2"><LifeBuoy className="w-4 h-4 text-emerald-400" />{t('Secours et maintenance', 'Recovery and maintenance')}</h4>
      <label className={`flex items-center gap-2 text-sm cursor-pointer ${s.maintenance_on ? 'text-amber-300 font-bold' : 'text-slate-200'}`}>
        <input type="checkbox" checked={s.maintenance_on} onChange={e => set('maintenance_on', e.target.checked)} className="w-4 h-4 accent-amber-500" data-maint-on />
        {t('Entreprise en maintenance (ses opérateurs sont refusés, son admin entre toujours)', 'Company under maintenance (operators refused, its admin still gets in)')}
      </label>
      <textarea rows={2} maxLength={300} value={s.maintenance_message} onChange={e => set('maintenance_message', e.target.value)} placeholder={t('Message affiché aux opérateurs', 'Message shown to operators')} aria-label={t('Message de maintenance', 'Maintenance message')} className={inputCls} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-300 space-y-1"><span>{t('Rapports d\'erreur par session (0 à 20)', 'Error reports per session (0-20)')}</span><input type="number" min={0} max={20} value={s.err_max_per_session} onChange={e => set('err_max_per_session', Number(e.target.value))} className={inputCls} /></label>
        <label className="text-xs text-slate-300 space-y-1"><span>{t('Nouvelle tentative (secondes)', 'Retry (seconds)')}</span><input type="number" min={5} value={s.retry_seconds} onChange={e => set('retry_seconds', Number(e.target.value))} className={inputCls} /></label>
      </div>
      {([['err_report_enabled', 'Envoyer automatiquement les erreurs au Journal des erreurs', 'Automatically send errors to the error log'], ['err_hide_details', 'Cacher le détail technique aux opérateurs', 'Hide technical details from operators'], ['err_report_button', 'Afficher le bouton « Signaler un problème »', 'Show the "Report a problem" button']] as const).map(([k, fr, en]) => (
        <label key={k} className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer"><input type="checkbox" checked={s[k]} onChange={e => set(k, e.target.checked)} className="w-4 h-4 accent-emerald-500" />{t(fr, en)}</label>
      ))}
      <div className="flex items-center gap-3">
        <button type="button" disabled={busy} onClick={() => void save()} data-maint-save className="h-11 px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer disabled:opacity-50">{t('Enregistrer', 'Save')}</button>
        {msg && <span role="status" className="text-xs text-slate-300">{msg}</span>}
      </div>
    </div>
  );
};
