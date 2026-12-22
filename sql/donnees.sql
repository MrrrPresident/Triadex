USE triadex;

SET @mdp = '$2b$12$.hA9HKv0FpnN9TpdR9t5/.2Mwea2/4iQ0T.nq5UZ39hT4D9rq8YjC';

INSERT INTO utilisateurs (id, courriel, mot_de_passe_hash, nom, role) VALUES
  (1, 'secretaire@triadex.test', @mdp, 'Julie Fortin',     'secretaire'),
  (2, 'infirmier1@triadex.test', @mdp, 'Karim Benali',     'infirmier'),
  (3, 'infirmier2@triadex.test', @mdp, 'Émilie Côté',      'infirmier'),
  (4, 'docteur@triadex.test',    @mdp, 'Dre Sophie Nguyen','docteur'),
  (5, 'patient1@triadex.test',   @mdp, 'Ana Tremblay',     'patient'),
  (6, 'patient2@triadex.test',   @mdp, 'Léo Gagnon',       'patient'),
  (7, 'patient3@triadex.test',   @mdp, 'Marc Bouchard',    'patient'),
  (8, 'patient4@triadex.test',   @mdp, 'Chloé Roy',        'patient');

INSERT INTO hopitaux (id, nom) VALUES (1, 'Hôpital du Cégep');

INSERT INTO services (id, hopital_id, code, nom) VALUES
  (1, 1, 'U', 'Urgence'),
  (2, 1, 'N', 'Neurologie'),
  (3, 1, 'C', 'Cardiologie'),
  (4, 1, 'L', 'Laboratoire'),
  (5, 1, 'R', 'Radiologie');

INSERT INTO salles (id, hopital_id, numero, pavillon, etage) VALUES
  (1, 1, '1', 'A', 1),
  (2, 1, '2', 'A', 1),
  (3, 1, '4', 'E', 3),
  (4, 1, '12', 'B', 2),
  (5, 1, '7', 'D', 0);

INSERT INTO ressources (id, utilisateur_id, service_id) VALUES
  (1, 2, 1),   -- Karim, Urgence
  (2, 3, 4),   -- Émilie, Laboratoire
  (3, 4, 1);   -- Dre Nguyen, Urgence

INSERT INTO dossiers (patient_id, numero, consentement, allergies, medicaments, antecedents) VALUES
  (5, 'D-1001', TRUE,  'Pénicilline', 'Ventolin au besoin', 'Asthme léger'),
  (6, NULL,     FALSE, NULL,          NULL,                 NULL),
  (7, NULL,     NULL,  NULL,          NULL,                 NULL),
  (8, NULL,     NULL,  NULL,          NULL,                 NULL);

-- Trois billets ouverts aujourd'hui, à différentes étapes
INSERT INTO billets (id, patient_id, symptomes, cree_le) VALUES
  (1, 5, 'Fièvre depuis deux jours, mal de tête',            NOW() - INTERVAL 90 MINUTE),
  (2, 6, 'Douleur à la poitrine en montant les escaliers',    NOW() - INTERVAL 60 MINUTE),
  (3, 7, 'Coupure profonde à la main',                        NOW() - INTERVAL 20 MINUTE);

INSERT INTO flux (billet_id, ordre, service_id, numero, salle_id, ressource_id, priorite, statut, debut, fin) VALUES
  -- Ana : triée à l'urgence, puis envoyée au laboratoire, où elle attend
  (1, 1, 1, 'U1', 3,    1,    3,    'termine',    NOW() - INTERVAL 90 MINUTE, NOW() - INTERVAL 40 MINUTE),
  (1, 2, 4, 'L1', 4,    2,    3,    'en_attente', NOW() - INTERVAL 40 MINUTE, NULL),
  -- Léo : trié priorité 2, en soins
  (2, 1, 1, 'U2', 1,    1,    2,    'en_cours',   NOW() - INTERVAL 60 MINUTE, NULL),
  -- Marc : pas encore trié
  (3, 1, 1, 'U3', NULL, NULL, NULL, 'en_attente', NOW() - INTERVAL 20 MINUTE, NULL);

INSERT INTO tests (flux_id, type_test, statut, resultat) VALUES
  (1, 'Température',          'fini',    '39 °C'),
  (1, 'Pression artérielle',  'fini',    '128/84'),
  (2, 'Analyse d''urine',     'a_faire', NULL),
  (3, 'Électrocardiogramme',  'en_cours', NULL);