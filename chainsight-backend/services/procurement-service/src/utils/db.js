const { Pool } = require('pg');
const { logger } = require('./logger');

let pool;
function getPool() {
  if (!pool) {
    pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'chainsight',
      password: process.env.DB_PASSWORD || 'chainsight_dev',
      database: process.env.DB_NAME || 'chainsight',
      max: 20,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000,
    });
    pool.on('error', err => logger.error('DB pool error', err));
  }
  return pool;
}
async function connectDB() {
  const client = await getPool().connect();
  logger.info('PostgreSQL connected (procurement-service)');
  client.release();
}
async function query(text, params) { return getPool().query(text, params); }
async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) { await client.query('ROLLBACK'); throw err; } finally { client.release(); }
}
module.exports = { connectDB, query, transaction };
