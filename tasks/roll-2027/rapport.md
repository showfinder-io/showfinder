# Roll 2027 : suivi hebdomadaire

Rapport alimenté chaque lundi par la routine cloud agoris-roll-2027-watch (détection des fiches publiées à édition passée, vérification des dates de la prochaine édition sur les sites officiels, handoffs dans handoffs/). Depuis le 2026-09-21 : la routine merge sa PR elle-même, puis .github/workflows/roll-apply.yml applique en base les roll-pret qui passent les garde-fous (scripts/roll-guards.ts). Résultats et rejets dans journal.json, refresh éditorial des fiches roulées via scripts/roll-apply-handoffs.ts --queue.

## Lot du 2026-12-28

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| salon-agriculture-nouvelle-aquitaine | 211 jours | non-annoncee | Revérification (dernier contrôle le 2026-11-23, plus de 28 jours) : site inchangé, toujours centré sur l'édition du 22-31 mai 2026 déjà passée, aucune date 2027 publiée | https://www.foiredebordeaux.com/salon-agriculture |
| terres-de-jim | 106 jours | non-annoncee | Site toujours centré sur l'édition 2026 à Metz-Magny. Salon itinérant (une région différente chaque année), aucune date ni ville 2027 publiées | https://www.lesterresdejim.com |
| art-basel-paris | 64 jours | roll-pret | 22 au 24 octobre 2027, Grand Palais, Paris (ville et lieu inchangés) | https://www.artbasel.com/paris |
| asbestonomy | 60 jours | non-annoncee | Site toujours centré sur l'édition 2026 à Rennes. Événement itinérant à l'international (France 2026, Madrid 2025, Berlin...), aucune date ni ville 2027 publiées | https://asbestonomy.com/ |
| agrimax-metz | 59 jours | roll-pret | 27 au 29 octobre 2027, Metz Expo (ville et lieu inchangés) | https://www.agrimax-expo.com |
| salon-du-chocolat-paris | 57 jours | roll-pret | 28 octobre au 1er novembre 2027, Paris Expo Porte de Versailles (ville et lieu inchangés) | https://www.salon-du-chocolat.com |

Reste à traiter : 78 fiches périmées

## Lot du 2026-12-21

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| salon-energie-habitat-colmar | 273 jours | roll-pret | 19 au 22 mars 2027, Parc Expo Colmar (ville et lieu inchangés) | https://www.energiehabitat-colmar.com |
| franchise-expo-lyon | 74 jours | non-annoncee | Revérification (plus de 28 jours) : site inchangé, toujours centré sur l'édition du 8 octobre 2026 déjà passée, aucune date 2027 publiée | https://www.lyon-franchise.com |
| sommet-elevage-clermont | 73 jours | non-annoncee | Revérification (plus de 28 jours) : JSON-LD toujours sur l'édition 2026 ; une image bannière "2027" laisse supposer une teaser en préparation, mais aucune date texte publiée | https://www.sommet-elevage.fr |
| sial-paris | 61 jours | a-arbitrer | Site officiel injoignable pour un outil automatisé (blocage Cloudflare, HTTP 403 sur toutes les variantes testées), aucune date vérifiable | https://www.sialparis.com |
| architect-at-work-paris | 60 jours | roll-pret | 20 et 21 octobre 2027, Grande Halle de la Villette, Paris (ville et lieu inchangés) | https://www.architectatwork.com/fr/events/a@w-paris |
| paris-games-week | 57 jours | roll-pret | 28 au 31 octobre 2027, Paris Expo Porte de Versailles (ville et lieu inchangés) | https://www.parisgamesweek.com |

Reste à traiter : 82 fiches périmées

