#!/bin/bash

################################################################################
# Sonesaye Social Platform - Application Setup Script
# Target: 209.97.170.74 (Ubuntu 24.04 LTS)
# Purpose: Clone repository, install dependencies, and prepare application
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
GITHUB_REPO="git@github.com:myanmarecommerce-web/sonesaye-social-platform.git"
APP_USER="deploy"
APP_GROUP="deploy"
APP_HOME="/opt/sonesaye"
APP_DIR="$APP_HOME/current"
DOMAIN="www.sonesaye.com"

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

check_user() {
    if [[ $EUID -eq 0 ]]; then
        log_error "This script should NOT be run as root"
        log_info "Run as: sudo -u $APP_USER bash setup-app.sh"
        exit 1
    fi
    
    if [[ $(whoami) != "$APP_USER" ]]; then
        log_error "This script must be run as $APP_USER user"
        exit 1
    fi
}

################################################################################
# Directory Setup
################################################################################

setup_directories() {
    log_info "Setting up application directories..."
    
    # Create deployment directory
    mkdir -p "$APP_HOME/deployments"
    mkdir -p "$APP_HOME/backups"
    mkdir -p "$APP_HOME/logs"
    
    log_success "Directories created"
}

################################################################################
# SSH Key Setup
################################################################################

setup_ssh_keys() {
    log_info "Setting up SSH keys for GitHub..."
    
    SSH_DIR="$HOME/.ssh"
    mkdir -p "$SSH_DIR"
    chmod 700 "$SSH_DIR"
    
    # Check if SSH key exists
    if [[ ! -f "$SSH_DIR/id_ed25519" ]]; then
        log_warn "SSH key not found. Please add your SSH key to $SSH_DIR/"
        log_info "You can generate one with: ssh-keygen -t ed25519 -f $SSH_DIR/id_ed25519"
        return 1
    fi
    
    # Add GitHub to known_hosts
    ssh-keyscan -H github.com >> "$SSH_DIR/known_hosts" 2>/dev/null || true
    
    log_success "SSH keys configured"
}

################################################################################
# Repository Clone
################################################################################

clone_repository() {
    log_info "Cloning repository from GitHub..."
    
    DEPLOYMENT_ID="deploy-$(date +%Y%m%d-%H%M%S)"
    DEPLOY_PATH="$APP_HOME/deployments/$DEPLOYMENT_ID"
    
    mkdir -p "$DEPLOY_PATH"
    cd "$DEPLOY_PATH"
    
    # Clone repository
    git clone "$GITHUB_REPO" app
    cd app
    
    log_success "Repository cloned to $DEPLOY_PATH"
    
    # Update symlink
    ln -sfn "$DEPLOY_PATH/app" "$APP_HOME/current"
    log_success "Current symlink updated"
}

################################################################################
# Dependencies Installation
################################################################################

install_dependencies() {
    log_info "Installing dependencies..."
    
    cd "$APP_DIR"
    
    # Install Node.js dependencies
    pnpm install --frozen-lockfile
    
    log_success "Dependencies installed"
}

################################################################################
# Environment Configuration
################################################################################

setup_environment() {
    log_info "Setting up environment configuration..."
    
    ENV_FILE="$APP_DIR/.env"
    ENV_TEMPLATE="$APP_DIR/.env.example"
    
    # Create .env from template if it exists
    if [[ -f "$ENV_TEMPLATE" ]]; then
        cp "$ENV_TEMPLATE" "$ENV_FILE"
        log_success "Environment file created from template"
    else
        # Create minimal .env
        cat > "$ENV_FILE" << 'EOF'
# Sonesaye Application Configuration
NODE_ENV=production

# Database
DATABASE_URL=postgresql://sonesaye:CHANGE_ME@localhost:5432/sonesaye?sslmode=require

# Authentication
JWT_SECRET=CHANGE_ME_WITH_STRONG_SECRET_32_CHARS_MIN

# Redis
REDIS_URL=redis://:CHANGE_ME@localhost:6379/0

# Application
PORT=3000
HOSTNAME=0.0.0.0

# Logging
LOG_LEVEL=info
EOF
        log_warn "Created minimal .env file - MUST be configured before deployment"
    fi
    
    chmod 600 "$ENV_FILE"
    log_success "Environment file configured: $ENV_FILE"
}

