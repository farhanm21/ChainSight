require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const morgan  = require('morgan');

const { logger }            = require('./utils/logger');
const { startConsumer }     = require('./utils/sqsConsumer');
const notificationsRoutes   = require('./routes/notifications');

const app  = express();
const PORT = process.env.PORT || 3005;

app.use(helmet()); app.use(cors()); app.use(express.json());
app.use(morgan('combined', { stream: { write: m => logger.info(m.trim()) } }));

app.get('/health', (req, res) => res.json({
  status: 'healthy', service: 'notifications-service', version: '1.0.0', timestamp: new Date().toISOString(),
}));

app.use('/api/v1/notifications', notificationsRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  logger.error(`${req.method} ${req.path} → ${err.message}`);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await startConsumer();
  app.listen(PORT, () => logger.info(`notifications-service running on :${PORT}`));
}
start().catch(err => { logger.error('Failed to start', err); process.exit(1); });
