import { Router } from 'express';
import { pool } from '../db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authentifier } from '../middleware/authentifier.js';

const router = Router();

router.post('/connexion', async (req, res) => {
    const { courriel, motDePasse } = req.body;
    const [[utilisateur]] = await pool.query(
        `SELECT id, nom, role, mot_de_passe_hash
        FROM utilisateurs
        WHERE courriel = ?`, [courriel]);

    const correct = utilisateur && await bcrypt.compare(motDePasse, utilisateur.mot_de_passe_hash);

    if (!correct) {
        return res.status(401).json({ erreur: 'Mot de passe ou courriel incorrect.' });
    }

    const { id, nom, role } = utilisateur;
    const jeton = jwt.sign({ id, nom, role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ jeton, utilisateur: { id, nom, role } });
});

router.get('/moi', authentifier, (req, res) => {
    res.json(req.utilisateur);
});

router.post('/inscription', async (req, res) => {
    const { nom, courriel, motDePasse } = req.body;
    const erreurs = {};

    if (typeof nom !== 'string' || nom.trim() === '' || nom.length > 100) {
        erreurs.nom = 'Le nom est obligatoire (maximum 100 caractères).';
    }
    if (typeof courriel !== 'string' || !courriel.includes('@') || courriel.length > 190) {
        erreurs.courriel = 'Le courriel est invalide.';
    }
    if (typeof motDePasse !== 'string' || motDePasse.length < 12) {
        erreurs.motDePasse = 'Le mot de passe doit contenir au moins 12 caractères.';
    }

    if (!erreurs.courriel) {
        const [[existant]] = await pool.query(`SELECT id FROM utilisateurs WHERE courriel = ?`, [courriel]);
        if (existant) {
            erreurs.courriel = 'Ce courriel est déjà utilisé.';
        }
    }

    if (Object.keys(erreurs).length > 0) {
        return res.status(422).json({ erreurs });
    }

    const hash = await bcrypt.hash(motDePasse, 10);
    const [resultat] = await pool.query(
        `INSERT INTO utilisateurs (courriel, mot_de_passe_hash, nom, role) VALUES (?, ?, ?, ?)`,
        [courriel, hash, nom.trim(), 'patient']);
    await pool.query(`INSERT INTO dossiers (patient_id) VALUES (?)`, [resultat.insertId]);

    const utilisateur = { id: resultat.insertId, nom: nom.trim(), role: 'patient' };
    const jeton = jwt.sign(utilisateur, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.status(201).json({ jeton, utilisateur });
});

export default router;