require('dotenv').config({ path: __dirname + '/../.env' });
const mysql = require('mysql2/promise');

(async () => {
  try {
    const dbName = (process.env.DB_NAME || 'lms').replace(/[^a-zA-Z0-9_]/g, '_');
    const cfg = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    };

    console.log('Using DB config:', { host: cfg.host, port: cfg.port, user: cfg.user });

    const pool = mysql.createPool({ ...cfg, connectionLimit: 1 });
    const sql = `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`;
    console.log('Running:', sql);
    await pool.execute(sql);
    console.log('Database created or already exists:', dbName);

    // Verify
    const [rows] = await pool.query('SHOW DATABASES LIKE ?', [dbName]);
    if (rows && rows.length) {
      console.log('Verified database present:', rows[0]['Database'] || JSON.stringify(rows[0]));
    } else {
      console.log('Database not found after creation attempt.');
    }

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err && err.message ? err.message : err);
    if (err && err.sqlMessage) console.error('SQL Message:', err.sqlMessage);
    if (err && err.code) console.error('Code:', err.code);
    process.exit(2);
  }
})();
