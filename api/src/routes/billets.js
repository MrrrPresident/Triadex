import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { pool } from '../db.js';
import { genererNumero } from '../regles/numerotation.js';
import { exigerRole } from '../middleware/exigerRole.js';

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

router.get('/', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const [billets] = await pool.query(
        `SELECT b.id, b.symptomes, b.cree_le, u.nom AS patient,
            f.id AS flux_id, f.numero, s.nom AS service, f.service_id, f.statut AS etape,
            f.priorite, f.salle_id, f.ressource_id
        FROM billets b
        JOIN utilisateurs u ON u.id = b.patient_id
        JOIN flux f ON f.billet_id = b.id
        AND f.ordre = (SELECT MAX(f2.ordre) FROM flux f2 WHERE f2.billet_id = b.id)
        JOIN services s ON s.id = f.service_id
        WHERE b.statut = 'ouvert'
        ORDER BY b.cree_le`);
    res.json(billets);
});

export default router;