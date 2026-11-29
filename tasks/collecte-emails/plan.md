# Collecte d'adresses e-mail prestataires et organisateurs : plan

Statut : **brouillon, à valider par Julien**. Rien n'est collecté ni écrit en base avant validation.
Date : 2026-11-29.

## 1. Objectif

Constituer, pour les prestataires et les organisateurs de salons présents dans la base Agoris, un fichier d'adresses e-mail professionnelles génériques, chacune avec sa source. Usage visé : transmettre les demandes des visiteurs (devis, demandes d'exposants), puis peut-être prospecter. **Aucun envoi dans cette tâche.**

## 2. État des lieux chiffré

Mesuré en base prod le 2026-11-29 par requête SQL directe (session parente « Revendication de fiche par les organisateurs »). Cette session n'a pas encore d'accès en lecture à la base : la lecture de `.env.local` a été refusée et le MCP Supabase n'a pas de jeton.

| Indicateur | Valeur | Statut |
|---|---|---|
| Prestataires en base | 87 | mesuré |
| Prestataires sans adresse e-mail | 13 | mesuré |
| dont avec `website_url` | 13 | mesuré |
| Salons publiés | 470 | mesuré |
| dont avec `website_url` | 470 | mesuré |
| dont avec `organizer_name` | 470 | mesuré |
| Organisateurs distincts (`organizer_name` brut) | 330 | mesuré, avant normalisation |
| `salons.organizer_email` renseigné | 0 | mesuré |

Mesures complémentaires de cette session (REST service-role, lecture seule, 2026-11-29) :

| Indicateur | Valeur |
|---|---|
| Organisateurs après normalisation (casse, accents, SAS/SA/SARL/groupe) | 325 (5 noms avaient des variantes d'écriture) |
| Organisateurs avec 1 seul salon publié | 278 |
| avec 2 à 4 salons | 35 |
| avec 5 salons ou plus | 12 (Comexposium 20, WeYou 16, RX France 15, GL events 9, GL events Exhibitions Industrie 9, Infopro Digital Trade Shows 9…) |
| Domaines distincts des sites de salons | 443 |

Ce qu'on en tire :
- Pour 278 organisateurs, le seul site connu est celui de leur unique salon : c'est la page à lire en premier.
- La normalisation ne suffit pas toujours. « Reed Expositions » (6 salons) et « RX France » (15) sont la même société renommée, et « GL events » et « GL events Exhibitions Industrie » sont deux entités du même groupe. Ces rapprochements passent par Jev puis par arbitrage (§5), jamais par fusion automatique.
- Les 13 prestataires sans adresse : db-schenker-paris (site dsv.com), gl-events-venues-lyon, pico-international-paris, iboo-studio, mci-france-paris, media-product, equateur-expo, lenotre-paris, videlio, expocom, idee-fixe, la-p-tite-histoire, agence-bosco. Trois d'entre eux (GL events Venues, Pico, MCI France) sont ceux dont l'adresse a été retirée après la revérification du 2026-11-13 : seules des adresses de groupe hors sujet (communication@, privacy@, dpo@) y avaient été trouvées, donc échec probable. db-schenker-paris pointe vers dsv.com (rachat), à signaler.

Point d'attention : les 74 adresses existantes ne sont pas toutes fiables. La revérification du 2026-11-13 (`tasks/contacts-seed-avril-2026-11-13.md`) a trouvé 3 adresses sur 3 absentes du site officiel (seed d'avril). Option : contrôler aussi les 74 avec la même méthode (voir §9, décision 2).

## 3. Cadre RGPD

- Adresses **génériques d'entreprise uniquement** (contact@, info@, commercial@, salons@, exposants@…), relevées là où l'entreprise les publie elle-même : son site officiel, ou le site officiel du salon pour l'organisateur.
- **Exclu** : adresse nominative d'une personne (prenom.nom@, p.nom@, initiales), adresse d'un DPO ou d'un service sans rapport (dpo@, privacy@, rgpd@, careers@, recrutement@, presse@ sauf faute de mieux pour un organisateur, à discuter), LinkedIn, annuaires tiers, devinette de format, adresse construite à partir d'un domaine.
- **Une source par adresse** : URL de la page où l'adresse apparaît, date de relevé, extrait de contexte (texte autour de l'adresse) gardé pour la revérification.
- Le stockage est **interne** (§6), jamais lisible avec la clé publique.
- **Aucun envoi d'e-mail.** La prospection (texte, lien de désinscription, mention de la source de l'adresse, base légale de l'intérêt légitime B2B) est une décision séparée de Julien.

## 4. Méthode de collecte

Une adresse retenue par organisation (prestataire, ou organisateur dédoublonné).

