terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
  backend "s3" {
    bucket = "chainsight-terraform-state"
    key    = "chainsight/terraform.tfstate"
    region = "ap-southeast-1"
  }
}

provider "aws" {
  region = var.aws_region
  default_tags { tags = { Project = "ChainSight", Environment = var.environment, ManagedBy = "Terraform" } }
}

# ── VPC ──────────────────────────────────────────────────────
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.0"

  name = "chainsight-vpc"
  cidr = "10.0.0.0/16"

  azs              = ["${var.aws_region}a", "${var.aws_region}b", "${var.aws_region}c"]
  private_subnets  = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets   = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]
  database_subnets = ["10.0.201.0/24", "10.0.202.0/24", "10.0.203.0/24"]

  enable_nat_gateway     = true
  single_nat_gateway     = var.environment != "production"
  enable_dns_hostnames   = true
  enable_dns_support     = true
  create_database_subnet_group = true

  private_subnet_tags = {
    "kubernetes.io/cluster/chainsight-eks" = "owned"
    "kubernetes.io/role/internal-elb"      = "1"
  }
  public_subnet_tags = {
    "kubernetes.io/cluster/chainsight-eks" = "shared"
    "kubernetes.io/role/elb"               = "1"
  }
}

# ── EKS Cluster ──────────────────────────────────────────────
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 20.0"

  cluster_name    = "chainsight-eks"
  cluster_version = "1.30"

  cluster_endpoint_public_access = true
  enable_irsa                    = true

  vpc_id     = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnets

  eks_managed_node_groups = {
    general = {
      instance_types = ["t3.medium"]
      min_size       = 2
      max_size       = 8
      desired_size   = 2
      disk_size      = 50
      labels = { role = "general" }
    }
  }

  cluster_addons = {
    coredns    = { most_recent = true }
    kube-proxy = { most_recent = true }
    vpc-cni    = { most_recent = true }
  }
}

# ── RDS PostgreSQL (Inventory + Procurement) ─────────────────
resource "aws_db_subnet_group" "chainsight" {
  name       = "chainsight-db-subnet"
  subnet_ids = module.vpc.database_subnets
}

resource "aws_security_group" "rds" {
  name   = "chainsight-rds-sg"
  vpc_id = module.vpc.vpc_id
  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = module.vpc.private_subnets_cidr_blocks
  }
}

resource "aws_db_instance" "chainsight" {
  identifier           = "chainsight-postgres"
  engine               = "postgres"
  engine_version       = "15.4"
  instance_class       = var.environment == "production" ? "db.t3.medium" : "db.t3.micro"
  allocated_storage    = 20
  max_allocated_storage = 100
  storage_encrypted    = true

  db_name  = "chainsight"
  username = "chainsight"
  password = random_password.db_password.result

  db_subnet_group_name   = aws_db_subnet_group.chainsight.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  multi_az               = var.environment == "production"
  skip_final_snapshot    = var.environment != "production"
  deletion_protection    = var.environment == "production"
  backup_retention_period = 7

  performance_insights_enabled = true
}

resource "random_password" "db_password" {
  length  = 32
  special = false
}

# ── DynamoDB Tables (Orders + Logistics) ─────────────────────
resource "aws_dynamodb_table" "orders" {
  name         = "chainsight-orders"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"

  attribute { name = "pk";     type = "S" }
  attribute { name = "sk";     type = "S" }
  attribute { name = "status"; type = "S" }

  global_secondary_index {
    name            = "status-index"
    hash_key        = "status"
    projection_type = "ALL"
  }

  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}

resource "aws_dynamodb_table" "shipments" {
  name         = "chainsight-shipments"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"
  attribute { name = "pk"; type = "S" }
  attribute { name = "sk"; type = "S" }
  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}

resource "aws_dynamodb_table" "telemetry" {
  name         = "chainsight-telemetry"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "truckId"
  range_key    = "timestamp"
  attribute { name = "truckId";   type = "S" }
  attribute { name = "timestamp"; type = "S" }

  ttl { attribute_name = "ttl"; enabled = true }   # auto-expire telemetry after 30 days

  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}

# ── SQS Queues ───────────────────────────────────────────────
locals {
  queues = ["chainsight-orders", "chainsight-inventory", "chainsight-procurement", "chainsight-notifications"]
}

resource "aws_sqs_queue" "dlq" {
  for_each                  = toset(local.queues)
  name                      = "${each.value}-dlq"
  message_retention_seconds = 1209600  # 14 days
  kms_master_key_id         = "alias/aws/sqs"
}

