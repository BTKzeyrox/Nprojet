// Contrôle de l'interrupteur de modules (pages cachées), sans réseau.
// Lancer : npm run check:modules
import fs from 'node:fs';
import { HIDEABLE_MODULES, parseHidden, hiddenToCsv, isViewHidden, parseRules, rulesToCsv } from '../src/utils/moduleSwitch';
import { cleanCompany, companyForEmployee, COMPANY_DEFAULTS } from '../src/utils/companyRules';
const r = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let ok = 0, bad = 0;
const t = (n: string, c: boolean) => { if (c) ok++; else { bad++; console.log('ECHEC ' + n); } };
t('rien de caché au départ', parseHidden(COMPANY_DEFAULTS.modules.hidden).length === 0);
t('actualités, réglages, santé, erreurs, équipe : jamais cachables', ['feed', 'settings', 'health', 'errors', 'employees', 'profile'].every(id => !HIDEABLE_MODULES.some(m => m.id === id)));
t('liste nettoyée : inconnus, doublons, espaces', hiddenToCsv(['chat', ' chat ', 'xx', 'feed', 'stats']) === 'chat,stats' && parseHidden(' chat , ,feed,stats,chat ').join() === 'chat,stats');
t('valeur étrangère ignorée', parseHidden(undefined).length === 0 && parseHidden(5).length === 0 && parseHidden({}).length === 0);
t('page cachée / visible', isViewHidden('chat,stats', 'chat') && !isViewHidden('chat,stats', 'feed') && !isViewHidden('', 'chat'));
const c = cleanCompany({ modules: { hidden: 'chat,stats' } });
t('les Conditions gardent la liste', c.errors.length === 0 && c.value.modules.hidden === 'chat,stats');
t('liste trop longue refusée', cleanCompany({ modules: { hidden: 'a'.repeat(901) } }).errors.includes('modules.hidden'));
t('un opérateur reçoit la liste (sans argent)', companyForEmployee(c.value).modules?.hidden === 'chat,stats');
const side = r('src/components/Sidebar.tsx'), app = r('src/App.tsx'), cc = r('src/components/CompanyConditions.tsx');
t('menu : les pages cachées disparaissent', /!isViewHidden\(readCompany\(db\.getSettings\(\)\.company\)\.modules\.hidden, it\.id, currentUser\.role\)/.test(side));
t('page cachée ouverte = retour aux Actualités (le Tableau de bord, séparé du menu depuis le 20/11, n\'est jamais caché)', /if \(activeView !== 'dashboard' && isViewHidden\(hiddenPages, activeView, currentUser\?\.role\)\) setActiveView\('feed'\)/.test(app));
const mp = r('src/components/PagesPicker.tsx'), mc = r('src/components/MenuModeCard.tsx'), sv = r('src/views/admin/SettingsView.tsx'), ctl = r('src/views/super/ControlView.tsx'), srv0 = r('supabase/functions/df-api/index.ts');
t('pages affichées : plus dans les Réglages de l\'admin ; seul le maître les règle dans Contrôle ; le serveur refuse tout changement par un admin d\'entreprise', !/PagesPicker|MenuPagesCard/.test(sv) && !/PagesPicker/.test(mc) && /<MenuModeCard \/>/.test(sv) && /ADMIN_GROUPS\.map/.test(r('src/utils/menuPages.ts')) && /MENU_ROWS\.map/.test(mp) && /role="switch"/.test(mp) && /<PagesPicker/.test(ctl) && /if \(!isSuperUser\(me\)\) value\.modules = base\.modules;/.test(srv0));
t('conditions : la copie des pages cachées ne remplace jamais la valeur enregistrée', /hidden: readCompany\(db\.getSettings\(\)\.company\)\.modules\.hidden/.test(cc) && !/sec\.id === 'modules'/.test(cc));
t('serveur : même champ modules.hidden et envoyé aux opérateurs', /modules: \{ hidden: \{ t: "text", max: 900 \} \}/.test(r('supabase/functions/df-api/index.ts')) && /modules: full\.modules \}/.test(r('supabase/functions/df-api/index.ts')));

// Cachée seulement pour certains rôles : « id@role+role »
t('rôle : cachée pour l\'opérateur seulement', isViewHidden('clients@employee', 'clients', 'employee') && !isViewHidden('clients@employee', 'clients', 'accountant') && !isViewHidden('clients@employee', 'clients'));
t('rôle : l\'admin voit tout sauf « pour tous »', !isViewHidden('clients@employee+accountant', 'clients', 'admin') && isViewHidden('clients', 'clients', 'admin'));
t('rôle : aller-retour du texte', rulesToCsv(parseRules('pos,clients@employee+accountant,hr@team_lead')) === 'pos,clients@employee+accountant,hr@team_lead');
t('rôle : « pour tous » l\'emporte', rulesToCsv(parseRules('clients,clients@employee')) === 'clients');
t('rôle : rôle ou page inconnus ignorés', rulesToCsv(parseRules('clients@boss,zzz@employee,pos@employee')) === 'pos@employee');
t('rôle : ancien format inchangé', parseHidden('clients,pos').join() === 'clients,pos' && parseHidden('clients@employee').length === 0);
t('rôle : texte accepté par la validation', cleanCompany({ modules: { hidden: 'clients@employee+accountant,pos' } }).errors.length === 0);
console.log(`${ok}/${ok + bad} contrôles OK`);
process.exit(bad ? 1 : 0);