## Lot du 2026-12-14

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| sepem-toulouse | 81 jours | non-annoncee | Revérification (dernier contrôle le 2026-11-09, plus de 28 jours) : site inchangé, seule l'année 2028 est annoncée (bisannuel, cohérent), aucune date jour/mois publiée | https://toulouse.sepem-industries.com/ |
| cfia-toulouse | 81 jours | non-annoncee | Revérification (dernier contrôle le 2026-11-09, plus de 28 jours) : site inchangé, seule l'année 2028 est annoncée (bisannuel, cohérent), aucune date jour/mois publiée | https://toulouse.cfiaexpo.com/fr |
| assises-port-du-futur | 81 jours | non-annoncee | Revérification (dernier contrôle le 2026-11-09, plus de 28 jours) : site toujours centré sur l'édition 2026, aucune date 2027/2028 annoncée. Salon itinérant (Sète 2023, Dunkerque 2024, Le Havre 2025, Strasbourg 2026) : la prochaine édition pourrait changer de ville | https://www.portdufutur.fr/ |
| business-hydro | 68 jours | a-arbitrer | Bandeau de la page d'accueil annonce 5-6 octobre 2027 à Grenoble (Alpexpo), mais le balisage schema.org de la même page donne encore 6-7 octobre 2026 : contradiction sur les dates | https://businesshydro.fr/ |
| preventica-lyon | 67 jours | non-annoncee | Revérification (dernier contrôle le 2026-11-09, plus de 28 jours) : calendrier 2027 publié (Paris, Montpellier, Casablanca), Lyon n'y figure pas | https://www.preventica.com |
| mondial-auto-paris | 57 jours | a-arbitrer | Seule l'année 2028 est annoncée (« Rendez-vous en octobre 2028 »), aucun jour ni mois précisé | https://www.mondial.paris |

Reste à traiter : 84 fiches périmées

## Lot du 2026-12-07

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| salon-vegetal-angers | 81 jours | non-annoncee | Site vivant, toujours centré sur l'édition du 15-17 septembre 2026 (déjà passée). Salon bisannuel, aucune date 2028 publiée | https://www.salonduvegetal.com |
| sfar-congres-paris | 80 jours | roll-pret | 22 au 24 septembre 2027, Palais des Congrès de Paris (ville et lieu inchangés) | https://www.sfar-lecongres.com/ |
| micronora-besancon | 66 jours | non-annoncee | Revérification (dernier contrôle le 2026-11-02, plus de 28 jours) : site toujours centré sur l'édition 2026, aucune date 2028 publiée | https://www.micronora.com |
| top-transport-europe-marseille | 53 jours | roll-pret | 13 au 14 octobre 2027, Palais du Pharo, Marseille (ville et lieu inchangés) | https://www.toptransporteurope.com |
| mipcom | 53 jours | a-arbitrer | Bandeau du site annonce 18-21 octobre 2027 à Cannes, mais le balisage schema.org de la même page donne une date de fin en 2026 (incohérence) : fin d'édition non confirmée de façon fiable | https://www.mipcom.com |
| econova | 53 jours | non-annoncee | Site toujours centré sur l'édition des 14-15 octobre 2026 (déjà passée), aucune date 2027 publiée | https://econova.ovh/ |

Reste à traiter : 75 fiches périmées

## Lot du 2026-11-30

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| enerj-meeting-lyon | 76 jours | non-annoncee | Site vivant, encore centré sur l'édition du 15 septembre 2026. Le site mère annonce déjà Paris, Marseille et Nantes 2027, mais aucune date Lyon 2027 n'est publiée | https://lyon.enerj-meeting.com |
| les-assises-dechets-nantes | 60 jours | non-annoncee | Site vivant (mis à jour le 11/09/2026), toujours centré sur la 19e édition tenue les 30/09 et 01/10/2026. Événement bisannuel, aucune date 2028 publiée | https://www.assises-dechets.org |
| salon-sme-paris | 47 jours | non-annoncee | Seule l'année est annoncée (« Rendez-vous en 2027 »), aucune date précise ni lieu confirmé | https://www.salonsme.com |
| gazelec-paris | 47 jours | non-annoncee | Site encore centré sur l'édition du 12-14 octobre 2026. Un lien « Inscription 2027 » laisse supposer une édition 2027 mais sans date ni lieu publiés | https://www.congresgazelec.com |
| cosmetic-360 | 46 jours | roll-pret | 13 au 14 octobre 2027, Carrousel du Louvre, Paris (ville et lieu inchangés) | https://www.cosmetic-360.com |
| solar-storage-live-paris | 46 jours | a-arbitrer | Le site officiel de l'organisateur donne deux dates contradictoires pour 2027 (6-7 octobre et 13-14 octobre) pour Paris Le Bourget | https://www.terrapinn.com/exhibition/solar-storage-live-paris/index.stm |

