# checks : revendication de fiche (PR #216, merge 2d1d3a6, 2026-11-29)

Méthode : auto-vérification par la session d'implémentation (pas de relecture `evidence-reviewer` : livraison interne, rien n'est envoyé à un tiers). Les preuves sont des commandes exécutées, des requêtes en base et des e-mails reçus, pas une lecture de code.

| # | Exigence | Verdict | Preuve | Correction |
|---|----------|---------|--------|------------|
| F0 | Un e-mail transactionnel part de la prod et arrive | pass | Domaine agoris.io authentifié chez Brevo (`PUT /senders/domains/agoris.io/authenticate` → 200). Envois depuis l'Edge Function `agoris-mail` reçus dans Gmail, en boîte de réception : confirmation, notification admin, demande d'exposant | La clé Brevo de Vercel est désactivée (401) : les envois passent désormais par Supabase et Vault |
| F1 | « Vous organisez ce salon ? » visible sur toute fiche FR/EN, en 375 px | pass | Rendu local en 375 px (fiche revendiquée, fiche non revendiquée). En prod, /salons/batimat et /salons/sial-paris : bloc présent, lien « Exposer : site officiel » | |
| F2 | Le formulaire sans compte crée les lignes `pending` avec `domain_match` et `free_mail`, et envoie le lien de confirmation | pass | Test sur la fonction de prod (sial-paris) : `{"ok":true,"count":1}`, e-mail « Confirmez votre demande » reçu. Le lien suivi par Brevo redirige vers `https://www.agoris.io/api/claims/verify?token=…` | |
| F3 | Le clic passe la demande en `email_verified` et prévient l'admin | pass | `{"status":"verified"}` puis `{"status":"already"}` au second appel. E-mail « [Agoris] Revendication à vérifier : SIAL Paris » reçu | |
| F4 | La modération admin valide, refuse ou révoque, revalide la fiche et notifie | **non résolu** | Trigger `is_claimed` vérifié en base (validation simulée en SQL : `is_claimed` passe de false à true, puis revient à false à la suppression). /admin/revendications répond 307 vers /connexion sans session. **Le clic Valider avec une vraie session admin n'a pas été testé** | Recette Julien : déposer une demande de test, la confirmer, la valider depuis /admin/revendications, vérifier l'e-mail et la fiche |
| F5 | Fiche revendiquée : mention et demande d'exposant transmise à l'organisateur | pass | E-mail « Demande d'exposant pour SIAL Paris via Agoris » reçu à l'adresse de l'organisateur de test, reply-to = l'exposant. Rendu local du bloc et du formulaire en 375 px | |
| F6 | Fiche non revendiquée : lien vers le site officiel + `exhibit_intent_click` | pass (lien) / non résolu (GA4) | Lien présent en prod (batimat, sial-paris). L'événement GA4 est codé, mais son arrivée dans le temps réel GA4 n'a pas été observée | À vérifier dans GA4 temps réel au premier clic |
| F7 | Événements `claim_cta_click` et `claim_submit` dans GA4 | non résolu | Codés et typés dans `AgorisEvent` ; pas observés dans GA4 | Idem F6 |
| F8 | Clé anon : rien de lisible ni d'écrivable, `is_claimed` lisible | pass | `scripts/test-claims-rls.mts` : 13/13 OK, sanity check compris. `scripts/test-salons-public-access.mts` : tout OK | |
| F9 | `/auth/callback` n'accepte qu'un chemin interne | pass | Expression testée : `/`, `/admin` acceptés ; `//evil.com`, `@evil.com`, `/@evil`, `/\evil`, `https://x` refusés. Pas de test en prod avec un vrai code OAuth | |
| F10 | Textes FR/EN, accents, pas de tiret long, Ocre jamais en texte sur Sable, confidentialité | pass | grep du tiret long : 0 occurrence sur les messages ajoutés. /confidentialite en prod mentionne Brevo et les deux nouveaux traitements. Ocre utilisé seulement en icône sur fond Prune (/organisateurs) | |
| F11 | Build vert, CI verte, PR mergée, déploiement prod constaté | pass | `npm run build` local vert. CI `lint-and-build` verte au 2e run (1er run en échec : 2 erreurs de lint React, corrigées dans 4382dd1). Merge `2d1d3a6`. Statut Vercel du commit `success`. /organisateurs, /en/organisateurs, formulaires FR/EN, confirmation : 200. Sitemap : /organisateurs et /en/organisateurs présents | |

## Données de test
Toutes les données de test ont été supprimées. Base au 2026-11-29 après tests : 0 `salon_claims`, 0 `exhibitor_requests`, 0 fiche `is_claimed`.

## Restes (dans `tasks/todo.md`)
Délai de traitement promis aux organisateurs (à fixer par Julien), rebranchement des 4 formulaires en mailto, clé Brevo dans `.env.local`, rotation du jeton Supabase et de la clé Brevo passés dans la conversation.
