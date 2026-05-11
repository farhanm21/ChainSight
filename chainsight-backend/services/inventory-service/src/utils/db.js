const { Pool } = require('pg');
const { logger } = require('./logger');

let pool;

function getPool() {
  if (!pool) {
    console.log('DB CONFIG:', process.env.DB_HOST, process.env.DB_USER, process.env.DB_SSL);
    pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER || 'chainsight',
      password: process.env.DB_PASSWORD || 'chainsight_dev',
      database: process.env.DB_NAME || 'chainsight',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    });

    pool.on('error', err => logger.error('Unexpected DB pool error', err));
  }
  return pool;
}

async function connectDB() {
  const p = getPool();
  const client = await p.connect();
  logger.info('PostgreSQL connected');
  client.release();
}

async function query(text, params) {
  const start = Date.now();
  const res = await getPool().query(text, params);
  logger.debug(`DB query [${Date.now() - start}ms]: ${text.slice(0, 80)}`);
  return res;
}

async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { connectDB, query, transaction };