// Parcours de bienvenue du responsable : questions, réglages, étapes et rappels.
// Utilisé par : AssistantChat dans le fil de la Messagerie.
// Pour modifier : ajuster les questions/étapes ici et garder les règles dans startAssistant/companyRules.
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, Check, ChevronRight, ExternalLink, Sparkles } from 'lucide-react';
import { db } from '../db/store';
import { useApp } from '../context/AppContext';
import { cleanCompany, readCompany } from '../utils/companyRules';
import { BUSINESS_MODELS, PAY_MODES, PAY_LABEL, type PayMode } from '../utils/workTypes';
import { defaultPayFor, startPatch, LATE_RULES, type Answers } from '../utils/startAssistant';
import { todayMada } from '../utils/stats';
import { remSave } from '../utils/remindersState';

const PROGRESS_KEY = (uid: string) => `df_welcome_progress_${uid}`;
const CLOSED_KEY = (uid: string) => `df_welcome_closed_${uid}`;
const LATE_TEXT: Record<string, [string, string]> = {
  never: ['Le retard est noté, sans retenue automatique.', 'Lateness is recorded, with no automatic deduction.'],
  per_minute: ['Retenue par minute (paie par jour).', 'Deduct per minute (day pay).'],
  per_15: ['Retenue par tranche de 15 minutes.', 'Deduct per 15-minute block.'],
};
type StepState = 'todo' | 'doing' | 'done';
type Marks = Record<string, StepState>;
const readMarks = (uid: string): Marks => { try { const x = JSON.parse(localStorage.getItem(PROGRESS_KEY(uid)) || '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
const saveMarks = (uid: string, x: Marks) => { try { localStorage.setItem(PROGRESS_KEY(uid), JSON.stringify(x)); } catch { /* la progression reste en mémoire */ } };
const tomorrowMada = () => new Date(Date.parse(`${todayMada()}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);

export const WelcomeJourney: React.FC<{ userId: string; onNavigate?: (view: string) => void }> = ({ userId, onNavigate }) => {
  const { theme, lang } = useApp();
  const en = lang === 'en'; const t = (fr: string, eng: string) => en ? eng : fr; const light = theme === 'light';
  const [tick, setTick] = useState(0);
  const company = useMemo(() => readCompany(db.getSettings().company), [tick]);
  const modelSet = !!company.work.business_model;
  const [closed, setClosed] = useState(() => { try { return localStorage.getItem(CLOSED_KEY(userId)) === '1'; } catch { return false; } });
  const [editing, setEditing] = useState(!modelSet);
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answers>(() => ({
    business_model: modelSet ? company.work.business_model || undefined : undefined,
    pay_default: modelSet ? company.work.pay_default || undefined : undefined,
    employee_entry: modelSet ? company.work.employee_entry : undefined,
    late_rule: modelSet ? company.work.late_rule || 'never' : undefined,
  }));
  const [marks, setMarks] = useState<Marks>(() => readMarks(userId));
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => db.subscribe(() => setTick(x => x + 1)), []);
  useEffect(() => { if (modelSet && editing && step === 0 && !answers.business_model) setAnswers(a => ({ ...a, business_model: company.work.business_model, pay_default: company.work.pay_default, employee_entry: company.work.employee_entry, late_rule: company.work.late_rule })); }, [modelSet, editing, step, answers.business_model, company.work]);

  if (closed) return <button type="button" onClick={() => { try { localStorage.removeItem(CLOSED_KEY(userId)); } catch { /* ignore */ } setClosed(false); }} className="mx-auto my-2 min-h-[38px] px-3 rounded-full border border-sky-500/50 text-sky-700 dark:text-sky-200 text-xs font-semibold">{t('Ouvrir le parcours de bienvenue', 'Open the welcome guide')}</button>;

  const isAdmin = db.getCurrentUser()?.role === 'admin';
  if (!isAdmin) return null;
  const users = db.getUsers().filter(u => u.role === 'employee' || u.role === 'team_lead');
  const hasWorkEntry = db.getPosts().length > 0;
  const model = BUSINESS_MODELS.find(m => m.id === answers.business_model);
  const opt = (on: boolean) => `w-full text-left min-h-[44px] px-3 py-2 rounded-xl border text-sm cursor-pointer ${on ? 'bg-emerald-600 border-emerald-600 text-white' : light ? 'bg-white border-slate-300 text-slate-800' : 'bg-slate-800 border-slate-600 text-slate-100'}`;
  const patchMark = (id: string, state: StepState) => setMarks(prev => { const next = { ...prev, [id]: state }; saveMarks(userId, next); return next; });
  const jump = (view: string, tab?: string) => { if (view === 'settings' && tab) { try { sessionStorage.setItem('df_settings_tab', tab); } catch { /* ignore */ } } patchMark(view === 'employees' ? 'team' : view === 'worksheet' ? 'first-work' : view === 'settings' ? 'work-types' : 'optional', 'doing'); onNavigate?.(view); };
  const apply = () => {
    const p = startPatch(answers);
    if (!p.ok) { setError(t('Il manque une réponse. Reviens aux questions indiquées.', 'An answer is missing. Return to the unanswered question.')); return; }
    const current = readCompany(db.getSettings().company);
    const result = cleanCompany({ ...current, work: { ...current.work, ...p.work } }, current);
    if (result.errors.length) { setError(t('Ces réglages n’ont pas été enregistrés : ', 'These settings were not saved: ') + result.errors.join(', ')); return; }
    db.updateSettings({ company: result.value });
    patchMark('config', 'done'); setEditing(false); setStep(0); setError(''); setMessage(t('Réglages enregistrés et envoyés aux autres pages de l’entreprise.', 'Settings saved and synced to the company pages.'));
  };
  const createReminder = async () => {
    setBusy(true); setMessage('');
    const r = await remSave({ type: 'checklist', title: t('Vérifier le démarrage de l’entreprise', 'Review company setup'), date: tomorrowMada(), time: '09:00', all_day: false, priority: 'normal', status: 'todo', note: t('Revoir les employés, les types de travail et la première saisie.', 'Review employees, work types and the first work entry.'), subtasks: [], repeat: { freq: 'none', until: '' }, shared: false, fires: [{ id: 'welcome', k: 'at' }], created_ms: Date.now() });
    setBusy(false);
    if (r.ok) { patchMark('reminder', 'done'); setMessage(t('Rappel ajouté au Calendrier pour demain à 9 h.', 'Reminder added to Calendar for tomorrow at 9 a.m.')); }
    else setMessage(t(`Rappel non créé${r.error ? ` : ${r.error}` : '.'}`, `Reminder not created${r.error ? `: ${r.error}` : '.'}`));
  };
  const todo = [
    { id: 'config', title: t('Choisir l’activité et les règles de départ', 'Choose the business and starting rules'), done: modelSet, view: 'setup', hint: t('Quatre questions courtes. Rien ne change avant votre confirmation.', 'Four short questions. Nothing changes until you confirm.') },
    { id: 'team', title: t('Ajouter les employés et les chefs d’équipe', 'Add employees and team leads'), done: users.length > 0, view: 'employees', hint: t('Créez les comptes de votre équipe pour qu’ils puissent se connecter.', 'Create your team’s accounts so they can sign in.') },
    { id: 'work-types', title: t('Vérifier les types de travail et la paie', 'Review work types and pay'), done: marks['work-types'] === 'done', view: 'settings', hint: t('Regardez les types de travail et le prix de chacun.', 'Check the work types and the price of each.') },
    { id: 'first-work', title: t('Préparer une première saisie de travail', 'Prepare the first work entry'), done: hasWorkEntry, view: 'worksheet', hint: t('Saisissez un premier travail pour voir les chiffres apparaître.', 'Enter a first piece of work to see the figures appear.') },
    { id: 'optional', title: t('Clients et stock, seulement si utiles', 'Clients and stock, only if needed'), done: marks.optional === 'done', view: 'optional', hint: t('À activer seulement si votre activité en a besoin.', 'Only if your business needs them.') },
    { id: 'reminder', title: t('Programmer un rappel de vérification', 'Set a review reminder'), done: marks.reminder === 'done', view: 'reminder', hint: t('Un rappel dans le Calendrier pour revoir le démarrage.', 'A Calendar reminder to review the setup.') },
  ];
  const complete = todo.filter(x => x.done).length;
  const firstOpen = todo.findIndex(x => !x.done);
  const idx = focus ?? (firstOpen < 0 ? 0 : firstOpen);
  const cur = todo[idx];
  const panel = light ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#101d2a] border-slate-700 text-slate-100';
  const muted = light ? 'text-slate-600' : 'text-slate-300';
  const main = 'min-h-[44px] px-4 rounded-xl bg-sky-600 text-white text-sm font-semibold inline-flex items-center gap-1.5';
  const link = 'min-h-[40px] px-2.5 rounded-lg border border-sky-500/50 text-sky-700 dark:text-sky-200 text-xs font-semibold inline-flex items-center gap-1';

  return <section data-welcome-journey className={`mx-1 my-2 rounded-2xl border p-3 space-y-3 ${panel}`} aria-label={t('Parcours d’accueil', 'Welcome journey')}>
    <div className="flex items-start gap-2">
      <span className="w-9 h-9 rounded-xl bg-sky-600/15 text-sky-500 flex items-center justify-center shrink-0"><Sparkles className="w-5 h-5" /></span>
      <div className="min-w-0 flex-1"><h2 className="font-bold text-sm">{t('Bienvenue dans Nprojet', 'Welcome to Nprojet')}</h2><p className={`text-xs mt-0.5 ${muted}`}>{t('Je vous guide étape par étape. Vos choix de règles sont enregistrés avant d’être appliqués.', 'I’ll guide you step by step. Rule changes are previewed before they are applied.')}</p></div>
      <button type="button" onClick={() => { try { localStorage.setItem(CLOSED_KEY(userId), '1'); } catch { /* ignore */ } setClosed(true); }} className={`min-h-[36px] px-2 text-xs ${muted}`} aria-label={t('Masquer le parcours', 'Hide guide')}>×</button>
    </div>

    <div data-welcome-steps className={`rounded-xl p-3 space-y-3 ${light ? 'bg-slate-50' : 'bg-white/5'}`}>
      <div className="flex items-center justify-between gap-2"><strong className="text-xs">{complete === todo.length ? t('Tout est prêt', 'All set') : `${t('Étape', 'Step')} ${idx + 1}/${todo.length}`}</strong><span className={`text-[11px] ${muted}`}>{complete}/{todo.length} {t('faites', 'done')}</span></div>
      <div className="flex gap-1.5" role="tablist" aria-label={t('Étapes de démarrage', 'Getting started')}>
        {todo.map((item, i) => <button key={item.id} type="button" role="tab" aria-selected={i === idx} aria-label={item.title} onClick={() => setFocus(i)} className="flex-1 min-h-[24px] flex items-center"><span className={`block w-full h-1.5 rounded-full ${item.done ? 'bg-emerald-500' : i === idx ? 'bg-amber-500' : light ? 'bg-slate-300' : 'bg-white/20'}`} /></button>)}
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-bold flex items-start gap-1.5">{cur.done && <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" aria-label={t('Faite', 'Done')} />}<span>{cur.title}</span></h3>
        <p className={`text-xs ${muted}`}>{cur.hint}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {cur.view === 'setup' ? <button type="button" onClick={() => { setEditing(true); setStep(0); setMessage(''); }} className={main}>{t(modelSet ? 'Modifier' : 'Commencer', modelSet ? 'Edit' : 'Start')}<ChevronRight className="w-4 h-4" /></button>
          : cur.view === 'reminder' ? <button type="button" disabled={busy || cur.done} onClick={() => void createReminder()} className={`${main} disabled:opacity-50`}><Bell className="w-4 h-4" />{cur.done ? t('Rappel ajouté', 'Reminder added') : t('Me rappeler demain à 9 h', 'Remind me tomorrow at 9 a.m.')}</button>
          : cur.view === 'optional' ? <><button type="button" onClick={() => jump('clients')} className={main}>{t('Clients', 'Clients')}<ExternalLink className="w-3.5 h-3.5" /></button><button type="button" onClick={() => jump('storage')} className={main}>{t('Stock', 'Stock')}<ExternalLink className="w-3.5 h-3.5" /></button></>
          : <button type="button" onClick={() => jump(cur.view, cur.view === 'settings' ? 'company' : undefined)} className={main}>{cur.view === 'employees' ? t('Ouvrir Équipe', 'Open Team') : cur.view === 'worksheet' ? t('Ouvrir la feuille', 'Open daily sheet') : t('Ouvrir Réglages', 'Open Settings')}<ChevronRight className="w-4 h-4" /></button>}
        {(cur.id === 'work-types' || cur.id === 'optional') && !cur.done && <button type="button" onClick={() => { patchMark(cur.id, 'done'); setFocus(Math.min(idx + 1, todo.length - 1)); }} className={link}>{cur.id === 'optional' ? t('Inutile pour moi', 'Not needed') : t('C’est fait', 'Done')}</button>}
      </div>
      <div className="flex items-center justify-between">
        <button type="button" disabled={idx === 0} onClick={() => setFocus(idx - 1)} className={`${link} disabled:opacity-40`}><ArrowLeft className="w-3.5 h-3.5" />{t('Avant', 'Back')}</button>
        <button type="button" disabled={idx >= todo.length - 1} onClick={() => setFocus(idx + 1)} className={`${link} disabled:opacity-40`}>{t('Passer', 'Skip')}<ArrowRight className="w-3.5 h-3.5" /></button>
      </div>
    </div>

    {editing && <div data-welcome-wizard className={`rounded-xl border p-2.5 space-y-2 ${light ? 'border-slate-200' : 'border-white/10'}`}>
      <div className="flex items-center justify-between gap-2"><strong className="text-xs">{step < 4 ? `${t('Question', 'Question')} ${step + 1}/4` : t('Vérifier avant d’appliquer', 'Review before applying')}</strong><span className={`text-[11px] ${muted}`}>{t('Rien ne change avant confirmation.', 'Nothing changes until you confirm.')}</span></div>
      <div className="grid grid-cols-4 gap-1">{[0, 1, 2, 3].map(n => <button key={n} type="button" onClick={() => { setStep(n); setError(''); }} aria-current={step === n ? 'step' : undefined} className={`min-h-[34px] rounded-lg border text-xs ${step === n ? 'bg-sky-600 text-white border-sky-600' : light ? 'bg-white border-slate-300' : 'bg-white/5 border-white/15'}`}>{n + 1}</button>)}</div>
      {step === 0 && <div className="space-y-1.5"><p className="text-sm font-semibold">{t('Quelle activité ressemble le plus à votre entreprise ?', 'Which activity is closest to your business?')}</p>{BUSINESS_MODELS.map(m => <button key={m.id} type="button" aria-pressed={answers.business_model === m.id} onClick={() => setAnswers(a => ({ ...a, business_model: m.id }))} className={opt(answers.business_model === m.id)}><strong>{en ? m.name.en : m.name.fr}</strong><span className="block text-xs opacity-80">{en ? m.about.en : m.about.fr}</span></button>)}</div>}
      {step === 1 && <div className="space-y-1.5"><p className="text-sm font-semibold">{t('Comment payez-vous le plus souvent ?', 'How do you usually pay?')}</p><p className={`text-xs ${muted}`}>{t('C’est le choix par défaut. Chaque employé peut avoir son propre mode dans sa fiche.', 'This is the default. Each employee can have a different mode in their profile.')}</p>{model && <p className={`text-xs ${muted}`}>{t('Suggestion pour ce profil : ', 'Suggested for this profile: ')}{en ? PAY_LABEL[defaultPayFor(model.id)].en : PAY_LABEL[defaultPayFor(model.id)].fr}</p>}{PAY_MODES.map(m => <button key={m} type="button" aria-pressed={answers.pay_default === m} onClick={() => setAnswers(a => ({ ...a, pay_default: m }))} className={opt(answers.pay_default === m)}>{en ? PAY_LABEL[m].en : PAY_LABEL[m].fr}</button>)}</div>}
      {step === 2 && <div className="space-y-1.5"><p className="text-sm font-semibold">{t('Qui saisit le travail fait par l’équipe ?', 'Who enters the team’s work?')}</p><p className={`text-xs ${muted}`}>{t('Les envois hors réseau attendent la validation du responsable ou du chef d’équipe avant de compter.', 'Offline entries wait for manager or team-lead approval before they count.')}</p><button type="button" aria-pressed={answers.employee_entry === true} onClick={() => setAnswers(a => ({ ...a, employee_entry: true }))} className={opt(answers.employee_entry === true)}>{t('L’employé saisit dans son appli, même hors réseau', 'Employees enter it in the app, even offline')}</button><button type="button" aria-pressed={answers.employee_entry === false} onClick={() => setAnswers(a => ({ ...a, employee_entry: false }))} className={opt(answers.employee_entry === false)}>{t('Le chef d’équipe ou le responsable saisit', 'The team lead or manager enters it')}</button></div>}
      {step === 3 && <div className="space-y-1.5"><p className="text-sm font-semibold">{t('Comment traiter les retards pour la paie ?', 'How should lateness affect pay?')}</p>{LATE_RULES.map(r => <button key={r} type="button" aria-pressed={answers.late_rule === r} onClick={() => setAnswers(a => ({ ...a, late_rule: r }))} className={opt(answers.late_rule === r)}>{en ? LATE_TEXT[r][1] : LATE_TEXT[r][0]}</button>)}</div>}
      {step === 4 && <ul data-welcome-summary className="space-y-1 text-xs"><li>{t('Activité', 'Business')}: <strong>{model ? (en ? model.name.en : model.name.fr) : '—'}</strong></li><li>{t('Paie par défaut', 'Default pay')}: <strong>{answers.pay_default && (PAY_LABEL[answers.pay_default as PayMode] ? (en ? PAY_LABEL[answers.pay_default as PayMode].en : PAY_LABEL[answers.pay_default as PayMode].fr) : answers.pay_default)}</strong></li><li>{t('Saisie', 'Entry')}: <strong>{answers.employee_entry ? t('par l’employé', 'by employee') : t('par le responsable ou chef', 'by manager or team lead')}</strong></li><li>{t('Retard', 'Lateness')}: <strong>{en ? LATE_TEXT[answers.late_rule || 'never'][1] : LATE_TEXT[answers.late_rule || 'never'][0]}</strong></li><li className={muted}>{t('Les tarifs individuels, congés et autres options restent modifiables dans Réglages et les fiches employés.', 'Individual rates, leave and other options remain editable in Settings and employee profiles.')}</li></ul>}
      {error && <p role="alert" className="text-xs text-rose-500">{error}</p>}
      <div className="flex justify-between gap-2"><button type="button" disabled={step === 0} onClick={() => { setStep(n => n - 1); setError(''); }} className={`min-h-[40px] px-2.5 rounded-lg border text-xs disabled:opacity-40 ${light ? 'border-slate-300' : 'border-white/20'}`}><ArrowLeft className="inline w-3.5 h-3.5 mr-1" />{t('Retour', 'Back')}</button>{step < 4 ? <button type="button" disabled={(step === 0 && !answers.business_model) || (step === 1 && !answers.pay_default) || (step === 2 && typeof answers.employee_entry !== 'boolean') || (step === 3 && !answers.late_rule)} onClick={() => { setStep(n => n + 1); setError(''); }} className="min-h-[40px] px-3 rounded-lg bg-sky-600 text-white text-xs font-semibold disabled:opacity-40">{t('Suivant', 'Next')}<ArrowRight className="inline w-3.5 h-3.5 ml-1" /></button> : <button type="button" onClick={apply} className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold"><Check className="inline w-3.5 h-3.5 mr-1" />{t('Confirmer et synchroniser', 'Confirm and sync')}</button>}</div>
    </div>}
    {message && <p role="status" className={`text-xs ${message.startsWith(t('Rappel non créé', 'Reminder not created')) ? 'text-rose-500' : 'text-emerald-600'}`}>{message}</p>}
  </section>;
};
