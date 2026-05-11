require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });const express  = require('express');
const helmet   = require('helmet');
const cors     = require('cors');
const morgan   = require('morgan');

const { logger }         = require('./utils/logger');
const { connectDB }      = require('./utils/db');
const { startConsumer }  = require('./utils/sqsConsumer');
const inventoryRoutes    = require('./routes/inventory');
const skuRoutes          = require('./routes/skus');
const warehouseRoutes    = require('./routes/warehouses');
const { errorHandler }   = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined', { stream: { write: msg => logger.info(msg.trim()) } }));

// ── Routes ──────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({
  status: 'healthy',
  service: 'inventory-service',
  version: '1.0.0',
  timestamp: new Date().toISOString(),
}));

app.use('/api/v1/inventory',   inventoryRoutes);
app.use('/api/v1/skus',        skuRoutes);
app.use('/api/v1/warehouses',  warehouseRoutes);

// ── 404 ─────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// ── Error handler ────────────────────────────────────────────
app.use(errorHandler);

// ── Boot ─────────────────────────────────────────────────────
async function start() {
  await connectDB();
  await startConsumer();          // listen on SQS for inbound stock events
  app.listen(PORT, () => {
    logger.info(`inventory-service running on :${PORT}`);
  });
}

start().catch(err => {
  logger.error('Failed to start inventory-service', err);
  process.exit(1);
});
