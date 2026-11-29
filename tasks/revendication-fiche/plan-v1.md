# Revendication de fiche salon par l'organisateur : plan (à valider)

> Rédigé le 2026-11-29. Aucun code écrit. Branche prévue : `feat/jz-revendication-fiche`.

## 0. Constats tirés du code et de la base (lus le 2026-11-29)

- 457 fiches publiées, **457 avec `website_url`** (430 domaines distincts, 14 partagés entre plusieurs fiches, ex. `enviropro-salon.com` x6). **0 avec `organizer_email`** (colonne publique, vide partout). 318 noms d'organisateur, dont des groupes : Comexposium 20 fiches, Weyou Group 16, RX France 15.
- Conséquence : le domaine du site du salon (`sial-paris.com`) diffère souvent du domaine de l'e-mail du groupe (`@comexposium.com`). La correspondance de domaine est un **signal**, pas une preuve suffisante ni nécessaire. La décision reste humaine.
- Auth : Supabase Auth email + Google, pages `/connexion` et `/inscription` hors `[locale]`, **en français seulement**. Rôles dans `user_roles` (`user`, `admin`, `editor`), garde `requireAdmin()`.
- E-mails : `src/lib/brevo.ts`, `BREVO_ADMIN_EMAIL` déjà utilisé par `/api/reports`.
- Aucune route de `src/` n'utilise `SUPABASE_SERVICE_ROLE_KEY` : tout passe par la session (RLS). Je ne peux pas vérifier si la clé existe dans Vercel (accès retiré, projet dans la team de Nicolas). Le plan **n'ajoute aucune variable Vercel**, puisque seul Nicolas pourrait la poser.
- `/organisateurs/[slug]` existe (salons d'un organisateur, noindex). `/organisateurs` (index) n'existe pas : pas de conflit de route.
- La fiche `/salons/[slug]` est statique (SSG) : son état « revendiquée » doit venir d'une colonne publique et d'un `revalidatePath` à la validation.

## 1. Critères de fin (écrits avant de commencer)

Bloc « fonctionne » (outil interne au sens du skill `conditions-de-succes`), chaque critère vérifié en prod :

| # | Critère | Preuve attendue |
|---|---------|-----------------|
| F1 | Depuis une fiche publiée, FR et EN, un visiteur voit « Vous organisez ce salon ? » et arrive au formulaire de revendication, en 390 px comme sur desktop | captures mobile + desktop FR et EN |
| F2 | `/organisateurs` et `/en/organisateurs` répondent 200, ont leurs metadata, figurent dans le sitemap, permettent de trouver une fiche par son nom | curl + sitemap + capture |
| F3 | Un compte connecté dépose une demande : ligne `salon_claims` en `pending`, `domain_match` calculé côté serveur, e-mail reçu sur `BREVO_ADMIN_EMAIL` | requête DB + e-mail reçu |
| F4 | `/admin/revendications` liste la demande avec le signal de domaine et le lien du site officiel ; « Valider » crée la ligne `salon_organizers`, passe `salons.is_claimed` à vrai, revalide la fiche, envoie l'e-mail au demandeur dans sa langue ; « Refuser » exige un motif et notifie | DB + e-mail + fiche rechargée |
| F5 | L'organisateur validé voit son salon dans `/espace-organisateur`, propose une correction (dates, lieu...) : ligne `salon_change_requests` en `pending`, **la table `salons` n'a pas bougé** | DB avant/après |
| F6 | L'admin applique une correction de dates : `salons` mis à jour, `last_human_check_at` posé, fiche revalidée. Une correction de nom, ville ou lieu ne peut pas être appliquée seule (règle 14f) : elle part en file éditoriale | DB + capture du bouton bloqué |
| F7 | Sur une fiche revendiquée, « Demander à exposer » enregistre la demande et l'organisateur la reçoit par e-mail (reply-to = l'exposant) et la voit dans son espace | DB + e-mail reçu |
| F8 | Clé anon : 0 ligne lisible sur `salon_claims`, `salon_organizers`, `salon_change_requests`, `exhibitor_requests` ; pas d'insertion directe hors des règles ; un organisateur ne lit que les demandes de **ses** salons | `scripts/test-salons-public-access.mts` étendu + `scripts/test-claims-rls.mts` (avec sanity check sur une policy volontairement ouverte) |
| F9 | Toutes les chaînes UI passent par `messages/fr` et `messages/en`, accents relus, aucun tiret long, Ocre jamais en texte sur Sable | grep + relecture |
| F10 | `npm run build` vert, CI verte, PR mergée, déploiement prod constaté via le statut Vercel du commit | sortie build + `gh api` |

