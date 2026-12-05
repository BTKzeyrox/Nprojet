// Filtre en champ fermé : un bouton qui montre le choix actuel, la liste s'ouvre au toucher (feuille soignée, grandes lignes).
// Utilisé par : CalendarView (Vacation, Statut du mois, Congés, Mission). Pour modifier : options = { value, label, icon? }.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';

export interface FilterOption { value: string; label: string; icon?: React.ReactNode }

export const FilterPicker: React.FC<{
  title: string; value: string; options: FilterOption[]; onChange: (v: string) => void; light: boolean; className?: string; testId?: string;
}> = ({ title, value, options, onChange, light, className = '', testId }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const cur = options.find(o => o.value === value) || options[0];
  const active = options[0] && value !== options[0].value;
  const sheet = light ? 'bg-white text-slate-900 border-slate-200' : 'bg-slate-900 text-slate-100 border-slate-700';
  const sub = light ? 'text-slate-500' : 'text-slate-400';
  return (
    <div className={className} data-filter-picker={testId}>
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
        className={`w-full min-h-[44px] rounded-2xl border px-4 py-2 text-sm font-semibold flex items-center gap-2 text-left cursor-pointer transition-colors ${active ? 'border-blue-500 ring-1 ring-blue-500/40' : ''} ${light ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-[#0a1424] border-slate-600 text-white'}`}>
        {cur?.icon}<span className="flex-1 min-w-0 truncate">{cur?.label}</span><ChevronDown className={`w-4 h-4 shrink-0 ${sub}`} />
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[80] bg-black/45 flex items-end sm:items-center justify-center sm:p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-label={title} onClick={e => e.stopPropagation()}
            className={`w-full sm:max-w-sm max-h-[80vh] flex flex-col rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden ${sheet}`}>
            <div className="flex items-center gap-2 px-4 pt-3 pb-2 shrink-0">
              <p className="flex-1 font-bold text-base">{title}</p>
              <button type="button" aria-label="Fermer" onClick={() => setOpen(false)} className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${light ? 'hover:bg-slate-100' : 'hover:bg-white/10'}`}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-4 space-y-1.5" role="listbox">
              {options.map(o => {
                const on = o.value === value;
                return (
                  <button key={o.value} type="button" role="option" aria-selected={on} onClick={() => { onChange(o.value); setOpen(false); }}
                    className={`w-full min-h-[48px] px-3 rounded-2xl flex items-center gap-3 text-left text-sm font-semibold cursor-pointer transition-colors ${on ? (light ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-300' : 'bg-blue-500/15 text-blue-300 ring-1 ring-blue-500/40') : (light ? 'hover:bg-slate-100' : 'hover:bg-white/10')}`}>
                    {o.icon && <span className="w-6 flex justify-center shrink-0">{o.icon}</span>}
                    <span className="flex-1 min-w-0 break-words">{o.label}</span>
                    {on && <Check className="w-5 h-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>, document.body)}
    </div>
  );
};
