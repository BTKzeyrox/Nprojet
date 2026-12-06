// Chemin cliquable à gauche de l'en-tête (grand écran seulement, BTK 2026-11-29) : icône menu + « Gestion Pro › Entrée › Onglet ».
// Utilisé par : TopBar.tsx. Les noms viennent du menu (utils/menuGroups.ts) : jamais de texte écrit en double.
// Pour modifier : segments dans pathOf() ; l'icône menu replie / ouvre la barre latérale (onToggleSidebar, venu d'App.tsx).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, ClipboardCheck, Menu, Home, Newspaper, Users, Building2, Wallet, Package, LayoutGrid, MessageSquare, Calendar, ShieldCheck, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../db/store';
import { readCompany } from '../utils/companyRules';
import { pathOf } from '../utils/headerPath';
import { getStatsTab } from '../utils/statsNav';
import { locate, menuFor } from '../utils/menuGroups';
import { goToTab } from '../utils/menuNav';
import type { MenuTab } from '../utils/menuGroups';

/** Onglets du sous-menu dans l'en-tête, SANS défilement : ceux qui tiennent sont en entier, les autres passent dans « Plus ▾ » (l'onglet ouvert reste toujours visible). */
const SubTabs: React.FC<{ tabs: MenuTab[]; selected?: string; label: string; groupId?: string; lang: string; L: boolean; txt: string; onPick: (tb: MenuTab) => void }> = ({ tabs, selected, label, groupId, lang, L, txt, onPick }) => {
  const box = useRef<HTMLDivElement>(null), meas = useRef<HTMLDivElement>(null), menu = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<string[]>(() => tabs.map(x => x.id));
  const [menuOpen, setMenuOpen] = useState(false);
  const name = (tb: MenuTab) => (lang === 'en' ? tb.en : tb.fr);
  const key = tabs.map(x => x.id + name(x)).join('|') + '|' + selected;
  const fit = () => {
    const b = box.current, m = meas.current; if (!b || !m) return;
    const w = [...m.children].map(c => (c as HTMLElement).offsetWidth), GAP = 4, MORE = 84, avail = b.clientWidth;
    const total = w.reduce((a, x) => a + x + GAP, 0) - GAP;
    if (total <= avail) { setShown(tabs.map(x => x.id)); return; }
    const si = tabs.findIndex(x => x.id === selected);
    let room = avail - MORE - (si >= 0 ? w[si] + GAP : 0);
    const keep = new Set<number>(si >= 0 ? [si] : []);
    for (let i = 0; i < tabs.length; i++) { if (i === si) continue; if (w[i] + GAP > room) break; room -= w[i] + GAP; keep.add(i); }
    setShown(tabs.filter((_, i) => keep.has(i)).map(x => x.id));
  };
  useLayoutEffect(() => { fit(); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const b = box.current; if (!b || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => fit()); ro.observe(b);
    return () => ro.disconnect();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!menuOpen) return;
    const away = (e: Event) => { if (menu.current && !menu.current.contains(e.target as Node)) setMenuOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [menuOpen]);
  const rest = tabs.filter(x => !shown.includes(x.id));
  const item = (tb: MenuTab, inMenu: boolean) => {
    const on = tb.id === selected;
    return <button key={tb.id} type="button" onClick={() => { setMenuOpen(false); onPick(tb); }} aria-current={on ? 'page' : undefined} data-header-submenu-item={tb.id}
      className={`min-h-[36px] px-2.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${inMenu ? 'w-full text-left min-h-[40px] ' : ''}${on ? (L ? 'bg-blue-50 text-blue-700' : 'bg-blue-600/25 text-blue-300') : `${txt} hover:bg-black/5`}`}>{name(tb)}</button>;
  };
  return (
    <div ref={box} className="relative flex-1 min-w-0 ml-1">
      <nav aria-label={label} className="flex items-center gap-1 text-sm font-semibold overflow-hidden" data-header-submenu={groupId}>
        {tabs.filter(x => shown.includes(x.id)).map(tb => item(tb, false))}
        {rest.length > 0 && (
          <div ref={menu} className="relative shrink-0" data-header-submenu-more>
            <button type="button" onClick={() => setMenuOpen(v => !v)} aria-haspopup="menu" aria-expanded={menuOpen} className={`min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1 cursor-pointer ${txt} hover:bg-black/5`}>{lang === 'en' ? 'More' : 'Plus'}<ChevronDown className="w-4 h-4" aria-hidden="true" /></button>
            {menuOpen && <div role="menu" className={`absolute right-0 top-full mt-1 min-w-[12rem] p-1 rounded-xl border shadow-xl z-50 ${L ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'}`}>{rest.map(tb => item(tb, true))}</div>}
          </div>
        )}
      </nav>
      <div ref={meas} aria-hidden="true" className="absolute left-0 top-0 flex items-center gap-1 text-sm font-semibold invisible pointer-events-none h-0 overflow-hidden whitespace-nowrap">
        {tabs.map(tb => <span key={tb.id} className="px-2.5 shrink-0">{name(tb)}</span>)}
      </div>
    </div>
  );
};

const ICON: Record<string, React.ElementType> = { home: Home, feed: Newspaper, missions: ClipboardCheck, team: Users, clients: Building2, money: Wallet, stock: Package, charts: LayoutGrid, messages: MessageSquare, calendar: Calendar, control: ShieldCheck, settings: Settings };
export const HeaderPath: React.FC<{ role: unknown; activeView?: string; onNavigate: (v: string) => void; onToggleSidebar?: () => void; merged?: boolean }> = ({ role, activeView, onNavigate, onToggleSidebar, merged = true }) => {
  const { theme, lang } = useApp();
  const L = theme === 'light';
  const hidden = readCompany(db.getSettings().company).modules.hidden;
  const parts = pathOf(role, activeView || 'feed', hidden, getStatsTab(), lang === 'en' ? 'en' : 'fr', onNavigate);
  const hit = locate(role, activeView || 'feed', hidden, getStatsTab());
  const group = hit ? menuFor(role, hidden).find(g => g.id === hit.group) : undefined;
  const tabs = merged && group && group.tabs.length > 1 ? group.tabs : []; // règle générale : un menu qui a des sous-menus les montre ici
  const statsTab = getStatsTab();
  const groupLabel = group ? (lang === 'en' ? group.en : group.fr) : '';
  const txt = L ? 'text-slate-600 hover:text-slate-900' : 'text-slate-300 hover:text-white';
  return (
    <div className="hidden xl:flex items-center gap-1 min-w-0 flex-1" data-header-path>
      {onToggleSidebar && <button type="button" onClick={onToggleSidebar} title={lang === 'en' ? 'Menu' : 'Menu'} aria-label={lang === 'en' ? 'Open or close the side menu' : 'Ouvrir ou fermer le menu de côté'} data-header-menu-toggle className={`shrink-0 w-10 h-10 flex items-center justify-center rounded-full border cursor-pointer ${L ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100' : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'}`}><Menu className="w-5 h-5" /></button>}
      {tabs.length > 0 ? (
        <SubTabs tabs={tabs} selected={hit?.tab} label={lang === 'en' ? `${groupLabel} submenu` : `Sous-menu ${groupLabel}`} groupId={group?.id} lang={lang} L={L} txt={txt} onPick={tb => goToTab(tb, onNavigate)} />
      ) : (
      <nav aria-label={lang === 'en' ? 'Path' : 'Chemin'} className="flex items-center gap-0.5 min-w-0 overflow-hidden ml-1 text-sm font-semibold" data-header-crumbs>
        {parts.map((p, i) => {
          const last = i === parts.length - 1, Ic = p.group ? ICON[p.group] || Settings : undefined;
          return (
            <React.Fragment key={p.key}>
              {i > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-500" aria-hidden="true" />}
              <button type="button" disabled={!p.go} onClick={p.go} aria-current={last ? 'page' : undefined} data-crumb={p.key}
                className={`min-h-[36px] px-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 [word-break:normal] [overflow-wrap:normal] ${last ? (L ? 'text-slate-900' : 'text-white') : txt} ${p.go ? 'cursor-pointer hover:bg-black/5' : ''} ${i === 0 ? 'max-2xl:hidden' : ''}`}>
                {Ic && <Ic className="w-4 h-4 shrink-0" />}<span>{p.label}</span>
              </button>
            </React.Fragment>
          );
        })}
      </nav>
      )}
    </div>
  );
};
