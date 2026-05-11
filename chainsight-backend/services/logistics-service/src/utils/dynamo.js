const { DynamoDBClient, CreateTableCommand, DescribeTableCommand } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');
const { logger } = require('./logger');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.DYNAMODB_ENDPOINT && { endpoint: process.env.DYNAMODB_ENDPOINT }),
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

const TABLES = {
  SHIPMENTS:   process.env.DYNAMODB_SHIPMENTS_TABLE   || 'chainsight-shipments',
  TELEMETRY:   process.env.DYNAMODB_TELEMETRY_TABLE   || 'chainsight-telemetry',
};

async function ensureTable(name, keySchema, attrDefs) {
  try {
    await client.send(new DescribeTableCommand({ TableName: name }));
  } catch (err) {
    if (err.name !== 'ResourceNotFoundException') throw err;
    await client.send(new CreateTableCommand({
      TableName: name,
      KeySchema: keySchema,
      AttributeDefinitions: attrDefs,
      BillingMode: 'PAY_PER_REQUEST',
    }));
    logger.info(`DynamoDB table created: ${name}`);
  }
}

async function connectDB() {
  await ensureTable(TABLES.SHIPMENTS,
    [{ AttributeName: 'pk', KeyType: 'HASH' }, { AttributeName: 'sk', KeyType: 'RANGE' }],
    [{ AttributeName: 'pk', AttributeType: 'S' }, { AttributeName: 'sk', AttributeType: 'S' }]
  );
  await ensureTable(TABLES.TELEMETRY,
    [{ AttributeName: 'truckId', KeyType: 'HASH' }, { AttributeName: 'timestamp', KeyType: 'RANGE' }],
    [{ AttributeName: 'truckId', AttributeType: 'S' }, { AttributeName: 'timestamp', AttributeType: 'S' }]
  );
  logger.info('DynamoDB connected (logistics-service)');
}

module.exports = { docClient, TABLES, connectDB };