Supervision minimale : e-mail admin à chaque nouvelle revendication et chaque correction proposée, compteurs « en attente » sur le dashboard admin.

## 2. Parcours

**Organisateur**
1. Point d'entrée A : fiche `/salons/[slug]`, bloc organisateur (sidebar), lien discret Prune « Vous organisez ce salon ? Revendiquez la fiche ». Si la fiche est déjà revendiquée : mention « Fiche gérée par l'organisateur » et le lien devient « Vous faites partie de l'équipe ? Rejoindre la gestion de la fiche » (plusieurs membres par salon possibles).
2. Point d'entrée B : `/organisateurs` (nouvelle page indexable FR/EN) : promesse, 3 étapes, ce que l'organisateur peut et ne peut pas faire (Agoris reste l'éditeur des textes), recherche de sa fiche (réutilise la recherche salons existante), FAQ courte, lien « Votre salon n'est pas référencé ? » vers `/contact`. Aucun chiffre d'audience affiché sauf le nombre de fiches publiées lu en base. Lien ajouté au footer.
3. Formulaire `/espace-organisateur/revendiquer/[slug]` : si non connecté, renvoi vers `/connexion?next=...` (support du paramètre `next` à ajouter, avec liste blanche de chemins internes). Champs : nom, fonction, société, téléphone (optionnel), message libre, case « je suis habilité à représenter l'organisateur ». L'e-mail est celui du compte, donc déjà vérifié par Supabase Auth ou Google.
4. Écran de confirmation + e-mail « demande reçue ». Délai annoncé : aucun chiffre promis, « nous revenons vers vous après vérification ».
5. Après validation : e-mail avec lien vers `/espace-organisateur`.

**Espace organisateur** `/[locale]/espace-organisateur` (dynamique, noindex, connecté) : mes salons, mes demandes de revendication et leur statut, par salon : « Proposer une correction », historique des corrections, demandes d'exposants reçues (marquer « traitée »).

## 3. Preuve de légitimité

- Calcul serveur à la création : domaine de l'e-mail du compte vs domaine de `website_url` (sans `www.`, sous-domaines tolérés dans les deux sens). Résultat stocké : `domain_match` = `exact` / `subdomain` / `none`, plus le flag `free_mail` (gmail, outlook, orange...). Déterministe, pas de Jev.
- Validation **toujours manuelle** par un admin (Julien aujourd'hui, pas Nicolas). L'écran admin affiche le signal, le lien du site officiel, l'organisateur en base, les autres fiches du même organisateur, et un champ « preuve retenue » obligatoire à la validation (ex. « domaine identique », « e-mail figurant dans les mentions légales du site », « rappel téléphonique au standard »).
- Cas des groupes (Comexposium...) : l'admin vérifie que le domaine e-mail est celui du groupe cité en `organizer_name` (mentions légales du site du salon). Validation fiche par fiche en v1 ; la revendication groupée de toutes les fiches d'un organisateur est notée en v2.
- Une revendication validée peut être révoquée par l'admin (`revoked_at`), ce qui repasse `is_claimed` à faux s'il ne reste aucun organisateur actif.

## 4. Modèle de données (une migration `supabase/migrations/20261130000000_salon_claims.sql`)

- `salon_claims` : `id`, `salon_id` FK, `user_id` FK `auth.users`, `claimant_email`, `claimant_name`, `claimant_role`, `company_name`, `phone` nullable, `message`, `locale` (`fr`/`en`), `email_domain`, `website_domain`, `domain_match`, `free_mail`, `status` (`pending`, `approved`, `rejected`), `proof_note`, `rejection_reason`, `reviewed_by`, `reviewed_at`, `created_at`. Index unique partiel (`salon_id`, `user_id`) sur `pending`/`approved`.
- `salon_organizers` : `id`, `salon_id`, `user_id`, `claim_id`, `notify_email`, `created_at`, `revoked_at`. Unique (`salon_id`, `user_id`) actif.
- `salon_change_requests` : `id`, `salon_id`, `user_id`, `field` (CHECK sur la liste blanche du §6), `current_value` (instantané), `proposed_value`, `source_url` (obligatoire pour dates, lieu, chiffres), `comment`, `status` (`pending`, `applied`, `rejected`, `editorial_queue`), `review_note`, `reviewed_by`, `reviewed_at`, `created_at`.
- `exhibitor_requests` : `id`, `salon_id`, `company_name`, `contact_name`, `email`, `phone` nullable, `stand_size_m2` nullable, `message`, `locale`, `consent_at`, `status` (`new`, `handled`), `notified_at`, `created_at`.
- `salons.is_claimed boolean not null default false` : colonne **publique**, GRANT SELECT colonne à anon/authenticated dans la migration, ajoutée à `SALON_PUBLIC_COLUMNS`, tenue à jour par un trigger sur `salon_organizers`.
- Fonction `is_salon_organizer(p_salon_id uuid)` SECURITY DEFINER, `search_path` fixé, utilisée par les policies.

Ordre de déploiement : migration purement additive appliquée **avant** le merge (l'ancien code n'y touche pas, le nouveau en a besoin pour `is_claimed`). Application depuis une copie filtrée de `supabase/` (l'historique est désynchronisé, un `db push` direct rejouerait deux migrations de données du 29/10).

## 5. Droits RLS (règle 15)

- RLS activée sur les 4 tables. **Aucune policy `USING (true)`, aucun GRANT SELECT à anon** sur ces tables.
- `salon_claims` : INSERT authenticated avec `user_id = auth.uid()` et `status = 'pending'` ; SELECT propre (`user_id = auth.uid()`) ou admin/editor ; UPDATE admin/editor seulement.
- `salon_organizers` : SELECT propre ou admin ; INSERT/UPDATE admin seulement.
- `salon_change_requests` : INSERT si `is_salon_organizer(salon_id)` et `user_id = auth.uid()` et `status = 'pending'` ; SELECT propre ou admin ; UPDATE admin.
- `exhibitor_requests` : INSERT anon/authenticated (formulaire public, comme `quotes`) limité à `status = 'new'` et à un salon `is_claimed` ; SELECT si `is_salon_organizer(salon_id)` ou admin ; UPDATE du seul `status` par l'organisateur (GRANT UPDATE (status)) ou admin.
- Jamais de `select("*")` sur `salons`. Après la migration : `scripts/test-salons-public-access.mts` (étendu aux 4 tables et à `is_claimed`) + nouveau `scripts/test-claims-rls.mts` qui simule anon, un utilisateur lambda et un organisateur d'un autre salon.

## 6. Ce que l'organisateur peut modifier

Jamais d'écriture directe : tout passe par `salon_change_requests` puis un admin.

| Champ proposé | Traitement à l'application |
|---------------|----------------------------|
| `start_date`, `end_date` (+ `dates_confirmed`) | appliqué par l'admin après vérification de `source_url`, `last_human_check_at` posé |
| `website_url`, `frequency`, `estimated_exhibitors`, `estimated_visitors` | idem, source exigée pour les chiffres |
| `venue`, `city`, `name`, `organizer_name` | **non applicable seul** : statut `editorial_queue`, passe par le process writer + 2 reviewers avec MDX FR+EN et SEO refaits dans le même lot (règle 14f) |
| autre (texte libre) | traité à la main par l'admin, rien d'automatique |

Hors périmètre organisateur : description et `editorial_mdx` (Agoris reste l'éditeur, c'est le positionnement « audite et certifie »), badge Certified, catégorie, secteurs, SEO. Logo et image de couverture : v2 (upload Storage + modération).

Respect des verrous existants : si un champ est dans `locked_fields` ou la fiche `is_locked`, l'écran admin l'affiche et l'application exige une confirmation explicite.

## 7. File de modération admin

- `/admin/revendications` : onglets En attente / Validées / Refusées, filtre signal de domaine, actions Valider (preuve obligatoire), Refuser (motif obligatoire), Révoquer.
- `/admin/corrections` : diff valeur actuelle / proposée, lien source, Appliquer / Refuser / Envoyer en file éditoriale.
- Entrées ajoutées à `admin-sidebar.tsx`, compteurs « en attente » sur le dashboard.
- Routes `/api/admin/claims/[id]` et `/api/admin/change-requests/[id]` avec la session admin (même modèle que les routes admin existantes), `revalidatePath` des fiches FR et EN.

## 8. Circuit des demandes d'exposants

- CTA « Demander à exposer » (Ocre sur Prune, cohérent avec « Organiser mon stand ») **uniquement sur les fiches revendiquées**. Sur les autres, rien de nouveau (le lien vers le site officiel existe déjà).
- Formulaire en bottom sheet mobile / sheet latérale desktop : société, nom, e-mail pro, téléphone optionnel, surface souhaitée optionnelle, message, consentement « j'accepte que ces informations soient transmises à l'organisateur ». Anti-spam : champ piège + délai minimal de saisie.
- Notification : la route publique n'a pas le droit de lire l'e-mail de l'organisateur (RLS), et je n'ajoute pas de clé service-role côté Vercel. Hypothèse retenue : une **Edge Function Supabase** `notify-exhibitor-request` (la clé service-role y est injectée nativement) lit les destinataires, envoie l'e-mail Brevo dans la langue de la demande, reply-to = l'exposant, et pose `notified_at`. Nouveau secret côté Supabase : `BREVO_API_KEY` (même valeur que celle du site). Je vérifie en début d'implémentation que ton rôle Developer permet de déployer la fonction et de poser le secret ; sinon repli sur un workflow GitHub planifié (secret service-role déjà dans GitHub), avec un délai d'envoi de 15 à 30 min.
- Copie de chaque demande visible dans l'espace organisateur et dans l'admin.

## 9. Textes FR et EN

- Nouvelles clés dans `messages/{fr,en}/organisateurs.json` (landing, formulaire, espace), `salon-detail.json` (CTA, mention « gérée par l'organisateur », formulaire exposant), `footer.json`, `legal.json` (politique de confidentialité : deux nouveaux traitements, revendication et transmission des demandes d'exposants à l'organisateur).
- E-mails transactionnels FR/EN selon la `locale` stockée (dossier `src/lib/emails/`).
- Rédaction faite par moi, relue sur accents et tirets longs. Aucun chiffre d'audience inventé.

## 10. Jev ou pas, étape par étape

| Étape | Jev ? | Pourquoi |
|-------|-------|----------|
| Correspondance de domaine | Non | comparaison de chaînes, déterministe |
| Décision de validation | Non | jugement humain exigé (risque d'usurpation), volume attendu faible |
| Application d'une correction | Non | humain (règle 13) |
| Tri spam des demandes d'exposants | Non en v1 | aucune donnée de volume ; champ piège + délai d'abord. Candidat Jev (décision typée spam / légitime) si du spam apparaît |
| Pré-avis « ce domaine appartient-il à l'organisateur X » | Non en v1 | candidat Jev si les revendications dépassent ~20 par semaine ; demanderait `TYPESAFE_API_KEY` en prod |
| Textes UI et e-mails | Non | rédaction, faite une fois dans le repo, aucun LLM à l'exécution |

Aucun appel LLM ni Jev à l'exécution dans ce lot.

## 11. Dépendances, variables, fichiers

- Nouvelle dépendance npm : **aucune**.
- Nouvelle variable Vercel : **aucune**. Nouveau secret Supabase (Edge Function) : `BREVO_API_KEY`.
- Nouveaux fichiers : 1 migration, 1 Edge Function, pages `/organisateurs`, `/espace-organisateur/*`, `/admin/revendications`, `/admin/corrections`, routes API associées, 2 scripts de test, `src/lib/claims.ts` (calcul de domaine), composants `claim-cta.tsx`, `exhibitor-request.tsx`.

## 12. Hors périmètre (v2, à écrire dans `tasks/todo.md`)

Revendication groupée par organisateur, upload logo et couverture, statistiques de fiche pour l'organisateur, offre Premium, relance automatique des organisateurs, Jev pour le spam.

## 13. Déroulé après validation

1. Worktree séparé `/Users/julienzakoian/Projects/showfinder-revendication` sur la branche `feat/jz-revendication-fiche` depuis `origin/main` (le dossier principal est partagé avec d'autres sessions), `.env.local` copié, `npm ci`, ce plan recopié pour être versionné, `progress.md` dans `tasks/revendication-fiche/`.
2. Migration + tests RLS en local, puis application en prod (additive).
3. Lib + API + admin, puis parcours public et espace organisateur, puis exposants + Edge Function, puis textes et confidentialité.
4. `npm run build`, recette locale mobile et desktop FR/EN avec un compte de test.
5. PR via `gh pr create --body-file`, CI verte, squash-merge, vérification prod sur F1 à F10, `checks.md`.
