# Revendication de fiche salon par l'organisateur : plan v2 (à valider)

> La v1 (`plan-v1.md`) a été rédigée le 2026-11-29, puis relue le même jour par un relecteur adverse à contexte vierge. Cette v2 reprend les objections retenues, listées en annexe. Aucun code n'est écrit. L'implémentation se fera dans un worktree séparé, `/Users/julienzakoian/Projects/showfinder-revendication`, sur la branche `feat/jz-revendication-fiche` tirée de `origin/main`.

## 0. Constats (vérifiés le 2026-11-29)

- **Fiches.** 457 fiches publiées, toutes avec `website_url` (430 domaines), aucune avec `organizer_email`. 318 organisateurs, dont Comexposium (20 fiches), Weyou (16) et RX (15).
- **Aucun formulaire public n'envoie rien depuis le 2026-06-03** (commit `80d5687`). Contact, signalement, avis et devis passent par `mailto:`, parce que les routes API « ne livrent pas les messages à l'équipe, cause backend non résolue ».
  - `sendTransactionalEmail` n'a qu'un appelant, `/api/reports`, et plus aucun composant n'appelle cette route.
  - Les tables `quotes` et `reports` sont vides.
  - L'envoi d'e-mail depuis Vercel n'est donc **pas prouvé**, et je n'ai pas accès aux variables Vercel pour le diagnostiquer.
- **Redirection ouverte (lue dans le code, pas testée).** `/auth/callback` redirige vers `${origin}${next}` sans contrôle : avec `next=@evil.com`, on obtient `https://www.agoris.io@evil.com`. Par ailleurs, `/connexion` renvoie toujours vers `/`.
- **Mesure existante.** GA4 suit déjà `salon_outbound_click {slug}` et `provider_drawer_open`. La colonne `is_premium` existe, mais aucune page publique ne la lit.
- **Droits Supabase non vérifiés.** Le MCP Supabase n'a pas de jeton dans cette session : je ne sais pas si je peux déployer une Edge Function.
- **Volume attendu (supposé).** De 0 à 3 revendications spontanées par mois. Elles viendront surtout de la prospection directe, pas du SEO.

## 1. Critères de fin

| # | Critère | Preuve |
|---|---------|--------|
| F0 | Un e-mail transactionnel part vraiment de la prod et arrive (depuis Vercel ou Supabase, selon l'étape 0) | e-mail reçu + log |
| F1 | Sur toute fiche publiée, en FR et en EN, « Vous organisez ce salon ? » est visible en 390 px sans scroll excessif et mène au formulaire | captures mobile et desktop, FR et EN |
| F2 | Le formulaire, **sans compte**, crée une ligne `salon_claims` par salon coché (statut `pending`, `domain_match` et `free_mail` calculés côté serveur) et envoie un lien de confirmation à l'adresse déclarée, dans la langue de la page | DB + e-mail reçu |
| F3 | Le clic sur le lien passe la demande en `email_verified` et prévient l'admin | DB + e-mail admin |
| F4 | `/admin/revendications` permet de valider (preuve écrite obligatoire) ou de refuser (motif obligatoire) une ou plusieurs fiches d'un même organisateur en une action. La validation passe `salons.is_claimed` à vrai, revalide les fiches FR et EN et prévient le demandeur | DB + fiche rechargée + e-mail |
| F5 | Sur une fiche revendiquée, la mention « Fiche gérée par l'organisateur » s'affiche, et « Demander à exposer » transmet la demande à l'organisateur (reply-to = l'exposant) | e-mail reçu à l'adresse validée |
| F6 | Sur une fiche non revendiquée, « Exposer à ce salon » ouvre le site officiel et envoie `exhibit_intent_click {slug}` à GA4 | événement visible dans le temps réel GA4 |
| F7 | Les événements `claim_cta_click` et `claim_submit` arrivent dans GA4 | temps réel GA4 |
| F8 | Avec la clé anon : aucune ligne lisible dans `salon_claims` ni `exhibitor_requests`, aucune insertion hors règles, `is_claimed` lisible | `test-salons-public-access.mts` étendu + `test-claims-rls.mts` avec sanity check |
| F9 | `/auth/callback` n'accepte plus qu'un chemin interne : `/` suivi d'un caractère autre que `/` ou `@` | test unitaire + curl en prod |
| F10 | Toutes les chaînes sont dans `messages/fr` et `messages/en`, accents relus, aucun tiret long, jamais d'Ocre en texte sur Sable, politique de confidentialité mise à jour | grep + relecture |
| F11 | `npm run build` vert, CI verte, PR mergée, déploiement prod constaté | sortie du build + `gh api` |

