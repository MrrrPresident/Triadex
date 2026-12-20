import { Router } from 'express';
import { pool } from '../db.js';
import { authentifier } from '../middleware/authentifier.js';
import { exigerRole } from '../middleware/exigerRole.js';
import { transitionPermise } from '../regles/etats.js';

const router = Router();

router.put('/:id', authentifier, exigerRole('secretaire'), async (req, res) => {
    const [[flux]] = await pool.query(
        `SELECT f.id, f.service_id, s.hopital_id
        FROM flux f
        JOIN services s ON s.id = f.service_id
        WHERE f.id = ?`, [req.params.id]);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable' });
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
    const [[flux]] = await pool.query(
        `SELECT id, statut
        FROM flux
        WHERE id = ?`, [req.params.id]);
    if (!flux) {
        return res.status(404).json({ erreur: 'Passage introuvable' });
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
        return res.status(404).json({ erreur: 'Passage introuvable' });
    }

    const [tests] = await pool.query(
        `SELECT id, type_test, statut, resultat, maj_le 
        FROM tests 
        WHERE flux_id = ?`, [flux.id]);
    res.json(tests);
});

export default router;