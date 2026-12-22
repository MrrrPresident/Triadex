DROP DATABASE IF EXISTS triadex;
CREATE DATABASE triadex CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE triadex;

-- Les personnes : patients (inscrits par le site) et personnel (créé par les données de départ)
CREATE TABLE utilisateurs (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  courriel          VARCHAR(190) NOT NULL UNIQUE,
  mot_de_passe_hash CHAR(60)     NOT NULL,
  nom               VARCHAR(100) NOT NULL,
  role              ENUM('patient', 'secretaire', 'infirmier', 'docteur') NOT NULL DEFAULT 'patient'
);

CREATE TABLE hopitaux (
  id  INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(120) NOT NULL
);

-- Un service donne sa lettre aux numéros de billet : U pour Urgence, N pour Neurologie…
CREATE TABLE services (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  hopital_id INT          NOT NULL,
  code       CHAR(1)      NOT NULL,
  nom        VARCHAR(100) NOT NULL,
  UNIQUE (hopital_id, code),
  FOREIGN KEY (hopital_id) REFERENCES hopitaux (id)
);

CREATE TABLE salles (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  hopital_id INT         NOT NULL,
  numero     VARCHAR(10) NOT NULL,
  pavillon   VARCHAR(10) NOT NULL,
  etage      TINYINT     NOT NULL,
  UNIQUE (hopital_id, pavillon, numero),
  FOREIGN KEY (hopital_id) REFERENCES hopitaux (id)
);

-- Le personnel médical (infirmier, docteur) rattaché à un service
CREATE TABLE ressources (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT NOT NULL UNIQUE,
  service_id     INT NOT NULL,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id),
  FOREIGN KEY (service_id) REFERENCES services (id)
);

-- Un dossier par patient, fermé tant qu'il n'y consent pas
CREATE TABLE dossiers (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  patient_id   INT         NOT NULL UNIQUE,
  numero       VARCHAR(20) NULL UNIQUE,
  consentement BOOLEAN     DEFAULT NULL,
  allergies    TEXT        NULL,
  medicaments  TEXT        NULL,
  antecedents  TEXT        NULL,
  FOREIGN KEY (patient_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
);

-- Le billet ; son lien au dossier est optionnel (rempli à l'archivage, si le patient consent)
CREATE TABLE billets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT  NOT NULL,
  dossier_id INT  NULL,
  symptomes  TEXT NOT NULL,
  statut     ENUM('ouvert', 'termine', 'annule') NOT NULL DEFAULT 'ouvert',
  cree_le    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  annule_le  DATETIME NULL,
  FOREIGN KEY (patient_id) REFERENCES utilisateurs (id),
  FOREIGN KEY (dossier_id) REFERENCES dossiers (id) ON DELETE SET NULL
);

-- Le flux : chaque passage du billet dans un service, avec son propre numéro (36A → 40B → 53C)
CREATE TABLE flux (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  billet_id    INT         NOT NULL,
  ordre        TINYINT     NOT NULL,
  service_id   INT         NOT NULL,
  numero       VARCHAR(10) NOT NULL,
  salle_id     INT         NULL,
  ressource_id INT         NULL,
  priorite     TINYINT     NULL CHECK (priorite BETWEEN 1 AND 5),
  statut       ENUM('en_attente', 'en_cours', 'termine') NOT NULL DEFAULT 'en_attente',
  notes        TEXT        NULL,
  debut        DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fin          DATETIME    NULL,
  UNIQUE (billet_id, ordre),
  INDEX (service_id, debut),
  FOREIGN KEY (billet_id) REFERENCES billets (id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services (id),
  FOREIGN KEY (salle_id) REFERENCES salles (id),
  FOREIGN KEY (ressource_id) REFERENCES ressources (id)
);

-- Les tests faits pendant un passage : « température, fini, 39 °C »
CREATE TABLE tests (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  flux_id   INT          NOT NULL,
  type_test VARCHAR(60)  NOT NULL,
  statut    ENUM('a_faire', 'en_cours', 'fini') NOT NULL DEFAULT 'a_faire',
  resultat  VARCHAR(255) NULL,
  maj_le    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (flux_id) REFERENCES flux (id) ON DELETE CASCADE
);