## 2. Étape 0 : prouver l'envoi d'e-mail, avant tout le reste

1. **Le test.** J'appelle une fois `POST https://www.agoris.io/api/reports` avec un signalement de test marqué comme tel. La route existe encore et envoie à `BREVO_ADMIN_EMAIL`. Je lis le résultat dans la réponse, dans la table `reports` et dans ta boîte, puis je supprime la ligne de test.
2. **Si l'e-mail arrive**, tous les envois restent dans les routes Next (`src/lib/brevo.ts`). Pour transmettre une demande d'exposant, la route lit l'adresse de l'organisateur par une fonction SQL SECURITY DEFINER très restreinte (voir §5).
3. **Si l'e-mail n'arrive pas**, tous les envois partent de Supabase, que tu contrôles : une Edge Function `notify`, déclenchée par Database Webhook à chaque insertion dans `salon_claims` et `exhibitor_requests`, avec le secret `BREVO_API_KEY` posé côté Supabase.
   - Avant ça, je vérifie que ton rôle Developer permet de déployer la fonction et de poser le secret. Il faut pour cela un jeton CLI Supabase.
   - Si ce n'est pas possible non plus, je m'arrête et je te le dis : sans envoi d'e-mail, la fonctionnalité ne vaut rien.

Bonus si l'étape 0 réussit : on pourra rebrancher les quatre formulaires passés en `mailto:`. C'est hors de ce lot, je le note dans le todo.

## 3. Parcours

**Organisateur, sans compte**
1. **Sur la fiche `/salons/[slug]`** : un bloc « Vous organisez ce salon ? Revendiquez la fiche », placé dans la barre d'actions plutôt qu'en bas de la sidebar pour rester visible sur mobile. Lien en Prune, sans Ocre.
2. **Page `/organisateurs`** (FR et EN, courte) :
   - ce que la revendication apporte ;
   - ce qui reste éditorial chez Agoris ;
   - le délai de traitement ;
   - une recherche simple de sa fiche.

   C'est la page vers laquelle pointeront les e-mails de prospection aux groupes. Aucun chiffre d'audience. Lien dans le footer, page ajoutée au sitemap.
3. **Formulaire `/[locale]/organisateurs/revendiquer/[slug]`**, avec ces champs :
   - nom, fonction, société, e-mail professionnel, téléphone (optionnel) ;
   - message, où l'organisateur indique aussi ses corrections ;
   - cases « autres salons de cet organisateur que je représente », pré-remplies à partir de `organizer_name` ;
   - case d'habilitation ;
   - champ piège anti-robot.
4. **E-mail « confirmez votre adresse »**, avec un lien à jeton valable 7 jours. Le clic prouve que la personne contrôle la boîte, ce qui vaut mieux qu'un compte Gmail.
5. **Validation par toi**, puis e-mail « fiche revendiquée » qui annonce le délai de traitement des corrections que tu auras fixé.

**Corrections.** L'organisateur les écrit dans son message de revendication, puis échange par e-mail. Tu les appliques avec `admin-salon-form`, qui gère déjà les verrous.
- Règle 13 respectée : rien n'est écrit en base sans toi.
- Règle 14f : un changement de nom, de ville ou de lieu n'est appliqué, à la main, qu'avec le MDX FR et EN et le SEO refaits dans le même lot.

