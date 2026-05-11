const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');
const { logger } = require('./logger');

const sqs = new SQSClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.AWS_ENDPOINT && { endpoint: process.env.AWS_ENDPOINT }),
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID     || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

async function publishToQueue(queueUrl, payload, deduplicationId) {
  if (!queueUrl) { logger.warn('Queue URL not set — skipping SQS publish'); return; }
  try {
    const cmd = new SendMessageCommand({
      QueueUrl:    queueUrl,
      MessageBody: JSON.stringify(payload),
      ...(deduplicationId && { MessageDeduplicationId: deduplicationId }),
    });
    const result = await sqs.send(cmd);
    logger.info(`SQS message sent to ${queueUrl}`, { messageId: result.MessageId });
    return result;
  } catch (err) {
    logger.error('SQS publish failed', { err: err.message, queue: queueUrl });
  }
}

module.exports = { publishToQueue, sqs };
