const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const { logger } = require('./logger');

const sns = new SNSClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.AWS_ENDPOINT && { endpoint: process.env.AWS_ENDPOINT }),
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

const ALERTS_TOPIC = process.env.SNS_ALERTS_TOPIC;

async function publishColdChainAlert(payload) {
  if (!ALERTS_TOPIC) { logger.warn('SNS_ALERTS_TOPIC not set'); return; }
  try {
    const result = await sns.send(new PublishCommand({
      TopicArn: ALERTS_TOPIC,
      Subject:  'COLD_CHAIN_BREACH',
      Message:  JSON.stringify(payload),
      MessageAttributes: {
        eventType: { DataType: 'String', StringValue: 'COLD_CHAIN_BREACH' },
        severity:  { DataType: 'String', StringValue: payload.severity || 'WARNING' },
        service:   { DataType: 'String', StringValue: 'logistics-service' },
      },
    }));
    logger.warn(`Cold chain alert published for truck ${payload.truckId}`, { messageId: result.MessageId });
    return result;
  } catch (err) {
    logger.error('Failed to publish cold chain alert', { err: err.message });
  }
}

async function publishShipmentEvent(eventType, payload) {
  if (!ALERTS_TOPIC) return;
  try {
    await sns.send(new PublishCommand({
      TopicArn: ALERTS_TOPIC,
      Subject:  eventType,
      Message:  JSON.stringify({ eventType, ...payload }),
      MessageAttributes: {
        eventType: { DataType: 'String', StringValue: eventType },
        service:   { DataType: 'String', StringValue: 'logistics-service' },
      },
    }));
  } catch (err) {
    logger.error('Failed to publish shipment event', { err: err.message });
  }
}

module.exports = { publishColdChainAlert, publishShipmentEvent };
