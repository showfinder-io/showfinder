# Pilote collecte d'adresses e-mail : compte rendu (2026-11-29)

20 entités tirées au hasard (graine 20261129) : 10 prestataires parmi les 13 sans adresse, 10 organisateurs (3 avec 5 salons ou plus, 2 avec 2 à 4, 5 avec un seul). Rien n'a été écrit en base, aucun e-mail envoyé.

Chaîne : fetch HTML brut + extraction regex (script) → capture Chrome des sites à zéro (sous-agent) → jugements Jev (générique, rattachement, choix) + décision en code → revérification par un second agent à contexte vierge (re-fetch, Chrome si rendu JS).

## Résultat par entité

| Entité | Type | Proposée par la chaîne | Revérification | Verdict final |
|---|---|---|---|---|
| expocom | prestataire | accueil@expocom.fr | confirmée | **retenue** |
| lenotre-paris | prestataire | service-clients@lenotre.fr | confirmée | **retenue** |
| videlio | prestataire | arbitrage : support-client@videlio.com | confirmée, mais c'est la hotline technique | **à arbitrer** |
| pico-international-paris | prestataire | arbitrage : [adresse nominative masquée] | rejetée : contact du DPO | aucune |
| idee-fixe, iboo-studio, media-product, agence-bosco, mci-france-paris, db-schenker-paris | prestataire | aucune | confirmé : formulaire seul, ou seulement privacy@ | aucune |
| RX France | organisateur | mipstands@rxglobal.com | confirmée, mais propre à MIPCOM | **retenue (salon MIPCOM)** |
| Eurovet | organisateur | service.exposants@wsn.community | confirmée ; la page ne nomme pas Eurovet | **retenue, réserve** |
| Eden Forums | organisateur | contact@eden-forums.fr | confirmée (visible après rendu JS seulement) | **retenue** |
| AAMB | organisateur | contact@aamb.asso.fr | confirmée (mailto de pied de page) | **retenue** |
| Société Française de Cosmétologie | organisateur | contact@sfcosmeto.fr | confirmée | **retenue** |
| Quinze Mai | organisateur | [adresse nominative masquée] | rejetée : publiée sous le nom d'une assistante commerciale | **à arbitrer** (boîte de service, mais rattachée à une personne) |
| Reed Expositions | organisateur | aucune (seulement nominatives @rxglobal.com) | confirmé : formulaire seul | aucune |
| CCI Grand Lille (Nordbat) | organisateur | aucune (seulement nominative) | **manquée** : info@nordbat.com sur la page contact | manquée par la chaîne |
| idealCO | organisateur | aucune (7 nominatives) | **manquée** : relationclient@idealco.fr sur idealco.fr | manquée, pertinence faible (service abonnements) |

## Chiffres

| Mesure | Valeur |
|---|---|
| Adresses retenues par la chaîne | 8 |
| dont confirmées par le second agent | 7 |
| **Taux d'erreur après revérification** | **1 sur 8 (12,5 %)** : [adresse nominative masquée]. Si l'on accepte une boîte de service publiée sous le nom d'une personne : 0 sur 8 |
| Arbitrages envoyés à l'humain | 2 (Pico rejetée à raison, Videlio confirmée) |
| **Taux de réussite** (entités avec une adresse confirmée) | **7 sur 20 (35 %)** ; 8 sur 20 (40 %) si Videlio est accepté |
| par type | prestataires 2 sur 10 (3 avec Videlio), organisateurs 5 sur 10 |
| Adresses manquées par la chaîne (trouvées par le second agent) | 2 (Nordbat, idealCO) : réussite potentielle 10 sur 20 avec Videlio |
| Entités qui ne publient aucune adresse générique (confirmé deux fois) | 8 sur 20, dont 6 prestataires sur 10 |

