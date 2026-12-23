# Triadex

**Triadex est une application web de triage pour les hôpitaux et les cliniques : le patient prend un billet numéroté en ligne, et le personnel le trie, l'oriente et le suit d'un service à l'autre.**

*English version below.*

---

## Fonctionnalités

- **Billets numérotés par service.** Un patient connecté décrit ses symptômes et choisit un service ; il reçoit un numéro formé de la lettre du service et d'un compteur quotidien (`U1`, `U2`, `L1`…). Le compteur repart à 1 chaque jour.
- **Numérotation sûre en cas d'accès simultanés.** La création du billet et de son premier passage se fait dans une transaction MySQL avec verrouillage (`SELECT … FOR UPDATE`) : deux patients qui prennent un billet au même instant ne reçoivent jamais le même numéro.
- **Billets et passages.** Un billet peut passer par plusieurs services (Urgence, puis Laboratoire…) ; chaque passage a son propre numéro, sa salle, sa ressource et son statut (`en_attente`, `en_cours`, `termine`).
- **File du personnel.** L'écran *File des billets* (`/file`) liste les billets ouverts avec leur passage en cours ; un clic sur « Trier » ouvre le formulaire de triage, avec seulement les ressources du service du billet. Selon l'étape du passage, le formulaire propose « Commencer », « Terminer » ou « Envoyer » vers un autre service.
- **Note du passage.** Sous le triage, la section *Notes* affiche la note du passage en cours ; la ressource assignée (infirmier ou docteur) peut l'écrire, la modifier ou l'effacer, les autres reçoivent un refus (403).
- **Fin de la visite.** Le bouton *Terminer la visite* (docteur, avec confirmation) termine le billet et son passage ; un message indique s'il est archivé dans le dossier, s'il attend l'accord du patient (72 h) ou s'il sera effacé dans 72 h.
- **Filtres de la file.** Au-dessus de la file, deux listes déroulantes (*Service*, *Étape*) limitent les billets affichés ; « Tous » / « Toutes » retire le filtre.
- **Mon dossier.** Le patient lie son dossier médical à Triadex avec un numéro de dossier (liaison simulée, refusée si le numéro est déjà pris), puis remplit ses allergies, médicaments et antécédents et voit ses visites archivées.
- **Dossier patient.** Depuis la file, l'infirmier et le docteur ouvrent le dossier d'un patient (lecture seule) ; s'il n'a pas consenti, le message de refus de l'API s'affiche.
- **Un seul billet ouvert.** Un patient ne peut pas prendre un nouveau billet, ni en récupérer un annulé, s'il a déjà un billet ouvert (422, message sous le formulaire).
- **Annuler ou récupérer son billet.** Sur la page *Gérer mes billets*, juste après avoir pris un billet, le patient peut l'annuler (avec confirmation) ; il a ensuite 24 h pour le récupérer avec le bouton *Récupérer mon billet*. Limite : le billet n'est connu de l'écran que tant que la page reste ouverte.
- **Tests médicaux du passage.** Sous le triage, la section *Tests* liste les tests du passage en cours. La ressource assignée au passage peut en ajouter, changer leur statut (`a_faire`, `en_cours`, `fini`), saisir le résultat et les retirer (avec confirmation) ; les autres membres du personnel les voient sans pouvoir les modifier (403).
- **Triage par la secrétaire.** Elle fixe la priorité (1 à 5), la salle (du même hôpital) et la ressource (du même service). Les règles sont validées côté serveur.
- **Rôles des usagers.** Quatre rôles — `patient`, `secretaire`, `infirmier`, `docteur` — contrôlés par l'API à chaque requête.
- **Erreurs cohérentes.** Toutes les erreurs suivent le même format JSON : `{ "erreur": "…" }`, ou `{ "erreurs": { "champ": "…" } }` pour une validation (422), affichées sous le bon champ dans l'interface.

## Technologies

| Couche | Outils |
|---|---|
| API REST | Node.js, **Express 5** (modules ES) |
| Base de données | **MySQL** / MariaDB, `mysql2` (requêtes préparées, transactions) |
| Authentification | **JWT** (`jsonwebtoken`, jeton *Bearer*), mots de passe hachés avec **bcrypt** (`bcryptjs`) |
| Client | **Vue 3** (`<script setup>`), **Vue Router**, Vite ; appels HTTP avec `fetch` regroupés dans un seul module |

