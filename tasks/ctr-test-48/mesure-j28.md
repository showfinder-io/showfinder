# Test CTR 48 : mesure J+28

- Mesure faite le 2026-11-29 (tâche planifiée), script `scripts/diag-ctr-test-48-mesure.ts`, données brutes `mesure-2026-10-30_2026-11-26.json`.
- Source : GSC, propriété `sc-domain:agoris.io`, dimension page, `dataState: final`. Complétude contrôlée : 28 jours finaux sur 28, dernier jour 2026-11-26.
- Fenêtre de mesure : 2026-10-30 → 2026-11-26 (28 j, lendemain du déploiement du 2026-10-29). Référence : 2026-09-30 → 2026-10-27 (`baseline-2026-09-30_2026-10-27.json`).
- Position agrégée : moyenne pondérée par les impressions. Δ position > 0 = la page recule.

## Verdict

| Groupe | Avant (clics / impr., CTR) | Après (clics / impr., CTR) | Δ CTR | Δ relatif | Position avant → après |
|---|---|---|---|---|---|
| Traités (19) | 76 / 16 511, 0,46 % | 167 / 22 720, 0,74 % | +0,27 pt | +59,7 % | 7,5 → 7,3 |
| Témoins (19) | 131 / 22 089, 0,59 % | 286 / 39 353, 0,73 % | +0,13 pt | +22,5 % | 7,6 → 7,4 |

**Juge fixe : la variation des traités (+0,27 pt) est supérieure à celle des témoins (+0,13 pt). On garde les nouveaux titres.**

Contrôles de robustesse (mêmes données, hors règle de décision) :

| Sous-ensemble | Traités : avant → après | Témoins : avant → après |
|---|---|---|
| Pages concluantes seules (14 traitées, 18 témoins) | 0,43 % → 0,63 % (+0,21 pt) | 0,60 % → 0,73 % (+0,13 pt) |
| Strate « salon pendant la mesure » (9 / 9) | 0,51 % → 0,79 % (+0,28 pt) | 0,53 % → 0,75 % (+0,22 pt) |
| Strate « salon après la mesure » (10 / 10) | 0,42 % → 0,66 % (+0,24 pt) | 0,69 % → 0,65 % (-0,04 pt) |

Le sens du résultat tient dans chaque sous-ensemble. L'écart est le plus net sur la strate « après », où la saisonnalité pèse le moins : c'est là que le titre seul joue.

Limite : les volumes par page sont faibles (0 à 41 clics). L'agrégat est lisible, une page isolée l'est peu : un écart de 2 clics suffit à inverser un CTR de page.

## Pages traitées