Le seuil fixé dans le plan (≤ 5 % d'erreur) **n'est pas atteint** en lecture stricte.

Coûts observés : Jev 24 606 tokens pour 13 entités (passe complète). Capture Chrome : 140 000 tokens de sous-agent pour 9 sites. Revérification : 146 000 tokens pour 19 entités. Le navigateur et la revérification coûtent plus cher que Jev, d'un ordre de grandeur.

## Ce qui a échoué, et la correction proposée

1. **Contexte manquant sur les adresses en `mailto`** (cause du cas Pico) : le script notait « absente du texte visible » au lieu du texte autour du lien, si bien que Jev n'a pas vu « Data Protection Officer ». Correction : prendre le texte autour du lien dans le HTML. Revérifier ensuite Pico avec le même jeu.
2. **Pages contact manquées** (cause Nordbat) : 7 liens maximum par site, pris dans l'ordre de la page, si bien que la page contact de Nordbat est passée après les pages « exposants ». Correction : trier les liens (contact et mentions légales d'abord) et passer à 10 pages.
3. **Site propre de l'organisateur non lu** (cause idealCO) : seuls les sites des salons ont été lus. Correction : suivre le lien de l'éditeur trouvé dans les mentions légales du salon (domaine de l'organisateur), une page contact au plus.
4. **Boîte de service sous un nom de personne** (Quinze Mai) : ajouter une question Jev « l'adresse est-elle présentée comme celle d'une personne nommée ? », avec arbitrage humain au-dessus de 0,5.
5. **Sites rendus en JavaScript** (Eden Forums) : 1 sur 20 n'a été lisible qu'avec Chrome. Pour 325 organisateurs, un sous-agent navigateur coûterait cher. Option : un rendu headless scripté (Playwright), une nouvelle dépendance de dev à valider.

Les corrections 1 à 4 se rejouent sur les mêmes 20 entités (jeu figé) avant la collecte complète : on garde chaque modification seulement si le score ne baisse pas.

## Constats sur les données de la base (hors périmètre, à arbitrer)

- `db-schenker-paris` pointe vers dsv.com : rachat de DB Schenker par DSV (assumé, non vérifié ici).
- Nordbat : la base indique CCI Grand Lille comme organisateur, la page contact du salon nomme Expo Conseil.
- « RX France » (15 salons) et « Reed Expositions » (6) : sans doute la même société renommée (assumé). Jev, interrogé sur les seuls noms, répond 0,19 : le dédoublonnage ne peut pas reposer sur sa connaissance. Il faut une preuve, par exemple le même domaine d'adresse (rxglobal.com des deux côtés) ou le même éditeur dans les mentions légales.
- Eurovet : les sites des salons sont ceux de WSN, et la page ne nomme pas Eurovet.
- Organisateurs multi-salons : RX publie une adresse par salon (mipstands@ pour MIPCOM). Ce cas est la décision 3 du plan (une adresse par organisateur ou par salon).

## Fichiers

- `entites.json` : tirage
- `candidats.json` : fetch brut ; `capture-navigateur.json` : capture Chrome ; `candidats-fusion.json` : les deux
- `jugements.json` : réponses Jev et décision du code par entité
- `a-reverifier.json`, `reverification.json` : entrée et sortie du second agent

---

## Deuxième passage, après corrections (2026-11-29)

Mêmes 20 entités (jeu figé). Corrections appliquées :

1. Le texte autour d'un lien `mailto` est relevé : 220 caractères avant, 120 après.
2. Les liens sont triés (contact, puis mentions légales, puis pages exposants), avec 10 pages par site au lieu de 7.
3. Le site propre de l'organisateur est lu, repéré par les domaines des adresses relevées. Il ne sert qu'**en second recours** : un premier essai qui mélangeait toutes les adresses faisait perdre mipstands@ chez RX, noyé parmi les 18 adresses du site mondial.
4. Une question Jev de plus : « l'adresse est-elle présentée comme celle d'une personne nommée ? ». Au-dessus de 0,5, l'adresse part en arbitrage.

Fichiers : `candidats-v2.json`, `candidats-fusion-v2.json`, `jugements-v2.json`, `reverification-v2.json`.

| Entité | v1 | v2 | Revérification v2 |
|---|---|---|---|
| expocom | accueil@expocom.fr | idem | confirmée (v1) |
| lenotre-paris | service-clients@lenotre.fr | idem | confirmée (v1) |
| videlio | arbitrage (hotline) | idem | confirmée (v1), à arbitrer |
| pico-international-paris | arbitrage | arbitrage : le contexte « personal data » est désormais vu, P(aucune) 0,37 | à rejeter (DPO) |
| RX France | mipstands@rxglobal.com | idem | confirmée (v1) |
| Eurovet | service.exposants@wsn.community | **exhibit-lingerie@wsn-events.com** (rubrique « Exposants » du salon) | confirmée ; la page ne nomme pas Eurovet |
| Quinze Mai | [adresse nominative masquée] (**erreur**) | **info@15-mai.com** | confirmée |
| Eden Forums | contact@eden-forums.fr | idem, relevée cette fois sur eden-forums.fr | confirmée |
| AAMB | contact@aamb.asso.fr | idem | confirmée (v1) |
| SFC | contact@sfcosmeto.fr | idem | confirmée (v1) |
| CCI Grand Lille (Nordbat) | manquée | **info@nordbat.com** | confirmée (relecteur v1) ; la page nomme Expo Conseil |
| Reed Expositions | aucune | arbitrage : inquiry@reedexpo.com | **rejetée** : bureau ReedPop aux États-Unis. Arbitrage justifié |
| idealCO | aucune | arbitrage : relationclient@idealco.fr | adresse réelle, mais service abonnements : à rejeter |
| 7 autres prestataires | aucune | aucune | confirmé |

| Mesure | v1 | v2 |
|---|---|---|
| Adresses retenues par la chaîne | 8 | 9 |
| Erreurs après revérification | 1 (12,5 %) | **0 (0 %)** |
| Entités avec une adresse confirmée | 7 sur 20 (35 %) | **9 sur 20 (45 %)**, 10 avec Videlio |
| par type | prestataires 2/10, organisateurs 5/10 | prestataires 2/10, organisateurs **7/10** |
| Arbitrages humains | 2 | 4 (Pico, Videlio, Reed, idealCO), dont 3 à rejeter |
| Adresses manquées connues | 2 | 0 sur ce jeu |
| Tokens Jev | 24 606 | 46 407 (questions en plus et second recours) |

Le seuil du plan (≤ 5 % d'erreur) est tenu sur ce jeu.

### Limites, à garder en tête pour la collecte complète

- **Le jeu de test a servi à régler la chaîne.** 0 erreur sur 9, c'est un score obtenu sur les cas qui ont guidé les corrections. Le taux réel sur les 325 organisateurs sera connu par la revérification complète, prévue de toute façon.
- **Le choix de Jev varie d'un passage à l'autre** entre deux bonnes adresses : chez Quinze Mai, client@ puis info@. Le code ne garde que des adresses qui passent les contrôles, donc l'effet porte sur la meilleure adresse, pas sur la validité.
- **Eden Forums** : le domaine eden-forums.fr n'a été repéré que grâce à la capture Chrome (le site du salon est rendu en JavaScript). Sans navigateur, cet organisateur échouerait. Il faudra une capture navigateur pour les sites à zéro, à cadrer (sous-agent ou Playwright).
- **Prestataires** : 6 sur 10 ne publient aucune adresse, seulement un formulaire. Aucune correction n'y peut rien.
