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

router.put('/:id/dossier', authentifier, exigerRole('patient'), async (req, res) => {
    const patientId = Number(req.params.id);

    const [[dossier]] = await pool.query(
        `SELECT id FROM dossiers WHERE patient_id = ?`,
        [req.params.id]);

    if (!dossier) {
        return res.status(404).json({ erreur: 'Dossier introuvable.' });
    }

    if (patientId !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Ce dossier n'est pas le vôtre.` });
    }

    const { numero, allergies, medicaments, antecedents } = req.body;
    const erreurs = {};

    if (typeof numero !== 'string' || numero.trim() === '' || numero.trim().length > 20) {
        erreurs.numero = 'Le numéro de dossier est obligatoire (maximum 20 caractères).';
    } else {
        const [[pris]] = await pool.query(
            `SELECT id FROM dossiers WHERE numero = ? AND patient_id <> ?`,
            [numero.trim(), patientId]);
        if (pris) {
            erreurs.numero = 'Ce numéro de dossier est déjà lié à un autre patient.';
        }
    }

    if (Object.keys(erreurs).length > 0) {
        return res.status(422).json({ erreurs });
    }

    await pool.query(
        `UPDATE dossiers
        SET numero = ?, consentement = 1, allergies = ?, medicaments = ?, antecedents = ?
        WHERE id = ?`,
        [numero.trim(), allergies ?? null, medicaments ?? null, antecedents ?? null, dossier.id]);

    await pool.query(
        `UPDATE billets SET dossier_id = ? WHERE dossier_id IS NULL AND patient_id = ? AND statut = 'termine'`,
        [dossier.id, patientId]);

    res.json({ id: dossier.id, numero: numero.trim(), consentement: 1, allergies: allergies ?? null, medicaments: medicaments ?? null, antecedents: antecedents ?? null });
});

export default router;