Reste à traiter : 61 fiches périmées

## Lot du 2026-11-23

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| comic-con-france | 218 jours | roll-pret | 10 au 11 avril 2027, Paris Nord Villepinte (ville et lieu inchangés) | https://comiccon.fr/ |
| salon-agriculture-nouvelle-aquitaine | 176 jours | non-annoncee | Revérification : site toujours centré sur l'édition 2026 déjà passée, aucune date 2027 publiée | https://www.foiredebordeaux.com/salon-agriculture |
| terres-de-jim | 71 jours | non-annoncee | Revérification : site toujours centré sur l'édition 2026 déjà passée, aucune date 2027 ou 2028 publiée | https://www.lesterresdejim.com/ |
| les-assises-de-la-securite-monaco | 44 jours | roll-pret | 13 au 16 octobre 2027, Grimaldi Forum, Monaco (ville et lieu inchangés) | https://www.lesassisesdelacybersecurite.com |
| jfr-paris | 43 jours | a-arbitrer | Édition 2027 annoncée (7 et 8 octobre) sur le vrai site organisateur (jfr.plus, différent du website_url en base), mais dates complètes et lieu non confirmés explicitement | https://www.jfr.plus/jfr-2027 |
| salon-photo-paris | 43 jours | roll-pret | 7 au 10 octobre 2027, Grande Halle de la Villette, Paris (ville et lieu inchangés) | https://www.lesalondelaphoto.com |

Reste à traiter : 62 fiches périmées

## Lot du 2026-11-16

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| salon-energie-habitat-colmar | 238 jours | non-annoncee | Deuxième revérification consécutive : site toujours figé sur l'édition 2026 déjà tenue, aucune date 2027 annoncée | https://www.energiehabitat-colmar.com |
| franchise-expo-lyon | 39 jours | non-annoncee | Site n'affiche que l'édition du 8 octobre 2026 (déjà passée), informations à venir mais aucune date 2027 publiée | https://www.lyon-franchise.com |
| cphi-worldwide | 39 jours | a-arbitrer | Portail Informa Markets listant plusieurs évènements CPHI ; seule date 2027 trouvée concerne CPHI Frankfurt (9-11 novembre 2027), ville différente de Milan en base | https://www.cphi.com |
| industrie-grand-ouest | 39 jours | a-arbitrer | Seule l'année 2028 est annoncée (cohérent avec le rythme bisannuel), aucun jour ni mois précisé | https://www.industrie-nantes.com/ |
| air-drone-bordeaux | 38 jours | a-arbitrer | 5 au 7 octobre 2027 annoncé à Bordeaux, mais lieu nommé "Palais 2 l'Atlantique" contre "Parc des Expositions de Bordeaux" en base : impossible de confirmer que c'est le même site depuis la source officielle | https://www.uavshow.com |
| sommet-elevage-clermont | 38 jours | non-annoncee | Site n'affiche que l'édition 2026 déjà tenue, aucune date 2027 annoncée | https://www.sommet-elevage.fr |

Reste à traiter : 33 fiches périmées

## Lot du 2026-11-09

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| sepem-toulouse | 46 jours | non-annoncee | Revérification : site confirme une prochaine édition en 2028 (bisannuel, cohérent) mais sans date précise (jour/mois) | https://toulouse.sepem-industries.com/ |
| ad2s-bordeaux | 46 jours | roll-pret | 26 au 28 septembre 2028, Base aérienne 106, Mérignac (ville et lieu inchangés, écart cohérent avec la fréquence bisannuelle) | https://www.ad2s-bordeaux.com/infos-pratiques/ |
| cfia-toulouse | 46 jours | non-annoncee | Revérification : site confirme une prochaine édition en 2028 (bisannuel, cohérent) mais sans date précise (jour/mois) | https://toulouse.cfiaexpo.com/fr |
| assises-port-du-futur | 46 jours | non-annoncee | Revérification : site toujours figé sur l'édition 2026 déjà tenue (23-24 septembre), aucune date 2027/2028 annoncée | https://www.portdufutur.fr/ |
| business-hydro | 33 jours | non-annoncee | Préinscriptions ouvertes pour l'édition 2027 mais aucune date ni lieu encore publiés | https://businesshydro.fr/preinscriptions-salon-business-hydro-2027/ |
| preventica-lyon | 32 jours | non-annoncee | Salon multi-sites : calendrier 2027 publié (Paris, Montpellier, Casablanca) mais Lyon n'y figure pas, aucune date annoncée pour Lyon | https://www.preventica.com |

