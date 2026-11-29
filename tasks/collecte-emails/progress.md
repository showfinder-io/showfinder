# Progress : collecte d'adresses e-mail

## Tâche
Collecte d'adresses e-mail génériques sourcées (prestataires sans adresse, organisateurs). Plan : `tasks/collecte-emails/plan.md`. Aucun envoi, rien en base avant validation.

## Sorties
- `tasks/collecte-emails/plan.md` : plan (validé par Julien le 2026-11-29 : « Oui, lance le pilote »)
- `tasks/collecte-emails/pilote/entites.json` : 20 entités tirées (graine 20261129)
- `tasks/collecte-emails/pilote/candidats.json` : fetch brut + extraction
- `tasks/collecte-emails/pilote/jugements-fetch.json` : jugements Jev (1re passe)
- `scripts/diag-collecte-emails-fetch.mts`, `scripts/diag-collecte-emails-jev.mts`

## Fait
- État des lieux mesuré (REST service-role, lecture seule) : 13 prestataires sans adresse, 325 organisateurs normalisés.
- Fetch brut : adresses trouvées pour 11 entités sur 20, 9 à zéro (formulaire seul ou rendu JS) → capture navigateur confiée à un sous-agent.
- Jev 1re passe : 19 179 tokens pour 10 entités.
- Dédoublonnage par Jev sur le nom seul : RX France / Reed Expositions = 0,19, alors que ce sont (assumé) la même société renommée. Le dédoublonnage doit reposer sur des preuves (domaine des adresses, éditeur des mentions légales), pas sur la connaissance de Jev.

## Décisions
- Politique de décision en code : adresse retenue si P(générique) ≥ 0,8, P(rattachée) ≥ 0,8 et P(aucune) < 0,3 ; sinon arbitrage humain ou absence.

## Problèmes ouverts
- Décisions 1 à 3 du plan (§9) toujours en attente.

- Pilote terminé : 8 adresses retenues, 7 confirmées par le second agent (12,5 % d'erreur en lecture stricte), 7 entités sur 20 avec une adresse confirmée, 2 adresses manquées. Détail : `pilote/compte-rendu.md`.

- Pilote v2 (corrections 1 à 4, même jeu) : 9 adresses retenues, 0 erreur à la revérification, 9 sur 20 entités avec adresse (organisateurs 7/10). Détail en fin de `pilote/compte-rendu.md`.

## Prochaine action
Attendre le feu vert de Julien pour la collecte complète, et ses décisions 1 à 3 du plan (stockage, revérification des 74, adresse par organisateur ou par salon), plus le mode de capture des sites rendus en JS.

## Collecte complète (en cours, 2026-11-29)
- Décisions de Julien actées au §10 du plan. Entités : 315 organisateurs + 3 prestataires (`complet/entites.json`).
- Fetch : 275 entités avec au moins un candidat, 43 sans (dont 8 sites injoignables) → capture Chrome en 2 lots (`complet/a-capturer-1.json`, `-2.json` → `capture-1.jsonl`, `-2.jsonl`).
- Jugement Opus 5.5 via l'API (`scripts/diag-collecte-emails-judge.mts`) : banc d'essai sur le pilote OK (`pilote/jugements-claude.json`). Collecte : 75 entités jugées, puis **crédits API épuisés** (400 « credit balance is too low ») pour 243 entités. Repli : mêmes consigne et schéma, jugés par des sous-agents Sonnet (`complet/lot-N.jsonl` → `lot-N.answers.jsonl`, relus par `JUDGE_ANSWERS`). Décision en code inchangée.
- Migration `supabase/migrations/20261201000000_contact_emails.sql` écrite, pas appliquée. Script d'insertion : `scripts/contact-emails-apply.mts`.

- Collecte terminée : 270 lignes insérées dans `contact_emails` (migration appliquée en prod le 2026-11-29), 267 salons et 3 prestataires. Détail : `rapport-final.md`, `checks.md`.

## Prochaine action
PR vers main avec CI verte, puis décisions de Julien (suites dans `tasks/todo.md`).
- Les fichiers de données sont sortis du repo (un push qui les contenait a été bloqué pour risque de fuite d'informations) : ils sont dans le dossier de notes local `collecte-emails-brut/`, et la base fait foi.
