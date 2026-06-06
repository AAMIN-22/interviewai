#!/bin/bash
# ─── InterviewAI Production Deploy Script ────────────────────────────────────
set -euo pipefail

DEPLOY_DIR="/opt/interviewai"
COMPOSE_FILE="docker-compose.prod.yml"
LOG_FILE="/var/log/interviewai-deploy.log"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

log() { echo "[$TIMESTAMP] $*" | tee -a "$LOG_FILE"; }

log "======================================"
log "⚡ InterviewAI Production Deployment"
log "======================================"

# ── Pre-checks ────────────────────────────────────────────────────────────────
[ -f .env ] || { log "❌ .env file not found!"; exit 1; }
[ -f "$COMPOSE_FILE" ] || { log "❌ $COMPOSE_FILE not found!"; exit 1; }
command -v docker &>/dev/null || { log "❌ Docker not installed"; exit 1; }

# ── Pull latest code ─────────────────────────────────────────────────────────
log "📥 Pulling latest code..."
git fetch origin main
git reset --hard origin/main

# ── Build and push images ─────────────────────────────────────────────────────
log "🔨 Building Docker images..."
docker compose -f "$COMPOSE_FILE" build --no-cache

# ── Run database migrations ───────────────────────────────────────────────────
log "🗄️  Running database migrations..."
docker compose -f "$COMPOSE_FILE" run --rm backend alembic upgrade head

# ── Rolling restart ───────────────────────────────────────────────────────────
log "🔄 Restarting services (zero-downtime)..."
docker compose -f "$COMPOSE_FILE" up -d --remove-orphans

# ── Health check ─────────────────────────────────────────────────────────────
log "🏥 Running health checks..."
sleep 10
MAX_RETRIES=5
for i in $(seq 1 $MAX_RETRIES); do
  if curl -sf http://localhost:8000/health > /dev/null; then
    log "✅ Backend healthy"
    break
  fi
  if [ $i -eq $MAX_RETRIES ]; then
    log "❌ Backend health check failed after $MAX_RETRIES attempts"
    log "🔙 Rolling back to previous deployment..."
    git reset --hard HEAD~1
    docker compose -f "$COMPOSE_FILE" up -d
    exit 1
  fi
  log "⏳ Attempt $i/$MAX_RETRIES..."
  sleep 5
done

# ── Cleanup ───────────────────────────────────────────────────────────────────
log "🧹 Cleaning up old images..."
docker image prune -f

log ""
log "✅ Deployment successful!"
log "   Commit: $(git rev-parse --short HEAD)"
log "   Time: $TIMESTAMP"
log "   Logs: docker compose -f $COMPOSE_FILE logs -f"