Reste à traiter : 33 fiches périmées

## Lot du 2026-11-02

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| paris-retail-week | 46 jours | a-arbitrer | Changement de ville annoncé : retour « à Amsterdam fin septembre 2028 », aucune date précise, écart de plus de 15 mois | https://www.nrfbigshoweurope.com/en |
| salon-vegetal-angers | 46 jours | non-annoncee | Revérification : site toujours figé sur l'édition 2026 (biennal, prochaine édition attendue 2028, aucune date publiée) | https://www.salonduvegetal.com |
| sfar-congres-paris | 45 jours | non-annoncee | Revérification : site SPA toujours limité à l'édition 2026, aucune annonce de l'édition 2027 | https://www.sfar-lecongres.com/ |
| micronora-besancon | 31 jours | non-annoncee | Site, page Presse et page Infos pratiques consultés : aucune date publiée pour la prochaine édition (biennal) | https://www.micronora.com |
| tranofiliere-paris | 29 jours | a-arbitrer | 4 au 7 mars 2027 annoncé, mais changement de lieu : Palais de Tokyo → Palais Brongniart | https://www.tranoi.com |
| premiere-classe | 28 jours | roll-pret | 5 au 8 mars 2027, Jardin des Tuileries, Paris (ville et lieu inchangés, salon semestriel) | https://wsn-events.com/events/premiere-classe |

Reste à traiter : 26 fiches périmées

## Lot du 2026-10-26

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| untec-congres | 143 jours | a-arbitrer | Le site affiche désormais « Salon Actes 2027 » avec une nouvelle adresse à Dijon (Parc des Expositions et Congrès de Dijon), contre Chartres en 2026 : changement de ville confirmé pour ce salon itinérant, aucune date précise encore publiée | https://www.actes-untec.com/informations-pratiques |
| enerj-meeting-lyon | 41 jours | non-annoncee | Revérification : site toujours figé sur « Édition Lyon 2026 », les autres villes du réseau (Paris, Marseille, Nantes) annoncent déjà 2027 mais pas Lyon | https://lyon.enerj-meeting.com |
| tfwa-world-exhibition | 25 jours | roll-pret | 3 au 7 octobre 2027, Palais des Festivals et des Congrès, Cannes (ville et lieu inchangés) | https://www.tfwa.com/tfwa-world-exhibition-conference |
| interclima | 25 jours | roll-pret | 2 au 5 octobre 2028, Paris Expo Porte de Versailles (ville et lieu inchangés, écart cohérent avec la fréquence bisannuelle) | https://www.interclima.com |
| les-assises-dechets-nantes | 25 jours | non-annoncee | Site vivant, édition 2026 encore affichée en vedette, aucune date pour la prochaine édition (bisannuelle, attendue en 2028) | https://www.assises-dechets.org/ |
| produrable-paris | 25 jours | roll-pret | 13 et 14 octobre 2027, Palais des Congrès, Paris (ville et lieu inchangés, édition anniversaire des 20 ans) | https://www.produrable.com/ |

Reste à traiter : 26 fiches périmées