1. **Constitution de la liste** (script déterministe, pas de LLM) : prestataires sans `email`, organisateurs distincts après normalisation du nom (casse, accents, formes juridiques SAS/SA/SARL, espaces). Pour chaque organisateur : sites des salons qu'il organise, et site propre s'il est connu.
2. **Pages lues**, dans cet ordre, sur le domaine officiel uniquement : page contact, mentions légales, page « exposer » / « devenir exposant » (organisateurs), pied de page de l'accueil. Fetch HTML brut (`curl` avec user-agent navigateur), décodage des e-mails Cloudflare et `mailto:`. Sites rendus en JS ou anti-robot : capture via navigateur par un seul agent (mémoire `sites-anti-robot-capture-navigateur`).
3. **Extraction** : regex sur le HTML et le texte, déterministe. On garde toutes les adresses trouvées avec leur URL et leur contexte.
4. **Filtrage déterministe** : domaine de l'adresse = domaine du site (ou domaine du groupe explicitement nommé dans les mentions légales) ; retrait des adresses manifestement nominatives par motif (`x.y@`, prénom connu) et des préfixes exclus (§3).
5. **Choix d'une adresse** quand il en reste plusieurs, et contrôle « générique ou nominative » sur les cas ambigus : Jev (§5).
6. **Revérification par un second agent** (contexte vierge) : il refait le fetch de l'URL source et confirme que l'adresse y figure, sur le bon domaine, rattachée à la bonne entité. Une adresse non retrouvée est rejetée.
7. **Sortie** : fichier `tasks/collecte-emails/resultats.json` (+ résumé `.md`) : entité, adresse, URL source, date, contexte, verdict de revérification, motif de rejet le cas échéant. Les entités sans adresse sont listées avec la raison (formulaire seul, site injoignable, adresse nominative seulement…).

Organisateurs : piège principal = l'organisateur réel diffère du nom en base, ou le site du salon affiche l'adresse du lieu, d'une agence ou d'un commissaire. L'adresse doit être rattachée par la page à l'organisateur ou au salon lui-même, sinon rejet.

## 5. Ce qui passe par Jev, et ce qui n'y passe pas

| Étape | Outil | Pourquoi |
|---|---|---|
| Liste des entités, normalisation des noms | script | règles fixes |
| Fetch des pages, décodage, extraction regex | script | collecte, pas de jugement |
| Filtre domaine, préfixes exclus | script | règle fixe |
| « Cette adresse est-elle générique ou nominative ? » (cas ambigus : `jm@`, `direction@`, prénom seul) | **Jev** | décision typée booléenne |
| « Parmi ces N adresses, laquelle sert au contact commercial / exposants ? » | **Jev** | classement typé sur une liste courte |
| « Ces deux noms d'organisateur désignent-ils la même organisation ? » (dédoublonnage des cas non résolus par la normalisation) | **Jev** | décision typée |
| « L'extrait de contexte rattache-t-il l'adresse à l'entité X ? » | **Jev** | vérification d'une condition |
| Recherche du site officiel d'un organisateur absent de la base | LLM (sous-agent Sonnet, recherche web) | recherche ouverte |
| Capture des sites anti-robot | sous-agent avec navigateur | collecte |
| Revérification | second agent Sonnet, contexte vierge, + re-fetch scripté | indépendance demandée |

Les sorties Jev sont tracées dans le fichier de résultats (question, réponse, probabilité). Seuil de confiance proposé : en dessous de 0,8, l'adresse part en arbitrage humain au lieu d'être retenue.

## 6. Stockage

Proposition : **une table interne unique `contact_emails`**, pour les deux types d'entités.

```sql
CREATE TABLE public.contact_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('provider', 'organizer')),
  provider_id uuid REFERENCES public.providers(id) ON DELETE CASCADE,
  organizer_name text,            -- nom normalisé, clé de regroupement des salons
  email text NOT NULL,
  source_url text NOT NULL,
  source_excerpt text,
  collected_at date NOT NULL,
  verified_at date,               -- revérification par le second agent
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'rejected', 'opted_out')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((entity_type = 'provider') = (provider_id IS NOT NULL))
);
ALTER TABLE public.contact_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.contact_emails FROM anon, authenticated;
-- lecture admin éventuelle : GRANT SELECT TO authenticated + policy admin/editor, comme salon_claims
```

- **`salons.organizer_email` n'est pas rempli** : colonne publique.
- **`providers.email` n'est pas rempli non plus** dans cette tâche : la colonne est publique et émise dans le JSON-LD de la fiche (`src/app/[locale]/prestataires/[slug]/page.tsx`). L'adresse est déjà publiée par l'entreprise, mais la republier sur Agoris est un choix à part (§9, décision 1).
- Le statut `opted_out` prépare la désinscription d'une future prospection.
- Après la migration : `scripts/test-salons-public-access.mts` et un test équivalent sur `contact_emails` avec la clé anon (attendu : refus).
- Conséquence : `agoris-mail` lit aujourd'hui `providers.email`. Pour qu'il utilise les nouvelles adresses, il faudra une évolution de la fonction (lecture de `contact_emails`, service-role). Hors périmètre de cette tâche, notée en suite dans `tasks/todo.md`.

