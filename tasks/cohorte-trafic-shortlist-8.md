# Cohorte trafic SEO : shortlist 8 de salons à créer

Établie le 2026-11-29. PROPOSITION, non validée par Julien : rien n'est rédigé, publié ni écrit en base. Fait suite à la shortlist 7 (16 fiches publiées le 2026-11-13). Fenêtre : éditions du 1er février 2027 au 31 décembre 2028, priorité février à mai 2027. Catalogue : 507 lignes (457 publiées lues par l'API publique le 2026-11-29, plus les 50 brouillons et annulées de l'export SL7), brouillons inclus dans le dédoublonnage. Suivi : `tasks/cohorte-sl8/progress.md`.

## Méthode

- 6 agents de recherche (Sonnet), sur des angles que SL5 à SL7 n'avaient pas couverts : congrès médicaux de spécialité, paramédical et vétérinaire, calendriers des parcs régionaux cités dans les requêtes GSC, thèmes GSC sans fiche salon, secteur public et éducation, industrie de niche. Sources primaires seulement (site officiel, organisateur, calendrier du lieu), citations verbatim dans `handoff/shortlist-8/candidats-*.md`.
- Pipeline `SL_DIR=shortlist-8 python3 scripts/diag-sl5-pipeline.py` :
  - dédoublonnage Jev : aucun doublon, similarité maximale 0,45 (déclinaisons par ville de Rest'Hôtel, Autonomic, Cycl'Eau) ;
  - capture des pages de dates : 28/28, dont 3 refaites à la main sur la bonne source (PDF AGIR, triptyque SFAP, accueil SFO) ;
  - vérification Jev : édition à venir entre 0,94 et 0,98 pour les 28 ;
  - volumes et SERP DataForSEO : 0,23 USD, dont une passe complémentaire sur les noms courts des congrès.
- Score = demande / (1 + concurrents dans la SERP « nom 2027 »), x1,5 pour février à mai 2027. Le score Jev « exposants » est bas sur plusieurs congrès parce que leur page de dates ne parle pas des stands. Pour chaque candidat ci-dessous, l'exposition est prouvée par une citation tirée d'une autre page officielle.

## Lecture honnête du rendement

28 candidats vérifiés sur une cible de 36 à 72, contre 35 fiches publiées en SL5, 22 en SL6 et 16 en SL7. Ma recommandation est de rédiger 13 fiches, celles des tiers A et B. Les agents font tous le même constat : sur les salons annoncés, le catalogue français est saturé. Le gisement qui reste est fait de petits formats, ou d'éditions dont l'organisateur n'a pas encore publié le lieu (Business Expo, Solucop régionaux, salons départementaux des maires).

Les requêtes GSC sans fiche (salon btp, horticole, nettoyage, digital, logistique) n'ont aucun salon nouveau derrière elles : elles relèvent des pages hubs, pas du catalogue. Deux pistes de catalogue en sont sorties malgré tout : `intralogistics-france` est en brouillon, et `salon-agro-hauts-de-france` est publiée mais n'est pas encore la page que Google sert sur « salon agro arras ».

## Tier A (8) : à rédiger en priorité

| Candidat | Dates, lieu | Demande mesurée | Exposition (preuve) |
|---|---|---|---|
| Réunion scientifique de la SFODF (98e, orthodontie) | 06-08/05/2027, Nice, Palais de la Méditerranée | « sfodf » 480/mois, 0 concurrent | « Espace exposition et sponsoring », partenaires 2026 nommés (sfodf-nice2027.com) |
| Congrès de la SOFCEP (39e, chirurgie esthétique) | 27-29/05/2027, Nice, OcéaNice | « sofcep » 260 | sponsors 2027 par niveaux, page exposition (sofcep.fr) |
| Congrès SFO (133e, ophtalmologie) | 23-26/04/2027, Paris, Palais des Congrès | « congrès sfo » 110, « sfo 2027 » 210 (ambigu) | « exhibition of industrial partners », lu sur la fiche viparis 2024 : à reconfirmer en rédaction sur une page 2027 |
| Les Rencontres de la Biologie Médicale (RBM, ex BIOMED-J) | 25-26/03/2027, Paris, Palais des Congrès | « biomedj » 140 (ancien nom) | stands de 4 à 15 m², speed démo (rencontresbiologiemedicale.com/partenariats) |
| Congrès SFAP (33e, soins palliatifs) | 09-11/06/2027, Montpellier, Le Corum | « congres sfap » 170 | contact commercial dédié à l'exposition (Europa Organisation). Était « à vérifier » en SL7, l'édition est maintenant lue sur le triptyque officiel |
| Congrès de la Société Française de Pédiatrie (SFP) | 16-18/06/2027, Marseille, Parc Chanot | « congrès pédiatrie » 90, nom 170, 2 concurrents | « Venez les rencontrer sur l'exposition » (congres-sfpediatrie.com/partenaires) |
| Journées Nationales d'Infectiologie (JNI, 28es) | 09-11/06/2027, Lille Grand Palais | « jni 2027 » 110 | « accès à l'espace d'exposition des stands » (infectiologie.com) |
| SIMODEC (décolletage, usinage de précision) | 07-10/03/2028, La Roche-sur-Foron, Rochexpo | « simodec » 1 300, 4 concurrents | « espace exposants », secteurs machines, outils, contrôle (salon-simodec.com). Biennal, édition 2028 : pic lointain, mais c'est la plus forte demande du lot |

