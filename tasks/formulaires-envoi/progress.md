# progress : rebrancher les formulaires publics (2026-11-29)

## Tâche
Remplacer les `mailto:` installés le 2026-06-03 (commit 80d5687) par de vrais formulaires. L'envoi passe par l'Edge Function `agoris-mail` (Brevo, clé dans Vault), comme pour la revendication de fiche.

## Critères de fin
| # | Critère | Preuve attendue |
|---|---------|-----------------|
| C1 | Contact (/contact, FR/EN) : le message est enregistré dans `contact_messages` et arrive dans la boîte admin, reply-to = l'expéditeur | DB + e-mail reçu |
| C2 | Signaler une erreur (fiche salon, menu 3 points) : enregistré dans `reports`, e-mail admin avec le slug et le champ concerné | DB + e-mail reçu |
| C3 | Demande de devis (fiche prestataire) : enregistrée dans `quotes`, envoyée au prestataire s'il a une adresse (74/87), sinon à l'admin ; reply-to = le demandeur ; l'adresse du prestataire n'est jamais renvoyée au navigateur | DB + e-mail reçu dans chaque cas |
| C4 | Anti-robot (champ piège, délai minimal) et limites de débit sur les trois formulaires | test sur la fonction |
| C5 | Textes FR/EN dans `messages/`, aucun délai de réponse promis, aucun tiret long, accents relus | grep + relecture |
| C6 | Rendu mobile 375 px des trois formulaires, sans erreur console | captures locales |
| C7 | Build, lint et CI verts, merge, déploiement prod constaté, formulaires testés en prod, données de test supprimées | sorties + DB |

## Hors périmètre
- Avis (review-form) : l'ancienne version exigeait un compte et une modération. À trancher par Julien : reste en mailto pour l'instant.

## Jev
Aucune étape ne passe par Jev ni par un LLM : validation de champs et routage déterministes.

## Fait (checks observés, 2026-11-29)
- Migration `20261130010000_quotes_contact_phone` appliquée en prod (colonnes facultatives). Edge Function `agoris-mail` version 2 déployée.
- Tests directs sur la fonction : champs manquants → 400 sur les trois formulaires ; robots (champ piège, envoi trop rapide) → 200 sans insertion.
- Envois réels sur la fonction de prod, puis depuis l'interface locale (375 px) : contact, signalement (salon-energie-habitat-colmar, champ « dates »), devis (db-schenker-paris, sans adresse, donc relayé à l'admin). 2 lignes par table, e-mails reçus. Données de test supprimées.
- Devis vers un prestataire qui a une adresse : non testé, pour ne pas écrire à un vrai prestataire. Même fonction d'envoi, seul le destinataire change.
- Texte du devis adapté pour les 13 prestataires sans adresse (« l'équipe Agoris la relaie »).
- `npm run build` vert, lint 0 erreur.