| Page | Strate | Avant : clics / impr., CTR, pos. | Après : clics / impr., CTR, pos. | Δ CTR | Δ pos. | D5 |
|---|---|---|---|---|---|---|
| /salons/smcl | pendant | 4 / 1 457, 0,27 %, 9,5 | 10 / 1 916, 0,52 %, 10,4 | +0,25 | +1,0 | concluante |
| /salons/congres-francais-psychiatrie | pendant | 1 / 626, 0,16 %, 6,8 | 9 / 2 443, 0,37 %, 7,1 | +0,21 | +0,4 | concluante |
| /salons/paris-sante-femmes | pendant | 7 / 851, 0,82 %, 7,5 | 11 / 1 057, 1,04 %, 7,3 | +0,22 | -0,2 | concluante |
| /salons/euronaval-paris | pendant | 5 / 869, 0,58 %, 10,2 | 41 / 3 153, 1,30 %, 6,5 | +0,72 | -3,7 | **non concluante** |
| /salons/energaia-montpellier | pendant | 2 / 629, 0,32 %, 11,7 | 7 / 352, 1,99 %, 21,3 | +1,67 | +9,6 | **non concluante** |
| /salons/workplace-meetings-cannes | pendant | 7 / 797, 0,88 %, 6,7 | 2 / 344, 0,58 %, 9,3 | -0,30 | +2,6 | **non concluante** |
| /salons/architect-at-work-nantes | pendant | 4 / 572, 0,70 %, 7,7 | 4 / 502, 0,80 %, 8,1 | +0,10 | +0,3 | concluante |
| /en/salons/jdp-paris | pendant | 5 / 762, 0,66 %, 5,4 | 11 / 1 071, 1,03 %, 5,4 | +0,37 | 0,0 | concluante |
| /salons/educatech-expo | pendant | 2 / 719, 0,28 %, 7,0 | 8 / 2 246, 0,36 %, 6,7 | +0,08 | -0,3 | concluante |
| /salons/viteff | après | 4 / 1 053, 0,38 %, 8,9 | 0 / 222, 0,00 %, 6,1 | -0,38 | -2,8 | **non concluante** |
| /salons/jfhod | après | 4 / 598, 0,67 %, 8,6 | 2 / 452, 0,44 %, 8,7 | -0,23 | +0,1 | concluante |
| /salons/rencontres-amrae | après | 0 / 660, 0,00 %, 9,0 | 5 / 330, 1,52 %, 8,2 | +1,52 | -0,7 | concluante |
| /salons/europack-euromanut-lyon | après | 4 / 523, 0,76 %, 8,9 | 2 / 527, 0,38 %, 6,7 | -0,39 | -2,2 | **non concluante** |
| /salons/iode | après | 7 / 703, 1,00 %, 5,3 | 7 / 793, 0,88 %, 5,3 | -0,11 | +0,1 | concluante |
| /salons/cosmetagora-paris | après | 1 / 912, 0,11 %, 6,2 | 14 / 984, 1,42 %, 6,2 | +1,31 | 0,0 | concluante |
| /salons/cplf | après | 10 / 1 881, 0,53 %, 6,5 | 20 / 1 742, 1,15 %, 7,6 | +0,62 | +1,0 | concluante |
| /salons/sofins | après | 3 / 711, 0,42 %, 5,7 | 6 / 529, 1,13 %, 6,2 | +0,71 | +0,4 | concluante |
| /en/salons/museum-connections | après | 4 / 579, 0,69 %, 5,5 | 3 / 407, 0,74 %, 6,4 | +0,05 | +0,9 | concluante |
| /en/salons/amwc | après | 2 / 1 609, 0,12 %, 6,6 | 5 / 3 650, 0,14 %, 6,4 | +0,01 | -0,2 | concluante |

## Pages témoins

| Page | Strate | Avant : clics / impr., CTR, pos. | Après : clics / impr., CTR, pos. | Δ CTR | Δ pos. | D5 |
|---|---|---|---|---|---|---|
| /salons/data-centre-world-paris | pendant | 8 / 3 229, 0,25 %, 7,3 | 57 / 13 300, 0,43 %, 6,8 | +0,18 | -0,5 | concluante |
| /salons/beauty-profs-marseille | pendant | 20 / 3 101, 0,64 %, 7,9 | 65 / 7 233, 0,90 %, 7,7 | +0,25 | -0,1 | concluante |
| /en/salons/satis | pendant | 5 / 604, 0,83 %, 5,5 | 5 / 408, 1,23 %, 6,3 | +0,40 | +0,8 | concluante |
| /salons/salon-alpin | pendant | 10 / 1 332, 0,75 %, 8,0 | 34 / 2 457, 1,38 %, 7,7 | +0,63 | -0,3 | concluante |
| /salons/congres-francais-urologie | pendant | 6 / 909, 0,66 %, 7,6 | 35 / 2 438, 1,44 %, 7,5 | +0,78 | -0,1 | concluante |
| /salons/carrefour-pathologie | pendant | 5 / 1 011, 0,49 %, 6,9 | 8 / 768, 1,04 %, 8,0 | +0,55 | +1,1 | concluante |
| /en/salons/congres-sofcot | pendant | 5 / 561, 0,89 %, 6,6 | 9 / 734, 1,23 %, 6,5 | +0,33 | -0,1 | concluante |
| /salons/satis | pendant | 2 / 733, 0,27 %, 7,3 | 11 / 1 039, 1,06 %, 7,1 | +0,79 | -0,2 | concluante |
| /salons/jdp-paris | pendant | 7 / 1 469, 0,48 %, 7,1 | 9 / 2 791, 0,32 %, 7,2 | -0,15 | +0,1 | concluante |
| /salons/congres-sfd | après | 30 / 3 146, 0,95 %, 6,9 | 13 / 2 657, 0,49 %, 7,7 | -0,46 | +0,8 | concluante |
| /salons/euroforest | après | 9 / 944, 0,95 %, 9,1 | 5 / 382, 1,31 %, 9,8 | +0,36 | +0,7 | concluante |
| /salons/congres-des-audioprothesistes | après | 5 / 573, 0,87 %, 6,3 | 0 / 511, 0,00 %, 7,4 | -0,87 | +1,1 | concluante |
| /salons/devoxx-france | après | 3 / 722, 0,42 %, 7,3 | 2 / 833, 0,24 %, 7,8 | -0,18 | +0,5 | concluante |
| /salons/sival-angers | après | 2 / 571, 0,35 %, 8,6 | 7 / 694, 1,01 %, 8,4 | +0,66 | -0,1 | concluante |
| /salons/innovagri | après | 6 / 623, 0,96 %, 9,4 | 3 / 926, 0,32 %, 10,4 | -0,64 | +0,9 | concluante |
| /salons/ces-las-vegas | après | 2 / 525, 0,38 %, 11,9 | 3 / 439, 0,68 %, 9,4 | +0,30 | -2,4 | **non concluante** |
| /salons/salon-des-vins-de-loire | après | 2 / 862, 0,23 %, 7,3 | 5 / 679, 0,74 %, 7,5 | +0,50 | +0,2 | concluante |
| /salons/europropre | après | 4 / 591, 0,68 %, 9,6 | 3 / 477, 0,63 %, 9,1 | -0,05 | -0,5 | concluante |
| /salons/exphotel-bordeaux | après | 0 / 583, 0,00 %, 6,9 | 12 / 587, 2,04 %, 6,7 | +2,04 | -0,1 | concluante |

