import { Router } from 'express';
import { pool } from '../db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authentifier } from '../middleware/authentifier.js';

const router = Router();
// 1. lire courriel et motDePasse
// 2. chercher l'utilisateur
// 3. comparer le mot de passe
// 4. répondre (jeton ou 401)

router.post('/connexion', async (req, res) => {
    const { courriel, motDePasse } = req.body;
    const [[utilisateur]] = await pool.query(
        `SELECT id, nom, role, mot_de_passe_hash
        FROM utilisateurs
        WHERE courriel = ?`, [courriel]);

    const correct = utilisateur && await bcrypt.compare(motDePasse, utilisateur.mot_de_passe_hash);

    if (!correct) {
        return res.status(401).json({ erreur: 'Mot de passe ou courriel incorrect' });
    }

    const { id, nom, role } = utilisateur;
    const jeton = jwt.sign({ id, nom, role }, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ jeton, utilisateur: { id, nom, role } });
});

router.get('/moi', authentifier, (req, res) => {
    res.json(req.utilisateur);
});

export default router;