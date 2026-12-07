// Choix des pages affichées : présélections, recherche, groupes repliables, cartes avec interrupteur, « cachée pour qui ? », message « Annuler ».
// Utilisé par : views/super/ControlView.tsx (pages d'une entreprise) — seulement le maître de contrôle. Ne sait pas où le texte est gardé : il le rend par onChange.
import React from 'react';
import { LayoutList, Search, ChevronDown, LoaderCircle, LayoutDashboard, ClipboardCheck, History, Briefcase, FileText, Building2, Receipt, Truck, ShoppingCart, Package, Wallet, BarChart3, Compass, LineChart, Gauge, Users, Table2, MessageSquare, Calendar } from 'lucide-react';
import { MENU_ROWS, ALWAYS_SHOWN } from '../utils/menuPages';
import { boutiqueHidden, isBoutique, menuRuleId, parseHidden, parseRules, rulesToCsv, SCOPE_ROLES, type HideRules, type ScopeRole } from '../utils/moduleSwitch';

const ICONS: Record<string, React.ElementType> = {
  dashboard: LayoutDashboard, validations: ClipboardCheck, history: History, 'active-post': Briefcase, grid: FileText, clients: Building2, invoices: Receipt, purchasing: Truck, pos: ShoppingCart, storage: Package, advances: Wallet, stats: BarChart3, direction: Compass, charts: LineChart, performance: Gauge, 'my-performance': Gauge, hr: Users, sheets: Table2, chat: MessageSquare, calendar: Calendar,
};
const ROLE_FR: Record<ScopeRole, [string, string]> = { team_lead: ['Chef d\'équipe', 'Team lead'], employee: ['Employé', 'Operator'], accountant: ['Comptable', 'Accountant'] };