Pages non concluantes (D5, position qui bouge de plus de 2 rangs) : 6, dont 5 traitées (euronaval-paris, energaia-montpellier, workplace-meetings-cannes, viteff, europack-euromanut-lyon) et 1 témoin (ces-las-vegas). Elles restent dans l'agrégat du juge (la règle porte sur le groupe entier) mais ne sont pas jugées page par page.

## Pages proposées au retour à l'ancien titre

Règle : page traitée concluante dont le CTR baisse alors que le CTR agrégé des témoins monte (+0,13 pt).

| Page | Δ CTR | Clics avant → après | Ancien titre (bloc ROLLBACK de `supabase/migrations/20261029000000_ctr_test_48_seo_titles.sql`) |
|---|---|---|---|
| /salons/jfhod | -0,23 pt | 4 → 2 | « JFHOD 2027 : 11-14 mars au Palais des Congrès de Paris » |
| /salons/iode | -0,11 pt | 7 → 7 | « IODE 2027 Vannes : 27-28 janvier, salon hôtellerie plein air » |

**Décision de Julien le 2026-11-29 : pas de retour, les nouveaux titres sont gardés sur jfhod et iode.** À noter avant de valider : ces deux baisses tiennent à 2 clics (jfhod) et à 0 clic d'écart sur des impressions en hausse (iode). Elles sont dans le bruit ; la règle les désigne, mais le gain attendu d'un retour est quasi nul. Le tarif « 490 € jusqu'au 21 févr. » du titre JFHOD expire de toute façon pendant l'édition 2027 et devra être retiré à cette date.

## Événements communs et contrôles

- Maillage interne modifié en prod le 2026-10-29 à 15:11 UTC (#167), sur tout le site : absorbé par le témoin. Les positions agrégées bougent peu (-0,2 dans les deux groupes).
- Roll 2027 : aucun des 38 slugs n'apparaît dans `tasks/roll-2027/journal.json` (contrôle du 2026-11-29).
- Aucune migration `UPDATE salons` après le test sur la fenêtre (`git log -- supabase/migrations` : la migration secteurs de #167, événement commun, puis deux migrations prestataires #166 et 3345935).

## Gel

Verdict rendu : **le gel SEO et MDX des 38 pages est levé** à compter du 2026-11-29, jfhod et iode compris (retour à l'ancien titre refusé par Julien le même jour).
