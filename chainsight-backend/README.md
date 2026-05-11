# ChainSight Backend — Microservices

Cloud-native supply chain platform built on AWS. 5 independently deployable Node.js microservices on Amazon EKS.

## Services

| Service | Port | Database | Description |
|---|---|---|---|
| inventory-service | 3001 | RDS PostgreSQL | Stock levels, SKU management |
| orders-service | 3002 | DynamoDB | Purchase order processing |
| procurement-service | 3003 | RDS PostgreSQL | Supplier & PO management |
| logistics-service | 3004 | DynamoDB | Fleet & cold chain tracking |
| notifications-service | 3005 | In-memory/SNS | Alert dispatch engine |

## AWS Services Used

- **Amazon EKS** — Kubernetes cluster for all services
- **Amazon RDS (PostgreSQL)** — Inventory & Procurement
- **Amazon DynamoDB** — Orders & Logistics
- **Amazon SQS** — Async messaging between services
- **Amazon SNS** — Fan-out alerts (cold chain, low stock)
- **Amazon API Gateway** — Single entry point for frontend
- **AWS Cognito** — Authentication & RBAC
- **Amazon ECR** — Container registry
- **Amazon S3 + Athena** — Analytics layer

## Quick Start (Local)

```bash
# 1. Start local dependencies
docker-compose up -d

# 2. Run all services
./scripts/start-all.sh

# 3. Test the API
curl http://localhost:3001/health
```

## Deploy to AWS

```bash
cd infra/terraform
terraform init && terraform apply

cd ../../
./scripts/deploy.sh
```
