import { Router } from 'express';
import { authentifier } from '../middleware/authentifier.js';
import { pool } from '../db.js';
import { genererNumero } from '../regles/numerotation.js';
import { exigerRole } from '../middleware/exigerRole.js';
import { viderCorbeille } from '../regles/corbeille.js';

const router = Router();

router.post('/', authentifier, async (req, res) => {
    if (req.utilisateur.role !== 'patient') {
        return res.status(403).json({ erreur: `Vous n'êtes pas un patient.` });
    }
    const { serviceId, symptomes } = req.body;
    const erreurs = {};
    if (typeof symptomes !== 'string' || symptomes.trim() === '') {
        erreurs.symptomes = 'Le champ symptômes est obligatoire.';
    }
    const [[service]] = await pool.query(
        'SELECT id, code FROM services WHERE id = ?',
        [serviceId]
    );
    if (!service) {
        erreurs.serviceId = 'Service inconnu.';
    }

    const [[dejaOuvert]] = await pool.query(
        `SELECT id FROM billets WHERE patient_id = ? AND statut = 'ouvert'`,
        [req.utilisateur.id]);
    if (dejaOuvert) {
        erreurs.billet = 'Vous avez déjà un billet en cours.';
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
    await viderCorbeille();
    let filtres = '';
    const valeurs = [];
    if (req.query.service) {
        filtres += `AND f.service_id = ? `;
        valeurs.push(req.query.service);
    }
    if (req.query.etape) {
        filtres += `AND f.statut = ? `;
        valeurs.push(req.query.etape);
    }
    if (req.query.priorite) {
        filtres += `AND f.priorite = ? `;
        valeurs.push(req.query.priorite);
    }
    const [billets] = await pool.query(
        `SELECT b.id, b.patient_id, b.symptomes, b.cree_le, u.nom AS patient,
            f.id AS flux_id, f.numero, s.nom AS service, f.service_id, f.statut AS etape,
            f.priorite, f.salle_id, f.ressource_id, ur.nom AS ressource, f.notes
        FROM billets b
        JOIN utilisateurs u ON u.id = b.patient_id
        JOIN flux f ON f.billet_id = b.id
        AND f.ordre = (SELECT MAX(f2.ordre) FROM flux f2 WHERE f2.billet_id = b.id)
        JOIN services s ON s.id = f.service_id
        LEFT JOIN ressources r ON r.id = f.ressource_id
        LEFT JOIN utilisateurs ur ON ur.id = r.utilisateur_id
        WHERE b.statut = 'ouvert' ${filtres}
        ORDER BY b.cree_le`, valeurs);
    res.json(billets);
});

router.post('/:id/flux', authentifier, exigerRole('secretaire', 'infirmier', 'docteur'), async (req, res) => {
    const [[actuel]] = await pool.query(
        `SELECT f.statut, f.ordre, r.utilisateur_id
        FROM flux f
        JOIN billets b ON b.id = f.billet_id
        LEFT JOIN ressources r ON r.id = f.ressource_id
        WHERE f.billet_id = ? AND b.statut = 'ouvert'
        ORDER BY f.ordre DESC
        LIMIT 1`, [req.params.id]);

    if (!actuel) {
        return res.status(404).json({ erreur: 'Billet introuvable.' });
    }

    if (req.utilisateur.role !== 'secretaire' && actuel.utilisateur_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Vous n'êtes pas la ressource assignée à ce passage.` });
    }

    const { serviceId } = req.body ?? {};
    const erreurs = {};
    const [[service]] = await pool.query(
        'SELECT id, code FROM services WHERE id = ?',
        [serviceId]
    );

    if (!service) {
        erreurs.serviceId = 'Service inconnu.';
    }

    if (actuel.statut !== 'termine') {
        erreurs.statut = 'Le passage en cours doit être terminé.';
    }

    if (Object.keys(erreurs).length > 0) {
        return res.status(422).json({ erreurs });
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        const numero = await genererNumero(conn, service);

        const [passage] = await conn.query(
            'INSERT INTO flux (billet_id, ordre, service_id, numero) VALUES (?, ?, ?, ?)',
            [req.params.id, actuel.ordre + 1, service.id, numero]);

        await conn.commit();

        res.status(201).json({ id: passage.insertId, numero });

    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
});

router.patch('/:id/fin', authentifier, exigerRole('docteur'), async (req, res) => {
    const [[billet]] = await pool.query(
        `SELECT b.id, b.statut, d.id AS dossier_id, d.consentement
        FROM billets b
        LEFT JOIN dossiers d ON d.patient_id = b.patient_id
        WHERE b.id = ?`, [req.params.id]);

    if (!billet) {
        return res.status(404).json({ erreur: 'Billet introuvable.' });
    }
    if (billet.statut !== 'ouvert') {
        return res.status(422).json({ erreurs: { statut: `Le billet n'est pas ouvert.` } });
    }

    await pool.query(
        `UPDATE flux
        SET statut = 'termine', fin = NOW()
        WHERE billet_id = ? AND fin IS NULL`,
        [billet.id]);

    if (billet.consentement === 1) {
        await pool.query(
            `UPDATE billets SET statut = 'termine', dossier_id = ? WHERE id = ?`,
            [billet.dossier_id, billet.id]);
        return res.json({ id: billet.id, resultat: 'archive' });
    }
    if (billet.consentement === 0) {
        await pool.query(`UPDATE billets SET statut = 'termine' WHERE id = ?`, [billet.id]);
        return res.json({ id: billet.id, resultat: 'refuse' });
    }

    await pool.query(`UPDATE billets SET statut = 'termine' WHERE id = ?`, [billet.id]);
    res.json({ id: billet.id, resultat: 'en_attente' });
});

router.delete('/:id', authentifier, exigerRole('patient'), async (req, res) => {
    const [[billet]] = await pool.query(
        `SELECT id, patient_id, statut FROM billets WHERE id = ?`,
        [req.params.id]);

    if (!billet) {
        return res.status(404).json({ erreur: 'Billet introuvable.' });
    }
    if (billet.patient_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Ce billet n'est pas le vôtre.` });
    }
    if (billet.statut !== 'ouvert') {
        return res.status(422).json({ erreurs: { statut: `Ce billet est déjà terminé ou annulé.` } });
    }

    const [[commence]] = await pool.query(
        `SELECT id FROM flux WHERE billet_id = ? AND statut <> 'en_attente' LIMIT 1`,
        [billet.id]);

    if (commence) {
        return res.status(422).json({ erreurs: { statut: `Vos soins ont commencé : ce billet ne peut plus être annulé.` } });
    }

    await pool.query(
        `UPDATE billets SET statut = 'annule', annule_le = NOW() WHERE id = ?`,
        [billet.id]);

    res.status(204).end();
});

router.patch('/:id/recuperer', authentifier, exigerRole('patient'), async (req, res) => {
    await viderCorbeille();

    const [[billet]] = await pool.query(
        `SELECT id, patient_id, statut FROM billets WHERE id = ?`,
        [req.params.id]);

    if (!billet) {
        return res.status(404).json({ erreur: 'Billet introuvable.' });
    }
    if (billet.patient_id !== req.utilisateur.id) {
        return res.status(403).json({ erreur: `Ce billet n'est pas le vôtre.` });
    }
    if (billet.statut !== 'annule') {
        return res.status(422).json({ erreurs: { statut: `Ce billet est encore disponible.` } });
    }

    const [[dejaOuvert]] = await pool.query(
        `SELECT id FROM billets WHERE patient_id = ? AND statut = 'ouvert'`,
        [req.utilisateur.id]);
    if (dejaOuvert) {
        return res.status(422).json({ erreurs: { billet: 'Vous avez déjà un billet en cours.' } });
    }

    await pool.query(
        `UPDATE billets SET statut = 'ouvert', annule_le = NULL WHERE id = ?`,
        [billet.id]);

    res.json({ id: billet.id, statut: 'ouvert' });
});

router.get('/mien', authentifier, exigerRole('patient'), async (req, res) => {
    await viderCorbeille();

    const [[billet]] = await pool.query(
        `SELECT b.id, b.statut, f.numero, f.statut AS etape,
        CONCAT('Pavillon ', s.pavillon, ', salle ', s.numero, ', étage ', s.etage) AS salle,
        ur.nom AS ressource
        FROM billets b
        JOIN flux f ON f.billet_id = b.id
        LEFT JOIN salles s ON s.id = f.salle_id
        LEFT JOIN ressources r ON r.id = f.ressource_id
        LEFT JOIN utilisateurs ur ON ur.id = r.utilisateur_id
        WHERE b.patient_id = ? AND b.statut IN ('ouvert', 'annule')
        ORDER BY b.cree_le DESC, f.ordre DESC
        LIMIT 1`,
        [req.utilisateur.id]);

    if (!billet) {
        return res.status(404).json({ erreur: 'Aucun billet en cours.' });
    }

    res.json(billet);
});

export default router;