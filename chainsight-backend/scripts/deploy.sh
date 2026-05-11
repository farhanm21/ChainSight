#!/bin/bash
# ChainSight — Build all Docker images, push to ECR, deploy to EKS
set -e

ROOT=$(cd "$(dirname "$0")/.." && pwd)
REGION="${AWS_REGION:-ap-southeast-1}"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR="$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com"
CLUSTER="${EKS_CLUSTER:-chainsight-eks}"
IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || echo latest)}"

SERVICES=(inventory-service orders-service procurement-service logistics-service notifications-service)

echo "🔐 Logging in to ECR..."
aws ecr get-login-password --region "$REGION" | \
  docker login --username AWS --password-stdin "$ECR"

echo "🏗  Building and pushing images (tag: $IMAGE_TAG)..."
for svc in "${SERVICES[@]}"; do
  IMG="$ECR/chainsight/$svc"
  echo "  → $svc"
  docker build -t "$IMG:$IMAGE_TAG" -t "$IMG:latest" "$ROOT/services/$svc"
  docker push "$IMG:$IMAGE_TAG"
  docker push "$IMG:latest"
done

# Gateway
echo "  → api-gateway"
docker build -t "$ECR/chainsight/api-gateway:$IMAGE_TAG" -t "$ECR/chainsight/api-gateway:latest" "$ROOT/gateway"
docker push "$ECR/chainsight/api-gateway:$IMAGE_TAG"
docker push "$ECR/chainsight/api-gateway:latest"

echo "☸️  Deploying to EKS cluster: $CLUSTER"
aws eks update-kubeconfig --name "$CLUSTER" --region "$REGION"

# Substitute account ID in manifests
sed -i.bak "s/<ECR_ACCOUNT_ID>/$ACCOUNT_ID/g; s/<ACCOUNT_ID>/$ACCOUNT_ID/g" "$ROOT/k8s/"*.yaml

kubectl apply -f "$ROOT/k8s/all-services.yaml"
kubectl apply -f "$ROOT/k8s/inventory-service.yaml"

echo "⏳ Waiting for rollouts..."
for svc in inventory-service orders-service procurement-service logistics-service notifications-service api-gateway; do
  kubectl rollout restart deployment/$svc -n chainsight
  kubectl rollout status  deployment/$svc -n chainsight --timeout=300s
done

echo ""
echo "✅ Deployment complete!"
echo "   Gateway LB: $(kubectl get svc api-gateway -n chainsight -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')"
