const { SQSClient, ReceiveMessageCommand, DeleteMessageCommand } = require('@aws-sdk/client-sqs');
const { logger }     = require('./logger');
const { dispatch }   = require('./dispatcher');

const sqs = new SQSClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.AWS_ENDPOINT && { endpoint: process.env.AWS_ENDPOINT }),
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID     || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

const QUEUE_URL = process.env.SQS_NOTIFICATIONS_QUEUE;

// In-memory store for the dashboard to poll
const notificationStore = [];
const MAX_STORE = 200;

function addNotification(n) {
  notificationStore.unshift(n);
  if (notificationStore.length > MAX_STORE) notificationStore.pop();
}

function getNotifications({ limit = 50, unreadOnly = false } = {}) {
  let items = notificationStore;
  if (unreadOnly) items = items.filter(n => !n.read);
  return items.slice(0, limit);
}

function markRead(id) {
  const n = notificationStore.find(n => n.id === id);
  if (n) n.read = true;
}

async function processMessage(rawBody) {
  let payload;

  // SNS wraps messages — unwrap if needed
  try {
    const outer = JSON.parse(rawBody);
    payload = outer.Message ? JSON.parse(outer.Message) : outer;
  } catch {
    logger.warn('Could not parse notification payload');
    return;
  }

  const { eventType, severity = 'INFO' } = payload;
  const { v4: uuidv4 } = require('uuid');

  const notification = {
    id:        uuidv4(),
    eventType,
    severity,
    payload,
    read:      false,
    createdAt: new Date().toISOString(),
    title:     buildTitle(payload),
    message:   buildMessage(payload),
  };

  addNotification(notification);
  logger.info(`Notification stored: [${severity}] ${eventType}`);

  // Dispatch to external channels
  await dispatch(notification);
}

function buildTitle(payload) {
  switch (payload.eventType) {
    case 'COLD_CHAIN_BREACH': return `🧊 Cold Chain Alert — ${payload.truckId}`;
    case 'LOW_STOCK':         return `📦 Low Stock — ${payload.skuCode}`;
    case 'ORDER_CREATED':     return `🛒 New Order — ${payload.poNumber}`;
    case 'PO_APPROVED':       return `✅ PO Approved — ${payload.poNumber}`;
    case 'SHIPMENT_DELIVERED':return `🚚 Delivered — ${payload.truckId}`;
    default:                  return `ℹ️  ${payload.eventType}`;
  }
}

function buildMessage(payload) {
  switch (payload.eventType) {
    case 'COLD_CHAIN_BREACH':
      return `Truck ${payload.truckId} on ${payload.route}: temp ${payload.temperatureC}°C (target ${payload.targetTempC}°C, delta ${payload.deltaC > 0 ? '+' : ''}${payload.deltaC}°C)`;
    case 'LOW_STOCK':
      return `${payload.skuName || payload.skuCode} at ${payload.currentStock} units (min: ${payload.minStock}) in ${payload.warehouseCode}`;
    case 'ORDER_CREATED':
      return `Purchase order ${payload.poNumber} raised for supplier ${payload.supplierId}`;
    default:
      return JSON.stringify(payload);
  }
}

async function poll() {
  if (!QUEUE_URL) { logger.warn('SQS_NOTIFICATIONS_QUEUE not set — consumer not started'); return; }
  logger.info('Notifications SQS consumer started', { queue: QUEUE_URL });

  while (true) {
    try {
      const res = await sqs.send(new ReceiveMessageCommand({
        QueueUrl: QUEUE_URL, MaxNumberOfMessages: 10, WaitTimeSeconds: 20, VisibilityTimeout: 30,
      }));
      for (const msg of res.Messages || []) {
        try {
          await processMessage(msg.Body);
          await sqs.send(new DeleteMessageCommand({ QueueUrl: QUEUE_URL, ReceiptHandle: msg.ReceiptHandle }));
        } catch (err) {
          logger.error('Failed to process notification', { err: err.message });
        }
      }
    } catch (err) {
      logger.error('Notification poll error', { err: err.message });
      await new Promise(r => setTimeout(r, 5000));
    }
  }
}

function startConsumer() { poll(); return Promise.resolve(); }
module.exports = { startConsumer, getNotifications, markRead, addNotification };
