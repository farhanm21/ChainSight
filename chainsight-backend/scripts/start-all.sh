#!/bin/bash
# ChainSight — Start all services locally (no Docker)
# Requires: Node.js 20+, PostgreSQL running, LocalStack running

set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
SERVICES=(inventory-service orders-service procurement-service logistics-service notifications-service)
PIDS=()

# Copy .env files if missing
for svc in "${SERVICES[@]}"; do
  ENV_FILE="$ROOT/services/$svc/.env"
  if [ ! -f "$ENV_FILE" ]; then
    echo "⚠  $svc/.env not found — copy from .env.example and fill in values"
  fi
done

echo "🚀 Starting ChainSight services..."

# Install deps if needed
for svc in "${SERVICES[@]}"; do
  if [ ! -d "$ROOT/services/$svc/node_modules" ]; then
    echo "📦 Installing deps: $svc"
    (cd "$ROOT/services/$svc" && npm install --silent)
  fi
done

if [ ! -d "$ROOT/gateway/node_modules" ]; then
  echo "📦 Installing deps: api-gateway"
  (cd "$ROOT/gateway" && npm install --silent)
fi

# Start services in background
for svc in "${SERVICES[@]}"; do
  PORT_MAP=(inventory-service:3001 orders-service:3002 procurement-service:3003 logistics-service:3004 notifications-service:3005)
  PORT=300${#PIDS[@]}1  # fallback
  for pm in "${PORT_MAP[@]}"; do
    if [[ "$pm" == "$svc:"* ]]; then PORT="${pm#*:}"; fi
  done
  echo "▶  $svc on :$PORT"
  (cd "$ROOT/services/$svc" && npm start > /tmp/chainsight-$svc.log 2>&1) &
  PIDS+=($!)
done

# Start gateway
echo "▶  api-gateway on :8080"
(cd "$ROOT/gateway" && npm start > /tmp/chainsight-gateway.log 2>&1) &
PIDS+=($!)

echo ""
echo "✅ All services started!"
echo "   Gateway:  http://localhost:8080"
echo "   Health:   http://localhost:8080/health/services"
echo ""
echo "Logs: /tmp/chainsight-*.log"
echo "Press Ctrl+C to stop all services"

# Cleanup on exit
trap 'echo "Stopping..."; kill "${PIDS[@]}" 2>/dev/null; exit' INT TERM

wait
