require('dotenv').config();
const express   = require('express');
const helmet    = require('helmet');
const cors      = require('cors');
const morgan    = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');

const { verifyToken }  = require('./middleware/auth');
const { rateLimiter }  = require('./middleware/rateLimiter');
const { logger }       = require('./utils/logger');

const app  = express();
const PORT = process.env.PORT || 8080;

// ── Service registry ────────────────────────────────────────
const SERVICES = {
  inventory:     process.env.INVENTORY_SERVICE_URL     || 'http://inventory-service:3001',
  orders:        process.env.ORDERS_SERVICE_URL        || 'http://orders-service:3002',
  procurement:   process.env.PROCUREMENT_SERVICE_URL   || 'http://procurement-service:3003',
  logistics:     process.env.LOGISTICS_SERVICE_URL     || 'http://logistics-service:3004',
  notifications: process.env.NOTIFICATIONS_SERVICE_URL || 'http://notifications-service:3005',
};

// ── Middleware ──────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin:  process.env.ALLOWED_ORIGINS?.split(',') || '*',
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-Request-ID'],
}));
app.use(express.json());
app.use(morgan('combined', { stream: { write: m => logger.info(m.trim()) } }));
app.use(rateLimiter);

// ── Health check (no auth) ───────────────────────────────────
app.get('/health', (req, res) => res.json({
  status: 'healthy', service: 'api-gateway', version: '1.0.0',
  services: Object.keys(SERVICES), timestamp: new Date().toISOString(),
}));

app.get('/health/services', async (req, res) => {
  const results = {};
  await Promise.all(Object.entries(SERVICES).map(async ([name, url]) => {
    try {
      const r = await fetch(`${url}/health`, { signal: AbortSignal.timeout(3000) });
      results[name] = r.ok ? 'healthy' : 'degraded';
    } catch { results[name] = 'unreachable'; }
  }));
  res.json({ data: results });
});

// ── Proxy factory ────────────────────────────────────────────
function proxy(target, pathRewrite) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      error: (err, req, res) => {
        logger.error(`Proxy error → ${target}: ${err.message}`);
        res.status(502).json({ error: 'Service unavailable', service: target });
      },
      proxyReq: (proxyReq, req) => {
        // Forward authenticated user identity downstream
        if (req.user) {
          proxyReq.setHeader('X-User-ID',    req.user.sub || '');
          proxyReq.setHeader('X-User-Email', req.user.email || '');
          proxyReq.setHeader('X-User-Groups', (req.user['cognito:groups'] || []).join(','));
        }
        proxyReq.setHeader('X-Request-ID', req.headers['x-request-id'] || require('crypto').randomUUID());
      },
    },
  });
}

// ── Routes (protected by JWT) ────────────────────────────────
app.use('/api/v1/inventory',       proxy(SERVICES.inventory,     { '^/api/v1': '/api/v1' }));
app.use('/api/v1/skus',            proxy(SERVICES.inventory,     { '^/api/v1': '/api/v1' }));
app.use('/api/v1/warehouses',      proxy(SERVICES.inventory,     { '^/api/v1': '/api/v1' }));
app.use('/api/v1/orders',          proxy(SERVICES.orders,        { '^/api/v1': '/api/v1' }));
app.use('/api/v1/suppliers',       proxy(SERVICES.procurement,   { '^/api/v1': '/api/v1' }));
app.use('/api/v1/purchase-orders', proxy(SERVICES.procurement,   { '^/api/v1': '/api/v1' }));
app.use('/api/v1/logistics',       proxy(SERVICES.logistics,     { '^/api/v1': '/api/v1' }));
app.use('/api/v1/notifications',   proxy(SERVICES.notifications, { '^/api/v1': '/api/v1' }));

// ── 404 ──────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.listen(PORT, () => logger.info(`api-gateway running on :${PORT}`));
