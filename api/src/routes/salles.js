import { pool } from '../db.js';
import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { exigerRole } from '../middleware/exigerRole.js';

const router = Router();

router.get('/', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const [salles] = await pool.query(
        `SELECT id, pavillon, numero, etage
        FROM salles
        ORDER BY pavillon, numero`);
    res.json(salles);
});

export default router;