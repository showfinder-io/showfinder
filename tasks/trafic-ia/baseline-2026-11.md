# Trafic venant des assistants IA : mesure de novembre 2026

Mesure faite le 2026-11-29 (todo volet J), lecture seule : `./node_modules/.bin/tsx scripts/diag-trafic-ia.ts --from 2026-08-01`, GA4 `properties/530912583`, période 2026-08-01 → 2026-11-28. Chiffres observés seulement. Référence : `baseline-2026-10.md`.

## Semaines de novembre

| Semaine (lundi) | Jours | Total site | IA | Part | ChatGPT | Gemini | Perplexity |
|---|---|---|---|---|---|---|---|
| 2026-10-26 | 7 | 1 113 | 94 | 8,4 % | 86 | 4 | 3 |
| 2026-11-02 | 7 | 1 453 | 144 | 9,9 % | 136 | 7 | 0 |
| 2026-11-09 | 7 | 1 458 | 155 | 10,6 % | 142 | 7 | 4 |
| 2026-11-16 | 7 | 1 628 | 135 | 8,3 % | 119 | 9 | 2 |
| 2026-11-23 | 6 | 1 779 | 123 | 6,9 % | 114 | 5 | 2 |

Du 2026-11-02 au 2026-11-28 : 557 sessions IA sur 6 318 (8,8 %), contre 732 sur 9 610 (7,6 %) pour les trois mois de la référence (2026-08-01 → 2026-10-28). Novembre seul fait donc les trois quarts du volume des trois mois précédents réunis.

## Engagement (période entière, 2026-08-01 → 2026-11-28)

| Segment | Sessions | Part | Engagement | Pages vues / session |
|---|---|---|---|---|
| IA (toutes sources) | 1 339 | 8,1 % | 60,0 % | 2,25 |
| chatgpt.com / ai-assistant | 1 156 | 7,0 % | 60,6 % | 2,33 |
| google / organic | 8 916 | 54,2 % | 56,8 % | 1,31 |
| Total site | 16 453 | 100 % | 51,4 % | 1,37 |

## Contrôles demandés par la todo

- Sources IA nouvelles dans la liste : doubao.com / referral (5 sessions), chatgpt.com / (none) (2). Rien de significatif.
- Sessions `(direct)` avec un utm d'assistant : 0 sur 3 085 (0 à la référence).
- Referrer d'assistant classé dans une autre source : 4 sessions.
- Pages d'entrée IA : les pages secteurs et villes dominent (btp-construction 56, villes/paris 52, cosmetique-beaute 28, agriculture 28), alors que leur trafic Google est faible (positions 13 à 39). ChatGPT envoie vers les hubs, Google vers les fiches.

## Lecture

La part IA reste entre 7 et 11 % par semaine et progresse au même rythme que le reste du site : c'est une source stable, ce n'est pas un relais de croissance autonome. Décision du 2026-10-29 inchangée : on mesure, sans chantier de contenu dédié.
