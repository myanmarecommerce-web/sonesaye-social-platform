#!/bin/bash

################################################################################
# Sonesaye Social Platform - Health Check Script
# Target: 209.97.170.74
# Purpose: Monitor application health and system status
################################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DOMAIN="www.sonesaye.com"
APP_URL="https://$DOMAIN"
HEALTH_ENDPOINT="$APP_URL/health"
APP_PORT=3000
DB_HOST="localhost"
DB_PORT=5432
DB_USER="sonesaye"
DB_NAME="sonesaye"
REDIS_HOST="localhost"
REDIS_PORT=6379

# Thresholds
CPU_THRESHOLD=80
MEMORY_THRESHOLD=85
DISK_THRESHOLD=85
RESPONSE_TIME_THRESHOLD=1000  # ms

# Counters
CHECKS_PASSED=0
CHECKS_FAILED=0
WARNINGS=0

################################################################################
# Helper Functions
################################################################################

log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
    ((CHECKS_PASSED++))
}

log_warn() {
    echo -e "${YELLOW}⚠️  $1${NC}"
    ((WARNINGS++))
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
    ((CHECKS_FAILED++))
}

################################################################################
# Application Health Checks
################################################################################

check_application_running() {
    log_info "Checking if application is running..."
    
    if lsof -Pi :$APP_PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
        log_success "Application is running on port $APP_PORT"
    else
        log_error "Application is NOT running on port $APP_PORT"
    fi
}

check_health_endpoint() {
    log_info "Checking health endpoint..."
    
    START_TIME=$(date +%s%N | cut -b1-13)
    
    RESPONSE=$(curl -s -w "\n%{http_code}" "$HEALTH_ENDPOINT" 2>/dev/null || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | head -n-1)
    
    END_TIME=$(date +%s%N | cut -b1-13)
    RESPONSE_TIME=$((END_TIME - START_TIME))
    
    if [[ "$HTTP_CODE" == "200" ]]; then
        log_success "Health endpoint returned HTTP $HTTP_CODE (${RESPONSE_TIME}ms)"
        
        if [[ $RESPONSE_TIME -gt $RESPONSE_TIME_THRESHOLD ]]; then
            log_warn "Response time is slow: ${RESPONSE_TIME}ms (threshold: ${RESPONSE_TIME_THRESHOLD}ms)"
        fi
    else
        log_error "Health endpoint returned HTTP $HTTP_CODE (expected 200)"
    fi
}

check_https() {
    log_info "Checking HTTPS connectivity..."
    
    if curl -s -I "$APP_URL" > /dev/null 2>&1; then
        log_success "HTTPS connection successful"
    else
        log_error "HTTPS connection failed"
    fi
}

################################################################################
# Service Health Checks
################################################################################

check_nginx() {
    log_info "Checking Nginx status..."
    
    if systemctl is-active --quiet nginx; then
        log_success "Nginx is running"
    else
        log_error "Nginx is NOT running"
    fi
}

check_postgresql() {
    log_info "Checking PostgreSQL status..."
    
    if systemctl is-active --quiet postgresql; then
        log_success "PostgreSQL is running"
        
        # Check database connectivity
        if sudo -u postgres psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1" > /dev/null 2>&1; then
            log_success "PostgreSQL database is accessible"
        else
            log_error "PostgreSQL database is NOT accessible"
        fi
    else
        log_error "PostgreSQL is NOT running"
    fi
}

check_redis() {
    log_info "Checking Redis status..."
    
    if systemctl is-active --quiet redis-server; then
        log_success "Redis is running"
        
        # Check Redis connectivity
        if redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping > /dev/null 2>&1; then
            log_success "Redis is responding to PING"
        else
            log_error "Redis is NOT responding"
        fi
    else
        log_error "Redis is NOT running"
    fi
}

check_docker() {
    log_info "Checking Docker status..."
    
    if systemctl is-active --quiet docker; then
        log_success "Docker is running"
    else
        log_warn "Docker is NOT running (may not be needed)"
    fi
}

################################################################################
# System Resource Checks
################################################################################

