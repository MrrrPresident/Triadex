import { pool } from '../db.js';
import { Router } from 'express';

const router = Router();

router.get('/', async (req, res) => {
    const [services] = await pool.query(
        `SELECT s.id, s.code, s.nom
        FROM services s
        ORDER BY s.nom`);
    res.json(services);
});

export default router;