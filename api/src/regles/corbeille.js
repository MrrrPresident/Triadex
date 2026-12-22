import { pool } from '../db.js';

export async function viderCorbeille() {
    await pool.query(
        `DELETE FROM billets
        WHERE statut = 'annule'
        AND annule_le < NOW() - INTERVAL 24 HOUR`);

    await pool.query(
        `DELETE b FROM billets b
        LEFT JOIN dossiers d ON d.patient_id = b.patient_id
        WHERE b.statut = 'termine'
        AND b.dossier_id IS NULL
        AND d.consentement IS NOT TRUE 
        AND (SELECT MAX(f.fin) FROM flux f WHERE f.billet_id = b.id) < NOW() - INTERVAL 72 HOUR`);
}