import { pool } from '../db.js';
import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { exigerRole } from '../middleware/exigerRole.js';

const router = Router();

router.get('/', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const { service } = req.query;
    let sql = 
    `SELECT r.id, u.nom, r.service_id
    FROM ressources r
    JOIN utilisateurs u ON u.id = r.utilisateur_id`;
    
    const valeurs = [];
    if (service) {
        sql += ' WHERE r.service_id = ?';
        valeurs.push(service);
    }
    sql += ' ORDER BY u.nom';
    const [lignes] = await pool.query(sql, valeurs);
    res.json(lignes);
});

export default router;