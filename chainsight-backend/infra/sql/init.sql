-- ═══════════════════════════════════════════════════════════
-- ChainSight Database Schema
-- Covers: Inventory Service + Procurement Service
-- ═══════════════════════════════════════════════════════════

-- ── Inventory ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS warehouses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        VARCHAR(20) UNIQUE NOT NULL,
  name        VARCHAR(100) NOT NULL,
  location    VARCHAR(100),
  region      VARCHAR(50),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skus (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_code         VARCHAR(50) UNIQUE NOT NULL,
  name             VARCHAR(200) NOT NULL,
  category         VARCHAR(100),
  unit_of_measure  VARCHAR(20) DEFAULT 'unit',
  min_stock        INTEGER NOT NULL DEFAULT 0,
  reorder_point    INTEGER NOT NULL DEFAULT 0,
  is_cold_chain    BOOLEAN DEFAULT FALSE,
  target_temp_c    NUMERIC(5,2),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_id        UUID NOT NULL REFERENCES skus(id),
  warehouse_id  UUID NOT NULL REFERENCES warehouses(id),
  quantity      INTEGER NOT NULL DEFAULT 0,
  reserved      INTEGER NOT NULL DEFAULT 0,
  available     INTEGER GENERATED ALWAYS AS (quantity - reserved) STORED,
  last_counted  TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(sku_id, warehouse_id)
);

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_id          UUID NOT NULL REFERENCES skus(id),
  warehouse_id    UUID NOT NULL REFERENCES warehouses(id),
  transaction_type VARCHAR(50) NOT NULL,  -- INBOUND, OUTBOUND, ADJUSTMENT, RESERVE, RELEASE
  quantity        INTEGER NOT NULL,
  reference_id    VARCHAR(100),           -- PO ID, Order ID, etc.
  reference_type  VARCHAR(50),
  notes           TEXT,
  created_by      VARCHAR(100),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inventory_sku       ON inventory(sku_id);
CREATE INDEX idx_inventory_warehouse ON inventory(warehouse_id);
CREATE INDEX idx_inv_tx_sku          ON inventory_transactions(sku_id);
CREATE INDEX idx_inv_tx_created      ON inventory_transactions(created_at DESC);

-- ── Procurement ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS suppliers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            VARCHAR(50) UNIQUE NOT NULL,
  name            VARCHAR(200) NOT NULL,
  contact_email   VARCHAR(200),
  contact_phone   VARCHAR(50),
  country         VARCHAR(100),
  lead_time_days  INTEGER DEFAULT 7,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number       VARCHAR(50) UNIQUE NOT NULL,
  supplier_id     UUID NOT NULL REFERENCES suppliers(id),
  status          VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
                  -- DRAFT, PENDING, APPROVED, SENT, CONFIRMED, SHIPPED, DELIVERED, CANCELLED
  total_amount    NUMERIC(12,2) DEFAULT 0,
  currency        VARCHAR(10) DEFAULT 'USD',
  expected_date   DATE,
  notes           TEXT,
  created_by      VARCHAR(100),
  approved_by     VARCHAR(100),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_order_lines (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id           UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  sku_id          UUID NOT NULL REFERENCES skus(id),
  quantity        INTEGER NOT NULL,
  unit_price      NUMERIC(10,2) NOT NULL,
  line_total      NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_po_status   ON purchase_orders(status);
CREATE INDEX idx_po_created  ON purchase_orders(created_at DESC);

-- ── Seed Data ───────────────────────────────────────────────

INSERT INTO warehouses (code, name, location, region) VALUES
  ('WH-SIN-01', 'Singapore Central',   'Singapore',  'APAC'),
  ('WH-JKT-02', 'Jakarta Distribution','Indonesia',  'APAC'),
  ('WH-KUL-01', 'Kuala Lumpur Hub',    'Malaysia',   'APAC'),
  ('WH-BKK-03', 'Bangkok Logistics',   'Thailand',   'APAC')
ON CONFLICT DO NOTHING;

INSERT INTO skus (sku_code, name, category, min_stock, reorder_point, is_cold_chain, target_temp_c) VALUES
  ('SKU-ICE-003', 'Ice Cream 500ml',  'Frozen Foods',     200,  300, TRUE,  -20.0),
  ('SKU-SPF-012', 'Sunscreen SPF50',  'Personal Care',    500,  750, FALSE, NULL),
  ('SKU-DET-008', 'Detergent 2kg',    'Home Care',        400,  600, FALSE, NULL),
  ('SKU-SMP-021', 'Shampoo 300ml',    'Personal Care',    600,  900, FALSE, NULL),
  ('SKU-TEA-005', 'Black Tea 100g',   'Beverages',        250,  400, FALSE, NULL),
  ('SKU-MRG-014', 'Margarine 500g',   'Dairy & Spreads',  300,  450, TRUE,   4.0)
ON CONFLICT DO NOTHING;

-- Inventory levels (using subqueries to get IDs)
INSERT INTO inventory (sku_id, warehouse_id, quantity, reserved)
SELECT s.id, w.id,
  CASE s.sku_code
    WHEN 'SKU-ICE-003' THEN 42
    WHEN 'SKU-SPF-012' THEN 1840
    WHEN 'SKU-DET-008' THEN 380
    WHEN 'SKU-SMP-021' THEN 2310
    WHEN 'SKU-TEA-005' THEN 95
    WHEN 'SKU-MRG-014' THEN 720
  END,
  0
FROM skus s
CROSS JOIN warehouses w
WHERE (s.sku_code = 'SKU-ICE-003' AND w.code = 'WH-SIN-01')
   OR (s.sku_code = 'SKU-SPF-012' AND w.code = 'WH-JKT-02')
   OR (s.sku_code = 'SKU-DET-008' AND w.code = 'WH-KUL-01')
   OR (s.sku_code = 'SKU-SMP-021' AND w.code = 'WH-BKK-03')
   OR (s.sku_code = 'SKU-TEA-005' AND w.code = 'WH-SIN-01')
   OR (s.sku_code = 'SKU-MRG-014' AND w.code = 'WH-JKT-02')
ON CONFLICT DO NOTHING;

INSERT INTO suppliers (code, name, contact_email, country, lead_time_days) VALUES
  ('SUP-001', 'Walls SG',     'orders@walls.sg',       'Singapore',  3),
  ('SUP-002', 'Unilever MY',  'procurement@unilever.my','Malaysia',   5),
  ('SUP-003', 'Unilever ID',  'orders@unilever.id',    'Indonesia',  4),
  ('SUP-004', 'Pond''s TH',   'supply@ponds.th',       'Thailand',   6)
ON CONFLICT DO NOTHING;
