const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { query } = require('../utils/db');

const router = express.Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

// GET /api/v1/skus
router.get('/', async (req, res, next) => {
  try {
    const { category, coldChain } = req.query;
    let sql = 'SELECT * FROM skus WHERE 1=1';
    const params = [];
    if (category)  { params.push(category); sql += ` AND category = $${params.length}`; }
    if (coldChain) { params.push(coldChain === 'true'); sql += ` AND is_cold_chain = $${params.length}`; }
    sql += ' ORDER BY sku_code';
    const result = await query(sql, params);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// GET /api/v1/skus/:skuCode
router.get('/:skuCode', [param('skuCode').notEmpty()], validate, async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM skus WHERE sku_code = $1', [req.params.skuCode]);
    if (!result.rows[0]) return res.status(404).json({ error: 'SKU not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// POST /api/v1/skus
router.post('/',
  [
    body('skuCode').notEmpty().trim(),
    body('name').notEmpty().trim(),
    body('minStock').isInt({ min: 0 }),
    body('reorderPoint').isInt({ min: 0 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { skuCode, name, category, unitOfMeasure, minStock, reorderPoint, isColdChain, targetTempC } = req.body;
      const result = await query(`
        INSERT INTO skus (sku_code, name, category, unit_of_measure, min_stock, reorder_point, is_cold_chain, target_temp_c)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING *
      `, [skuCode, name, category, unitOfMeasure || 'unit', minStock, reorderPoint, isColdChain || false, targetTempC || null]);
      res.status(201).json({ data: result.rows[0] });
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'SKU code already exists' });
      next(err);
    }
  }
);

// PATCH /api/v1/skus/:skuCode
router.patch('/:skuCode', async (req, res, next) => {
  try {
    const fields = ['name','category','min_stock','reorder_point','is_cold_chain','target_temp_c'];
    const updates = [];
    const params  = [];
    for (const [k, v] of Object.entries(req.body)) {
      const col = k.replace(/([A-Z])/g, '_$1').toLowerCase();
      if (fields.includes(col)) { params.push(v); updates.push(`${col} = $${params.length}`); }
    }
    if (!updates.length) return res.status(400).json({ error: 'No valid fields to update' });
    params.push(req.params.skuCode);
    const result = await query(
      `UPDATE skus SET ${updates.join(', ')}, updated_at = NOW() WHERE sku_code = $${params.length} RETURNING *`,
      params
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'SKU not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
