const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { query, transaction } = require('../utils/db');
const { publishToQueue }     = require('../utils/sqsConsumer');
const { logger }             = require('../utils/logger');

const router   = express.Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

const VALID_STATUSES = ['DRAFT','PENDING','APPROVED','SENT','CONFIRMED','SHIPPED','DELIVERED','CANCELLED'];

// GET /api/v1/purchase-orders
router.get('/', async (req, res, next) => {
  try {
    const { status, supplierId } = req.query;
    let sql = `
      SELECT po.*, s.name AS supplier_name, s.country, s.lead_time_days,
             COUNT(pol.id) AS line_count
      FROM purchase_orders po
      JOIN suppliers s ON s.id = po.supplier_id
      LEFT JOIN purchase_order_lines pol ON pol.po_id = po.id
      WHERE 1=1
    `;
    const params = [];
    if (status)     { params.push(status.toUpperCase()); sql += ` AND po.status = $${params.length}`; }
    if (supplierId) { params.push(supplierId); sql += ` AND po.supplier_id = $${params.length}`; }
    sql += ' GROUP BY po.id, s.name, s.country, s.lead_time_days ORDER BY po.created_at DESC LIMIT 100';
    const result = await query(sql, params);
    res.json({ data: result.rows, total: result.rowCount });
  } catch (err) { next(err); }
});

// GET /api/v1/purchase-orders/:id
router.get('/:id', async (req, res, next) => {
  try {
    const po = await query(
      `SELECT po.*, s.name AS supplier_name, s.code AS supplier_code, s.contact_email
       FROM purchase_orders po JOIN suppliers s ON s.id = po.supplier_id WHERE po.id = $1`,
      [req.params.id]
    );
    if (!po.rows[0]) return res.status(404).json({ error: 'Purchase order not found' });
    const lines = await query(
      `SELECT pol.*, sk.sku_code, sk.name AS sku_name, sk.category
       FROM purchase_order_lines pol JOIN skus sk ON sk.id = pol.sku_id WHERE pol.po_id = $1`,
      [req.params.id]
    );
    res.json({ data: { ...po.rows[0], lines: lines.rows } });
  } catch (err) { next(err); }
});

// POST /api/v1/purchase-orders
router.post('/',
  [
    body('supplierId').isUUID(),
    body('lines').isArray({ min: 1 }),
    body('lines.*.skuCode').notEmpty(),
    body('lines.*.quantity').isInt({ min: 1 }),
    body('lines.*.unitPrice').isFloat({ min: 0 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { supplierId, lines, notes, expectedDate, createdBy } = req.body;
      const poNumber = `PO-${Date.now().toString().slice(-6)}`;

      const result = await transaction(async (client) => {
        const totalAmount = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
        const po = await client.query(
          `INSERT INTO purchase_orders (po_number, supplier_id, status, total_amount, expected_date, notes, created_by)
           VALUES ($1,$2,'PENDING',$3,$4,$5,$6) RETURNING *`,
          [poNumber, supplierId, totalAmount.toFixed(2), expectedDate || null, notes || null, createdBy || 'system']
        );
        for (const line of lines) {
          const sku = await client.query(`SELECT id FROM skus WHERE sku_code = $1`, [line.skuCode]);
          if (!sku.rows[0]) throw Object.assign(new Error(`SKU not found: ${line.skuCode}`), { status: 404 });
          await client.query(
            `INSERT INTO purchase_order_lines (po_id, sku_id, quantity, unit_price) VALUES ($1,$2,$3,$4)`,
            [po.rows[0].id, sku.rows[0].id, line.quantity, line.unitPrice]
          );
        }
        return po.rows[0];
      });

      // Notify orders service via SQS
      await publishToQueue(process.env.SQS_ORDERS_QUEUE, {
        eventType: 'PO_CREATED', poId: result.id, poNumber, supplierId,
        lines, timestamp: new Date().toISOString(),
      });

      logger.info(`PO created: ${poNumber}`);
      res.status(201).json({ data: result });
    } catch (err) { next(err); }
  }
);

// PATCH /api/v1/purchase-orders/:id/status
router.patch('/:id/status',
  [param('id').isUUID(), body('status').isIn(VALID_STATUSES)],
  validate,
  async (req, res, next) => {
    try {
      const { status, approvedBy } = req.body;
      const updates = ['status = $1', 'updated_at = NOW()'];
      const params  = [status];
      if (approvedBy && status === 'APPROVED') { params.push(approvedBy); updates.push(`approved_by = $${params.length}`); }
      params.push(req.params.id);
      const result = await query(
        `UPDATE purchase_orders SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
        params
      );
      if (!result.rows[0]) return res.status(404).json({ error: 'PO not found' });

      // If approved → tell orders service
      if (status === 'APPROVED') {
        await publishToQueue(process.env.SQS_ORDERS_QUEUE, {
          eventType: 'PO_APPROVED', poId: req.params.id, approvedBy,
          timestamp: new Date().toISOString(),
        });
      }

      logger.info(`PO ${req.params.id} → ${status}`);
      res.json({ data: result.rows[0] });
    } catch (err) { next(err); }
  }
);

// GET /api/v1/purchase-orders/stats/summary
router.get('/stats/summary', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT
        status,
        COUNT(*) AS count,
        SUM(total_amount) AS total_value
      FROM purchase_orders
      GROUP BY status
      ORDER BY status
    `);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
