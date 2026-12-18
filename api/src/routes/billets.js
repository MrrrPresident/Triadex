import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { pool } from '../db.js';

const router = Router();

router.post('/', authentifier, async (req, res) => {
    if (req.utilisateur.role !== 'patient') {
        return res.status(403).json({ erreur: `Vous n'êtes pas un patient.` });
    }
    const { serviceId, symptomes } = req.body;
    const erreurs = {};
    if (typeof symptomes !== 'string' || symptomes.trim() === '') {
        erreurs.symptomes = 'Le champ symptomes est obligatoire.';
    }
    const [[service]] = await pool.query(
        'SELECT id, code FROM services WHERE id = ?',
        [serviceId]
    );
    if (!service) {
        erreurs.serviceId = 'Service inconnu';
    }
    if (Object.keys(erreurs).length > 0) {
        return res.status(422).json({ erreurs });
    }
    res.status(201).json({ ok: true });
});

export default router;