## Routes de l'API

Toutes les routes sont préfixées par `/api`. Les routes protégées attendent l'en-tête `Authorization: Bearer <jeton>`.

| Méthode | Chemin | Accès | Description |
|---|---|---|---|
| `POST` | `/api/auth/connexion` | public | Connexion ; renvoie le jeton et l'utilisateur |
| `GET` | `/api/auth/moi` | connecté | Utilisateur du jeton |
| `GET` | `/api/services` | public | Liste des services |
| `POST` | `/api/billets` | patient | Prendre un billet (renvoie le numéro) |
| `GET` | `/api/billets` | personnel | Billets ouverts et leur passage en cours ; filtres optionnels `?service=`, `?etape=`, `?priorite=` |
| `GET` | `/api/salles` | personnel | Liste des salles |
| `GET` | `/api/ressources?service=` | personnel | Ressources, filtrables par service |
| `POST` | `/api/billets/:id/flux` | personnel | Envoyer le billet dans un autre service : nouveau passage, nouveau numéro (le passage en cours doit être terminé) |
| `PUT` | `/api/flux/:id` | secrétaire | Triage d'un passage : priorité, salle, ressource |
| `PATCH` | `/api/flux/:id/statut` | personnel | Faire avancer un passage (`en_attente → en_cours → termine`, sans saut ni retour) |
| `GET` | `/api/flux/:id/tests` | personnel | Lister les tests médicaux d'un passage |
| `POST` | `/api/flux/:id/tests` | ressource du passage | Ajouter un test médical (statut `a_faire`) |
| `PUT` | `/api/flux/:id/tests/:testId` | ressource du passage | Changer le statut (`a_faire`, `en_cours`, `fini`) et le résultat d'un test |
| `DELETE` | `/api/flux/:id/tests/:testId` | ressource du passage | Retirer un test (204) |
| `PUT` | `/api/flux/:id/notes` | ressource du passage (infirmier ou docteur) | Écrire ou effacer la note du passage |
| `PATCH` | `/api/billets/:id/fin` | docteur | Terminer un billet (et son passage en cours) : archivé au dossier si le patient a consenti ; sinon supprimé 72 h plus tard, sauf s'il accepte entre-temps |
| `DELETE` | `/api/billets/:id` | patient (son billet) | Annuler son billet ouvert : il part à la corbeille, effacé après 24 h (204) |
| `PATCH` | `/api/billets/:id/recuperer` | patient (son billet) | Récupérer un billet annulé dans les 24 h ; il revient dans la file avec son numéro |
| `GET` | `/api/patients/:id/dossier` | patient (son dossier), infirmier, docteur | Dossier médical (numéro, allergies, médicaments, antécédents) et billets archivés ; le personnel n'y a accès que si le patient a consenti (403 sinon) |
| `PUT` | `/api/patients/:id/dossier` | patient (son dossier) | Lier son dossier avec un numéro (simulé ; 422 s'il est vide, trop long ou déjà lié à un autre patient) et remplir allergies, médicaments et antécédents ; donne le consentement et relie au dossier ses billets terminés encore en attente |

*Personnel = secrétaire, infirmier ou docteur.*

Codes de réponse utilisés : `200`, `201`, `204`, `400` (JSON invalide), `401` (non connecté), `403` (rôle insuffisant ou pas la ressource du passage), `404`, `422` (validation), `500`.

## Structure

```
api/
  src/
    app.js            routes, 404 et gestion des erreurs
    serveur.js        démarrage
    db.js             pool de connexions MySQL
    middleware/       authentifier (JWT), exigerRole (rôles)
    regles/           numérotation des billets, transitions d'étape, ressource du passage
    routes/           auth, services, billets, flux, salles, ressources, patients
client/
  src/
    api.js            module unique pour les appels à l'API
    router.js
    views/            Accueil, Connexion, PrendreBillet, File, Introuvable
sql/
  schema.sql          création de la base (9 tables)
  donnees.sql         données fictives de démonstration
```

## Installation

**Prérequis :** Node.js 22.18+ ou 24.12+, MySQL ou MariaDB (par exemple avec XAMPP).

1. **Créer la base de données**
   ```bash
   mysql -u root < sql/schema.sql
   mysql -u root < sql/donnees.sql
   ```
2. **Configurer et lancer l'API**
   ```bash
   cd api
   cp .env.example .env      # puis remplir JWT_SECRET (la commande est dans le fichier)
   npm install
   npm run dev               # http://localhost:3000
   ```
3. **Lancer le client** (dans un autre terminal)
   ```bash
   cd client
   npm install
   npm run dev               # http://localhost:5173
   ```
   Le serveur de Vite relaie les requêtes `/api` vers l'API.

**Comptes de démonstration** (données fictives) : `patient1@triadex.test`, `secretaire@triadex.test`, `docteur@triadex.test`… — mot de passe : `<à compléter>`.

## Captures d'écran

<!-- Remplacer par de vraies captures -->
| Prendre un billet | File du personnel | Triage |
|---|---|---|
| ![Prendre un billet](docs/prendre-billet.png) | ![File](docs/file.png) | ![Triage](docs/triage.png) |

## En cours de développement

Notes du docteur, fin et archivage d'un billet, dossier médical avec consentement du patient.

---
---

# Triadex (English)

**Triadex is a triage web application for hospitals and clinics: patients take a numbered ticket online, and staff triage, route and follow it from one department to the next.**

## Features

- **Tickets numbered per department.** A signed-in patient describes their symptoms and picks a department; they receive a number made of the department letter and a daily counter (`U1`, `U2`, `L1`…). The counter restarts at 1 every day.
- **Concurrency-safe numbering.** The ticket and its first visit are created in a MySQL transaction with row locking (`SELECT … FOR UPDATE`): two patients taking a ticket at the same moment never get the same number.
- **Tickets and visits.** A ticket can go through several departments (Emergency, then Laboratory…); each visit has its own number, room, assigned staff member and status (`en_attente`, `en_cours`, `termine`).
- **Staff queue.** The *File des billets* screen (`/file`) lists open tickets with their current visit; clicking "Trier" opens the triage form, offering only the resources of the ticket's service. Depending on the visit's step, the form offers "Commencer" (start), "Terminer" (finish) or "Envoyer" (send) to another service.
- **Visit note.** Below the triage form, the *Notes* section shows the current visit's note; the assigned nurse or doctor can write, edit or clear it, others are refused (403).
- **End of visit.** The *Terminer la visite* button (doctor, with confirmation) closes the ticket and its visit; a message says whether it was filed in the record, is waiting for the patient's consent (72 h) or will be erased in 72 h.
- **Queue filters.** Above the queue, two dropdowns (*Service*, *Étape*) narrow the tickets shown; « Tous » / « Toutes » clears the filter.
- **My record.** The patient links their medical record to Triadex with a record number (simulated link, refused if the number is already taken), then fills in their allergies, medications and history and sees their archived visits.
- **Patient record.** From the queue, nurses and doctors open a patient's record (read only); if the patient has not consented, the API's refusal message is shown.
- **One open ticket.** A patient cannot take a new ticket, or recover a cancelled one, while another ticket is open (422, message under the form).
- **Cancel or recover a ticket.** On the *Gérer mes billets* page, right after taking a ticket, the patient can cancel it (with confirmation), then has 24 h to recover it with *Récupérer mon billet*. Limit: the screen only knows the ticket while the page stays open.
- **Medical tests of a visit.** Below the triage form, the *Tests* section lists the current visit's tests. The staff member assigned to the visit can add them, change their status (`a_faire`, `en_cours`, `fini`), enter the result and remove them (with confirmation); other staff can see them but not change them (403).
- **Triage by the secretary.** The secretary sets the priority (1 to 5), the room (same hospital) and the staff member (same department). Rules are validated server-side.
- **User roles.** Four roles — `patient`, `secretaire` (secretary), `infirmier` (nurse), `docteur` (doctor) — enforced by the API on every request.
- **Consistent errors.** Every error uses the same JSON format: `{ "erreur": "…" }`, or `{ "erreurs": { "field": "…" } }` for validation (422), shown under the matching field in the UI.

## Tech stack

| Layer | Tools |
|---|---|
| REST API | Node.js, **Express 5** (ES modules) |
| Database | **MySQL** / MariaDB, `mysql2` (prepared statements, transactions) |
| Authentication | **JWT** (`jsonwebtoken`, *Bearer* token), passwords hashed with **bcrypt** (`bcryptjs`) |
| Client | **Vue 3** (`<script setup>`), **Vue Router**, Vite; HTTP calls with `fetch` in a single module |

## API routes

All routes are prefixed with `/api`. Protected routes expect the `Authorization: Bearer <token>` header.

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/connexion` | public | Sign in; returns the token and the user |
| `GET` | `/api/auth/moi` | signed in | Current user |
| `GET` | `/api/services` | public | List of departments |
| `POST` | `/api/billets` | patient | Take a ticket (returns the number) |
| `GET` | `/api/billets` | staff | Open tickets and their current visit; optional filters `?service=`, `?etape=`, `?priorite=` |
| `GET` | `/api/salles` | staff | List of rooms |
| `GET` | `/api/ressources?service=` | staff | Staff members, filterable by department |
| `POST` | `/api/billets/:id/flux` | staff | Send the ticket to another service: new visit, new number (the current visit must be finished) |
| `PUT` | `/api/flux/:id` | secretary | Triage a visit: priority, room, staff member |
| `PATCH` | `/api/flux/:id/statut` | staff | Move a visit forward (`en_attente → en_cours → termine`, no skipping or going back) |
| `GET` | `/api/flux/:id/tests` | staff | List the medical tests of a visit |
| `POST` | `/api/flux/:id/tests` | visit's assigned staff | Add a medical test (status `a_faire`) |
| `PUT` | `/api/flux/:id/tests/:testId` | visit's assigned staff | Change a test's status (`a_faire`, `en_cours`, `fini`) and result |
| `DELETE` | `/api/flux/:id/tests/:testId` | visit's assigned staff | Remove a test (204) |
| `PUT` | `/api/flux/:id/notes` | visit's assigned staff (nurse or doctor) | Write or clear the visit's note |
| `PATCH` | `/api/billets/:id/fin` | doctor | Close a ticket (and its current visit): filed in the patient's record if they consented; otherwise deleted 72 hours later unless they agree in the meantime |
| `DELETE` | `/api/billets/:id` | patient (own ticket) | Cancel their open ticket: it goes to the trash and is erased after 24 hours (204) |
| `PATCH` | `/api/billets/:id/recuperer` | patient (own ticket) | Restore a cancelled ticket within 24 hours; it returns to the queue with its number |
| `GET` | `/api/patients/:id/dossier` | patient (own record), nurse, doctor | Medical record (number, allergies, medications, history) and archived tickets; staff can see it only if the patient consented (403 otherwise) |
| `PUT` | `/api/patients/:id/dossier` | patient (own record) | Link their record with a number (simulated; 422 if empty, too long or already linked to another patient) and fill in allergies, medications and history; gives consent and attaches their finished tickets still pending to the record |

*Staff = secretary, nurse or doctor.*

Response codes used: `200`, `201`, `204`, `400` (invalid JSON), `401` (not signed in), `403` (insufficient role or not the visit's assigned staff), `404`, `422` (validation), `500`.

## Installation

**Requirements:** Node.js 22.18+ or 24.12+, MySQL or MariaDB (e.g. with XAMPP).

1. **Create the database**
   ```bash
   mysql -u root < sql/schema.sql
   mysql -u root < sql/donnees.sql
   ```
2. **Configure and start the API**
   ```bash
   cd api
   cp .env.example .env      # then fill in JWT_SECRET (the command is in the file)
   npm install
   npm run dev               # http://localhost:3000
   ```
3. **Start the client** (in another terminal)
   ```bash
   cd client
   npm install
   npm run dev               # http://localhost:5173
   ```
   The Vite dev server proxies `/api` requests to the API.

**Demo accounts** (fictional data): `patient1@triadex.test`, `secretaire@triadex.test`, `docteur@triadex.test`… — password: `<to fill in>`.

## Screenshots

See the screenshots section above.

## In progress

Doctor's notes, closing and archiving a ticket, medical record with patient consent.