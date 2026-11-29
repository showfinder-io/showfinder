# Six petits chantiers de longue traîne : progress

## Tâche

Go Julien du 2026-11-29 (« On fait les 6 »), après son rappel de stratégie : la longue traîne en beaucoup de petits chantiers, pas de bataille sur les requêtes de tête. Les hubs secteur × année ont été écartés (0 à 20 recherches par mois, mesure du 2026-11-29, phase 0 de septembre confirmée).

Source commune : requêtes GSC de 3 mots ou plus où une page Agoris est en position 5 à 30, fenêtre 2026-10-30 → 2026-11-26 (`tasks/page2-page1/gsc-2026-10-30_2026-11-26/page-query.json`, référence figée de tous les chantiers).

| # | Chantier | Pages | Référence (impr. sur les requêtes visées, position) |
|---|---|---|---|
| C1 | Standistes Lyon en anglais | `/en/prestataires/standistes-lyon` | ~600 impr., pos. 6 à 9, 0 clic |
| C2 | Section « Infos pratiques » sur les fiches à requêtes d'intention | 15 fiches de `c2-selection.json` | 1 113 impr. d'intention pour les 10 premières |
| C3 | Deux articles de blog | `/en/blog/mesurer-roi-salon-professionnel`, `/blog/budget-stand-salon-professionnel` | ~450 impr. pos. 13 à 30 ; ~120 impr. pos. 8 à 22 |
| C4 | Fiches lieux à requête précise | grande-halle-d-auvergne, parc-expo-colmar, carrousel-du-louvre, meett-toulouse, paris-le-bourget (EN) | ~800 impr. pos. 8 à 24, 1 clic |
| C5 | Snippet du Festival du livre de Paris | `/salons/festival-livre-paris` | ~1 950 impr. pos. 8 à 9, 9 clics |
| C6 | Section « salons du digital » | `/secteurs/tech-numerique` | ~180 impr. pos. 14 à 19 |

## Critères de fin (écrits avant de commencer)

1. Chaque texte modifié (titres, descriptions, MDX, articles) passe par un writer puis une relecture indépendante qui refait les vérifications sur source primaire ; aucune donnée factuelle sans source (règle 13), aucun tiret cadratin, accents vérifiés, FR et EN alignés quand la page existe dans les deux langues.
2. Écritures en base par script versionné avec dry-run, relecture en base après écriture ; changements de code ou de MDX du repo par PR avec `npm run build` vert, CI verte, déploiement prod constaté via le statut Vercel du commit.
3. Vérification en prod de chaque page modifiée (200, titre et contenu attendus).
4. Une mesure J+28 inscrite dans `tasks/todo.md` avec sa date, sa commande et sa règle : comparer, sur les requêtes visées de chaque chantier, impressions, clics et position à la référence, et au témoin « pages du même gabarit non touchées » sur la même fenêtre.
5. Ce fichier tenu à jour.

## Fait