**Exposant**
- **Fiche non revendiquée** : bouton « Exposer à ce salon », qui renvoie vers le site officiel et envoie `exhibit_intent_click`. Aucune donnée personnelle collectée.
- **Fiche revendiquée** : bouton « Demander à exposer ». Le formulaire est court (société, nom, e-mail, téléphone optionnel, message, consentement à la transmission à l'organisateur du salon). La demande part tout de suite par e-mail à l'adresse validée, avec l'exposant en reply-to.

## 4. Modèle de données (une seule migration, purement additive)

- **`salon_claims`**. Colonnes :
  - `id`, `salon_id` ;
  - demandeur : `claimant_email`, `claimant_name`, `claimant_role`, `company_name`, `phone`, `message`, `locale` ;
  - contrôle de domaine : `email_domain`, `website_domain`, `domain_match` (`exact`, `subdomain` ou `none`), `free_mail` ;
  - confirmation : `verify_token_hash`, `verify_expires_at`, `email_verified_at` ;
  - statut : `status` (`pending`, `email_verified`, `approved`, `rejected`, `revoked`) ;
  - modération : `proof_note`, `rejection_reason`, `reviewed_by`, `reviewed_at` ;
  - `batch_id`, qui relie les lignes d'une même demande multi-salons, et `created_at`.

  Une demande validée **est** le lien entre l'organisateur et le salon, donc pas de table `salon_organizers`. Plusieurs personnes peuvent être validées pour un même salon.
- **`exhibitor_requests`**. Colonnes `id`, `salon_id`, `company_name`, `contact_name`, `email`, `phone`, `message`, `locale`, `consent_at`, `notified_at`, `created_at`. Suppression automatique au bout de 24 mois (durée à confirmer par toi).
- **`salons.is_claimed`** (booléen, faux par défaut) :
  - colonne publique, avec GRANT SELECT sur la colonne dans la migration, et ajoutée à `SALON_PUBLIC_COLUMNS` ;
  - tenue à jour par un trigger sur `salon_claims` ;
  - la vue `salons_ordered` est en `SELECT *` : je vérifie qu'elle reprend la colonne, sinon je la recrée.
- **Pas de `salon_change_requests` ni d'espace organisateur en v1.**

## 5. Droits (règle 15)

- RLS activée sur les deux tables, aucune policy de lecture `USING (true)`, aucun GRANT SELECT pour anon.
- **`salon_claims`.** Anon ne peut pas insérer directement. L'insertion et la confirmation passent par deux fonctions SECURITY DEFINER, `claim_submit` et `claim_verify(token)`. Elles valident les champs, hachent le jeton et ne renvoient jamais les données d'un autre demandeur. Lecture et mise à jour réservées à admin et editor.
- **`exhibitor_requests`.** L'insertion passe par la fonction `exhibitor_request_submit`, qui refuse un salon non revendiqué. Lecture réservée à admin. L'adresse de l'organisateur n'est jamais exposée :
  - si l'étape 0 réussit, la route Next appelle une fonction qui renvoie le destinataire **uniquement pour la ligne qu'elle vient de créer, une seule fois, dans les 60 secondes** ;
  - sinon, l'Edge Function lit l'adresse avec sa clé de service.
- **Après la migration** : `scripts/test-salons-public-access.mts` étendu, plus le nouveau `scripts/test-claims-rls.mts`.
- **Application de la migration** : avant le merge, depuis une copie filtrée de `supabase/`, parce que l'historique des migrations est désynchronisé.

## 6. Admin

Une seule page, `/admin/revendications`, avec trois onglets : en attente (adresses confirmées en premier), validées, refusées.

Pour chaque demande, la page affiche :
- le signal de domaine, et si l'adresse est gratuite ;
- le lien du site officiel ;
- l'organisateur enregistré en base ;
- les salons cochés.

Actions : Valider (preuve écrite obligatoire), Refuser (motif obligatoire), Révoquer. Un compteur s'ajoute au dashboard et une entrée à `admin-sidebar.tsx`.

## 7. Monétisation : ce que la v1 prépare

- **L'intérêt des exposants, mesuré sur toutes les fiches** (`exhibit_intent_click`), en plus de `salon_outbound_click` et `provider_drawer_open` qui existent déjà. C'est un argument de prospection appuyé sur un chiffre vrai : « N clics "exposer" sur votre fiche en 90 jours (sessions mesurées avec consentement) ».
- **L'entonnoir** `claim_cta_click`, puis `claim_submit`, puis confirmation, puis validation. Il dira si un espace organisateur vaut la peine d'être construit.
- **Un relevé par slug via l'API GA4**, avec le jeton existant, sans table de statistiques.
- **Pas de Premium dans ce lot** : `is_premium` reste inutilisé. Le lot suivant se décidera sur ces chiffres.

## 8. Jev ou pas

| Étape | Jev ? | Pourquoi |
|-------|-------|----------|
| Correspondance de domaine, adresse gratuite | Non | déterministe |
| Validation d'une revendication | Non | jugement humain, 0 à 3 par mois |
| Corrections | Non | humain (règle 13) |
| Spam des formulaires | Non en v1 | champ piège d'abord, Jev si du spam apparaît |
| Textes UI et e-mails | Non | rédigés une fois pour toutes |

Aucun appel LLM ni Jev à l'exécution.

## 9. Dépendances, variables, fichiers

- **Aucune dépendance npm, aucune variable Vercel.** Un secret Supabase `BREVO_API_KEY`, seulement si l'étape 0 échoue.
- **Nouveaux fichiers :**
  - 1 migration et `src/lib/claims.ts` ;
  - la page `/organisateurs`, le formulaire de revendication et la route de confirmation ;
  - `/admin/revendications` ;
  - les composants `claim-cta.tsx` et `exhibitor-request.tsx` ;
  - les e-mails FR et EN ;
  - 2 scripts de test.
- **Correctif de `/auth/callback`** : une ligne de contrôle. C'est hors sujet strict, mais ça touche la sécurité.

## 10. Hors périmètre v1 (à reporter dans `tasks/todo.md`)

- espace organisateur ;
- corrections structurées ;
- Premium ;
- rebranchement des quatre formulaires passés en `mailto:` ;
- traduction de `/connexion` et `/inscription` (plus nécessaire en v1) ;
- Jev anti-spam.

## 11. Déroulé

1. Étape 0 (envoi d'e-mail), puis choix entre Vercel et Supabase.
2. Création du worktree, migration et tests RLS en local, puis application en prod.
3. Formulaire, confirmation et admin, puis CTA de la fiche et parcours exposant, puis `/organisateurs`, textes et politique de confidentialité.
4. `npm run build`, recette locale en mobile et desktop, FR et EN.
5. PR avec `gh pr create --body-file`, CI verte, squash-merge, vérification en prod de F0 à F11, puis `checks.md`.

## Annexe : objections du relecteur adverse

| Objection | Verdict | Effet sur le plan |
|-----------|---------|-------------------|
| L'envoi Brevo n'est pas prouvé en prod, et tous les formulaires sont en mailto depuis juin | Retenue, vérifiée (commit `80d5687`) | Étape 0 ajoutée, critère F0 |
| Quatre tables, Edge Function et espace organisateur : trop lourd pour 0 à 3 demandes par mois | Retenue en partie | Deux tables. La demande validée sert de lien, au lieu de la colonne interne `claimed_by_email` sur `salons` qu'il proposait et qui recompliquait les GRANT |
| Compte obligatoire, connexion en français seulement, `next` non suivi | Retenue, vérifiée | Formulaire sans compte, lien de confirmation par e-mail |
| Redirection ouverte dans `/auth/callback` | Retenue, lue dans le code | Correctif inclus, critère F9 |
| CTA exposant réservé aux fiches revendiquées : on perd le levier d'acquisition | Retenue | `exhibit_intent_click` sur toutes les fiches, sans collecte de données |
| Groupes renvoyés en v2 | Retenue | Multi-salons dans le formulaire, validation groupée |
| L'organisateur validé ne voit presque rien changer, la promesse est floue | Retenue | Délai de traitement annoncé, à fixer par toi |
| Supprimer aussi la transmission des demandes d'exposants | Non retenue | C'était une exigence de la tâche. Gardée, limitée aux fiches revendiquées, sans stocker de leads sans destinataire |
| Renommer `/organisateurs`, qui se confond avec `/organisateurs/[slug]` | Non retenue | La tâche nomme cette URL, et les pages `[slug]` sont en noindex |
