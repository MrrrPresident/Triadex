import mysql from 'mysql2/promise';

// Un bassin de connexions partagé par toutes les requêtes.
// Les informations de connexion viennent du fichier .env (absent du dépôt).
export const pool = mysql.createPool({
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? 'triadex',
  dateStrings: true,
});