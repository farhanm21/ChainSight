const { SQSClient, ReceiveMessageCommand, DeleteMessageCommand, SendMessageCommand } = require('@aws-sdk/client-sqs');
const { logger }      = require('./logger');
const { query }       = require('./db');

const sqs = new SQSClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.AWS_ENDPOINT && { endpoint: process.env.AWS_ENDPOINT }),
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test', secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test' },
});

const QUEUE_URL = process.env.SQS_PROCUREMENT_QUEUE;

// Auto-raise a PO when a demand signal says we need to reorder
async function handleDemandSignal({ skuCode, predictedDemand, currentStock, recommendedOrderQty }) {
  logger.info(`Demand signal received for ${skuCode}: predicted=${predictedDemand}, stock=${currentStock}`);

  // Find the preferred supplier for this SKU via procurement rules (simplified: first active supplier)
  const supplierRes = await query(`SELECT id, code, lead_time_days FROM suppliers WHERE is_active = TRUE LIMIT 1`);
  const skuRes      = await query(`SELECT id FROM skus WHERE sku_code = $1`, [skuCode]);
  if (!supplierRes.rows[0] || !skuRes.rows[0]) { logger.warn(`No supplier or SKU found for ${skuCode}`); return; }

  const poNumber = `PO-AUTO-${Date.now().toString().slice(-6)}`;
  const expected = new Date(Date.now() + supplierRes.rows[0].lead_time_days * 86400000).toISOString().split('T')[0];

  const poRes = await query(`
    INSERT INTO purchase_orders (po_number, supplier_id, status, expected_date, notes)
    VALUES ($1, $2, 'PENDING', $3, $4) RETURNING id, po_number
  `, [poNumber, supplierRes.rows[0].id, expected, `Auto-generated from demand signal — SKU ${skuCode}`]);

  await query(`
    INSERT INTO purchase_order_lines (po_id, sku_id, quantity, unit_price)
    VALUES ($1, $2, $3, 10.00)
  `, [poRes.rows[0].id, skuRes.rows[0].id, recommendedOrderQty || 500]);

  logger.info(`Auto-PO raised: ${poNumber} for ${skuCode} qty=${recommendedOrderQty}`);
}

async function poll() {
  if (!QUEUE_URL) { logger.warn('SQS_PROCUREMENT_QUEUE not set'); return; }
  logger.info('Procurement SQS consumer started');
  while (true) {
    try {
      const res = await sqs.send(new ReceiveMessageCommand({
        QueueUrl: QUEUE_URL, MaxNumberOfMessages: 10, WaitTimeSeconds: 20, VisibilityTimeout: 30,
      }));
      for (const msg of res.Messages || []) {
        try {
          const body = JSON.parse(msg.Body);
          if (body.eventType === 'DEMAND_SIGNAL') await handleDemandSignal(body);
          await sqs.send(new DeleteMessageCommand({ QueueUrl: QUEUE_URL, ReceiptHandle: msg.ReceiptHandle }));
        } catch (err) { logger.error('Failed to process procurement message', { err: err.message }); }
      }
    } catch (err) { logger.error('SQS poll error', { err: err.message }); await new Promise(r => setTimeout(r, 5000)); }
  }
}

async function publishToQueue(queueUrl, payload) {
  if (!queueUrl) return;
  await sqs.send(new SendMessageCommand({ QueueUrl: queueUrl, MessageBody: JSON.stringify(payload) }));
}

function startConsumer() { poll(); return Promise.resolve(); }
module.exports = { startConsumer, publishToQueue, sqs };
