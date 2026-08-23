#!/bin/bash

################################################################################
# Sonesaye Social Platform - Rollback Script
# Target: 209.97.170.74
# Purpose: Emergency rollback to previous deployment
################################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_HOME="/opt/sonesaye"
APP_USER="deploy"
APP_GROUP="deploy"

################################################################################
# Helper Functions
################################################################################

log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warn() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

check_root() {
    if [[ $EUID -ne 0 ]]; then
        log_error "This script must be run as root"
        exit 1
    fi
}

################################################################################
# Deployment Management
################################################################################

list_deployments() {
    log_info "Available deployments:"
    echo ""
    
    ls -t "$APP_HOME/deployments" | nl | while read num deployment; do
        DEPLOY_PATH="$APP_HOME/deployments/$deployment"
        DEPLOY_DATE=$(stat -c %y "$DEPLOY_PATH" | cut -d' ' -f1,2)
        
        if [[ -L "$APP_HOME/current" ]] && [[ "$(readlink $APP_HOME/current)" == "$DEPLOY_PATH/app" ]]; then
            echo -e "${GREEN}$num) $deployment (CURRENT) - $DEPLOY_DATE${NC}"
        else
            echo "$num) $deployment - $DEPLOY_DATE"
        fi
    done
    
    echo ""
}

get_current_deployment() {
    if [[ -L "$APP_HOME/current" ]]; then
        CURRENT=$(readlink "$APP_HOME/current")
        echo "$(dirname $CURRENT)"
    else
        echo ""
    fi
}

get_previous_deployment() {
    PREV=$(ls -t "$APP_HOME/deployments" | head -2 | tail -1)
    
    if [[ -z "$PREV" ]]; then
        return 1
    fi
    
    echo "$PREV"
}

################################################################################
# Backup Current State
################################################################################

backup_current_state() {
    log_info "Backing up current state..."
    
    CURRENT=$(get_current_deployment)
    
    if [[ -z "$CURRENT" ]]; then
        log_warn "No current deployment found"
        return 0
    fi
    
    BACKUP_DIR="$APP_HOME/backups/rollback-$(date +%Y%m%d-%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    
    # Backup application
    cp -r "$CURRENT/app" "$BACKUP_DIR/app" 2>/dev/null || true
    
    # Backup database
    if command -v pg_dump &> /dev/null; then
        log_info "Backing up database..."
        sudo -u postgres pg_dump -h localhost -U sonesaye sonesaye > "$BACKUP_DIR/database.sql" 2>/dev/null || true
    fi
    
    log_success "State backed up to: $BACKUP_DIR"
}

################################################################################
# Rollback Procedures
################################################################################

rollback_to_deployment() {
    local TARGET_DEPLOYMENT="$1"
    
    if [[ ! -d "$APP_HOME/deployments/$TARGET_DEPLOYMENT" ]]; then
        log_error "Deployment not found: $TARGET_DEPLOYMENT"
        return 1
    fi
    
    log_info "Rolling back to: $TARGET_DEPLOYMENT"
    
    # Backup current state first
    backup_current_state
    
    # Stop current application
    log_info "Stopping current application..."
    systemctl stop sonesaye || true
    
    # Update symlink
    log_info "Updating deployment symlink..."
    ln -sfn "$APP_HOME/deployments/$TARGET_DEPLOYMENT/app" "$APP_HOME/current"
    
    # Start application
    log_info "Starting application..."
    systemctl start sonesaye
    
    # Wait for application to be ready
    log_info "Waiting for application to be ready..."
    sleep 5
    
    # Check health
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Application is healthy"
    else
        log_warn "Application health check failed"
    fi
    
    # Reload Nginx
    log_info "Reloading Nginx..."
    systemctl reload nginx
    
    log_success "Rollback complete"
}

rollback_to_previous() {
    log_info "Rolling back to previous deployment..."
    
    PREVIOUS=$(get_previous_deployment)
    
    if [[ -z "$PREVIOUS" ]]; then
        log_error "No previous deployment found"
        return 1
    fi
    
    rollback_to_deployment "$PREVIOUS"
}