## Lot du 2026-10-19

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| comic-con-france | 183 jours | non-annoncee | Revérification : site toujours figé sur l'édition 2026 déjà en base, aucune date 2027 annoncée | https://comiccon.fr/ |
| salon-agriculture-nouvelle-aquitaine | 141 jours | non-annoncee | Revérification : site toujours figé sur l'édition 2026 déjà en base, aucune date 2027 annoncée | https://www.foiredebordeaux.com/salon-agriculture |
| sibca-paris | 46 jours | roll-pret | 1 au 3 septembre 2027, Grand Palais (ville et lieu inchangés) | http://sibca.fr/ |
| cannes-yachting-festival | 36 jours | roll-pret | 7 au 12 septembre 2027, Cannes Vieux Port & Port Canto (ville et lieu inchangés, le site précise que le Festival se déroule depuis toujours entre ces deux sites) | https://www.cannesyachtingfestival.com/ |
| terres-de-jim | 36 jours | non-annoncee | Revérification : salon itinérant, site toujours figé sur l'édition 2026 déjà en base, aucune date ni ville 2027 annoncée | https://www.lesterresdejim.com/ |
| ideobain | 18 jours | a-arbitrer | Bannière annonce 2 au 5 octobre 2028 (le salon est bisannuel, cohérent) mais changement de lieu : Paris Nord Villepinte → Paris Expo Porte de Versailles, et page incohérente (données structurées encore sur l'édition 2026) | https://www.ideobain.com |

Reste à traiter : 26 fiches périmées

## Lot du 2026-10-12

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| preventica-paris | 487 jours | roll-pret | 1 au 3 juin 2027, Paris Expo Porte de Versailles (ville et lieu inchangés, nouvelle page dédiée /salon/paris-2027) | https://www.preventica.com/salon/paris-2027 |
| salon-energie-habitat-colmar | 203 jours | non-annoncee | Revérification : site toujours figé sur l'édition 2026 déjà en base, aucune date 2027 annoncée | https://www.energiehabitat-colmar.com |
| luxe-pack-monaco | 12 jours | a-arbitrer | 4 au 6 octobre 2027, Grimaldi Forum (ville et lieu inchangés), mais le salon devient « LUXE PACK WORLD » : arbitrage sur le nom requis | https://www.luxepackmonaco.com |
| aerospace-test-development-show | 12 jours | a-arbitrer | Page contradictoire : encarts « 28-29 September 2027 » contre texte et Schema.org « 29-30 September 2027 », même lieu (MEETT Toulouse) | https://aerotestdevelopmentshow.com |
| equipbaie-metalexpo-paris | 11 jours | a-arbitrer | Site figé depuis 2024, annonce la fusion du salon avec Batimat ; arbitrage requis pour savoir si la fiche reste autonome | https://www.equipbaie.com |
| batimat | 11 jours | a-arbitrer | 2 au 5 octobre 2028 confirmé, mais changement de lieu : Paris Nord Villepinte → Paris Expo Porte de Versailles | https://www.batimat.com |

Reste à traiter : 18 fiches périmées

## Lot du 2026-10-05

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| cfia-toulouse | 11 jours | non-annoncee | Site biennal, mentionne "rendez-vous en 2028" sans jour ni mois précis | https://toulouse.cfiaexpo.com/fr |
| assises-port-du-futur | 11 jours | non-annoncee | Salon itinérant (ville différente chaque année), site figé sur l'édition 2026 à Strasbourg, aucune date ni ville 2027 annoncée | https://www.portdufutur.fr/ |
| ad2s-bordeaux | 11 jours | non-annoncee | Site biennal entièrement centré sur le bilan 2026, aucune mention de 2027/2028 | https://ad2s-bordeaux.com/index.php/fr/ |
| sepem-toulouse | 11 jours | non-annoncee | Site biennal, dates publiées pour d'autres villes du réseau SEPEM mais aucune pour Toulouse | https://toulouse.sepem-industries.com/ |
| silmo-paris | 7 jours | a-arbitrer | Site officiel bloqué par une protection anti-bot (HTTP 403 sur toutes les pages testées), aucun site organisateur alternatif avec des dates 2027 trouvé | https://www.silmoparis.com |
| natexpo-paris | 6 jours | a-arbitrer | 26 au 28 septembre 2027 annoncés, mais changement de ville et de lieu : Eurexpo Lyon → Paris Expo Porte de Versailles (le salon alterne Paris/Lyon) | https://www.natexpo.com |

Reste à traiter : 11 fiches périmées

## Lot du 2026-09-28

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| paris-retail-week | 11 jours | non-annoncee | Site (NRF Retail's Big Show Europe) figé sur l'édition passée du 15-17 septembre 2026, message de remerciement post-événement, aucune date 2027 annoncée | https://www.nrfbigshoweurope.com/en |
| salon-vegetal-angers | 11 jours | non-annoncee | Salon biennal, site figé sur l'édition 2026, aucune date annoncée pour 2028 | https://www.salonduvegetal.com |
| space-rennes | 11 jours | roll-pret | 14 au 16 septembre 2027, Rennes parc expo (ville et lieu inchangés) | https://www.space.fr/fr/ |
| sfar-congres-paris | 10 jours | non-annoncee | Site figé sur le congrès 2026 (déjà passé), aucune date 2027 annoncée | https://www.sfar-lecongres.com |
| reeduca-paris | 9 jours | roll-pret | 30 septembre au 2 octobre 2027, Paris Expo Porte de Versailles (lieu inchangé, pavillon 5.2/5.3 précisé) | https://www.salonreeduca.com/fr-fr/Informations-Pratiques1.html |
| paris-design-week | 9 jours | a-arbitrer | Domaine redirigé vers maison-objet.com/paris-design-week, protection anti-bot (Incapsula) bloque toute lecture (curl et WebFetch), site non mort mais illisible | https://www.parisdesignweek.fr |

Reste à traiter : 4 fiches périmées

## Lot du 2026-09-21 (complément, 6 fiches)

Second lot traité le même jour, en dehors du rythme hebdomadaire habituel, pour poursuivre le rattrapage du stock de fiches périmées.

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| maison-objet-paris | 7 jours | a-arbitrer | Site officiel bloqué par une protection anti-bot (Incapsula) sur toutes les pages testées, aucune donnée récupérable ; aucun site organisateur alternatif (SAFI) trouvé | https://www.maison-objet.com |
| enerj-meeting-lyon | 6 jours | non-annoncee | Site à jour sur l'édition 2026 (Palais de la Bourse) ; le menu annonce Paris/Marseille/Nantes 2027 mais aucune date 2027 pour Lyon | https://lyon.enerj-meeting.com |
| big-data-ai-paris | 5 jours | roll-pret | 29 et 30 septembre 2027, Paris Expo Porte de Versailles (lieu inchangé) | https://www.bigdataparis.com |
| journees-du-courtage | 5 jours | roll-pret | 14 et 15 septembre 2027, Palais des Congrès Paris (lieu inchangé, 26e édition) | https://www.lesjourneesducourtage.com/informations-pratiques |
| innorobo-by-sido | 4 jours | a-arbitrer | 15 et 16 septembre 2027 annoncés, mais changement de lieu à Lyon : Centre de Congrès → Eurexpo Lyon | https://www.sido-lyon.com |
| iftm-top-resa | 4 jours | non-annoncee | Site à jour sur la 47e édition 2026 ; aucune date 2027 publiée, pages infos-pratiques/dates en 404 | https://www.iftm.fr |

Reste à traiter : 6 fiches périmées

## Lot du 2026-09-21

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| 3d-print-lyon | 109 jours | roll-pret | 15 et 16 septembre 2027, Eurexpo Lyon (passage de juin 3 jours à septembre 2 jours) | https://www.3dprint-exhibition-lyon.com |
| plastic-expo-lyon | 108 jours | roll-pret | 5 au 8 juin 2029, Eurexpo Lyon (rythme triennal confirmé, cohérent avec la fiche) | https://www.f-i-p.com |
| untec-congres | 108 jours | non-annoncee | Site figé sur l'édition 2026 (Illiade de Chartres), aucune date 2027 ; salon itinérant | https://www.actes-untec.com |
| transports-publics-paris | 102 jours | a-arbitrer | Changement de ville et de lieu : 31 mars au 1er avril 2027, Parc Expo Auvergne-Rhône-Alpes, Saint-Étienne (Mobco alterne Paris / régions) | https://mobco-expo.com/dates-lieu-et-acces/ |
| architect-at-work-lyon | 102 jours | a-arbitrer | website_url absent en base (retrouvé via WebSearch) ; calendrier officiel du réseau A@WX indique "Spring 2028" sans dates précises, saut de fréquence à arbitrer | https://www.architectatwork.com/fr/events/a@w-lyon |
| restau-co-paris | 96 jours | roll-pret | 16 juin 2027, Paris Expo Porte de Versailles hall 5.1 (bandeau d'accueil ambigu "fin septembre" à vérifier) | https://www.salonrestauco.com/evenement |

Reste à traiter : 0 fiche périmée. Ce lot a revérifié 6 fiches déjà couvertes par le complément du 2026-09-14 (la PR #97 n'était pas encore mergée au moment du run, le décompte initial de 29 l'ignorait). Les handoffs du 2026-09-21 font foi.

## Lot du 2026-09-14 (complément, 23 fiches)

Lot complémentaire traité le même jour à la demande de Julien, en dehors du rythme hebdomadaire habituel (6 fiches/semaine), pour vider le stock de fiches périmées restantes.

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| 3d-print-lyon | 102 jours | a-arbitrer | Site annonce 15-16 septembre 2027 à Eurexpo Lyon, mais incohérence en base : edition_year=2027 alors que les dates actuelles sont celles de l'édition 2026 | https://www.3dprint-exhibition-lyon.com/ |
| untec-congres | 101 jours | non-annoncee | Site vivant, toujours sur l'édition 2026 (Chartres) ; salon itinérant, aucune date/ville 2027 publiée | https://www.actes-untec.com/ |
| plastic-expo-lyon | 101 jours | roll-pret | 5 au 8 juin 2029, Eurexpo Lyon (cohérent avec le rythme triennal) | https://www.f-i-p.com/ |
| architect-at-work-lyon | 95 jours | a-arbitrer | 17 au 18 mai 2028, Halle Tony Garnier Lyon, mais saut 2026 → 2028 incohérent avec frequency=annuel en base | https://www.architectatwork.com/en/events/a@w-lyon |
| transports-publics-paris | 95 jours | a-arbitrer | 31 mars au 1er avril 2027, mais déménagement Paris → Saint-Étienne (Parc Expo Auvergne-Rhône-Alpes) | https://mobco-expo.com/dates-lieu-et-acces/ |
| restau-co-paris | 89 jours | non-annoncee | Aucune date publiée ; commercialisation de la nouvelle édition annoncée pour fin septembre 2026 | https://www.salonrestauco.com |
| makeup-in-paris | 88 jours | roll-pret | 16 au 17 juin 2027, Carrousel du Louvre, Paris (lieu inchangé) | https://www.makeup-in-paris.com |
| eurosatory-paris | 87 jours | a-arbitrer | 19 au 23 juin 2028 (bisannuel), Paris confirmé mais nom exact du site d'exposition non confirmé | https://www.eurosatory.com/ |
| vivatech | 86 jours | roll-pret | 16 au 19 juin 2027, Paris Expo Porte de Versailles (lieu inchangé ; domaine officiel devenu vivatech.com) | https://vivatech.com/ |
| smarter-e-europe-munich | 81 jours | roll-pret | 8 au 10 juin 2027, Munich (Messe München), inchangé | https://www.thesmartere.de/home |
| playtime-paris | 77 jours | roll-pret | 30 janvier au 1er février 2027, Parc Floral de Paris ; année déduite des fichiers officiels (bannière WINTER-2027), à vérifier visuellement | https://www.iloveplaytime.com/playtime-paris/ |
| medi-nov-connection-lyon | 74 jours | a-arbitrer | Site annonce "2027 à Lyon" sans jour ni lieu précis | https://www.medinov-connection.com/ |
| japan-expo-paris | 64 jours | roll-pret | 8 au 11 juillet 2027, Paris Nord Villepinte, inchangé | https://www.japan-expo-paris.com |
| texworld-paris | 12 jours | roll-pret | 25 au 27 janvier 2027, Paris Le Bourget | https://texworld-paris.fr.messefrankfurt.com/paris/en.html |
| sibca-paris | 11 jours | non-annoncee | Site vivant, entièrement centré sur l'édition 2026, aucune date 2027 | https://www.sibca.fr |
| premiere-vision-paris | 11 jours | roll-pret | 26 au 28 janvier 2027, Paris Nord Villepinte | https://paris.premierevision.com/en |
| bijorhca-paris | 7 jours | roll-pret | 16 au 18 janvier 2027, Porte de Versailles Paris | https://wsn-events.com/events/bijorhca |
| interfiliere-paris | 7 jours | roll-pret | 16 au 18 janvier 2027, Porte de Versailles Paris (site interfiliere.com injoignable, HTTP 503 ; source = organisateur WSN) | https://wsn-events.com/events/interfiliere-paris |
| foire-chalons-en-champagne | 7 jours | roll-pret | 27 août au 6 septembre 2027, Châlons-en-Champagne | https://www.foiredechalons.com/ |
| whos-next-paris | 7 jours | roll-pret | 16 au 18 janvier 2027, Porte de Versailles Paris | https://wsn-events.com/events/whos-next |
| innov-agri-ondes | 4 jours | roll-pret | 26 au 27 mai 2027 à Grugies (Hauts-de-France) ; changement de ville, salon itinérant | https://www.innovagri.com/accueil-grugies |
| terres-de-jim | 1 jour | non-annoncee | Site à jour sur 2026 (Metz-Magny), aucune date ni ville 2027 publiée | https://www.lesterresdejim.com/ |
| cannes-yachting-festival | 1 jour | non-annoncee | Site à jour sur 2026, aucune date 2027 publiée | https://www.cannesyachtingfestival.com/ |

Reste à traiter : 0 fiche périmée

## Lot du 2026-09-14

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| snack-show | 165 jours | roll-pret | 24 au 25 mars 2027, Pavillon 7.3, Paris Porte de Versailles | https://www.snackshow.com |
| comic-con-france | 148 jours | non-annoncee | Site officiel en base injoignable ; site lié (comiccon.fr) vivant mais figé sur l'édition 2026, aucune date 2027 | https://comiccon.fr |
| numeriquest-toulouse | 130 jours | a-arbitrer | Contradiction de lieu : fiche indique Centre de Congrès Pierre Baudis, site officiel décrit l'édition 2026 à l'auditorium Marthe Condat (Univ. Paul Sabatier) + ENSEEIHT ; aucune date 2027 | https://thcon.party |
| foire-de-paris | 126 jours | a-arbitrer | 30 avril au 10 mai 2027, Paris (lieu exact non reconfirmé) ; site officiel foiredeparis.fr bloqué (403) | https://www.comexposium.com (organisateur) |
| salon-agriculture-nouvelle-aquitaine | 106 jours | non-annoncee | Site figé sur l'édition 2026 (22 au 31 mai, déjà passée), aucune date 2027 | https://www.foiredebordeaux.com/salon-agriculture |
| ready-for-it-monaco | 102 jours | a-arbitrer | 1er au 3 juin 2027, Monaco (lieu exact non reconfirmé) ; site officiel ready-for-it.com bloqué (403) | https://www.comexposium.com (organisateur) |

Reste à traiter : 23 fiches périmées

## Lot du 2026-09-11

| Slug | Ancienneté | Statut | Prochaine édition / raison | Source |
|------|-----------:|--------|------------------------------|--------|
| preventica-paris | 456 jours | non-annoncee | Paris absent des éditions 2026 annoncées (Rennes, Lyon, Casablanca) ; salon bisannuel, retour à Paris non daté | https://www.preventica.com |
| salon-etudiant-ile-de-france | 222 jours | roll-pret | 29 au 30 janvier 2027, Paris Expo Porte de Versailles (Halls 5.2 et 5.3) | https://salon-de-l-etudiant-en-ile-de-france-paris.salon.letudiant.fr |
| salon-habitat-bordeaux | 187 jours | roll-pret | 5 au 7 mars 2027, Parc des Expositions de Bordeaux (Hall 3) | https://leopro.fr/salon-habitat-deco-bordeaux/ |
| foire-agricole-tarbes | 187 jours | non-annoncee | Site figé sur la 49e édition (5 au 8 mars 2026, déjà passée), aucune date 2027 | https://www.salon-agricole.com |
| salon-mondial-du-tourisme-paris | 180 jours | site-mort | Domaine salon-mondial-tourisme.com mort (DNS) ; site successeur salons-du-tourisme.com bloqué par Cloudflare (403), aucune date vérifiable | (aucune source accessible) |
| salon-energie-habitat-colmar | 172 jours | non-annoncee | Site figé sur la 45e édition (20 au 23 mars 2026, déjà passée), aucune date 2027 | https://www.energiehabitat-colmar.com |

Reste à traiter : 27 fiches périmées