################################################################################
# Database Setup
################################################################################

setup_database() {
    log_info "Setting up PostgreSQL database..."
    
    DB_USER="sonesaye"
    DB_NAME="sonesaye"
    DB_PASSWORD="CHANGE_ME_TO_SECURE_PASSWORD"
    
    # Check if database exists
    if sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
        log_warn "Database '$DB_NAME' already exists"
    else
        log_info "Creating database and user..."
        
        sudo -u postgres psql << PSQL_EOF
CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';
CREATE DATABASE $DB_NAME OWNER $DB_USER;
ALTER DATABASE $DB_NAME SET search_path TO public;
PSQL_EOF
        
        log_success "Database created"
    fi
    
    log_warn "⚠️  Update DATABASE_URL in .env with the correct password"
}

################################################################################
# Redis Configuration
################################################################################

configure_redis() {
    log_info "Configuring Redis..."
    
    REDIS_CONF="/etc/redis/redis.conf"
    REDIS_PASSWORD="CHANGE_ME_TO_SECURE_PASSWORD"
    
    # Check if Redis password is already set
    if grep -q "^requirepass" "$REDIS_CONF"; then
        log_warn "Redis password already configured"
    else
        log_info "Setting Redis password..."
        
        # Backup original config
        sudo cp "$REDIS_CONF" "$REDIS_CONF.bak"
        
        # Add password
        echo "requirepass $REDIS_PASSWORD" | sudo tee -a "$REDIS_CONF" > /dev/null
        
        # Restart Redis
        sudo systemctl restart redis-server
        
        log_success "Redis password configured"
    fi
    
    log_warn "⚠️  Update REDIS_URL in .env with the correct password"
}

################################################################################
# Build Application
################################################################################

build_application() {
    log_info "Building application..."
    
    cd "$APP_DIR"
    
    # Build frontend
    log_info "Building frontend..."
    pnpm run build:client
    
    # Build backend
    log_info "Building backend..."
    pnpm run build:server
    
    log_success "Application built successfully"
}

################################################################################
# Permissions Setup
################################################################################

setup_permissions() {
    log_info "Setting up permissions..."
    
    # Ensure deploy user owns the app directory
    sudo chown -R "$APP_USER:$APP_GROUP" "$APP_HOME"
    
    # Set proper permissions
    sudo chmod -R 755 "$APP_HOME"
    sudo chmod -R 755 "$APP_DIR"
    
    log_success "Permissions configured"
}

################################################################################
# Health Check
################################################################################

health_check() {
    log_info "Verifying setup..."
    
    echo ""
    echo "=== Application Directory ==="
    ls -lh "$APP_HOME/current" | head -5
    
    echo ""
    echo "=== Node.js Version ==="
    node -v
    
    echo ""
    echo "=== pnpm Version ==="
    pnpm -v
    
    echo ""
    echo "=== PostgreSQL Status ==="
    sudo systemctl status postgresql --no-pager | grep Active || true
    
    echo ""
    echo "=== Redis Status ==="
    sudo systemctl status redis-server --no-pager | grep Active || true
    
    echo ""
    echo "=== Environment File ==="
    ls -lh "$APP_DIR/.env"
    
    log_success "Setup verification complete"
}

################################################################################
# Main Execution
################################################################################

main() {
    clear
    
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║   Sonesaye Social Platform - Application Setup Script         ║"
    echo "║   Target: 209.97.170.74                                      ║"
    echo "║   User: $APP_USER                                             ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    
    check_user
    setup_directories
    setup_ssh_keys
    clone_repository
    install_dependencies
    setup_environment
    setup_database
    configure_redis
    build_application
    setup_permissions
    health_check
    
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║                  ✅ Setup Complete!                            ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    echo "⚠️  IMPORTANT: Configure these files before deployment:"
    echo "   1. $APP_DIR/.env"
    echo "      - Set DATABASE_URL with correct password"
    echo "      - Set JWT_SECRET (32+ random characters)"
    echo "      - Set REDIS_URL with correct password"
    echo ""
    echo "Next steps:"
    echo "1. Edit: $APP_DIR/.env"
    echo "2. Configure GitHub Secrets in repository"
    echo "3. Push code to GitHub to trigger automatic deployment"
    echo ""
}

main "$@"
