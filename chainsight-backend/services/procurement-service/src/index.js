require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const morgan  = require('morgan');

const { logger }          = require('./utils/logger');
const { connectDB }       = require('./utils/db');
const { startConsumer }   = require('./utils/sqsConsumer');
const suppliersRoutes     = require('./routes/suppliers');
const purchaseOrderRoutes = require('./routes/purchaseOrders');
const { errorHandler }    = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3003;

app.use(helmet()); app.use(cors()); app.use(express.json());
app.use(morgan('combined', { stream: { write: m => logger.info(m.trim()) } }));

app.get('/health', (req, res) => res.json({
  status: 'healthy', service: 'procurement-service', version: '1.0.0', timestamp: new Date().toISOString(),
}));

app.use('/api/v1/suppliers',       suppliersRoutes);
app.use('/api/v1/purchase-orders', purchaseOrderRoutes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

async function start() {
  await connectDB();
  await startConsumer();   // listen for demand-signal events from forecast service
  app.listen(PORT, () => logger.info(`procurement-service running on :${PORT}`));
}
start().catch(err => { logger.error('Failed to start', err); process.exit(1); });
