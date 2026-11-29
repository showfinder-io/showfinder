# CTR prestataires et lieux : mesure J+28

- Mesure faite le 2026-11-29. Lot déployé en prod le 2026-10-29 (#166, statut Vercel « Deployment has completed » à 15:30 UTC) ; titres relus en prod le 2026-11-29 sur /prestataires/standistes, /en/prestataires/standistes et /lieux/parc-expo-chalons.
- Script `gsc-export.mjs`, dates passées en arguments (`node gsc-export.mjs <sortie> 2026-10-30 2026-11-26`), mêmes filtres. Exports bruts (non versionnés) dans `audits/ctr-prestataires-lieux-j28/`. Contrôle : le ré-export de la référence redonne 13 clics / 8 703 impressions (prestataires) et 40 / 8 614 (lieux), comme le 2026-10-29.

## Agrégats

| Gabarit | Référence (30/09 → 27/10) | Mesure (30/10 → 26/11) |
|---|---|---|
| Prestataires | 13 clics / 8 703 impr., 0,15 %, pos. 29,0 | 14 / 9 271, 0,15 %, pos. 25,0 |
| Lieux | 40 / 8 614, 0,46 %, pos. 13,6 | 26 / 9 183, 0,28 %, pos. 15,2 |
| Site entier | 2 357 / 202 043, 1,17 % | 3 069 / 279 689, 1,10 % |

## Critères de succès fixés le 2026-10-29

| Critère | Verdict | Preuve |
|---|---|---|
| CTR en hausse sur les pages lieux à position stable (écart < 2 places) | non résolu | 3 pages lieux du top 20 seulement restent stables (meett-toulouse 0,30 → 0,93 %, en/paris-le-bourget 0,19 → 0,41 %, parc-expo-chalons 0,65 → 0 %) : trop peu pour conclure |
| Clics des deux gabarits au-dessus de 53 | **fail** | 40 clics (14 + 26) |
| Position des hubs prestataires FR en baisse (meilleure) | pass, sur une définition approchée | hubs métier FR (standistes, location, audiovisuel…) : position pondérée 38,0 → 32,5. Ce n'est pas exactement le périmètre de la référence de 41,8, qui n'est pas documenté |

**Verdict : pas de gain.** Les clics des lieux reculent (40 → 26) alors que le site entier gagne 30 %. Les volumes sont trop faibles (0 à 8 clics par page) pour juger page par page. Les hubs prestataires remontent un peu, mais restent vers la position 30, sans clics.

Les titles et meta en place ne sont pas retirés : rien n'indique qu'ils nuisent, et l'ancienne version n'avait pas de meilleur CTR mesuré.
