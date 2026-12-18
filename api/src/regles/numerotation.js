export async function genererNumero(conn, service) {
    const [numExistants] = await conn.query(
        `SELECT COUNT(*) AS total
        FROM flux f
        WHERE f.service_id = ?
        AND DATE(f.debut) = CURDATE()
        FOR UPDATE`, [service.id]);
    
    const nouveauNum = numExistants[0].total + 1;

    return `${service.code}${nouveauNum}`;
}