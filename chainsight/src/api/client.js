/**
 * ChainSight API Client
 * Connects the React dashboard to the backend microservices via API Gateway.
 *
 * Set VITE_API_BASE_URL in .env to point at your API Gateway:
 *   Development:  http://localhost:8080
 *   Production:   https://api.chainsight.yourdomain.com
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// ── Auth token storage ────────────────────────────────────────
let _token = null;

export function setAuthToken(token) { _token = token; }
export function clearAuthToken()    { _token = null; }

// ── Core fetch wrapper ────────────────────────────────────────
async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (_token) headers['Authorization'] = `Bearer ${_token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw Object.assign(new Error(err.error || 'API error'), { status: res.status, data: err });
  }

  return res.json();
}

const get    = (path)         => request(path);
const post   = (path, body)   => request(path, { method: 'POST',  body: JSON.stringify(body) });
const patch  = (path, body)   => request(path, { method: 'PATCH', body: JSON.stringify(body) });
const del    = (path)         => request(path, { method: 'DELETE' });

// ── Health ────────────────────────────────────────────────────
export const healthApi = {
  gateway:  () => get('/health'),
  services: () => get('/health/services'),
};

// ── Inventory ─────────────────────────────────────────────────
export const inventoryApi = {
  list:           (params = {}) => get(`/api/v1/inventory?${new URLSearchParams(params)}`),
  getBySku:       (skuCode)     => get(`/api/v1/inventory/${skuCode}`),
  adjust:         (body)        => post('/api/v1/inventory/adjust', body),
  lowStockAlerts: ()            => get('/api/v1/inventory/alerts/low-stock'),
  transactions:   (skuCode)     => get(`/api/v1/inventory/${skuCode}/transactions`),
};

// ── SKUs ──────────────────────────────────────────────────────
export const skusApi = {
  list:   (params = {}) => get(`/api/v1/skus?${new URLSearchParams(params)}`),
  get:    (skuCode)     => get(`/api/v1/skus/${skuCode}`),
  create: (body)        => post('/api/v1/skus', body),
  update: (skuCode, body) => patch(`/api/v1/skus/${skuCode}`, body),
};

// ── Warehouses ────────────────────────────────────────────────
export const warehousesApi = {
  list: () => get('/api/v1/warehouses'),
  get:  (code) => get(`/api/v1/warehouses/${code}`),
};

// ── Orders ────────────────────────────────────────────────────
export const ordersApi = {
  list:         (params = {}) => get(`/api/v1/orders?${new URLSearchParams(params)}`),
  get:          (orderId)     => get(`/api/v1/orders/${orderId}`),
  create:       (body)        => post('/api/v1/orders', body),
  updateStatus: (orderId, status, extra = {}) => patch(`/api/v1/orders/${orderId}/status`, { status, ...extra }),
};

// ── Purchase Orders ───────────────────────────────────────────
export const purchaseOrdersApi = {
  list:         (params = {}) => get(`/api/v1/purchase-orders?${new URLSearchParams(params)}`),
  get:          (id)          => get(`/api/v1/purchase-orders/${id}`),
  create:       (body)        => post('/api/v1/purchase-orders', body),
  updateStatus: (id, status, extra = {}) => patch(`/api/v1/purchase-orders/${id}/status`, { status, ...extra }),
  stats:        ()            => get('/api/v1/purchase-orders/stats/summary'),
};

// ── Suppliers ─────────────────────────────────────────────────
export const suppliersApi = {
  list:           ()          => get('/api/v1/suppliers'),
  get:            (id)        => get(`/api/v1/suppliers/${id}`),
  create:         (body)      => post('/api/v1/suppliers', body),
  updateLeadTime: (id, days)  => patch(`/api/v1/suppliers/${id}/lead-time`, { leadTimeDays: days }),
};

// ── Logistics ─────────────────────────────────────────────────
export const logisticsApi = {
  trucks:        ()           => get('/api/v1/logistics/trucks'),
  registerTruck: (body)       => post('/api/v1/logistics/trucks', body),
  telemetry:     (truckId)    => get(`/api/v1/logistics/trucks/${truckId}/telemetry`),
  postTelemetry: (body)       => post('/api/v1/logistics/telemetry', body),
  updateProgress:(truckId, progress) => patch(`/api/v1/logistics/trucks/${truckId}/progress`, { progress }),
  alerts:        ()           => get('/api/v1/logistics/alerts'),
};

// ── Notifications ─────────────────────────────────────────────
export const notificationsApi = {
  list:    (params = {}) => get(`/api/v1/notifications?${new URLSearchParams(params)}`),
  stats:   ()            => get('/api/v1/notifications/stats'),
  markRead:(id)          => patch(`/api/v1/notifications/${id}/read`, {}),
};
