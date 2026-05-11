const { DynamoDBClient, CreateTableCommand, DescribeTableCommand } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');
const { logger } = require('./logger');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-southeast-1',
  ...(process.env.DYNAMODB_ENDPOINT && { endpoint: process.env.DYNAMODB_ENDPOINT }),
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID     || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions:   { removeUndefinedValues: true },
  unmarshallOptions: { wrapNumbers: false },
});

const TABLES = {
  ORDERS: process.env.DYNAMODB_ORDERS_TABLE || 'chainsight-orders',
};

async function ensureTable(tableName, keySchema, attributeDefinitions, billingMode = 'PAY_PER_REQUEST') {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }));
    logger.info(`DynamoDB table exists: ${tableName}`);
  } catch (err) {
    if (err.name !== 'ResourceNotFoundException') throw err;
    logger.info(`Creating DynamoDB table: ${tableName}`);
    await client.send(new CreateTableCommand({
      TableName: tableName,
      KeySchema: keySchema,
      AttributeDefinitions: attributeDefinitions,
      BillingMode: billingMode,
    }));
    logger.info(`DynamoDB table created: ${tableName}`);
  }
}

async function connectDB() {
  await ensureTable(
    TABLES.ORDERS,
    [
      { AttributeName: 'pk',  KeyType: 'HASH'  },
      { AttributeName: 'sk',  KeyType: 'RANGE' },
    ],
    [
      { AttributeName: 'pk',     AttributeType: 'S' },
      { AttributeName: 'sk',     AttributeType: 'S' },
  
    ],
  );
}

module.exports = { docClient, TABLES, connectDB };