- 2026-11-29 : référence figée, sélection C2 (`c2-selection.json`, 15 fiches : à venir après le 15/12/2026, sans section Infos pratiques, au moins 10 impressions de requêtes d'intention en position 30 ou mieux ; comic-con-france écartée, édition 2027 non annoncée).

- 2026-11-29 : contenus localisés (C1 `provider_hubs`, C2 et C5 `salons`, C4 `venues`, C6 `sectors`, C3 MDX du repo `content/blog/`). Outils : `scripts/diag-edito-input-export.ts` (entrées C2 au format du pipeline infos pratiques), `scripts/diag-patch-textes.ts` (export « avant » et application des patchs C1, C4, C5, C6, avec verrou et contrôles). Briefs : `handoff/longue-traine-c2/BRIEF.md`, `handoff/longue-traine-6/BRIEF-PATCH.md`. Requêtes réelles par page : `handoff/longue-traine-6/requetes/`.
- 2026-11-29 : writers lancés (Opus) : C2 en 5 lots de 3 fiches, C1, C3, C4, C5, C6.

- 2026-11-29 : C5 appliqué en base (2 relectures OK) : « Festival du Livre de Paris 2027 : 16-18 avril, Grand Palais » (avant : « … : dates, programme, billetterie », 62 car.). Relu en base. Signalé hors périmètre par la relecture r2 : la fiche dit à la fois « 5e » et « 6e édition » (le site officiel ne cite que la 5e, en 2026).

- 2026-11-29 : C1 appliqué en base (2 relectures OK, puis correction : implantation des prestataires décrite sans les nommer, « stand design company » ajouté en EN). Nouveaux h1 et titles FR « Standistes à Lyon : conception et fabrication de stands », EN « Exhibition stand builders and contractors in Lyon: %%NOMBRE%% firms ». Visible en prod au prochain déploiement (cache ISR).
- 2026-11-29 : C6 appliqué en base (2 relectures, 9 corrections) : section « Salons du marketing digital et de la relation client » (All4Customer Paris et Cannes, One to One Retail E-Commerce, Tech for Retail), et corrections de l'existant : liens /salons/vivatech et /salons/big-data-ai-paris (anciens slugs en 308), VivaTech du 16 au 19 juin 2027.
- 2026-11-29 : C3 relu (1 relecture par article) et corrigé, reporté dans `content/blog/` sur la branche `feat/jz-longue-traine-6`.

- 2026-11-29 : C4 appliqué en base sur les 5 lieux (2 relectures, correcteur). Faits ajoutés : adresses, Espace Le Nôtre (1 900 m²), Zénith d'Auvergne (9 400 places, partie intégrante du parc), tram « MEETT Beauzelle ». Faits anciens corrigés ou retirés faute de source primaire : Carrousel 8 800 m² remplacé par 6 635 m² (Viparis), MEETT 155 000 m² retiré (40 000 m² de hall, 15 000 de centre de conventions, 25 000 d'extérieur), parkings et bus détaillés de Colmar remplacés par la FAQ officielle, Hall 2 de la Grande Halle 2022 et non 2021, année de la ligne 17 retirée au Bourget (pages Viparis contradictoires).
- 2026-11-29 : C2 lot 2 (rest-hotel-brest, -caen, -tours) appliqué en base (`diag-edito-roll-2027-apply.ts --apply --dir handoff/longue-traine-c2`), avec correction des horaires du lundi à Brest (18h00 et non 19h00) et du paragraphe réseau périmé (Rouen 2026).

- 2026-11-29 : C2 appliqué en base sur les 15 fiches (5 lots : writer Opus, 2 relectures Sonnet indépendantes, correcteur-traducteur, dry-run puis `--apply`). Erreurs anciennes corrigées en chemin : horaires du lundi à Brest, tarifs SIAE 2025 présentés comme 2027, ligne échue du BudgetTable du CPLF (440 € remplacé par 560 €), « entrée gratuite » non sourcée de l'Aerospace Test (corps et description SEO), « Paris Talks » introuvable sur le site d'All4Pack, badge presse et pochette exposants d'Hotel & Restaurant Meetings, bus 32 des JPRS rétabli. SEO inchangés partout sauf l'Aerospace Test.

- 2026-11-29 : arbitrages L8 appliqués (« le site officiel, on le suit ») : hotel-restaurant-meetings-cannes renommé « Hotel & Hospitality Meetings » (name, MDX FR et EN, SEO) ; festival-livre-paris sans numéro d'édition non publié (MDX, puis description courte FR et EN : « Édition 2026 » au lieu de « 5e édition »).
- 2026-11-29 : le merge de #218 (e2911e4) n'a reçu aucun statut de déploiement Vercel ; ce commit sert aussi à relancer un déploiement.

## Décisions

- C2 : 15 fiches traitées en 5 lots de 3, avec deux relectures indépendantes par lot puis un correcteur-traducteur (process du 12 novembre).

## Problèmes ouverts

- hotel-restaurant-meetings-cannes : le site officiel a renommé le salon « Hotel & Hospitality Meetings » (titre de la page d'accueil). Nom, H1 et SEO non modifiés : un changement de nom passe par un refresh complet FR et EN (règle 14f). À arbitrer.
- festival-livre-paris : la fiche dit à la fois « 5e » et « 6e édition » ; le site officiel ne cite que la 5e (2026).
- Contenus encore datés à surveiller : congres-encephale (tarifs après le 20 janvier), cplf (tarif sur place après le 12 janvier), pages officielles restées sur 2025 (Exphotel, SIAE).

## Prochaine action

Mesure J+28 (todo E3) : fenêtre 2026-11-30 → 2026-12-27, lisible à partir du 2026-12-31.
