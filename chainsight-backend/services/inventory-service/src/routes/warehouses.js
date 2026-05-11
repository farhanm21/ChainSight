const express = require('express');
const { query } = require('../utils/db');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM warehouses ORDER BY code');
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.get('/:code', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM warehouses WHERE code = $1', [req.params.code]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Warehouse not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
