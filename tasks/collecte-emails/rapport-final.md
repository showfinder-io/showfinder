# Collecte d'adresses e-mail prestataires et organisateurs : rapport final (2026-11-29)

Plan : `tasks/collecte-emails/plan.md` (§10 pour les décisions de Julien). Pilote : `pilote/compte-rendu.md`. Aucun e-mail n'a été envoyé.

## Résultat

**270 lignes insérées dans la table interne `contact_emails`** (migration `20261201000000_contact_emails.sql`, appliquée en production le 2026-11-29) :

| | Couvert | Sur | Taux |
|---|---|---|---|
| Organisateurs (noms normalisés) | 209 | 325 | 64 % |
| Salons publiés (une ligne par salon) | 267 | 470 | 57 % |
| dont adresse générale de l'organisateur | 188 | | |
| dont adresse dédiée au salon | 79 | | |
| Prestataires sans adresse au départ | 3 | 13 | 23 % |
| Adresses distinctes | environ 220 | | |

Prestataires couverts : expocom (accueil@), lenotre-paris (service-clients@), videlio (support-client@, gardée par décision de Julien). Les 10 autres ne publient qu'un formulaire, ou seulement une adresse de délégué à la protection des données.

## Pourquoi les autres organisateurs n'ont pas d'adresse

| Raison | Organisateurs + prestataires |
|---|---|
| Aucune adresse sur les pages lues, même après la capture Chrome (formulaire seul, site injoignable) | 27 |
| Seulement des adresses nominatives, de tiers ou à usage exclu | 53 |
| Adresse proposée puis rejetée à la revérification, sans autre adresse valable | 30 |
| Arbitrage humain (liste : `complet/arbitrages.md`) | 16 |

## Méthode et contrôles

1. **Fetch et extraction** (script, sans LLM) : site de chaque prestataire, sites des salons de chaque organisateur (3 au plus), puis le site propre de l'organisateur en second recours. Lecture des pages contact, mentions légales et exposants (10 pages au plus par site), décodage Cloudflare et `mailto`, retrait des préfixes exclus (dpo, rgpd, rh, noreply…).
2. **Capture Chrome** pour les 43 entités sans résultat au fetch : 25 avaient au moins une adresse.
3. **Jugement** de chaque adresse (générique, personne nommée, usage exclu, rattachement, salon dédié), avec la décision prise en code :
   - Claude Opus 5.5 via l'API pour 75 entités, ainsi que le banc d'essai sur le pilote ;
   - les **crédits de l'API se sont épuisés** pendant la collecte, donc les 243 entités restantes et les 24 de la capture ont été jugées par des sous-agents Sonnet, avec la même consigne et le même schéma (`complet/a-juger.system.txt`, `a-juger.schema.json`). Plusieurs de ces sous-agents ont dit avoir appliqué des règles par motif sur les grandes listes d'adresses. Ce premier jugement est donc moins fiable que celui d'Opus, et c'est la revérification ci-dessous qui fait foi.
4. **Revérification sur 100 % des adresses proposées** :
   - re-fetch de la page source pour vérifier que l'adresse y figure toujours : 289 sur 292, les 3 autres sont écartées ;
   - nouveau jugement par un second agent, sans le contexte du premier : 309 adresses proposées, 249 confirmées, 47 rejetées. Le **taux d'erreur du premier jugement est donc d'environ 16 %**. Seules les adresses confirmées sont en base.
5. **Règles de prudence en code** :
   - une adresse rejetée parce qu'elle est dédiée à un seul salon est gardée pour ce salon si la page source est sur le site de ce salon (10 cas) ;
   - une adresse « générale » dont le domaine est celui d'un seul salon d'un organisateur multi-salons est rattachée à ce seul salon (1 cas).
6. **Garde-fous à l'insertion** (`scripts/contact-emails-apply.mts`) : format de l'adresse, préfixes exclus, présence de l'adresse dans l'extrait, URL source et dates obligatoires, une ligne par salon et par prestataire.

Sécurité (règle 15) :
- la table est refusée à la clé anon (`permission denied`) ;
- `scripts/test-salons-public-access.mts` couvre maintenant `contact_emails` : « tout est OK » ;
- `salons.organizer_email` reste vide sur toutes les fiches, et `providers.email` reste à 74, avant comme après l'insertion.

## Limites

