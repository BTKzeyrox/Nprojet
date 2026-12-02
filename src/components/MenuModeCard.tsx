// Réglages > Général > « Forme du menu » : menu simplifié ou ancien menu, pour CET appareil.
// Le choix des pages affichées n'est plus ici : seul le maître de contrôle l'a (page Contrôle > Entreprises).
import React from 'react';
import { LayoutList } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { setMenuMode, useMenuMode } from '../utils/menuMode';

const box = 'bg-[#0f1722] border border-slate-700 rounded-2xl';
export const MenuModeCard: React.FC = () => {
  const { lang } = useApp();
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const mode = useMenuMode();
  const pill = (on: boolean) => `flex-1 min-h-[44px] px-3 rounded-lg text-sm font-semibold border cursor-pointer ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white/5 text-slate-200 border-slate-600'}`;
  return (
    <section className={`${box} p-4 space-y-4`} data-menu-mode-card>
      <div>
        <h3 className="font-tactical font-bold text-white flex items-center gap-2"><LayoutList className="w-4 h-4 text-emerald-400" />{t('Forme du menu', 'Menu style')}</h3>
        <p className="text-[11px] text-slate-400 mt-1">{t('Choix pour cet appareil seulement. Les pages affichées sont réglées par le maître de contrôle.', 'This device only. Which pages are shown is set by the control master.')}</p>
      </div>
      <div className="space-y-1.5">
        <div className="flex gap-2">
          {(['merged', 'classic'] as const).map(m => <button key={m} type="button" aria-pressed={mode === m} data-menu-mode-btn={m} onClick={() => setMenuMode(m)} className={pill(mode === m)}>{m === 'merged' ? t('Menu simplifié', 'Simple menu') : t('Ancien menu', 'Classic menu')}</button>)}
        </div>
      </div>
    </section>
  );
};
