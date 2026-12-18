import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { pool } from '../db.js';
import { genererNumero } from '../regles/numerotation.js';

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
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const [billet] = await conn.query(
            'INSERT INTO billets (patient_id, symptomes) VALUES (?, ?)',
            [req.utilisateur.id, symptomes.trim()]);

        const numero = await genererNumero(conn, service);
        await conn.query(
            'INSERT INTO flux (billet_id, ordre, service_id, numero) VALUES (?, 1, ?, ?)',
            [billet.insertId, service.id, numero]);

        await conn.commit();
        res.status(201).json({ id: billet.insertId, numero });
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
});

export default router;