rollback_to_specific() {
    local DEPLOYMENT="$1"
    
    rollback_to_deployment "$DEPLOYMENT"
}

################################################################################
# Database Rollback
################################################################################

rollback_database() {
    local BACKUP_FILE="$1"
    
    if [[ ! -f "$BACKUP_FILE" ]]; then
        log_error "Backup file not found: $BACKUP_FILE"
        return 1
    fi
    
    log_warn "Rolling back database from: $BACKUP_FILE"
    log_warn "This will OVERWRITE the current database!"
    
    read -p "Are you sure? (yes/no): " CONFIRM
    
    if [[ "$CONFIRM" != "yes" ]]; then
        log_info "Database rollback cancelled"
        return 0
    fi
    
    log_info "Restoring database..."
    
    # Drop current database
    sudo -u postgres psql << EOF
DROP DATABASE IF EXISTS sonesaye;
CREATE DATABASE sonesaye OWNER sonesaye;
EOF
    
    # Restore from backup
    sudo -u postgres psql -d sonesaye < "$BACKUP_FILE"
    
    log_success "Database restored"
}

################################################################################
# Cleanup Old Deployments
################################################################################

cleanup_old_deployments() {
    log_info "Cleaning up old deployments..."
    
    KEEP_COUNT=5
    DEPLOYMENT_COUNT=$(ls -1 "$APP_HOME/deployments" | wc -l)
    
    if [[ $DEPLOYMENT_COUNT -gt $KEEP_COUNT ]]; then
        REMOVE_COUNT=$((DEPLOYMENT_COUNT - KEEP_COUNT))
        
        log_warn "Removing $REMOVE_COUNT old deployments (keeping last $KEEP_COUNT)..."
        
        ls -t1 "$APP_HOME/deployments" | tail -n $REMOVE_COUNT | while read DEPLOYMENT; do
            log_info "Removing: $DEPLOYMENT"
            rm -rf "$APP_HOME/deployments/$DEPLOYMENT"
        done
        
        log_success "Cleanup complete"
    else
        log_info "No cleanup needed (current: $DEPLOYMENT_COUNT, keep: $KEEP_COUNT)"
    fi
}

################################################################################
# Health Check After Rollback
################################################################################

verify_rollback() {
    log_info "Verifying rollback..."
    
    echo ""
    echo "=== Application Status ==="
    systemctl status sonesaye --no-pager | grep Active || true
    
    echo ""
    echo "=== Health Check ==="
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Application is healthy"
    else
        log_error "Application health check failed"
    fi
    
    echo ""
    echo "=== Current Deployment ==="
    CURRENT=$(get_current_deployment)
    echo "Deployment: $(basename $CURRENT)"
    
    echo ""
    echo "=== Recent Logs ==="
    journalctl -u sonesaye -n 10 --no-pager 2>/dev/null || true
}

################################################################################
# Main Menu
################################################################################

show_menu() {
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║   Sonesaye Social Platform - Rollback Script                  ║"
    echo "║   Target: 209.97.170.74                                      ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    echo "Options:"
    echo "  1) Rollback to previous deployment"
    echo "  2) Rollback to specific deployment"
    echo "  3) List available deployments"
    echo "  4) Cleanup old deployments"
    echo "  5) Verify current deployment"
    echo "  6) Exit"
    echo ""
}

main() {
    check_root
    
    while true; do
        show_menu
        read -p "Select option (1-6): " OPTION
        
        case $OPTION in
            1)
                rollback_to_previous
                verify_rollback
                ;;
            2)
                list_deployments
                read -p "Enter deployment name to rollback to: " DEPLOYMENT
                rollback_to_specific "$DEPLOYMENT"
                verify_rollback
                ;;
            3)
                list_deployments
                ;;
            4)
                cleanup_old_deployments
                ;;
            5)
                verify_rollback
                ;;
            6)
                log_info "Exiting"
                exit 0
                ;;
            *)
                log_error "Invalid option"
                ;;
        esac
        
        echo ""
        read -p "Press Enter to continue..."
    done
}

main "$@"