resource "aws_sqs_queue" "queues" {
  for_each                   = toset(local.queues)
  name                       = each.value
  visibility_timeout_seconds = 30
  message_retention_seconds  = 86400
  kms_master_key_id          = "alias/aws/sqs"

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.dlq[each.value].arn
    maxReceiveCount     = 3
  })
}

# ── SNS Topics ───────────────────────────────────────────────
resource "aws_sns_topic" "alerts" {
  name              = "chainsight-alerts"
  kms_master_key_id = "alias/aws/sns"
}

resource "aws_sns_topic" "inventory_events" {
  name = "chainsight-inventory-events"
}

# Subscribe notifications SQS to alerts SNS
resource "aws_sns_topic_subscription" "notifications" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "sqs"
  endpoint  = aws_sqs_queue.queues["chainsight-notifications"].arn
}

resource "aws_sqs_queue_policy" "notifications_sns" {
  queue_url = aws_sqs_queue.queues["chainsight-notifications"].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "sns.amazonaws.com" }
      Action    = "sqs:SendMessage"
      Resource  = aws_sqs_queue.queues["chainsight-notifications"].arn
      Condition = { ArnEquals = { "aws:SourceArn" = aws_sns_topic.alerts.arn } }
    }]
  })
}

# ── AWS Cognito ──────────────────────────────────────────────
resource "aws_cognito_user_pool" "chainsight" {
  name = "chainsight-users"

  password_policy {
    minimum_length    = 12
    require_uppercase = true
    require_lowercase = true
    require_numbers   = true
    require_symbols   = false
  }

  auto_verified_attributes = ["email"]

  schema {
    name                     = "email"
    attribute_data_type      = "String"
    required                 = true
    mutable                  = true
  }
}

resource "aws_cognito_user_pool_client" "frontend" {
  name         = "chainsight-frontend"
  user_pool_id = aws_cognito_user_pool.chainsight.id

  explicit_auth_flows = [
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
    "ALLOW_USER_PASSWORD_AUTH",
  ]

  access_token_validity  = 1   # hours
  refresh_token_validity = 30  # days
  token_validity_units {
    access_token  = "hours"
    refresh_token = "days"
  }
}

resource "aws_cognito_user_group" "procurement_manager" {
  name         = "procurement-manager"
  user_pool_id = aws_cognito_user_pool.chainsight.id
}

resource "aws_cognito_user_group" "warehouse_staff" {
  name         = "warehouse-staff"
  user_pool_id = aws_cognito_user_pool.chainsight.id
}

resource "aws_cognito_user_group" "logistics_ops" {
  name         = "logistics-ops"
  user_pool_id = aws_cognito_user_pool.chainsight.id
}

# ── ECR Repositories ─────────────────────────────────────────
locals {
  services = ["inventory-service","orders-service","procurement-service","logistics-service","notifications-service","api-gateway"]
}

resource "aws_ecr_repository" "services" {
  for_each             = toset(local.services)
  name                 = "chainsight/${each.value}"
  image_tag_mutability = "MUTABLE"
  image_scanning_configuration { scan_on_push = true }
}

# ── IAM Role for EKS pods (IRSA) ─────────────────────────────
data "aws_iam_policy_document" "chainsight_pod" {
  statement {
    actions = [
      "sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:SendMessage", "sqs:GetQueueAttributes",
      "sns:Publish",
      "dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem",
      "dynamodb:Query", "dynamodb:Scan", "dynamodb:BatchWriteItem",
      "rds-data:*",
      "secretsmanager:GetSecretValue",
      "cognito-idp:AdminGetUser",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_policy" "chainsight_pod" {
  name   = "chainsight-pod-policy"
  policy = data.aws_iam_policy_document.chainsight_pod.json
}

# ── Secrets Manager ──────────────────────────────────────────
resource "aws_secretsmanager_secret" "db" {
  name = "chainsight/db-credentials"
}

resource "aws_secretsmanager_secret_version" "db" {
  secret_id = aws_secretsmanager_secret.db.id
  secret_string = jsonencode({
    host     = aws_db_instance.chainsight.address
    username = aws_db_instance.chainsight.username
    password = random_password.db_password.result
    dbname   = "chainsight"
    port     = 5432
  })
}

# ── S3 for Analytics ─────────────────────────────────────────
resource "aws_s3_bucket" "analytics" {
  bucket        = "chainsight-analytics-${var.environment}"
  force_destroy = var.environment != "production"
}

resource "aws_s3_bucket_versioning" "analytics" {
  bucket = aws_s3_bucket.analytics.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "analytics" {
  bucket = aws_s3_bucket.analytics.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}
