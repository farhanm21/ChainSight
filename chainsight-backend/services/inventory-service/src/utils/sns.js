const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');
const { logger } = require('./logger');

const sns = new SNSClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.AWS_ENDPOINT && { endpoint: process.env.AWS_ENDPOINT }),
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID     || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

const ALERTS_TOPIC = process.env.SNS_ALERTS_TOPIC;

async function publishAlert(subject, payload) {
  if (!ALERTS_TOPIC) {
    logger.warn('SNS_ALERTS_TOPIC not set — skipping publish');
    return;
  }
  try {
    const cmd = new PublishCommand({
      TopicArn: ALERTS_TOPIC,
      Subject:  subject,
      Message:  JSON.stringify(payload),
      MessageAttributes: {
        eventType: { DataType: 'String', StringValue: payload.eventType || 'ALERT' },
        service:   { DataType: 'String', StringValue: 'inventory-service' },
      },
    });
    const result = await sns.send(cmd);
    logger.info(`SNS published: ${subject}`, { messageId: result.MessageId });
    return result;
  } catch (err) {
    logger.error('Failed to publish SNS alert', { err: err.message });
  }
}

module.exports = { publishAlert };
