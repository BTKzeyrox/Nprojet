# PLAN_IMPORTANT.md — Le plan de BTK pour copier le projet (à lire si une IA plante ou change)

> Ce fichier est la **mémoire du plan dans le dépôt** : il ne dépend d'aucune IA ni d'aucune conversation. Une IA qui reprend le travail lit d'abord `LIRE_EN_PREMIER.md` (règles de BTK : récap, puis attendre « GO »), puis ce fichier, puis `NOUVEAU_PROJET.md`.
> Dernière mise à jour : 2026-11-19. Propriétaire : BTK (français, mots simples, réponses courtes).

## 1. Ce que BTK veut (décisions, dans ses mots)
- **Copier le projet** dans un **nouveau dépôt, dans le même compte GitHub**.
- **Même Vercel** (le compte n'est pas un problème).
- **Autre Supabase** : son compte Supabase actuel est limité et il va encore en changer. **C'est le vrai problème : la base de données et le serveur.**
- On **reste sur Supabase** : seulement un autre *compte*. Changer de plateforme (Netlify, Firebase…) est **hors sujet pour l'instant**.
- La copie doit être **identique** à l'original ; seuls les **comptes** changent, et le dépôt doit **savoir** quels comptes changer.
- Il faut un **guide complet** pour la copie et la passation.
- Aussi : améliorer la copie du site (rendre la copie fiable et vérifiable).

## 2. Ce qui est fait (poussé sur `main`, 2026-11-19)
| # | Sujet | Où |
|---|---|---|
| 1 | CI GitHub : lint, build et tous les `check:*` à chaque envoi | `.github/workflows/ci.yml`, `npm run check:all` |
| 2 | Copie du menu du chat sécurisée | `src/utils/longPress.ts` |
| 3 | Un seul fichier pour les comptes (Supabase, Cloudinary, GitHub) ; la construction s'arrête si c'est faux | `site.config.json`, `src/utils/siteConfig.ts`, `npm run config:sync` |
| 4 | SQL complet d'une base neuve + sauvegardes qui manquaient au dépôt + tâches planifiées sans adresse de Nprojet | `npm run setup:sql`, `supabase/migrations/20261023_create_df_backups.sql` |
| 5 | Script « copier dans mon compte » : 2 commits (copie pure identique, puis comptes) | `npm run copy:project` |
| 6 | Script de déploiement du serveur (3 fonctions) avec confirmation du projet | `npm run deploy:server` |
| 7 | Contrôle « zéro trace de l'ancien compte » | `npm run check:no-old-account` |
| 8 | Guide complet de copie et de passation | `NOUVEAU_PROJET.md`, `HANDOVER.md` § 0 bis |
| 9 | `df-api` : découpage en cours. Tranche 1 : bloc TOTP dans `totp.ts`. Tranche 2 (2026-11-20) : règles pures de la comptabilité dans `accounting.ts` | `supabase/functions/df-api/totp.ts`, `accounting.ts` |

## 2 ter. Serveur en ligne de Nprojet (mis à jour le 2026-11-20)
- `df-api` en ligne = version 91 (2026-11-25, réglage de compte `nav_mode` « Menu du téléphone ») : petit `index.ts` qui importe `Nprojet` au commit `ed5c81bb6c7090ee9c2739e1d179c6f429490da2` (les 4 fichiers suivent tout seuls). Retour arrière = v90 = commit `d04d7cd59dba7a0dc36e0dc20170a5c0598bdee5`. Sauvegarde faite juste avant (`df_take_backup`). Test : `signup-info` répond 200.
- **Retour arrière** : redéployer `df-api` avec `import "https://raw.githubusercontent.com/BTKzeyrox/Nprojet/1995676afba7413ebf1dc7e7814e25a027f70ed8/supabase/functions/df-api/index.ts";` (version 88) ; version 89 : commit `a548060a82201c66a60a7d03d51fbd95a6f04c5c`.
- **Décision de BTK (2026-11-20) : on ne découpe plus `df-api`.** Le déploiement de Nprojet se fait par l'IA (connecteur Supabase), jamais par BTK dans un terminal.

## 2 bis. Copie n° 1 : `BTKzeyrox/gestion` (2026-11-19)
- **Fait** : dépôt `https://github.com/BTKzeyrox/gestion` créé par `npm run copy:project` (2 commits : copie pure de Nprojet @`d10ce73`, puis comptes). Nouveau Supabase : ref `blvuwirzmtmlehafnvew` (compte non visible du connecteur Supabase de l'IA : la base se fait dans son SQL Editor). Cloudinary : le même que Nprojet.
- **Reste pour cette copie** : (a) activer pg_cron et pg_net dans le nouveau Supabase, lancer `supabase/setup-complete.sql` (se refait avec `npm run setup:sql` dans la copie) ; (b) vérifier 44 tables, 5 tâches planifiées, secret `df_project_url` (requêtes dans `NOUVEAU_PROJET.md` § 2) ; (c) secrets Cloudinary / Resend dans le coffre-fort ; (d) compte admin (`npm run admin:sql`) ; (e) `npm run deploy:server -- --confirm-ref blvuwirzmtmlehafnvew` avec un token `sbp_…` ; (f) projet Vercel relié à `BTKzeyrox/gestion` ; (g) réécrire les `.md` qui citent encore Nprojet ; (h) contrôle final (`NOUVEAU_PROJET.md` § 7). Cocher ici ce qui est fait.

## 3. Ce qui reste à faire (dans l'ordre)
1. **Première vraie copie** (jamais faite : tout a été testé en local seulement). Il faut de BTK : le nom du nouveau dépôt (`BTKzeyrox/<nom>`), le **ref du nouveau projet Supabase** (pg_cron et pg_net activés), un token GitHub avec `repo` + `workflow`, un token Supabase `sbp_…`, le choix Cloudinary (même ou autre), et le pseudo / nom / mot de passe de l'admin. Puis suivre `NOUVEAU_PROJET.md` étape par étape, **avec un essai à blanc d'abord** (`copy:project` sans `--push`, `deploy:server --dry-run`).
2. **Corriger `NOUVEAU_PROJET.md`** avec tout ce qui coince à la première copie (et le dire à BTK).
3. **Réécrire dans la copie** les textes `.md` qui citent encore Nprojet (liste donnée par `copy:project`).
4. Poursuivre le **découpage de `df-api`** (7 000 lignes), une tranche à la fois : sortir un bloc, adapter son `check:*`, `npm run check:all`, redéployer **tous les fichiers**.
5. À décider avec BTK (pas fait, pas demandé) : copier aussi des **données**, ou changer de plateforme un jour.

## 4. Comment reprendre sans l'IA précédente (5 minutes)
```bash
git clone https://github.com/BTKzeyrox/Nprojet.git && cd Nprojet && npm ci
git log --oneline -15        # ce qui a été fait, du plus récent au plus ancien
npm run check:all            # tout doit être vert (≈ 3 minutes)
npm run copy:project -- --help
```
Puis lire dans l'ordre : `LIRE_EN_PREMIER.md` → `GUIDE_SITE.md` → ce fichier → `NOUVEAU_PROJET.md` → `HANDOVER.md`.

## 5. Règles à ne pas casser
- **Pas de code sans le mot « GO »** de BTK (un document de texte demandé clairement est permis). Récap court d'abord. Voir `LIRE_EN_PREMIER.md`.
- **Ne jamais toucher** à `DF-boosting` ni à `nova-language-coach`. Le dépôt d'origine `Nprojet` n'est jamais écrasé par une copie.
- **Aucun secret dans le dépôt** (tokens, clés, mots de passe). Les tokens se donnent dans le chat, se passent par variable d'environnement, et se **suppriment après le travail** : https://github.com/settings/tokens
- Écrire sur GitHub avec le token de BTK et `git` dans le terminal, jamais avec le connecteur. Un commit clair par sujet, `npm run build` et `npm run check:all` verts avant chaque envoi, `GUIDE_SITE.md` mis à jour dans le même commit (`npm run guide`).
- Dire honnêtement ce qui est fait, testé ou non testé.

## 6. Limites connues (honnêteté)
- La copie réelle sur un nouveau Supabase n'a **pas** été essayée : seuls les contrôles locaux existent (`check:copy-project`, `check:setup-sql`, `check:deploy-server`, `check:no-old-account`, `check:site-config`).
- Le **fuseau horaire** (UTC+3, Madagascar) est écrit à plusieurs endroits du code : un autre pays serait un vrai chantier.
- Les **données** ne sont pas copiées : la copie est vide (structure seulement).
- Le **déploiement du serveur** passe par la CLI Supabase (`supabase@3.2.0`, mode API) : non essayée sur un vrai projet.

## Synchronisation Nprojet <-> gestion (2026-11-27)
- **Décision de BTK : les deux dépôts doivent avoir le même code et être à jour l'un comme l'autre.** Seuls restent propres à chacun : `site.config.json`, `supabase/functions/df-api/site-config.ts` et ce fichier (`PLAN_IMPORTANT.md`).
- **Repris dans gestion depuis Nprojet (code, plus seulement un plan)** : réglage « Menu du téléphone » (`nav_mode`), retour visible des boutons (`fb()`), retour par glissement et par bulle, chargement doux des images, changement de page plus doux, menu latéral à droite sur téléphone, formulaires et cartes en colonnes sur grand écran, nouveau formulaire de publication, **stories 24 h** et réglage « Qui peut publier ».
- **Repris dans Nprojet depuis gestion** : suivi des employés par type de paie (E3 présence par la feuille seule, E4 heures d'envoi et de validation, E5a/E5b envoi par l'employé et carte « Envoyer ma journée », E6 assistant de départ, E7 commission, E8 stock lié aux types de travail) et `TODO_SUIVI_PAIE.md`.
- **Méthode** : fusion à 3 voies, point de départ = Nprojet au commit `5040b13`. Un seul conflit de texte (ce fichier). Contrôles : `tsc --noEmit` et `vite build` sans erreur ; les 23 contrôles `check:*` ciblés (stories, nav-mode, boutons, images, formulaires, ma journée, assistant, stock, paie, calendrier, actualités, hors ligne, galerie) sont verts. Les 4 contrôles `clients`, `badges`, `offline-vault`, `offline-sync` échouaient déjà avant la fusion dans les deux dépôts.
- **À FAIRE AVANT DE DÉCLARER FINI (à la main par BTK, jamais fait par l'IA sans accord)** :
  - Base de **gestion** : lancer `supabase/migrations/20261127_create_df_stories.sql` (table `df_stories`), puis déployer `df-api` avec le code du même commit (méthode B de `NOUVEAU_PROJET.md`).
  - Base de **Nprojet** : le serveur doit recevoir les routes d'E5a (envoi par l'employé), E7 (commission) et E8 (stock) ; vérifier s'il y a une migration à lancer avant, puis redéployer `df-api` avec le code du même commit. Sauvegarde (`df_take_backup`) avant.
  - Avant de pousser sur `main` : essayer sur téléphone (`ESSAI_BTK.md`).
