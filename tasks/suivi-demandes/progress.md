# progress : suivi des demandes et alerte de non-livraison (2026-12-28)

## Tâche
Savoir quelles demandes (exposants, devis) sont réellement arrivées, être prévenu quand ce n'est pas le cas, et noter ce qu'elles deviennent. Origine : deux demandes pour Human DAY perdues en décembre sur une adresse morte, alors que `notified_count` valait 1.

## Critères de fin
| # | Critère | Preuve attendue |
|---|---------|-----------------|
| C1 | Chaque demande transmise a une ligne `mail_deliveries` avec l'état réel lu chez Brevo | lignes en base |
| C2 | Un échec de livraison envoie une seule alerte à l'admin, dans l'heure | test de la fonction + e-mail |
| C3 | Une adresse qui rebondit puis délivre (alias) n'est pas comptée en échec | test unitaire sur le cas Solutions RH |
| C4 | `/admin/demandes` liste les demandes, leur état de livraison et le suivi (tri, réponse de l'organisateur, besoin de standiste, note) | recette en prod |
| C5 | Rien de lisible ni modifiable avec la clé publique | script de test des droits |
| C6 | L'historique (23 demandes) est repris | comptage en base |
| C7 | Build, lint et CI verts, merge, déploiement constaté | sorties |

## Hors périmètre
- Relance automatique de l'exposant à 7 jours : écartée le 2026-12-28 (volume faible, un appel apprend plus ; le consentement actuel ne couvre que la transmission à l'organisateur).
- Désactivation automatique d'une adresse morte : l'alerte demande une correction humaine.

## Jev
Aucune étape : l'état de livraison est déterministe, le tri des demandes est fait par un humain.

## Fait (checks observés, 2026-12-28)
- Migrations `20261228170000_mail_deliveries` et `20261228180000_agoris_cron_target` appliquées en prod (poussées depuis une copie filtrée de `supabase/`).
- Edge Function `agoris-mail` déployée avec `delivery_sync`. Tâche pg_cron `agoris-delivery-sync` à la minute 23 de chaque heure, configurée par `scripts/setup-delivery-cron.ts`.
- `test-delivery-status.ts` : 11/11, dont le cas Human DAY. `test-claims-rls.mts` et `test-salons-public-access.mts` : tout OK en prod.
- `test-claims-rls.mts` corrigé : il pouvait envoyer une fausse demande à un vrai organisateur depuis la transmission automatique du 30/11.
- Reprise : 23 demandes, 23 lignes, tri manuel reporté (12 sociétés, 2 auteurs, 4 visiteurs dont un doublon, 4 trop vagues, 1 doublon de société).

## Problèmes ouverts
- Human DAY : `contact@humanday.fr` n'existe plus et le site répond 503. Adresse valide à trouver, puis deux demandes à retransmettre.
- Recontacter les demandeurs pour un autre motif que leur demande (standistes) suppose leur accord écrit : le formulaire ne le recueille pas.

## Corrigé avant merge
- `delivery_sync` lisait Brevo une fois par message : la route n'accepte que quelques appels par fenêtre (429 constaté), les envois les plus anciens n'auraient jamais été relus. Remplacé par une lecture groupée des 14 jours ; rien n'est conclu si Brevo ne répond pas.
- Test réel du 2026-12-28 (exposant et devis vers l'adresse admin, relais temporaires supprimés aussitôt) : deux lignes `mail_deliveries` créées avec leur `message_id`.
