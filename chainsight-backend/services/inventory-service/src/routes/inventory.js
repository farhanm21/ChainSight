const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { query: dbQuery, transaction } = require('../utils/db');
const { publishAlert } = require('../utils/sns');
const { logger } = require('../utils/logger');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

// GET /api/v1/inventory — list all stock levels
router.get('/', async (req, res, next) => {
  try {
    const { warehouse, status } = req.query;
    let sql = `
      SELECT
        s.sku_code, s.name, s.category, s.min_stock, s.reorder_point,
        s.is_cold_chain, s.target_temp_c,
        w.code AS warehouse_code, w.name AS warehouse_name, w.location,
        i.quantity, i.reserved, i.available, i.updated_at,
        CASE
          WHEN i.available <= 0          THEN 'out_of_stock'
          WHEN i.available < s.min_stock THEN 'critical'
          WHEN i.available < s.reorder_point THEN 'warn'
          ELSE 'ok'
        END AS status
      FROM inventory i
      JOIN skus       s ON s.id = i.sku_id
      JOIN warehouses w ON w.id = i.warehouse_id
      WHERE 1=1
    `;
    const params = [];
    if (warehouse) { params.push(warehouse); sql += ` AND w.code = $${params.length}`; }
    if (status === 'critical') sql += ` AND i.available < s.min_stock`;
    if (status === 'warn')     sql += ` AND i.available < s.reorder_point AND i.available >= s.min_stock`;
    sql += ' ORDER BY s.sku_code, w.code';

    const result = await dbQuery(sql, params);
    res.json({ data: result.rows, total: result.rowCount });
  } catch (err) { next(err); }
});

// GET /api/v1/inventory/:skuCode — stock for a specific SKU
router.get('/:skuCode', [param('skuCode').notEmpty()], validate, async (req, res, next) => {
  try {
    const result = await dbQuery(`
      SELECT
        s.sku_code, s.name, s.min_stock, s.reorder_point, s.is_cold_chain,
        w.code AS warehouse_code, w.location,
        i.quantity, i.reserved, i.available,
        CASE
          WHEN i.available < s.min_stock    THEN 'critical'
          WHEN i.available < s.reorder_point THEN 'warn'
          ELSE 'ok'
        END AS status
      FROM inventory i
      JOIN skus s       ON s.id = i.sku_id
      JOIN warehouses w ON w.id = i.warehouse_id
      WHERE s.sku_code = $1
    `, [req.params.skuCode]);

    if (!result.rows.length) return res.status(404).json({ error: 'SKU not found' });
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// POST /api/v1/inventory/adjust — manual stock adjustment (inbound/outbound/correction)
router.post('/adjust',
  [
    body('skuCode').notEmpty(),
    body('warehouseCode').notEmpty(),
    body('transactionType').isIn(['INBOUND', 'OUTBOUND', 'ADJUSTMENT']),
    body('quantity').isInt({ min: 1 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { skuCode, warehouseCode, transactionType, quantity, referenceId, notes } = req.body;

      const result = await transaction(async (client) => {
        const sku = await client.query('SELECT id, min_stock, name FROM skus WHERE sku_code = $1', [skuCode]);
        const wh  = await client.query('SELECT id FROM warehouses WHERE code = $1', [warehouseCode]);
        if (!sku.rows[0]) throw Object.assign(new Error('SKU not found'), { status: 404 });
        if (!wh.rows[0])  throw Object.assign(new Error('Warehouse not found'), { status: 404 });

        const delta = transactionType === 'OUTBOUND' ? -quantity : quantity;
        const inv = await client.query(`
          INSERT INTO inventory (sku_id, warehouse_id, quantity, reserved)
          VALUES ($1, $2, GREATEST(0, $3), 0)
          ON CONFLICT (sku_id, warehouse_id)
          DO UPDATE SET
            quantity   = GREATEST(0, inventory.quantity + $3),
            updated_at = NOW()
          RETURNING quantity, available
        `, [sku.rows[0].id, wh.rows[0].id, delta]);

        await client.query(`
          INSERT INTO inventory_transactions
            (sku_id, warehouse_id, transaction_type, quantity, reference_id, notes)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [sku.rows[0].id, wh.rows[0].id, transactionType, quantity, referenceId, notes]);

        return { newQuantity: inv.rows[0].quantity, minStock: sku.rows[0].min_stock, skuName: sku.rows[0].name };
      });

      // Publish low-stock SNS alert if needed
      if (result.newQuantity < result.minStock) {
        await publishAlert('LOW_STOCK_ALERT', {
          eventType:    'LOW_STOCK',
          skuCode, warehouseCode,
          skuName:      result.skuName,
          currentStock: result.newQuantity,
          minStock:     result.minStock,
          severity:     result.newQuantity === 0 ? 'CRITICAL' : 'WARNING',
          timestamp:    new Date().toISOString(),
        });
        logger.warn(`Low stock alert triggered: ${skuCode} → ${result.newQuantity}`);
      }

      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

// GET /api/v1/inventory/:skuCode/transactions — audit trail
router.get('/:skuCode/transactions', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const result = await dbQuery(`
      SELECT t.*, s.sku_code, w.code AS warehouse_code
      FROM inventory_transactions t
      JOIN skus s       ON s.id = t.sku_id
      JOIN warehouses w ON w.id = t.warehouse_id
      WHERE s.sku_code = $1
      ORDER BY t.created_at DESC
      LIMIT $2
    `, [req.params.skuCode, limit]);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// GET /api/v1/inventory/alerts/low-stock — all SKUs below min
router.get('/alerts/low-stock', async (req, res, next) => {
  try {
    const result = await dbQuery(`
      SELECT
        s.sku_code, s.name, s.min_stock, s.is_cold_chain,
        w.code AS warehouse_code, w.location,
        i.available, i.quantity,
        ROUND(((i.available::float / NULLIF(s.min_stock,0)) * 100)::numeric, 1) AS stock_pct
      FROM inventory i
      JOIN skus s       ON s.id = i.sku_id
      JOIN warehouses w ON w.id = i.warehouse_id
      WHERE i.available < s.min_stock
      ORDER BY stock_pct ASC
    `);
    res.json({ data: result.rows, total: result.rowCount });
  } catch (err) { next(err); }
});

module.exports = router;
