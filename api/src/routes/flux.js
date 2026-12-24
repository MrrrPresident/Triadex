import { Router } from 'express';
import { pool } from '../db.js';
import { authentifier } from '../middleware/authentifier.js';
import { exigerRole } from '../middleware/exigerRole.js';
import { transitionPermise } from '../regles/etats.js';
import { estAssigne } from '../regles/ressource.js';

const router = Router();

router.put('/:id', authentifier, exigerRole('secretaire'), async (req, res) => {
    const [[flux]] = await pool.query(
        `SELECT f.id, f.service_id, f.statut, s.hopital_id
        FROM flux f
        JOIN services s ON s.id = f.service_id
        WHERE f.id = ?`, [req.params.id]);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }

    if (flux.statut === 'termine') {
        return res.status(422).json({ erreurs: { statut: 'Ce passage est déjà terminé.' } });
    }

    const { priorite, salleId, ressourceId } = req.body ?? {};
    const erreurs = {};

    if (!Number.isInteger(priorite) || priorite < 1 || priorite > 5) {
        erreurs.priorite = 'La priorité doit être un entier de 1 à 5.';
    }

    const [[salle]] = await pool.query(
        `SELECT id 
        FROM salles 
        WHERE id = ? 
        AND hopital_id = ?`, [salleId, flux.hopital_id]);
    if (!salle) {
        erreurs.salleId = 'Salle inconnue dans cet hôpital.';
    }

    const [[ressource]] = await pool.query(
        `SELECT id 
        FROM ressources 
        WHERE id = ? 
        AND service_id = ?`, [ressourceId, flux.service_id]);
    if (!ressource) {
        erreurs.ressourceId = 'Ressource inconnue dans ce service.';
    }

    if (Object.keys(erreurs).length > 0) {
        return res.status(422).json({ erreurs });
    }

    await pool.query(
        `UPDATE flux SET priorite = ?, salle_id = ?, ressource_id = ? 
        WHERE id = ?`,
        [priorite, salleId, ressourceId, flux.id]);

    res.json({ id: flux.id, priorite, salleId, ressourceId });
});

router.patch('/:id/statut', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const flux = await estAssigne(req.params.id);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }

    if (req.utilisateur.role !== 'secretaire' && flux.utilisateur_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Vous n'êtes pas la ressource assignée à ce passage.` });
    }

    const { statut } = req.body ?? {};
    if (!transitionPermise(flux.statut, statut)) {
        return res.status(422).json({ erreurs: { statut: 'Transition non permise.' } });
    }

    await pool.query(
        `UPDATE flux
        SET statut = ?, fin = IF(? = 'termine', NOW(), fin)
        WHERE id = ?`,
        [statut, statut, flux.id]);

    res.json({ id: flux.id, statut });
});

router.get('/:id/tests', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const [[flux]] = await pool.query(
        `SELECT id
        FROM flux
        WHERE id = ?`, [req.params.id]);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }

    const [tests] = await pool.query(
        `SELECT id, type_test, statut, resultat, maj_le 
        FROM tests 
        WHERE flux_id = ?`, [flux.id]);
    res.json(tests);
});

router.post('/:id/tests', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const flux = await estAssigne(req.params.id);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }
    if (flux.utilisateur_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Vous n'êtes pas la ressource assignée à ce passage.` });
    }

    const { typeTest } = req.body ?? {};
    if (typeof typeTest !== 'string' || typeTest.trim() === '' || typeTest.length > 60) {
        return res.status(422).json({ erreurs: { typeTest: 'Le type de test est obligatoire (maximum 60 caractères).' } });
    }

    const [resultat] = await pool.query(
        `INSERT INTO tests (flux_id, type_test) VALUES (?, ?)`,
        [flux.id, typeTest]);

    res.status(201).json({ id: resultat.insertId, typeTest, statut: 'a_faire' });
});

router.put('/:id/tests/:testId', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const flux = await estAssigne(req.params.id);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }
    if (flux.utilisateur_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Vous n'êtes pas la ressource assignée à ce passage.` });
    }

    const [[test]] = await pool.query(
        `SELECT id FROM tests WHERE id = ? AND flux_id = ?`,
        [req.params.testId, flux.id]);
    if (!test) {
        return res.status(404).json({ erreur: 'Test introuvable.' });
    }

    const { statut, resultat = null } = req.body ?? {};
    const erreurs = {};
    if (!['a_faire', 'en_cours', 'fini'].includes(statut)) {
        erreurs.statut = 'Le statut doit être À faire, En cours ou Fini.';
    }
    if (resultat !== null && (typeof resultat !== 'string' || resultat.length > 255)) {
        erreurs.resultat = 'Le résultat doit être un texte (maximum 255 caractères).';
    }
    if (Object.keys(erreurs).length > 0) {
        return res.status(422).json({ erreurs });
    }

    await pool.query(
        `UPDATE tests SET statut = ?, resultat = ? WHERE id = ?`,
        [statut, resultat, test.id]);

    res.json({ id: test.id, statut, resultat });
});

router.delete('/:id/tests/:testId', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const flux = await estAssigne(req.params.id);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }
    if (flux.utilisateur_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Vous n'êtes pas la ressource assignée à ce passage.` });
    }

    const [resultat] = await pool.query(
        `DELETE FROM tests WHERE id = ? AND flux_id = ?`,
        [req.params.testId, flux.id]);
    if (resultat.affectedRows === 0) {
        return res.status(404).json({ erreur: 'Test introuvable.' });
    }

    res.status(204).end();
});


router.put('/:id/notes', authentifier, exigerRole('infirmier', 'docteur'), async (req, res) => {
    const flux = await estAssigne(req.params.id);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable.' });
    }
    if (flux.utilisateur_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Vous n'êtes pas la ressource assignée à ce passage.` });
    }

    const { notes } = req.body ?? {};
    if (typeof notes !== `string`) {
        return res.status(422).json({ erreurs: { notes: `Les notes doivent être un texte.` } });
    }

    await pool.query(
        `UPDATE flux SET notes = ? WHERE id = ?`,
        [notes, flux.id]);

    res.json({ id: flux.id, notes });
});

export default router;