check_cpu() {
    log_info "Checking CPU usage..."
    
    CPU_USAGE=$(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\([0-9.]*\)%* id.*/\1/" | awk '{print 100 - $1}')
    CPU_USAGE_INT=$(printf "%.0f" "$CPU_USAGE")
    
    if [[ $CPU_USAGE_INT -lt $CPU_THRESHOLD ]]; then
        log_success "CPU usage: ${CPU_USAGE_INT}% (threshold: ${CPU_THRESHOLD}%)"
    else
        log_warn "CPU usage is high: ${CPU_USAGE_INT}% (threshold: ${CPU_THRESHOLD}%)"
    fi
}

check_memory() {
    log_info "Checking memory usage..."
    
    MEMORY_USAGE=$(free | grep Mem | awk '{print ($3/$2) * 100}')
    MEMORY_USAGE_INT=$(printf "%.0f" "$MEMORY_USAGE")
    
    if [[ $MEMORY_USAGE_INT -lt $MEMORY_THRESHOLD ]]; then
        log_success "Memory usage: ${MEMORY_USAGE_INT}% (threshold: ${MEMORY_THRESHOLD}%)"
    else
        log_warn "Memory usage is high: ${MEMORY_USAGE_INT}% (threshold: ${MEMORY_THRESHOLD}%)"
    fi
}

check_disk() {
    log_info "Checking disk usage..."
    
    DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
    
    if [[ $DISK_USAGE -lt $DISK_THRESHOLD ]]; then
        log_success "Disk usage: ${DISK_USAGE}% (threshold: ${DISK_THRESHOLD}%)"
    else
        log_warn "Disk usage is high: ${DISK_USAGE}% (threshold: ${DISK_THRESHOLD}%)"
    fi
}

check_memory_per_process() {
    log_info "Checking memory per process..."
    
    echo "Top 5 memory consumers:"
    ps aux --sort=-%mem | head -6 | tail -5 | awk '{printf "  %s: %s MB\n", $11, $6/1024}'
}

################################################################################
# Network Checks
################################################################################

check_network() {
    log_info "Checking network connectivity..."
    
    if ping -c 1 8.8.8.8 > /dev/null 2>&1; then
        log_success "Internet connectivity is available"
    else
        log_error "Internet connectivity is NOT available"
    fi
}

check_dns() {
    log_info "Checking DNS resolution..."
    
    if dig +short "$DOMAIN" @8.8.8.8 | grep -q "209.97.170.74"; then
        log_success "DNS resolution is correct: $DOMAIN -> 209.97.170.74"
    else
        log_error "DNS resolution is incorrect for $DOMAIN"
    fi
}

################################################################################
# Log Analysis
################################################################################

check_recent_errors() {
    log_info "Checking for recent errors in logs..."
    
    ERROR_COUNT=$(journalctl -u sonesaye -n 100 --no-pager 2>/dev/null | grep -i "error" | wc -l || echo "0")
    
    if [[ $ERROR_COUNT -eq 0 ]]; then
        log_success "No recent errors in application logs"
    else
        log_warn "Found $ERROR_COUNT errors in recent application logs"
        echo "Recent errors:"
        journalctl -u sonesaye -n 10 --no-pager 2>/dev/null | grep -i "error" | head -5 || true
    fi
}

check_nginx_errors() {
    log_info "Checking Nginx error logs..."
    
    NGINX_ERROR_COUNT=$(tail -100 /var/log/nginx/sonesaye_error.log 2>/dev/null | grep -i "error" | wc -l || echo "0")
    
    if [[ $NGINX_ERROR_COUNT -eq 0 ]]; then
        log_success "No recent errors in Nginx logs"
    else
        log_warn "Found $NGINX_ERROR_COUNT errors in Nginx error logs"
    fi
}

################################################################################
# Deployment Status
################################################################################

check_deployment_status() {
    log_info "Checking deployment status..."
    
    CURRENT_LINK="/opt/sonesaye/current"
    
    if [[ -L "$CURRENT_LINK" ]]; then
        CURRENT_DEPLOYMENT=$(readlink "$CURRENT_LINK")
        log_success "Current deployment: $(basename $CURRENT_DEPLOYMENT)"
    else
        log_error "Current deployment symlink not found"
    fi
    
    # Check recent deployments
    DEPLOYMENT_COUNT=$(ls -1 /opt/sonesaye/deployments 2>/dev/null | wc -l || echo "0")
    log_info "Total deployments: $DEPLOYMENT_COUNT"
}

check_backups() {
    log_info "Checking backup status..."
    
    BACKUP_COUNT=$(ls -1 /opt/sonesaye/backups 2>/dev/null | wc -l || echo "0")
    
    if [[ $BACKUP_COUNT -gt 0 ]]; then
        LATEST_BACKUP=$(ls -t /opt/sonesaye/backups 2>/dev/null | head -1)
        BACKUP_TIME=$(stat -c %y "/opt/sonesaye/backups/$LATEST_BACKUP" 2>/dev/null | cut -d' ' -f1,2)
        log_success "Latest backup: $LATEST_BACKUP ($BACKUP_TIME)"
    else
        log_warn "No backups found"
    fi
}

################################################################################
# Summary Report
################################################################################

print_summary() {
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║                    Health Check Summary                        ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    echo -e "${GREEN}✅ Passed:${NC}   $CHECKS_PASSED"
    echo -e "${YELLOW}⚠️  Warnings:${NC} $WARNINGS"
    echo -e "${RED}❌ Failed:${NC}   $CHECKS_FAILED"
    echo ""
    
    if [[ $CHECKS_FAILED -eq 0 ]]; then
        echo -e "${GREEN}Overall Status: HEALTHY${NC}"
        return 0
    else
        echo -e "${RED}Overall Status: UNHEALTHY${NC}"
        return 1
    fi
}

################################################################################
# Main Execution
################################################################################

main() {
    clear
    
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║   Sonesaye Social Platform - Health Check                     ║"
    echo "║   Target: 209.97.170.74                                      ║"
    echo "║   Time: $(date)                          ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    
    echo "=== Application Checks ==="
    check_application_running
    check_health_endpoint
    check_https
    
    echo ""
    echo "=== Service Checks ==="
    check_nginx
    check_postgresql
    check_redis
    check_docker
    
    echo ""
    echo "=== System Resource Checks ==="
    check_cpu
    check_memory
    check_disk
    check_memory_per_process
    
    echo ""
    echo "=== Network Checks ==="
    check_network
    check_dns
    
    echo ""
    echo "=== Log Analysis ==="
    check_recent_errors
    check_nginx_errors
    
    echo ""
    echo "=== Deployment Status ==="
    check_deployment_status
    check_backups
    
    echo ""
    print_summary
}

main "$@"