## Tier B (5)

| Candidat | Dates, lieu | Demande | Note |
|---|---|---|---|
| Journées de l'ANPPH (JANPPH, préparateurs en pharmacie hospitalière) | 24-26/03/2027, Perpignan, Palais des Congrès | « anpph » 390 (nom de l'association, demande peu attribuable au congrès) | « visite des stands », « rencontrer les industriels » (pré-programme 2027) |
| Journées AGIR (transport public) | 30/06-01/07/2027, Toulouse, MEETT | « journées agir » 70 | 138 exposants en 2026 ; dossier exposant 2027 lu |
| Carrefour des Gestions Durables de l'Eau (6e) | 15-16/09/2027, Dijon, Parc des expositions | 90 | 90 stands, 1 600 participants en 2026 (idealCO) |
| Congrès National de Médecine du Sport (20e) | 22-24/09/2027, Marseille, Palais du Pharo | « congrès médecine du sport » 90 | « 30 + Exposants » annoncés pour 2027 ; dominante médicale à arbitrer |
| SELAQ (élus locaux de Gironde) | 11/03/2027, Bordeaux, Palais 2 l'Atlantique | « selaq » 30 | « une centaine d'exposants », liste 2027 publiée ; imminent |

## Tier C (15) : non recommandés pour ce lot

JNEP des IBODE (Montpellier, 27-28/05/2027, demande 30), Rencontres de la Peinture Anticorrosion (Paris, 31/03-01/04/2027, 10), Bural'Expo (Nantes, 06-07/03/2027, 20), Autonomic Atlantique (Bordeaux, 24-25/03/2027, 10) et Autonomic Méditerranée (Marseille, 01-02/12/2027, 40), Cycl'Eau Corsica (Bastia, lieu non lu), Rest'Hôtel Tarbes (10-11/10/2027 ; la marque fait 110 recherches, la ville 10), ECIM (congrès européen, Paris, 31/03-03/04/2027, exposition peu prouvée), Forum National des Eaux Pluviales (Lens, 25-26/03/2027, 5 concurrents), Santenov Days (Dijon, 10-11/02/2027, 1re édition, exposition en une ligne), Congrès AMF69 (Caluire, 15/03/2027, lieu non lu), PLATHINIUM (Antibes, 30 emplacements), MATTRIS (Orléans, 02-03/06/2027 : « mattris » fait 2 900 recherches mais ce sont des recherches de matelas), Rencontres vélo et marche (Dijon, 28 exposants), LUDOVIA#FR (exposition non prouvée).

Les séries par ville (Autonomic, Rest'Hôtel, Cycl'Eau) suivent la règle d'une fiche par ville. Si on les fait, il faut poser les liens vers les fiches sœurs à la publication.

## À arbitrer

1. **Lot à rédiger** : tiers A et B (13 fiches, recommandé), ou tier A seul (8).
2. **Congrès de médecine du sport** : dominante médicale avec « 30 + exposants ». Il entre dans la convention des congrès à exposition lisible, mais c'est un cas limite.
3. **SIMODEC 2028** : fiche publiée 15 mois avant l'édition. Précédent : les éditions 2028 déjà au catalogue (Batimat, Mountain Planet).
4. **ECIM** : congrès européen accueilli à Paris, pas une société savante française. Je le laisse en tier C.

## À revérifier plus tard (bons candidats, il manque une donnée)

- CFA 2027, allergologie (13-16/04/2027, Palais des Congrès de Paris) : l'exposition n'est pas prouvée.
- SFH 2027, hématologie (24-26/03/2027, « à Paris ») : le lieu n'est pas écrit.
- SFORL 2027 (29/09-02/10/2027, Montpellier) : le lieu et l'exposition ne sont pas annoncés.
- Euro-Pharmat (Strasbourg, 12-14/10/2027) : le lieu n'est pas publié.
- JNGTV (Tours, 26-28/05/2027) : ni le lieu ni l'exposition n'ont été lus.
- Business Expo (Amiens, Caen, Rouen, Le Havre) : le lieu 2027 n'est pas écrit.
- Salons départementaux des maires (Tarbes, La Rochelle, Brive) : ils ne sont lus que sur l'agenda de l'AMF.
- E-Logistics Innovation Summit, Salon de la Police Municipale Occitanie : l'édition 2027 n'est pas encore annoncée.
