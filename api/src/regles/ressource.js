import { pool } from '../db.js';

export async function estAssigne(id) {

    const [[flux]] = await pool.query(
        `SELECT f.id, f.statut, r.utilisateur_id
        FROM flux f
        LEFT JOIN ressources r ON r.id = f.ressource_id
        WHERE f.id = ?`, [id]);
    
    return flux;
}