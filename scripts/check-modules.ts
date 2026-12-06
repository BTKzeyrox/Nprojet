// Contrôle de l'interrupteur de modules (pages cachées), sans réseau.
// Lancer : npm run check:modules
import fs from 'node:fs';
import { HIDEABLE_MODULES, HIDEABLE_MENU_GROUPS, menuRuleId, parseHidden, hiddenToCsv, isViewHidden, parseRules, rulesToCsv } from '../src/utils/moduleSwitch';
import { cleanCompany, companyForEmployee, COMPANY_DEFAULTS } from '../src/utils/companyRules';
const r = (p: string) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let ok = 0, bad = 0;
const t = (n: string, c: boolean) => { if (c) ok++; else { bad++; console.log('ECHEC ' + n); } };
t('rien de caché au départ', parseHidden(COMPANY_DEFAULTS.modules.hidden).length === 0);
t('profil : jamais cachable ; actualités, réglages, employés, trésorerie, comptabilité, tableau de bord, direction, santé, erreurs, sécurité : le maître peut les cacher', ['profile'].every(id => !HIDEABLE_MODULES.some(m => m.id === id)) && ['feed', 'settings', 'employees', 'treasury', 'accounting', 'dashboard', 'direction', 'health', 'errors', 'security'].every(id => HIDEABLE_MODULES.some(m => m.id === id)));
t('liste nettoyée : inconnus, doublons, espaces', hiddenToCsv(['chat', ' chat ', 'xx', 'profile', 'stats']) === 'chat,stats' && parseHidden(' chat , ,profile,stats,chat ').join() === 'chat,stats');
t('valeur étrangère ignorée', parseHidden(undefined).length === 0 && parseHidden(5).length === 0 && parseHidden({}).length === 0);
t('page cachée / visible', isViewHidden('chat,stats', 'chat') && !isViewHidden('chat,stats', 'feed') && !isViewHidden('', 'chat'));
const c = cleanCompany({ modules: { hidden: 'chat,stats' } });
t('les Conditions gardent la liste', c.errors.length === 0 && c.value.modules.hidden === 'chat,stats');
t('liste trop longue refusée', cleanCompany({ modules: { hidden: 'a'.repeat(901) } }).errors.includes('modules.hidden'));
t('un opérateur reçoit la liste (sans argent)', companyForEmployee(c.value).modules?.hidden === 'chat,stats');
const side = r('src/components/Sidebar.tsx'), app = r('src/App.tsx'), cc = r('src/components/CompanyConditions.tsx');
t('menu : les pages cachées disparaissent', /!isViewHidden\(readCompany\(db\.getSettings\(\)\.company\)\.modules\.hidden, it\.id, currentUser\.role\)/.test(side));
t('droits par rôle : les nouvelles pages se cachent aussi « seulement pour un rôle » (chef d\'équipe, employé, comptable) ; l\'administrateur les garde', isViewHidden('feed,treasury@accountant,dashboard@employee+team_lead,settings-team@employee', 'dashboard', 'employee') && isViewHidden('treasury@accountant', 'treasury', 'accountant') && !isViewHidden('treasury@accountant', 'treasury', 'admin') && !isViewHidden('dashboard@employee', 'dashboard', 'accountant') && isViewHidden('feed', 'feed', 'team_lead') && parseRules('health@employee,errors@team_lead+accountant').roles.errors?.length === 2);
t('page ou menu caché ouvert = retour à la première page visible (même le Tableau de bord)', /if \(isViewHidden\(hiddenPages, activeView, currentUser\?\.role, group\)\) \{ const home = firstVisibleView\(/.test(app));
const mp = r('src/components/PagesPicker.tsx'), sv = r('src/views/admin/SettingsView.tsx'), ctl = r('src/views/super/ControlView.tsx'), srv0 = r('supabase/functions/df-api/index.ts');
t('réglages : le maître cache chaque onglet (Général, Équipe, Missions, Conditions, Performance)', ['general', 'team', 'missions', 'company', 'performance'].every(x => HIDEABLE_MODULES.some(m => m.id === 'settings-' + x) && r('src/utils/menuPages.ts').includes("hide: 'settings-" + x + "'")) && /isViewHidden\(hiddenTabs, `settings-\$\{id\}`/.test(sv) && /shownTabs\.map/.test(sv));
t('réglages : onglets cachés = jamais affichés, et le premier onglet permis s\'ouvre', isViewHidden('settings-team,settings-company', 'settings-team', 'admin') && !isViewHidden('settings-team', 'settings-general', 'admin') && /shownTabs\[0\]/.test(sv));
t('pages affichées : plus dans les Réglages de l\'admin ; seul le maître les règle dans Contrôle ; le serveur refuse tout changement par un admin d\'entreprise', !/PagesPicker|MenuPagesCard/.test(sv) && !/MenuModeCard/.test(sv) && /ADMIN_GROUPS\.map/.test(r('src/utils/menuPages.ts')) && /MENU_ROWS\.map/.test(mp) && /role="switch"/.test(mp) && /<PagesPicker/.test(ctl) && /if \(!isSuperUser\(me\)\) value\.modules = base\.modules;/.test(srv0));
t('sélecteur : interrupteur de menu distinct et réglages individuels conservés', /data-menu-toggle=\{g\.group\}/.test(mp) && /menuRuleId\(g\.group\)/.test(mp) && /Individual page settings are preserved/.test(mp));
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
t('menu complet : identifiants connus et stockage conservé', HIDEABLE_MENU_GROUPS.length === 10 && rulesToCsv(parseRules('menu-stock,menu-team@employee')) === 'menu-stock,menu-team@employee');
t('menu complet : format accepté par le serveur et le réglage local', /^[a-z0-9_,@+-]*$/.test('menu-stock,menu-team@employee') && cleanCompany({ modules: { hidden: 'menu-stock' } }).errors.length === 0);
t('menu complet : groupe, pages et anciennes adresses cachés aux rôles concernés', isViewHidden('menu-stock', 'storage', 'admin', 'stock') && isViewHidden('menu-team@employee', 'hr', 'employee', 'team') && isViewHidden('menu-team', 'sessions', 'admin') && !isViewHidden('menu-team@employee', 'hr', 'accountant', 'team'));
t('menus : sans rôle, visibilité contrôlée par les règles « pour tous »', isViewHidden('menu-missions', 'grid', 'admin', 'missions') && !isViewHidden('menu-missions@employee', 'grid', 'admin', 'missions'));
t('menu : une page accessible par un autre menu reste accessible', !isViewHidden('menu-missions', 'stats', 'admin') && isViewHidden('menu-missions', 'stats', 'admin', 'missions'));
const mg = r('src/utils/menuGroups.ts');
t('menu complet : entrée retirée de la navigation', /!hidden\.includes\(menuRuleId\(g\.id\)\)/.test(mg));
console.log(`${ok}/${ok + bad} contrôles OK`);
process.exit(bad ? 1 : 0);
