import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { exigerRole } from '../middleware/exigerRole.js';
import { pool } from '../db.js';
import { viderCorbeille } from '../regles/corbeille.js';

const router = Router();

router.get('/:id/dossier', authentifier, exigerRole('patient', 'infirmier', 'docteur'), async (req, res) => {
    await viderCorbeille();
    const patientId = Number(req.params.id);

    const [[dossier]] = await pool.query(
        `SELECT id, numero, consentement, allergies, medicaments, antecedents
        FROM dossiers WHERE patient_id = ?`,
        [req.params.id]);

    if (!dossier) {
        return res.status(404).json({ erreur: 'Dossier introuvable.' });
    }

    if (patientId !== req.utilisateur.id && req.utilisateur.role === 'patient') {
        return res.status(403).json({ erreur: `Ce dossier n'est pas le vôtre.` });
    }

    if (!dossier.consentement && req.utilisateur.role !== 'patient') {
        return res.status(403).json({ erreur: `Le patient n'a pas consenti.` });
    }

    const [billets] = await pool.query(
        `SELECT id, symptomes, cree_le FROM billets WHERE dossier_id = ? ORDER BY cree_le DESC`,
        [dossier.id]);

    res.json({ ...dossier, billets });
});

export default router;