const { SQSClient, ReceiveMessageCommand, DeleteMessageCommand } = require('@aws-sdk/client-sqs');
const { logger }      = require('./logger');
const { transaction } = require('./db');
const { publishAlert } = require('./sns');

const sqs = new SQSClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.AWS_ENDPOINT && { endpoint: process.env.AWS_ENDPOINT }),
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID     || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

const QUEUE_URL = process.env.SQS_INVENTORY_QUEUE;

async function processMessage(body) {
  const { eventType, skuCode, warehouseCode, quantity, referenceId, referenceType } = body;

  if (eventType === 'STOCK_INBOUND') {
    await transaction(async (client) => {
      // Resolve IDs
      const skuRes = await client.query('SELECT id, min_stock FROM skus WHERE sku_code = $1', [skuCode]);
      const whRes  = await client.query('SELECT id FROM warehouses WHERE code = $1', [warehouseCode]);
      if (!skuRes.rows[0] || !whRes.rows[0]) throw new Error(`Unknown SKU or warehouse: ${skuCode}/${warehouseCode}`);

      const skuId = skuRes.rows[0].id;
      const whId  = whRes.rows[0].id;
      const minStock = skuRes.rows[0].min_stock;

      // Upsert inventory
      const result = await client.query(`
        INSERT INTO inventory (sku_id, warehouse_id, quantity, reserved)
        VALUES ($1, $2, $3, 0)
        ON CONFLICT (sku_id, warehouse_id)
        DO UPDATE SET quantity = inventory.quantity + $3, updated_at = NOW()
        RETURNING quantity
      `, [skuId, whId, quantity]);

      // Record transaction
      await client.query(`
        INSERT INTO inventory_transactions (sku_id, warehouse_id, transaction_type, quantity, reference_id, reference_type)
        VALUES ($1, $2, 'INBOUND', $3, $4, $5)
      `, [skuId, whId, quantity, referenceId, referenceType]);

      const newQty = result.rows[0].quantity;
      logger.info(`STOCK_INBOUND processed: ${skuCode} +${quantity} → ${newQty}`);

      // Check if still below min after inbound (shouldn't happen but alert if so)
      if (newQty < minStock) {
        await publishAlert('LOW_STOCK_ALERT', {
          eventType: 'LOW_STOCK',
          skuCode, warehouseCode,
          currentStock: newQty,
          minStock,
          severity: 'CRITICAL',
        });
      }
    });
  }

  if (eventType === 'RESERVE_STOCK') {
    await transaction(async (client) => {
      const skuRes = await client.query('SELECT id FROM skus WHERE sku_code = $1', [skuCode]);
      const whRes  = await client.query('SELECT id FROM warehouses WHERE code = $1', [warehouseCode]);
      if (!skuRes.rows[0] || !whRes.rows[0]) throw new Error(`Unknown SKU/warehouse`);

      await client.query(`
        UPDATE inventory SET reserved = reserved + $1, updated_at = NOW()
        WHERE sku_id = $2 AND warehouse_id = $3 AND (quantity - reserved) >= $1
      `, [quantity, skuRes.rows[0].id, whRes.rows[0].id]);

      await client.query(`
        INSERT INTO inventory_transactions (sku_id, warehouse_id, transaction_type, quantity, reference_id, reference_type)
        VALUES ($1, $2, 'RESERVE', $3, $4, 'ORDER')
      `, [skuRes.rows[0].id, whRes.rows[0].id, quantity, referenceId]);
    });
  }
}

async function poll() {
  if (!QUEUE_URL) {
    logger.warn('SQS_INVENTORY_QUEUE not set — consumer not started');
    return;
  }

  logger.info('SQS consumer started', { queue: QUEUE_URL });

  while (true) {
    try {
      const res = await sqs.send(new ReceiveMessageCommand({
        QueueUrl:            QUEUE_URL,
        MaxNumberOfMessages: 10,
        WaitTimeSeconds:     20,  // long polling
        VisibilityTimeout:   30,
      }));

      for (const msg of res.Messages || []) {
        try {
          const body = JSON.parse(msg.Body);
          await processMessage(body);
          await sqs.send(new DeleteMessageCommand({ QueueUrl: QUEUE_URL, ReceiptHandle: msg.ReceiptHandle }));
        } catch (err) {
          logger.error('Failed to process SQS message', { err: err.message, msgId: msg.MessageId });
          // Leave in queue — will become visible again after VisibilityTimeout
        }
      }
    } catch (err) {
      logger.error('SQS poll error', { err: err.message });
      await new Promise(r => setTimeout(r, 5000)); // back off
    }
  }
}

function startConsumer() {
  poll(); // run in background — don't await
  return Promise.resolve();
}

module.exports = { startConsumer };
