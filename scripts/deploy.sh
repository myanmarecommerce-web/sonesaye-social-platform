#!/bin/bash

##############################################################################
# Production Deployment Script
# Handles zero-downtime deployment with health checks and rollback support
##############################################################################

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
DEPLOYMENT_DIR="${DEPLOYMENT_DIR:-.}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
LOG_FILE="${LOG_FILE:-./logs/deployment.log}"
HEALTH_CHECK_URL="${HEALTH_CHECK_URL:-http://localhost:3000/health}"
HEALTH_CHECK_RETRIES="${HEALTH_CHECK_RETRIES:-30}"
HEALTH_CHECK_INTERVAL="${HEALTH_CHECK_INTERVAL:-5}"

# Logging functions
log() {
  echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
  echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR:${NC} $1" | tee -a "$LOG_FILE"
  exit 1
}

warn() {
  echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARN:${NC} $1" | tee -a "$LOG_FILE"
}

##############################################################################
# Pre-deployment checks
##############################################################################

check_prerequisites() {
  log "Checking prerequisites..."

  # Check Docker
  if ! command -v docker &> /dev/null; then
    error "Docker is not installed"
  fi

  # Check Docker Compose
  if ! command -v docker-compose &> /dev/null; then
    error "Docker Compose is not installed"
  fi

  # Check environment variables
  if [ -z "${DATABASE_URL:-}" ]; then
    error "DATABASE_URL environment variable not set"
  fi

  if [ -z "${REDIS_URL:-}" ]; then
    error "REDIS_URL environment variable not set"
  fi

  log "Prerequisites check passed"
}

##############################################################################
# Backup current state
##############################################################################

backup_current_state() {
  log "Backing up current state..."

  mkdir -p "$BACKUP_DIR"

  # Backup docker-compose state
  if [ -f "docker-compose.prod.yml" ]; then
    cp docker-compose.prod.yml "$BACKUP_DIR/docker-compose.prod.yml.bak.$(date +%s)"
  fi

  # Backup environment
  if [ -f ".env.production" ]; then
    cp .env.production "$BACKUP_DIR/.env.production.bak.$(date +%s)"
  fi

  log "Current state backed up"
}

##############################################################################
# Build Docker images
##############################################################################

build_images() {
  log "Building Docker images..."

  docker-compose -f docker-compose.prod.yml build --no-cache

  if [ $? -ne 0 ]; then
    error "Docker build failed"
  fi

  log "Docker images built successfully"
}

##############################################################################
# Database migrations
##############################################################################

run_migrations() {
  log "Running database migrations..."

  # Run Drizzle migrations
  docker-compose -f docker-compose.prod.yml run --rm app pnpm run drizzle:migrate

  if [ $? -ne 0 ]; then
    error "Database migrations failed"
  fi

  log "Database migrations completed"
}

##############################################################################
# Deploy with zero-downtime
##############################################################################

deploy_zero_downtime() {
  log "Starting zero-downtime deployment..."

  # Start new containers
  log "Starting new application containers..."
  docker-compose -f docker-compose.prod.yml up -d app queue-worker

  if [ $? -ne 0 ]; then
    error "Failed to start new containers"
  fi

  # Health checks
  log "Performing health checks..."
  check_health

  # Stop old containers
  log "Stopping old containers..."
  docker-compose -f docker-compose.prod.yml up -d

  log "Zero-downtime deployment completed"
}

##############################################################################
# Health checks
##############################################################################

check_health() {
  log "Checking application health..."

  local retry_count=0
  local max_retries=$HEALTH_CHECK_RETRIES

  while [ $retry_count -lt $max_retries ]; do
    if curl -f "$HEALTH_CHECK_URL" > /dev/null 2>&1; then
      log "Health check passed"
      return 0
    fi

    retry_count=$((retry_count + 1))
    if [ $retry_count -lt $max_retries ]; then
      warn "Health check failed, retrying in ${HEALTH_CHECK_INTERVAL}s... ($retry_count/$max_retries)"
      sleep "$HEALTH_CHECK_INTERVAL"
    fi
  done

  error "Health check failed after $max_retries attempts"
}

##############################################################################
# Smoke tests
##############################################################################

run_smoke_tests() {
  log "Running smoke tests..."

  # Test health endpoint
  if ! curl -f "$HEALTH_CHECK_URL" > /dev/null 2>&1; then
    error "Health endpoint test failed"
  fi

  # Test API endpoints
  if ! curl -f "http://localhost:3000/api/health" > /dev/null 2>&1; then
    error "API health endpoint test failed"
  fi

  log "Smoke tests passed"
}

##############################################################################
# Cleanup old images
##############################################################################

cleanup_old_images() {
  log "Cleaning up old Docker images..."

  docker image prune -f --filter "dangling=true"

  log "Old images cleaned up"
}

##############################################################################
# Rollback on failure
##############################################################################

rollback() {
  error_msg="${1:-Deployment failed}"
  error "$error_msg"

  log "Initiating rollback..."

  # Restore from backup
  latest_backup=$(ls -t "$BACKUP_DIR"/docker-compose.prod.yml.bak.* 2>/dev/null | head -1)
  if [ -n "$latest_backup" ]; then
    cp "$latest_backup" docker-compose.prod.yml
    docker-compose -f docker-compose.prod.yml up -d
    check_health
    log "Rollback completed"
  else
    error "No backup found for rollback"
  fi
}

##############################################################################
# Main deployment flow
##############################################################################

main() {
  log "=========================================="
  log "Production Deployment Started"
  log "=========================================="

  # Pre-deployment checks
  check_prerequisites

  # Backup current state
  backup_current_state

  # Build images
  build_images || rollback "Docker build failed"

  # Run migrations
  run_migrations || rollback "Database migrations failed"

  # Deploy with zero-downtime
  deploy_zero_downtime || rollback "Deployment failed"

  # Run smoke tests
  run_smoke_tests || rollback "Smoke tests failed"

  # Cleanup
  cleanup_old_images

  log "=========================================="
  log "Production Deployment Completed Successfully"
  log "=========================================="
}

# Trap errors
trap 'rollback "Deployment interrupted"' ERR INT TERM

# Run main deployment
main "$@"
