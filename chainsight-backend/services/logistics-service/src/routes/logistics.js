const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { PutCommand, GetCommand, QueryCommand, UpdateCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');
const { docClient, TABLES }          = require('../utils/dynamo');
const { publishColdChainAlert, publishShipmentEvent } = require('../utils/sns');
const { logger }                     = require('../utils/logger');

const router   = express.Router();
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

const COLD_THRESHOLD = parseFloat(process.env.COLD_CHAIN_THRESHOLD_C ?? '-18');
const TABLE_S = TABLES.SHIPMENTS;
const TABLE_T = TABLES.TELEMETRY;

// ── GET /api/v1/logistics/trucks — all active trucks ─────────
router.get('/trucks', async (req, res, next) => {
  try {
    const result = await docClient.send(new ScanCommand({
      TableName: TABLE_S,
      FilterExpression: 'entityType = :t',
      ExpressionAttributeValues: { ':t': 'TRUCK' },
    }));
    res.json({ data: result.Items || [], total: (result.Items || []).length });
  } catch (err) { next(err); }
});

// ── POST /api/v1/logistics/trucks — register a truck ─────────
router.post('/trucks',
  [body('truckId').notEmpty(), body('route').notEmpty(), body('driver').notEmpty(), body('targetTempC').isFloat()],
  validate,
  async (req, res, next) => {
    try {
      const { truckId, route, driver, targetTempC, cargo } = req.body;
      const now = new Date().toISOString();
      await docClient.send(new PutCommand({
        TableName: TABLE_S,
        Item: {
          pk: `TRUCK#${truckId}`, sk: 'METADATA',
          truckId, route, driver, targetTempC,
          cargo: cargo || [],
          status: 'IN_TRANSIT', progress: 0,
          currentTempC: targetTempC,
          entityType: 'TRUCK',
          createdAt: now, updatedAt: now,
        },
      }));
      logger.info(`Truck registered: ${truckId} on ${route}`);
      res.status(201).json({ data: { truckId, route, driver, status: 'IN_TRANSIT' } });
    } catch (err) { next(err); }
  }
);

// ── POST /api/v1/logistics/telemetry — ingest IoT temperature reading ──
router.post('/telemetry',
  [
    body('truckId').notEmpty(),
    body('temperatureC').isFloat(),
    body('latitude').optional().isFloat(),
    body('longitude').optional().isFloat(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { truckId, temperatureC, latitude, longitude, humidity, batteryLevel } = req.body;
      const timestamp = new Date().toISOString();

      // Write telemetry record
      await docClient.send(new PutCommand({
        TableName: TABLE_T,
        Item: {
          truckId, timestamp,
          temperatureC: parseFloat(temperatureC.toFixed(2)),
          latitude:  latitude  || null,
          longitude: longitude || null,
          humidity:  humidity  || null,
          batteryLevel: batteryLevel || null,
        },
      }));

      // Fetch truck metadata to get targetTempC
      const truckRes = await docClient.send(new GetCommand({
        TableName: TABLE_S,
        Key: { pk: `TRUCK#${truckId}`, sk: 'METADATA' },
      }));
      const truck = truckRes.Item;

      if (!truck) {
        logger.warn(`Telemetry received for unknown truck: ${truckId}`);
        return res.status(404).json({ error: 'Truck not found' });
      }

      const targetTemp = truck.targetTempC ?? COLD_THRESHOLD;
      const delta      = temperatureC - targetTemp;
      const isAlert    = truck.cargo?.some(c => c.coldChain) && delta > 2;

      // Update truck's current temp + status
      await docClient.send(new UpdateCommand({
        TableName: TABLE_S,
        Key: { pk: `TRUCK#${truckId}`, sk: 'METADATA' },
        UpdateExpression: 'SET currentTempC = :t, #st = :s, updatedAt = :ts',
        ExpressionAttributeNames: { '#st': 'status' },
        ExpressionAttributeValues: {
          ':t': parseFloat(temperatureC.toFixed(2)),
          ':s': isAlert ? 'ALERT' : 'IN_TRANSIT',
          ':ts': timestamp,
        },
      }));

      // Fire cold chain breach SNS if threshold exceeded
      if (isAlert) {
        await publishColdChainAlert({
          eventType:    'COLD_CHAIN_BREACH',
          truckId,
          route:        truck.route,
          driver:       truck.driver,
          temperatureC: parseFloat(temperatureC.toFixed(2)),
          targetTempC:  targetTemp,
          deltaC:       parseFloat(delta.toFixed(2)),
          severity:     delta > 5 ? 'CRITICAL' : 'WARNING',
          latitude,
          longitude,
          timestamp,
        });
      }

      res.json({ success: true, data: { truckId, temperatureC, isAlert, delta: parseFloat(delta.toFixed(2)) } });
    } catch (err) { next(err); }
  }
);

// ── GET /api/v1/logistics/trucks/:truckId/telemetry — temp history ──
router.get('/trucks/:truckId/telemetry', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const result = await docClient.send(new QueryCommand({
      TableName:              TABLE_T,
      KeyConditionExpression: 'truckId = :t',
      ExpressionAttributeValues: { ':t': req.params.truckId },
      ScanIndexForward: false,
      Limit: limit,
    }));
    res.json({ data: result.Items || [] });
  } catch (err) { next(err); }
});

// ── PATCH /api/v1/logistics/trucks/:truckId/progress ─────────
router.patch('/trucks/:truckId/progress',
  [param('truckId').notEmpty(), body('progress').isInt({ min: 0, max: 100 })],
  validate,
  async (req, res, next) => {
    try {
      const { progress } = req.body;
      const now = new Date().toISOString();
      await docClient.send(new UpdateCommand({
        TableName: TABLE_S,
        Key: { pk: `TRUCK#${req.params.truckId}`, sk: 'METADATA' },
        UpdateExpression: 'SET progress = :p, updatedAt = :ts #STATUS_UPDATE',
        ExpressionAttributeValues: { ':p': progress, ':ts': now, ':ds': 'DELIVERED' },
        // Mark delivered if progress = 100
        ...(progress === 100 && {
          UpdateExpression: 'SET progress = :p, #st = :ds, updatedAt = :ts',
          ExpressionAttributeNames: { '#st': 'status' },
        }),
      }));

      if (progress === 100) {
        await publishShipmentEvent('SHIPMENT_DELIVERED', {
          truckId: req.params.truckId, timestamp: now,
        });
      }

      res.json({ success: true, data: { truckId: req.params.truckId, progress } });
    } catch (err) { next(err); }
  }
);

// ── GET /api/v1/logistics/alerts — current cold chain breaches ─
router.get('/alerts', async (req, res, next) => {
  try {
    const result = await docClient.send(new ScanCommand({
      TableName: TABLE_S,
      FilterExpression: '#st = :a AND entityType = :t',
      ExpressionAttributeNames:  { '#st': 'status' },
      ExpressionAttributeValues: { ':a': 'ALERT', ':t': 'TRUCK' },
    }));
    res.json({ data: result.Items || [], total: (result.Items || []).length });
  } catch (err) { next(err); }
});

module.exports = router;
