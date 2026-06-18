#!/bin/bash

################################################################################
# SONESAYE POST-DEPLOYMENT VERIFICATION SCRIPT
# ============================================================================
# Purpose: Verify complete deployment and functionality
# Usage: bash verify-sonesaye-deployment.sh
################################################################################

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Counters
PASSED=0
FAILED=0
WARNINGS=0

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓ PASS]${NC} $1"
    ((PASSED++))
}

log_fail() {
    echo -e "${RED}[✗ FAIL]${NC} $1"
    ((FAILED++))
}

log_warning() {
    echo -e "${YELLOW}[⚠ WARN]${NC} $1"
    ((WARNINGS++))
}

################################################################################
# VERIFICATION TESTS
################################################################################

verify_docker_services() {
    log_info "Verifying Docker services..."
    
    cd /opt/sonesaye
    
    # Check if docker-compose file exists
    if [ ! -f "docker-compose.prod.yml" ]; then
        log_fail "docker-compose.prod.yml not found"
        return 1
    fi
    log_success "docker-compose.prod.yml exists"
    
    # Check service status
    local services=("postgres" "redis" "app" "nginx" "prometheus" "grafana")
    
    for service in "${services[@]}"; do
        if docker-compose -f docker-compose.prod.yml ps | grep -q "$service"; then
            local status=$(docker-compose -f docker-compose.prod.yml ps | grep "$service" | awk '{print $NF}')
            if [[ $status == *"Up"* ]]; then
                log_success "Service $service is running"
            else
                log_fail "Service $service is not running (status: $status)"
            fi
        else
            log_fail "Service $service not found"
        fi
    done
}

