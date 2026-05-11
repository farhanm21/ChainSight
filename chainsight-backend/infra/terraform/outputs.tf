output "eks_cluster_name"      { value = module.eks.cluster_name }
output "eks_cluster_endpoint"  { value = module.eks.cluster_endpoint }
output "rds_endpoint"          { value = aws_db_instance.chainsight.address }
output "cognito_user_pool_id"  { value = aws_cognito_user_pool.chainsight.id }
output "cognito_client_id"     { value = aws_cognito_user_pool_client.frontend.id }
output "sns_alerts_topic_arn"  { value = aws_sns_topic.alerts.arn }
output "ecr_registry"          { value = split("/", values(aws_ecr_repository.services)[0].repository_url)[0] }
output "s3_analytics_bucket"   { value = aws_s3_bucket.analytics.bucket }