Insertion : script déterministe `scripts/contact-emails-apply.ts` qui lit `resultats.json`, n'insère que les lignes revérifiées, en `upsert` idempotent. Exécuté avec la clé service-role, jamais par l'agent qui navigue sur les sites tiers.

## 7. Étapes et validations

1. **Plan** (ce fichier) : validation Julien.
2. **Pilote 20 entités** : 10 prestataires tirés au hasard parmi les 13 sans adresse, et 10 organisateurs : 3 parmi ceux qui ont 5 salons ou plus, 2 parmi ceux qui en ont 2 à 4, et 5 parmi ceux qui n'en ont qu'un. Mesures : taux de réussite (entités avec une adresse retenue / 20), taux d'erreur après revérification (adresses rejetées par le second agent / adresses proposées), temps et coût. Compte rendu à Julien avant de continuer.
3. **Collecte complète**, si le pilote est validé : migration `contact_emails`, script d'insertion, rapport final chiffré, PR vers main (`gh pr create --body-file`), CI verte.

## 8. Critères de fin

- [ ] Chaque entité de la liste a un verdict : adresse retenue, ou raison de l'absence.
- [ ] 100 % des adresses retenues ont une URL source, une date de relevé et un extrait, et ont été retrouvées par le second agent sur cette URL.
- [ ] 0 adresse nominative, 0 adresse hors du domaine de l'entité (ou de son groupe nommé), contrôlé par script sur le fichier final.
- [ ] Taux d'erreur du pilote après revérification affiché tel quel ; seuil proposé pour lancer la collecte complète : ≤ 5 %.
- [ ] Table `contact_emails` sans aucun accès anon, prouvé par un appel REST avec la clé publique (refus attendu).
- [ ] `salons.organizer_email` et `providers.email` inchangés (comptage avant / après).
- [ ] Aucun e-mail envoyé.
- [ ] Rapport final : chiffres par type d'entité, taux de réussite, taux d'erreur, liste des arbitrages humains.
- [ ] PR vers main, CI verte.

## 9. Décisions demandées à Julien

1. **Stockage** : table interne `contact_emails` (proposé), ou colonnes internes sur `providers` et une table organisateurs ? Et pour les prestataires : faut-il plus tard recopier l'adresse dans `providers.email` (publique, affichée) pour qu'`agoris-mail` l'utilise sans changement de code ?
2. **Contrôle des 74 adresses existantes** : inclus dans la collecte complète (même méthode), ou hors périmètre ?
3. **Organisateurs** : une adresse par organisateur (proposé), ou une par salon quand l'organisateur publie une adresse dédiée au salon (ex. exposants-sial@) ? La seconde sert mieux les demandes d'exposants.
4. ~~Accès base~~ : réglé, lecture de `.env.local` autorisée par Julien le 2026-11-29.

## 10. Décisions de Julien et réglages retenus (2026-11-29, après le pilote)

Julien : « Vidélio, on garde », pas de revérification de l'existant, choix laissés à la session pour les points 1, 3 et 4, feu vert pour la collecte complète.

- **Videlio** : support-client@videlio.com est retenue.
- **Jugement** : sur ces volumes (environ 320 entités), Jev est remplacé par **Claude Opus 5.5** via l'API Messages, en sortie JSON structurée, avec les mêmes contrôles par adresse (générique, personne nommée, rattachement) et la même décision en code. Les étapes déterministes (fetch, extraction, filtres) restent des scripts. Décision explicite de Julien : c'est une exception à « Jev d'abord ».
- **Décision 1, stockage** : table interne `contact_emails`, sans aucun GRANT à anon ni à authenticated. Ni `providers.email` ni `salons.organizer_email` ne sont touchés. Une ligne par **salon** pour les organisateurs, et une ligne par prestataire. Une adresse propre à un salon (ex. mipstands@ pour MIPCOM) ne vaut que pour ce salon (`scope = 'salon'`). Une adresse de l'organisateur vaut pour tous ses salons (`scope = 'organizer'`). La recherche se fait par `salon_id`, ce qui évite les variantes d'écriture du nom.
- **Décision 2** : les 74 adresses déjà en base ne sont pas revérifiées.
- **Décision 3** : on suit la page. Si la page d'un salon publie une adresse dédiée, elle est rattachée à ce salon seul ; sinon l'adresse de l'organisateur couvre tous ses salons.
- **Décision 4, sites rendus en JavaScript** : un seul sous-agent avec Chrome, sur les seules entités où le fetch ne trouve rien. Pas de Playwright, pour ne pas ajouter de dépendance au projet.
- **Revérification** : par des sous-agents Sonnet à contexte vierge, par lots, sur 100 % des adresses retenues.