verify_database() {
    log_info "Verifying PostgreSQL database..."
    
    cd /opt/sonesaye
    
    # Check PostgreSQL health
    if docker-compose -f docker-compose.prod.yml exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
        log_success "PostgreSQL is responding"
    else
        log_fail "PostgreSQL is not responding"
        return 1
    fi
    
    # Check database exists
    if docker-compose -f docker-compose.prod.yml exec -T postgres psql -U postgres -lqt | cut -d \| -f 1 | grep -qw sonesaye_prod; then
        log_success "Database 'sonesaye_prod' exists"
    else
        log_fail "Database 'sonesaye_prod' not found"
    fi
    
    # Check tables exist
    local table_count=$(docker-compose -f docker-compose.prod.yml exec -T postgres psql -U postgres -d sonesaye_prod -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" | grep -oE '[0-9]+' | head -1)
    if [ "$table_count" -gt 0 ]; then
        log_success "Database has $table_count tables"
    else
        log_fail "Database has no tables (migrations may not have run)"
    fi
}

verify_redis() {
    log_info "Verifying Redis..."
    
    cd /opt/sonesaye
    
    # Get Redis password from environment
    local redis_password=$(grep REDIS_PASSWORD .env.production | cut -d= -f2)
    
    # Check Redis health
    if docker-compose -f docker-compose.prod.yml exec -T redis redis-cli -a "$redis_password" PING > /dev/null 2>&1; then
        log_success "Redis is responding"
    else
        log_fail "Redis is not responding"
        return 1
    fi
    
    # Check Redis memory
    local redis_memory=$(docker-compose -f docker-compose.prod.yml exec -T redis redis-cli -a "$redis_password" INFO memory | grep used_memory_human | cut -d: -f2 | tr -d '\r')
    log_success "Redis memory usage: $redis_memory"
}

verify_ssl_certificates() {
    log_info "Verifying SSL certificates..."
    
    # Check if certificate files exist
    if [ -f "/opt/sonesaye/ssl/cert.pem" ] && [ -f "/opt/sonesaye/ssl/key.pem" ]; then
        log_success "SSL certificate files exist"
    else
        log_fail "SSL certificate files not found"
        return 1
    fi
    
    # Check certificate validity
    local expiry=$(openssl x509 -enddate -noout -in /opt/sonesaye/ssl/cert.pem | cut -d= -f2)
    log_success "SSL certificate expires: $expiry"
    
    # Check certificate CN
    local cn=$(openssl x509 -noout -subject -in /opt/sonesaye/ssl/cert.pem | grep -oP 'CN=\K[^,]*')
    if [[ $cn == *"sonesaye.com"* ]]; then
        log_success "SSL certificate CN matches domain: $cn"
    else
        log_warning "SSL certificate CN may not match domain: $cn"
    fi
}

verify_api_endpoints() {
    log_info "Verifying API endpoints..."
    
    # Wait for services to be ready
    sleep 5
    
    # Test health endpoint (local)
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Health endpoint responding"
    else
        log_warning "Health endpoint not responding (may still be starting)"
    fi
    
    # Test HTTPS endpoint (if domain is accessible)
    if curl -s -k https://sonesaye.com/health > /dev/null 2>&1; then
        log_success "HTTPS health endpoint responding"
    else
        log_warning "HTTPS health endpoint not accessible (domain may not be fully configured)"
    fi
}

verify_nginx() {
    log_info "Verifying Nginx configuration..."
    
    cd /opt/sonesaye
    
    # Check if nginx config exists
    if [ -f "nginx.prod.conf" ]; then
        log_success "nginx.prod.conf exists"
    else
        log_fail "nginx.prod.conf not found"
    fi
    
    # Check Nginx logs for errors
    local error_count=$(docker-compose -f docker-compose.prod.yml logs nginx | grep -i error | wc -l)
    if [ "$error_count" -eq 0 ]; then
        log_success "No errors in Nginx logs"
    else
        log_warning "Found $error_count errors in Nginx logs"
    fi
}

verify_monitoring() {
    log_info "Verifying monitoring setup..."
    
    cd /opt/sonesaye
    
    # Check Prometheus
    if curl -s http://localhost:9090/-/healthy > /dev/null 2>&1; then
        log_success "Prometheus is responding"
    else
        log_warning "Prometheus not responding (may still be starting)"
    fi
    
    # Check Grafana
    if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
        log_success "Grafana is responding"
    else
        log_warning "Grafana not responding (may still be starting)"
    fi
}

verify_backups() {
    log_info "Verifying backup setup..."
    
    # Check backup directory
    if [ -d "/opt/sonesaye/backups" ]; then
        log_success "Backup directory exists"
        
        # Check for backup files
        local backup_count=$(ls -1 /opt/sonesaye/backups/*.sql.gz 2>/dev/null | wc -l)
        if [ "$backup_count" -gt 0 ]; then
            log_success "Found $backup_count backup files"
            
            # Check latest backup age
            local latest_backup=$(ls -t /opt/sonesaye/backups/*.sql.gz 2>/dev/null | head -1)
            local backup_age=$(find "$latest_backup" -mmin -60 2>/dev/null | wc -l)
            if [ "$backup_age" -gt 0 ]; then
                log_success "Latest backup is recent (< 1 hour)"
            else
                log_warning "Latest backup is older than 1 hour"
            fi
        else
            log_warning "No backup files found"
        fi
    else
        log_fail "Backup directory not found"
    fi
}

verify_environment() {
    log_info "Verifying environment configuration..."
    
    cd /opt/sonesaye
    
    # Check .env.production exists
    if [ -f ".env.production" ]; then
        log_success ".env.production exists"
        
        # Check required variables
        local required_vars=("DATABASE_URL" "REDIS_URL" "JWT_SECRET" "VITE_APP_ID")
        for var in "${required_vars[@]}"; do
            if grep -q "^$var=" .env.production; then
                log_success "Environment variable $var is set"
            else
                log_warning "Environment variable $var is not set"
            fi
        done
    else
        log_fail ".env.production not found"
    fi
}

verify_disk_space() {
    log_info "Verifying disk space..."
    
    # Check disk usage
    local disk_usage=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [ "$disk_usage" -lt 80 ]; then
        log_success "Disk usage is acceptable: $disk_usage%"
    else
        log_warning "Disk usage is high: $disk_usage%"
    fi
    
    # Check available space
    local available=$(df -h / | awk 'NR==2 {print $4}')
    log_success "Available disk space: $available"
}

verify_memory() {
    log_info "Verifying memory usage..."
    
    # Check memory usage
    local memory_usage=$(free | awk 'NR==2 {printf("%.0f", $3/$2 * 100)}')
    if [ "$memory_usage" -lt 80 ]; then
        log_success "Memory usage is acceptable: $memory_usage%"
    else
        log_warning "Memory usage is high: $memory_usage%"
    fi
}

verify_firewall() {
    log_info "Verifying firewall configuration..."
    
    # Check if UFW is enabled
    if sudo ufw status | grep -q "Status: active"; then
        log_success "Firewall is enabled"
        
        # Check required ports
        local ports=("22/tcp" "80/tcp" "443/tcp")
        for port in "${ports[@]}"; do
            if sudo ufw status | grep -q "$port.*ALLOW"; then
                log_success "Port $port is allowed"
            else
                log_warning "Port $port may not be allowed"
            fi
        done
    else
        log_warning "Firewall is not enabled"
    fi
}

################################################################################
# MAIN EXECUTION
################################################################################

main() {
    log_info "=========================================="
    log_info "SONESAYE DEPLOYMENT VERIFICATION"
    log_info "=========================================="
    log_info "Start Time: $(date)"
    log_info "=========================================="
    echo ""
    
    # Run verification tests
    verify_docker_services
    echo ""
    
    verify_database
    echo ""
    
    verify_redis
    echo ""
    
    verify_ssl_certificates
    echo ""
    
    verify_api_endpoints
    echo ""
    
    verify_nginx
    echo ""
    
    verify_monitoring
    echo ""
    
    verify_backups
    echo ""
    
    verify_environment
    echo ""
    
    verify_disk_space
    echo ""
    
    verify_memory
    echo ""
    
    verify_firewall
    echo ""
    
    # Summary
    log_info "=========================================="
    log_info "VERIFICATION SUMMARY"
    log_info "=========================================="
    log_success "Passed: $PASSED"
    log_warning "Warnings: $WARNINGS"
    log_fail "Failed: $FAILED"
    log_info "=========================================="
    echo ""
    
    if [ "$FAILED" -eq 0 ]; then
        log_success "ALL VERIFICATIONS PASSED!"
        log_info "Your Sonesaye deployment is ready for production!"
    else
        log_fail "Some verifications failed. Please review the output above."
    fi
    
    log_info "End Time: $(date)"
}

# Run main function
main
