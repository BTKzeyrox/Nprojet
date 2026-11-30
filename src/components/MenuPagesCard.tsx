// Réglages > Général > « Pages du menu » (ADMIN) : choisir les pages affichées, simplement.
// Forme du menu (cet appareil) + le choix des pages (PagesPicker : cartes, recherche, Annuler, « cachée pour qui ? »). Effet IMMÉDIAT, rien n'est supprimé.
import React from 'react';
import { LayoutList } from 'lucide-react';
import { db } from '../db/store';
import { useApp } from '../context/AppContext';
import { cleanCompany, readCompany } from '../utils/companyRules';
import { setMenuMode, useMenuMode } from '../utils/menuMode';
import { PagesPicker } from './PagesPicker';

const box = 'bg-[#0f1722] border border-slate-700 rounded-2xl';
export const MenuPagesCard: React.FC = () => {
  const { lang } = useApp();
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const mode = useMenuMode();
  const [, bump] = React.useReducer((x: number) => x + 1, 0);
  React.useEffect(() => db.subscribe(() => bump()), []);
  const [err, setErr] = React.useState('');
  const csv = readCompany(db.getSettings().company).modules.hidden;
  /** Enregistre tout de suite le texte des pages cachées (le reste des Conditions ne bouge pas). */
  const save = (next: string): boolean => {
    const cur = readCompany(db.getSettings().company);
    const r = cleanCompany({ ...cur, modules: { ...cur.modules, hidden: next } }, cur);
    if (r.errors.length) { setErr(t('Enregistrement refusé.', 'Save refused.')); return false; }
    setErr(''); db.updateSettings({ company: r.value }); return true;
  };
  const pill = (on: boolean) => `flex-1 min-h-[44px] px-3 rounded-lg text-sm font-semibold border cursor-pointer ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white/5 text-slate-200 border-slate-600'}`;
  return (
    <section className={`${box} p-4 space-y-4`} data-menu-pages>
      <div>
        <h3 className="font-tactical font-bold text-white flex items-center gap-2"><LayoutList className="w-4 h-4 text-emerald-400" />{t('Pages du menu', 'Menu pages')}</h3>
        <p className="text-[11px] text-slate-400 mt-1">{t('Allume ou éteins une page. Rien n\'est supprimé : les données restent et tu peux tout remontrer. Le changement est tout de suite pour les comptes concernés.', 'Turn a page on or off. Nothing is deleted: data stays and you can show everything again. The change is immediate for the accounts concerned.')}</p>
      </div>
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-300">{t('Forme du menu (cet appareil)', 'Menu style (this device)')}</p>
        <div className="flex gap-2">
          {(['merged', 'classic'] as const).map(m => <button key={m} type="button" aria-pressed={mode === m} data-menu-mode-btn={m} onClick={() => setMenuMode(m)} className={pill(mode === m)}>{m === 'merged' ? t('Menu simplifié', 'Simple menu') : t('Ancien menu', 'Classic menu')}</button>)}
        </div>
      </div>
      <PagesPicker csv={csv} lang={lang === 'en' ? 'en' : 'fr'} onChange={save} error={err} />
    </section>
  );
};
