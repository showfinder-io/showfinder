# Checks : collecte d'adresses e-mail (2026-11-29)

Méthode : contrôles produits par la session elle-même (requêtes REST, scripts, sous-agents de revérification à contexte vierge). Ce n'est pas un passage par `evidence-reviewer`, puisque rien ne part vers un tiers.

| Exigence (plan §8) | Verdict | Preuve | Correction |
|---|---|---|---|
| Chaque entité a un verdict (adresse ou raison) | pass | 338 entités : 212 avec adresse, 27 sans candidat, 53 seulement nominatives / tiers / exclues, 30 rejetées à la revérification, 16 en arbitrage (`rapport-final.md`) | |
| 100 % des adresses ont une URL source, une date et un extrait, et ont été retrouvées par un second contrôle | pass | `contact-emails-apply.mts` refuse toute ligne sans URL, date ou extrait contenant l'adresse ; présence revérifiée par re-fetch (289 sur 292) ou par capture Chrome verbatim ; 249 confirmées par un second agent | |
| 0 adresse nominative, 0 adresse hors entité | pass (échantillon) | Double jugement indépendant, puis relecture le 2026-11-30 de 20 lignes tirées au hasard : 20 acceptables. 2 cas limites : SudVinBio renvoie les questions sur le salon vers un formulaire, et l'adresse générale de Grand Pavois est citée dans un passage sur les données personnelles | |
| Taux d'erreur du pilote ≤ 5 % | pass (pilote v2 : 0 sur 9) / à nuancer | Collecte complète : premier jugement rejeté à 16 % par le second agent ; seules les confirmées sont en base | |
| `contact_emails` sans accès anon | pass | REST anon : `permission denied for table contact_emails` ; `test-salons-public-access.mts` : tout est OK | |
| `salons.organizer_email` et `providers.email` inchangés | pass | Avant / après : organizer_email non vide = 0 / 0 ; providers.email non vide = 74 / 74 | |
| Aucun e-mail envoyé | pass | Aucun appel à Brevo ni à `agoris-mail` dans les scripts | |
| Rapport final chiffré | pass | `tasks/collecte-emails/rapport-final.md` | |
| PR vers main, CI verte | pass | PR showfinder-io/showfinder#222 mergée (240b4c4) ; clôture dans une seconde PR | |
