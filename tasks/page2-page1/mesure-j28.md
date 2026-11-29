# Page 2 vers page 1 : mesure J+28 (todo K6)

- Mesure faite le 2026-11-29. Exports GSC `scripts/diag-page2-page1-export.ts` (propriété `sc-domain:agoris.io`, dimension page, données finales) : référence `gsc-2026-09-30_2026-10-27/` (ré-export identique au fichier du 2026-10-29), mesure `gsc-2026-10-30_2026-11-26/`. Comparaison : `node scripts/diag-page2-page1-mesure.mjs <ref> <mesure>`, détail par page dans `gsc-2026-10-30_2026-11-26/mesure.json`.
- Contrôle : la liste figée (189 pages de `reference.json`) redonne 253 clics et 37 535 impressions sur le ré-export, comme la référence.
- Leviers évalués : maillage interne en prod le 2026-10-29 à 15:11 UTC (#167), rattachement art-culture (K2), refresh MDX de foire-agricole-tarbes (K3), Request Indexing (K4).

## Résultat

| Groupe | Pages | Clics | Impressions | CTR | Position | En page 1 après |
|---|---|---|---|---|---|---|
| Priorisées | 53 | 144 → 116 | 18 865 → 18 558 | 0,76 % → 0,63 % | 13,5 → 14,4 | 11 |
| Autres pages de la liste | 108 | 90 → 112 | 13 019 → 13 845 | 0,69 % → 0,81 % | 14,0 → 15,8 | 35 |
| Lieux et prestataires de la liste | 28 | 19 → 17 | 5 651 → 6 218 | 0,34 % → 0,27 % | 13,7 → 15,4 | 7 |
| Liste entière | 189 | 253 → 245 | 37 535 → 38 621 | 0,67 % → 0,63 % | 13,7 → 15,1 | 53 |
| Témoin : pages en position 4-10, hors liste | 626 | 1 927 → 2 211 | 139 378 → 183 274 | 1,38 % → 1,21 % | 7,4 → 7,6 | 501 |

**Verdict : pas de gain mesurable.** La position agrégée de la liste recule (13,7 → 15,1) et ses clics baissent (-3 %), alors que le témoin en position 4-10 gagne 15 % de clics. Parmi les 53 priorisées, 19 progressent et 33 reculent.

Les 53 pages en page 1 après coup ne prouvent rien : la liste a été tirée dans la tranche 11-20, et une partie des pages en sort de chaque côté sans intervention (retour vers la moyenne).

## Lecture

- Les plus fortes baisses des priorisées sont des salons tenus en octobre ou novembre 2026, dont la demande s'effondre après l'événement : paris-games-week (21 → 1 clic, position 12,1 → 25,1), mipcom (7 → 1), congres-hlm (13 → 3), franchise-expo-lyon (3 → 0). La saisonnalité pèse plus que le levier sur cette fenêtre, et le tirage n'avait pas de groupe témoin dans la liste.
- Plus forte hausse : /secteurs/tech-numerique (2 → 12 clics, position 17,5 → 13,3), la page dont le maillage a le plus changé (hub secteur complet).
- Conclusion pratique : le maillage interne seul ne fait pas monter des fiches de page 2 en page 1 à 28 jours. Il reste utile pour l'exploration, mais pas comme levier de classement à reconduire tel quel.
