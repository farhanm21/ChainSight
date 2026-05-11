#!/bin/bash
# LocalStack init — creates all SQS queues and SNS topics

echo "==> ChainSight: Setting up SQS queues and SNS topics..."

AWS_CMD="aws --endpoint-url=http://localhost:4566 --region ap-southeast-1"

# ── SQS Queues ───────────────────────────────────────────────

$AWS_CMD sqs create-queue --queue-name chainsight-orders
$AWS_CMD sqs create-queue --queue-name chainsight-inventory
$AWS_CMD sqs create-queue --queue-name chainsight-notifications
$AWS_CMD sqs create-queue --queue-name chainsight-procurement

# Dead letter queues
$AWS_CMD sqs create-queue --queue-name chainsight-orders-dlq
$AWS_CMD sqs create-queue --queue-name chainsight-inventory-dlq

# ── SNS Topics ───────────────────────────────────────────────

$AWS_CMD sns create-topic --name chainsight-alerts
$AWS_CMD sns create-topic --name chainsight-inventory-events
$AWS_CMD sns create-topic --name chainsight-order-events

# ── Subscribe notifications queue to alerts topic ────────────

ALERTS_ARN=$($AWS_CMD sns list-topics --query 'Topics[?contains(TopicArn,`chainsight-alerts`)].TopicArn' --output text)
NOTIF_URL=$($AWS_CMD sqs get-queue-url --queue-name chainsight-notifications --query 'QueueUrl' --output text)
NOTIF_ARN=$($AWS_CMD sqs get-queue-attributes --queue-url $NOTIF_URL --attribute-names QueueArn --query 'Attributes.QueueArn' --output text)

$AWS_CMD sns subscribe \
  --topic-arn $ALERTS_ARN \
  --protocol sqs \
  --notification-endpoint $NOTIF_ARN

echo "==> ChainSight: LocalStack setup complete"
$AWS_CMD sqs list-queues
$AWS_CMD sns list-topics
