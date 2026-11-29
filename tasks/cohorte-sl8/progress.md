# Cohorte shortlist 8 : progress

## Tâche

Go Julien du 2026-11-29 (« Oui, les deux », après la proposition de relancer l'extension du catalogue) : préparer la shortlist 8, de la recherche à la proposition scorée. Rédaction et publication seulement après validation de Julien, comme pour SL5 à SL7.

## Critères de fin de cette étape (écrits avant de commencer)

1. Shortlist écrite dans `tasks/cohorte-trafic-shortlist-8.md` : candidats confirmés par tier, écartés et non vérifiables, chacun avec sa raison.
2. Chaque candidat proposé est un salon réel, absent du catalogue (507 lignes, tous statuts, dédoublonnage lexical puis Jev), avec une prochaine édition (dates, ville, lieu) lue sur source primaire, citation verbatim et URL conservées, et une décision « réel et à venir » rendue par Jev sur la page capturée.
3. Score = demande mesurée (DataForSEO Google Ads France) corrigée par la concurrence de la SERP « nom 2027 », bonus d'imminence pour les éditions de février à mai 2027.
4. Rien n'est rédigé, inséré ni publié avant la validation de Julien.
5. Ce fichier et `tasks/todo.md` à jour, rendement de la recherche dit honnêtement (le catalogue était déjà jugé saturé en SL5 et SL7).

## Plan

- Fenêtre : prochaine édition du 1er février 2027 au 31 décembre 2028. Priorité aux éditions de février à mai 2027 : une fiche publiée début décembre a 8 à 10 semaines pour s'indexer avant leur pic. Décembre 2026 et janvier 2027 sont exclus : leur pic serait passé avant l'indexation.
- Recherche : 6 sous-agents Sonnet à angles distincts, non couverts par SL5 à SL7 (voir `handoff/shortlist-8/BRIEF.md`), un fichier de sortie par agent pour éviter les écrasements constatés en SL5.
- Sources de demande : requêtes GSC du 2026-10-30 au 2026-11-26 dont la page principale n'est pas une fiche salon (`handoff/shortlist-8/gsc-gaps.txt`).
- Pipeline : `SL_DIR=shortlist-8 python3 scripts/diag-sl5-pipeline.py dedup|capture|verify|volumes|serp|score`.

### Répartition Jev / LLM (règle coût)

- Jev : « même salon qu'une fiche existante ? », « édition réelle et à venir d'après la page capturée ? », classement des résultats de SERP. Ce sont des décisions typées.
- LLM (sous-agents Sonnet) : recherche web ouverte et lecture des pages officielles, ce que Jev ne fait pas.
- Script : volumes et SERP DataForSEO, score.

## Sorties

- `handoff/shortlist-8/` (git-ignoré) : catalogue.json et .txt (457 publiées lues par l'API publique le 2026-11-29, plus les 50 brouillons et annulées du catalogue SL7 du 2026-11-12, le MCP Supabase étant sans jeton), exclusions.json, gsc-gaps.txt, BRIEF.md, candidats-<angle>.md.

## Fait

- 2026-11-29 : catalogue, exclusions et requêtes GSC sans fiche préparés.
- 2026-11-29 : 6 agents de recherche Sonnet terminés : 28 candidats retenus (santé médecine 7, paramédical 6, public et éducation 8, industrie 4, parcs régionaux 2, thèmes GSC 1), une soixantaine d'écartés motivés dans les fichiers candidats-*.md.
- 2026-11-29 : pipeline. Dédoublonnage Jev sans doublon (max 0,45) ; capture 28/28, dont 3 refaites à la main (PDF AGIR et SFAP en pdftotext, accueil SFO) ; vérification Jev 0,94 à 0,98 ; volumes et SERP DataForSEO 0,14 USD, puis passe complémentaire sur les noms courts des congrès (0,09 USD, `volumes-complement.json`). Total 0,23 USD.
- 2026-11-29 : proposition écrite dans `tasks/cohorte-trafic-shortlist-8.md` : tier A 8, tier B 5, tier C 15 (critère de fin 1). Rien n'est rédigé (critère 4).

## Décisions

- Catalogue : les brouillons viennent de l'export SL7 du 2026-11-12 (hypothèse : aucun brouillon créé depuis, ce que confirme l'absence de lot depuis SL7).

## Problèmes ouverts

- Les noms longs des congrès donnaient des volumes nuls à tort (SFO, SOFCEP et SFAP à 10, contre 110 à 260 sur leurs noms courts). Pour la prochaine cohorte : renseigner `short_name` dès la consolidation de items.json.
- SERP DataForSEO (constaté le 2026-11-29, déjà vrai en SL7) : `url` et `domain` renvoient des redirections `google.com/goto`, le vrai site n'est plus que dans `breadcrumb` et `website_name` (endpoint advanced). `diag-sl5-pipeline.py serp` classe donc les concurrents sur le seul titre, et ne repère plus le site officiel ni Agoris par domaine. À corriger avant la prochaine cohorte. L'endpoint live ne traite qu'une tâche par appel.
- Le score Jev « exposants » porte sur la page de dates, qui souvent ne parle pas des stands : l'exposition est jugée sur les citations des agents.
- Rendement en baisse (35, 22, 16 fiches, puis 13 recommandées) : une SL9 sur le même modèle a peu de chances de valoir son coût.

## Prochaine action

Julien : valider le lot (tiers A et B, 13 fiches, recommandé ; ou tier A seul) et les 4 arbitrages de la shortlist. Ensuite : rédaction (writer Opus, pass-1 et pass-2 Sonnet, EN), un fichier de sortie par agent.
