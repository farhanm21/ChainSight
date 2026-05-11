const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { PutCommand, GetCommand, QueryCommand, UpdateCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');
const { docClient, TABLES } = require('../utils/dynamo');
const { publishToQueue }    = require('../utils/sqs');
const { logger }            = require('../utils/logger');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

const TABLE = TABLES.ORDERS;

// ── Helpers ─────────────────────────────────────────────────

function orderPK(orderId)   { return `ORDER#${orderId}`; }
function orderSK()          { return 'METADATA'; }
function linePK(orderId)    { return `ORDER#${orderId}`; }
function lineSK(lineId)     { return `LINE#${lineId}`; }

// ── POST /api/v1/orders — create a new purchase order ───────
router.post('/',
  [
    body('supplierId').notEmpty(),
    body('lines').isArray({ min: 1 }),
    body('lines.*.skuCode').notEmpty(),
    body('lines.*.quantity').isInt({ min: 1 }),
    body('lines.*.unitPrice').isFloat({ min: 0 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { supplierId, lines, notes, expectedDate, createdBy } = req.body;
      const orderId  = uuidv4();
      const poNumber = `PO-${Date.now().toString().slice(-6)}`;
      const now      = new Date().toISOString();

      const totalAmount = lines.reduce((sum, l) => sum + (l.quantity * l.unitPrice), 0);

      // Write order header
      await docClient.send(new PutCommand({
        TableName: TABLE,
        Item: {
          pk: orderPK(orderId), sk: orderSK(),
          orderId, poNumber, supplierId,
          status:       'PENDING',
          totalAmount:  Math.round(totalAmount * 100) / 100,
          currency:     'USD',
          notes:        notes || '',
          expectedDate: expectedDate || null,
          createdBy:    createdBy || 'system',
          createdAt:    now,
          updatedAt:    now,
          entityType:   'ORDER',
        },
      }));

      // Write line items
      for (const line of lines) {
        const lineId = uuidv4();
        await docClient.send(new PutCommand({
          TableName: TABLE,
          Item: {
            pk: linePK(orderId), sk: lineSK(lineId),
            lineId, orderId,
            skuCode:    line.skuCode,
            quantity:   line.quantity,
            unitPrice:  line.unitPrice,
            lineTotal:  Math.round(line.quantity * line.unitPrice * 100) / 100,
            entityType: 'ORDER_LINE',
          },
        }));
      }

      // Publish to orders SQS queue → inventory service picks this up
      await publishToQueue(process.env.SQS_ORDERS_QUEUE, {
        eventType: 'ORDER_CREATED',
        orderId, poNumber, supplierId,
        lines: lines.map(l => ({ skuCode: l.skuCode, quantity: l.quantity })),
        timestamp: now,
      });

      logger.info(`Order created: ${poNumber}`, { orderId, supplierId });
      res.status(201).json({ data: { orderId, poNumber, status: 'PENDING', totalAmount } });
    } catch (err) { next(err); }
  }
);

// ── GET /api/v1/orders — list all orders ────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { status, limit = 50 } = req.query;
    let result;

    if (status) {
      result = await docClient.send(new ScanCommand({
        TableName:        TABLE,
        FilterExpression: '#st = :s AND entityType = :t',
        ExpressionAttributeNames:  { '#st': 'status' },
        ExpressionAttributeValues: { ':s': status.toUpperCase(), ':t': 'ORDER' },
        Limit: parseInt(limit),
      }));
    } else {
      result = await docClient.send(new ScanCommand({
        TableName:        TABLE,
        FilterExpression: 'entityType = :t',
        ExpressionAttributeValues: { ':t': 'ORDER' },
        Limit: parseInt(limit),
      }));
    }

    const orders = (result.Items || []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ data: orders, total: orders.length });
  } catch (err) { next(err); }
});

// ── GET /api/v1/orders/:orderId — single order with lines ───
router.get('/:orderId', [param('orderId').isUUID()], validate, async (req, res, next) => {
  try {
    const result = await docClient.send(new QueryCommand({
      TableName:              TABLE,
      KeyConditionExpression: 'pk = :pk',
      ExpressionAttributeValues: { ':pk': orderPK(req.params.orderId) },
    }));

    if (!result.Items?.length) return res.status(404).json({ error: 'Order not found' });

    const header = result.Items.find(i => i.sk === 'METADATA');
    const lines  = result.Items.filter(i => i.sk.startsWith('LINE#'));
    res.json({ data: { ...header, lines } });
  } catch (err) { next(err); }
});

// ── PATCH /api/v1/orders/:orderId/status — update status ────
router.patch('/:orderId/status',
  [
    param('orderId').isUUID(),
    body('status').isIn(['PENDING','APPROVED','SENT','CONFIRMED','SHIPPED','DELIVERED','CANCELLED']),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { status, updatedBy } = req.body;
      const now = new Date().toISOString();

      await docClient.send(new UpdateCommand({
        TableName: TABLE,
        Key: { pk: orderPK(req.params.orderId), sk: orderSK() },
        UpdateExpression: 'SET #st = :s, updatedAt = :ts, updatedBy = :ub',
        ExpressionAttributeNames:  { '#st': 'status' },
        ExpressionAttributeValues: { ':s': status, ':ts': now, ':ub': updatedBy || 'system' },
        ConditionExpression: 'attribute_exists(pk)',
      }));

      // If approved → publish to inventory queue to reserve stock
      if (status === 'APPROVED') {
        const order = await docClient.send(new QueryCommand({
          TableName: TABLE,
          KeyConditionExpression: 'pk = :pk',
          ExpressionAttributeValues: { ':pk': orderPK(req.params.orderId) },
        }));
        const lines = (order.Items || []).filter(i => i.sk.startsWith('LINE#'));
        await publishToQueue(process.env.SQS_INVENTORY_QUEUE, {
          eventType: 'ORDER_APPROVED',
          orderId: req.params.orderId,
          lines: lines.map(l => ({ skuCode: l.skuCode, quantity: l.quantity })),
          timestamp: now,
        });
      }

      logger.info(`Order ${req.params.orderId} → ${status}`);
      res.json({ success: true, data: { orderId: req.params.orderId, status } });
    } catch (err) {
      if (err.name === 'ConditionalCheckFailedException') return res.status(404).json({ error: 'Order not found' });
      next(err);
    }
  }
);

module.exports = router;
