const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../utils/db');

const router   = express.Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

// GET /api/v1/suppliers
router.get('/', async (req, res, next) => {
  try {
    const result = await query(`SELECT * FROM suppliers WHERE is_active = TRUE ORDER BY name`);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// GET /api/v1/suppliers/:id
router.get('/:id', async (req, res, next) => {
  try {
    const result = await query(`SELECT * FROM suppliers WHERE id = $1`, [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Supplier not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// POST /api/v1/suppliers
router.post('/',
  [body('code').notEmpty(), body('name').notEmpty(), body('leadTimeDays').isInt({ min: 1 })],
  validate,
  async (req, res, next) => {
    try {
      const { code, name, contactEmail, contactPhone, country, leadTimeDays } = req.body;
      const result = await query(
        `INSERT INTO suppliers (code, name, contact_email, contact_phone, country, lead_time_days)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [code, name, contactEmail, contactPhone, country, leadTimeDays]
      );
      res.status(201).json({ data: result.rows[0] });
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'Supplier code already exists' });
      next(err);
    }
  }
);

// PATCH /api/v1/suppliers/:id/lead-time
router.patch('/:id/lead-time', [body('leadTimeDays').isInt({ min: 1 })], validate, async (req, res, next) => {
  try {
    const result = await query(
      `UPDATE suppliers SET lead_time_days = $1 WHERE id = $2 RETURNING *`,
      [req.body.leadTimeDays, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Supplier not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