export const PagesPicker: React.FC<{ csv: string; lang: 'fr' | 'en'; onChange: (next: string) => boolean | void; error?: string; saving?: boolean }> = ({ csv, lang, onChange, error, saving = false }) => {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr);
  const [q, setQ] = React.useState('');
  const [openG, setOpenG] = React.useState<Record<string, boolean>>({});
  const [undo, setUndo] = React.useState<{ msg: string; prev: string } | null>(null);
  const undoTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rules = parseRules(csv);
  const hidden = parseHidden(csv);
  /** Rend tout de suite le nouveau texte et propose « Annuler ». */
  const apply = (next: HideRules, msg?: string) => {
    if (saving) return;
    const prev = csv;
    if (onChange(rulesToCsv(next)) === false) return;
    if (msg) { setUndo({ msg, prev }); clearTimeout(undoTimer.current); undoTimer.current = setTimeout(() => setUndo(null), 7000); }
  };
  React.useEffect(() => () => clearTimeout(undoTimer.current), []);
  const doUndo = () => { if (!undo || saving) return; onChange(undo.prev); clearTimeout(undoTimer.current); setUndo(null); };
  const rowName = (id: string) => { for (const g of MENU_ROWS) { const r = g.rows.find(x => x.hide === id); if (r) return t(r.fr, r.en); } return id; };
  const clone = (): HideRules => ({ all: [...rules.all], roles: Object.fromEntries(Object.entries(rules.roles).map(([k, v]) => [k, [...v]])) });
  /** Interrupteur : allumé = affichée pour tous ; éteint = cachée pour tous (ensuite on peut limiter à certains rôles). */
  const toggle = (id: string, on: boolean) => {
    const n = clone(); n.all = n.all.filter(x => x !== id); delete n.roles[id];
    if (!on) n.all.push(id);
    apply(n, on ? t(`« ${rowName(id)} » est de nouveau affichée.`, `"${rowName(id)}" is shown again.`) : t(`« ${rowName(id)} » est cachée.`, `"${rowName(id)}" is hidden.`));
  };
  /** Le réglage du menu est indépendant : ses pages gardent leurs interrupteurs individuels. */
  const toggleMenu = (group: string, on: boolean) => {
    const id = menuRuleId(group); const n = clone(); n.all = n.all.filter(x => x !== id); delete n.roles[id];
    if (!on) n.all.push(id);
    const label = t(MENU_ROWS.find(x => x.group === group)?.fr || group, MENU_ROWS.find(x => x.group === group)?.en || group);
    apply(n, on ? t(`Le menu « ${label} » est de nouveau affiché.`, `The "${label}" menu is shown again.`) : t(`Le menu « ${label} » et toutes ses pages sont désactivés.`, `The "${label}" menu and all its pages are disabled.`));
  };
  /** « Cachée pour qui ? » : Tous, ou une liste de rôles. Tous les rôles cochés = Tous. Plus aucun rôle = page de nouveau affichée. */
  const scope = (id: string, who: 'all' | ScopeRole) => {
    const n = clone(); const wasAll = n.all.includes(id); const cur = n.roles[id] || [];
    n.all = n.all.filter(x => x !== id); delete n.roles[id];
    if (who === 'all') n.all.push(id);
    else {
      const base = wasAll ? [] : cur;
      const next = base.includes(who) ? base.filter(r => r !== who) : [...base, who];
      if (next.length === SCOPE_ROLES.length) n.all.push(id); else if (next.length) n.roles[id] = next;
    }
    apply(n);
  };
  const preset = (ids: string[], msg: string) => apply({ all: ids, roles: {} }, msg);
  const needle = q.trim().toLowerCase();
  const stateOf = (id: string) => rules.all.includes(id) ? 'all' : rules.roles[id] ? 'roles' : 'shown';
  const pill = (on: boolean) => `flex-1 min-h-[44px] px-3 rounded-lg text-sm font-semibold border cursor-pointer ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white/5 text-slate-200 border-slate-600'}`;

  return (
    <div className="space-y-4" data-pages-picker>
      {saving && <p role="status" data-pages-saving className="flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-sm text-sky-200"><LoaderCircle className="w-4 h-4 shrink-0 animate-spin" />{t('Enregistrement…', 'Saving…')}</p>}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-300">{t('Préréglage', 'Preset')}</p>
        <div className="flex gap-2">
          <button type="button" disabled={saving} data-boutique-btn="off" aria-pressed={hidden.length === 0 && !Object.keys(rules.roles).length} onClick={() => preset([], t('Toutes les pages sont affichées.', 'All pages are shown.'))} className={`${pill(hidden.length === 0 && !Object.keys(rules.roles).length)} disabled:opacity-50 disabled:cursor-wait`}>{t('Tout montrer', 'Show all')}</button>
          <button type="button" disabled={saving} data-boutique-btn="on" aria-pressed={isBoutique(hidden.join(','))} onClick={() => { const ids = parseHidden(boutiqueHidden()); preset(ids, t(`Préréglage Boutique : ${ids.length} pages cachées.`, `Shop preset: ${ids.length} pages hidden.`)); }} className={`${pill(isBoutique(hidden.join(',')))} disabled:opacity-50 disabled:cursor-wait`}>{t('Boutique', 'Shop')}</button>
        </div>
        <p className="text-[11px] text-slate-400">{t('« Boutique » garde Stock, Clients, Argent et Messages.', '"Shop" keeps Stock, Clients, Money and Messages.')}</p>
      </div>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input value={q} onChange={e => setQ(e.target.value)} data-menu-pages-search placeholder={t('Chercher une page…', 'Find a page…')} aria-label={t('Chercher une page', 'Find a page')} className="w-full h-11 pl-9 pr-3 rounded-xl bg-white/5 border border-slate-600 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500" />
      </div>
      <div className="space-y-2">
        {MENU_ROWS.map(g => {
          const rows = g.rows.filter(r => !needle || `${r.fr} ${r.en}`.toLowerCase().includes(needle));
          if (!rows.length) return null;
          const shownCount = g.rows.filter(r => stateOf(r.hide) === 'shown').length;
          const groupId = menuRuleId(g.group); const noMenuSwitch = g.group === 'operator' || g.group === 'other' || g.group === 'features'; const menuDisabled = !noMenuSwitch && rules.all.includes(groupId);
          const open = needle ? true : !!openG[g.group];
          return (
            <fieldset key={g.group} className="rounded-xl border border-slate-700/80 overflow-hidden" data-menu-pages-group={g.group} data-menu-disabled={menuDisabled ? 'true' : 'false'}>
              <legend className="sr-only">{t(g.fr, g.en)}</legend>
              <div className="min-h-[48px] px-3 flex items-center gap-2 bg-white/5">
                <button type="button" aria-expanded={open} data-menu-group-toggle={g.group} onClick={() => setOpenG(o => ({ ...o, [g.group]: !open }))} className="flex-1 min-h-[48px] flex items-center justify-between gap-2 cursor-pointer text-left">
                  <span className="text-sm font-bold text-slate-100">{t(g.fr, g.en)}</span>
                  <span className="flex items-center gap-2 text-[11px] font-mono text-slate-400" data-menu-group-count>{shownCount}/{g.rows.length} {t('pages affichées', 'pages shown')}<ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} /></span>
                </button>
                {!noMenuSwitch && <button type="button" disabled={saving} role="switch" aria-checked={!menuDisabled} aria-label={t(`Menu ${g.fr}`, `${g.en} menu`)} data-menu-toggle={g.group} onClick={() => toggleMenu(g.group, menuDisabled)} className={`relative shrink-0 w-14 h-8 rounded-full transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60 ${menuDisabled ? 'bg-slate-600' : 'bg-emerald-500'}`}>
                  <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${menuDisabled ? '' : 'translate-x-6'}`} />
                </button>}
              </div>
              {g.group === 'settings' && !menuDisabled && <p data-settings-warning className="px-3 py-2 text-[11px] text-amber-300 bg-amber-500/5">{t('Attention : si Réglages est caché, l\'administrateur de l\'entreprise ne peut plus changer ses réglages. Tu peux le rendre ici.', 'Careful: if Settings is hidden, the company admin can no longer change their settings. You can show it again here.')}</p>}
              {menuDisabled && <p className="px-3 py-2 text-[11px] text-amber-300 bg-amber-500/5">{t('Menu et pages désactivés. Les réglages individuels des pages sont conservés.', 'Menu and pages disabled. Individual page settings are preserved.')}</p>}
              {open && <div className="p-2 space-y-2">
                {rows.map(r => {
                  const st = stateOf(r.hide); const Ic = ICONS[r.hide] || LayoutList; const on = st === 'shown';
                  const who = st === 'roles' ? rules.roles[r.hide] : [];
                  return (
                    <div key={r.hide} data-menu-page-card={r.hide} data-state={st} className={`rounded-xl border p-3 ${on ? 'border-slate-700 bg-[#0b121b]' : 'border-amber-500/30 bg-amber-500/5 opacity-90'}`}>
                      <div className="flex items-center gap-3">
                        <span className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${on ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/50 text-slate-400'}`}><Ic className="w-5 h-5" /></span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm font-semibold truncate ${on ? 'text-slate-100' : 'text-slate-300'}`}>{t(r.fr, r.en)}</span>
                          {!on && <span className="block text-[11px] font-mono text-amber-300">{st === 'all' ? t('Cachée pour tous', 'Hidden for everyone') : t('Cachée : ', 'Hidden: ') + who.map(w => t(ROLE_FR[w][0], ROLE_FR[w][1])).join(', ')}</span>}
                        </span>
                        <button type="button" disabled={saving} role="switch" aria-checked={on} aria-label={t(r.fr, r.en)} data-menu-page={r.hide} onClick={() => toggle(r.hide, !on)} className={`relative shrink-0 w-14 h-8 rounded-full transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60 ${on ? 'bg-emerald-500' : 'bg-slate-600'}`}>
                          <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : ''}`} />
                        </button>
                      </div>
                      {!on && (
                        <div className="mt-2.5 pl-12" data-menu-scope={r.hide}>
                          <p className="text-[11px] text-slate-400 mb-1">{t('Cachée pour qui ?', 'Hidden for whom?')}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {([['all', t('Tous', 'Everyone')], ...SCOPE_ROLES.map(x => [x, t(ROLE_FR[x][0], ROLE_FR[x][1])] as const)] as const).map(([k, label]) => {
                              const sel = k === 'all' ? st === 'all' : who.includes(k as ScopeRole);
                              return <button key={k} type="button" disabled={saving} aria-pressed={sel} data-scope-btn={k} onClick={() => scope(r.hide, k as 'all' | ScopeRole)} className={`min-h-[36px] px-3 rounded-full text-xs font-semibold border cursor-pointer disabled:cursor-wait disabled:opacity-50 ${sel ? 'bg-amber-500 text-slate-900 border-amber-500' : 'bg-white/5 text-slate-200 border-slate-600'}`}>{label}</button>;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>}
            </fieldset>
          );
        })}
        {needle && !MENU_ROWS.some(g => g.rows.some(r => `${r.fr} ${r.en}`.toLowerCase().includes(needle))) && <p className="text-sm text-slate-400">{t('Aucune page ne correspond.', 'No page matches.')}</p>}
      </div>
      <p className="text-[11px] text-slate-400">{t(`Toujours affichées : ${ALWAYS_SHOWN.fr}.`, `Always shown: ${ALWAYS_SHOWN.en}.`)}</p>
      {error && <p className="text-sm text-rose-300" role="alert">{error}</p>}
      {undo && (
        <div role="status" data-menu-undo className="sticky bottom-3 flex items-center justify-between gap-3 rounded-xl bg-slate-800 border border-slate-600 px-3 py-2.5 shadow-xl">
          <span className="text-sm text-slate-100">{undo.msg}</span>
          <button type="button" disabled={saving} data-menu-undo-btn onClick={doUndo} className="shrink-0 min-h-[36px] px-3 rounded-lg bg-emerald-600 text-white text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-wait">{t('Annuler', 'Undo')}</button>
        </div>
      )}
    </div>
  );
};