- **Taux d'erreur résiduel non mesuré.** Une adresse en base a été acceptée par deux jugements indépendants et retrouvée sur sa page. Personne n'a mesuré un échantillon contre une vérité terrain humaine. Je recommande un contrôle humain sur 20 lignes tirées au hasard avant le premier envoi.
- Certaines adresses sont des **boîtes de service client ou d'inscription** (par exemple support-client@, inscription@), acceptées comme génériques. Elles restent à trier au moment d'un envoi.
- Les noms d'organisateur de la base ne sont pas corrigés : par exemple, Nordbat est attribué à « CCI Grand Lille » alors que la page nomme Expo Conseil. L'adresse est rattachée au salon par `salon_id`, ce qui reste juste.
- **Rien n'utilise encore la table** : `agoris-mail` lit toujours `providers.email`. L'utiliser pour transmettre les demandes, ou pour prospecter, est une décision séparée (voir `tasks/todo.md`).

## Fichiers

- **La base fait foi** : table `contact_emails` (270 lignes, avec URL source, extrait, dates).
- **Aucun fichier de données n'est dans le repo** : ni les entités, ni les candidats, captures, jugements, revérifications, `resultats.json` ou la liste des arbitrages. Ils contiennent des adresses, nominatives comprises pour les fichiers bruts. Ils sont gardés en local, hors du repo, dans le dossier de notes de la session (`~/Library/Application Support/Claude/side-session-notes/local_ffc9e763-…/collecte-emails-brut/` : `pilote/`, `complet/`, `repo-pilote/`, `repo-complet/`, dont `repo-complet/arbitrages.md` et `repo-complet/resultats.json`).
- **Adresses nominatives masquées** dans les extraits enregistrés en base (18 lignes), par « [adresse nominative masquée] ». Les noms de personnes qui figurent dans le texte des pages publiques restent.
- Scripts du repo : `scripts/diag-collecte-emails-{fetch,judge,retenues,presence,final}.mts` (chaîne), `scripts/contact-emails-apply.mts` (insertion), `scripts/test-salons-public-access.mts` (couvre `contact_emails`).

## Clôture (2026-11-30)

Julien abandonne la prospection, qui n'était pas son objectif, et confie à la session les autres suites.

- **Contrôle de 20 lignes au hasard** : 20 sur 20 acceptables, aucune erreur. 2 cas limites :
  - SudVinBio (Millésime BIO) : contact@ est l'adresse générale de l'organisateur, mais sa page renvoie les questions sur le salon vers un formulaire ;
  - Grand Pavois : l'adresse générale est citée dans un passage sur les données personnelles.
- **Arbitrages : 4 acceptés, 12 rejetés.**
  - Acceptés : comm@anpph.fr, contact@cycleau.fr (3 salons), commercial@euroforest.fr, et info@premierevision.com pour Tranoï (Première Vision est propriétaire du site, d'après les mentions légales).
  - Rejetés : adresses de services sans rapport, de prestataires extérieurs ou d'agences, réservées aux visiteurs, d'un service technique ou du service abonnements, publiées sous le nom d'une personne, ou seulement nominatives.
  - La table compte **276 lignes**, et **273 salons publiés** ont une adresse connue.
- **Branchement d'`agoris-mail`** (Edge Function déployée le 2026-11-30) :
  - **Demande d'exposant** sur une fiche non revendiquée : si une adresse est connue, la fiche affiche le formulaire « Demander à exposer » au lieu du seul lien vers le site officiel, et la demande part à l'adresse relevée, la réponse revenant directement chez l'exposant. L'e-mail dit d'où vient l'adresse, invite à revendiquer la fiche et donne le moyen de ne plus rien recevoir (écrire à l'adresse admin, qui passe la ligne en `opted_out`).
  - **Devis** pour un prestataire sans adresse publique : envoi à l'adresse relevée, avec la même mention, sinon relais par l'admin comme avant.
  - **Indicateur public** `salons.has_organizer_contact` (booléen seul, tenu par trigger, migration `20261202000000`). L'adresse reste interne.
- **Tests sans destinataire réel** (adresses `@example.invalid`, lignes supprimées après) :
  - sans adresse : refus 404, comme avant ;
  - avec adresse : demande enregistrée et transmise (`notified_count` à 1), devis relayé (200) ;
  - trigger : passer la ligne en `opted_out` retire l'indicateur, la réactiver le remet ;
  - interface vérifiée en local : formulaire sur Petrochymia, lien vers le site officiel sur E-world.
