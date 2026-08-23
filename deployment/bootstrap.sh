#!/bin/bash

################################################################################
# Sonesaye Social Platform - Server Bootstrap Script
# Target: 209.97.170.74 (Ubuntu 24.04 LTS)
# Purpose: Install and configure all system dependencies
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SERVER_IP="209.97.170.74"
DOMAIN="www.sonesaye.com"
APP_USER="deploy"
APP_GROUP="deploy"
APP_HOME="/opt/sonesaye"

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

check_os() {
    if [[ ! -f /etc/os-release ]]; then
        log_error "Cannot determine OS"
        exit 1
    fi
    
    . /etc/os-release
    if [[ "$ID" != "ubuntu" ]]; then
        log_error "This script is designed for Ubuntu only"
        exit 1
    fi
    
    log_success "Running on Ubuntu $VERSION_ID"
}

################################################################################
# System Updates
################################################################################

update_system() {
    log_info "Updating system packages..."
    apt-get update
    apt-get upgrade -y
    apt-get autoremove -y
    apt-get autoclean -y
    log_success "System updated"
}

################################################################################
# Essential Tools
################################################################################

install_essential_tools() {
    log_info "Installing essential tools..."
    
    apt-get install -y \
        build-essential \
        curl \
        wget \
        git \
        htop \
        net-tools \
        vim \
        nano \
        unzip \
        zip \
        tar \
        gzip \
        openssl \
        ca-certificates \
        apt-transport-https \
        software-properties-common \
        lsb-release \
        gnupg \
        jq \
        ufw
    
    log_success "Essential tools installed"
}

################################################################################
# Node.js Installation
################################################################################

install_nodejs() {
    log_info "Installing Node.js LTS (22.x)..."
    
    # Add NodeSource repository
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    
    apt-get install -y nodejs
    
    # Verify installation
    NODE_VERSION=$(node -v)
    NPM_VERSION=$(npm -v)
    
    log_success "Node.js $NODE_VERSION installed"
    log_success "npm $NPM_VERSION installed"
    
    # Install pnpm globally
    npm install -g pnpm
    PNPM_VERSION=$(pnpm -v)
    log_success "pnpm $PNPM_VERSION installed"
}

################################################################################
# PostgreSQL Installation
################################################################################

install_postgresql() {
    log_info "Installing PostgreSQL..."
    
    # Add PostgreSQL repository
    sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
    wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | apt-key add -
    
    apt-get update
    apt-get install -y postgresql postgresql-contrib
    
    # Start and enable PostgreSQL
    systemctl start postgresql
    systemctl enable postgresql
    
    PG_VERSION=$(sudo -u postgres psql --version)
    log_success "$PG_VERSION installed"
}

################################################################################
# Redis Installation
################################################################################

install_redis() {
    log_info "Installing Redis..."
    
    apt-get install -y redis-server
    
    # Start and enable Redis
    systemctl start redis-server
    systemctl enable redis-server
    
    REDIS_VERSION=$(redis-server --version)
    log_success "$REDIS_VERSION installed"
}

################################################################################
# Nginx Installation
################################################################################

install_nginx() {
    log_info "Installing Nginx..."
    
    apt-get install -y nginx
    
    # Start and enable Nginx
    systemctl start nginx
    systemctl enable nginx
    
    NGINX_VERSION=$(nginx -v 2>&1)
    log_success "$NGINX_VERSION installed"
}

################################################################################
# Certbot Installation (Let's Encrypt)
################################################################################

install_certbot() {
    log_info "Installing Certbot for SSL/TLS..."
    
    apt-get install -y certbot python3-certbot-nginx
    
    log_success "Certbot installed"
}

################################################################################
# Docker Installation
################################################################################

install_docker() {
    log_info "Installing Docker..."
    
    # Add Docker repository
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
    
    # Install Docker Compose standalone
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    
    # Start and enable Docker
    systemctl start docker
    systemctl enable docker
    
    DOCKER_VERSION=$(docker --version)
    COMPOSE_VERSION=$(docker-compose --version)
    log_success "$DOCKER_VERSION installed"
    log_success "$COMPOSE_VERSION installed"
}

################################################################################
# PM2 Installation
################################################################################

install_pm2() {
    log_info "Installing PM2..."
    
    npm install -g pm2
    
    # Enable PM2 startup
    pm2 startup -u root --hp /root
    
    PM2_VERSION=$(pm2 -v)
    log_success "PM2 $PM2_VERSION installed"
}

################################################################################
# User and Directory Setup
################################################################################

setup_users_and_directories() {
    log_info "Setting up deployment user and directories..."
    
    # Create deployment user if it doesn't exist
    if ! id "$APP_USER" &>/dev/null; then
        useradd -m -s /bin/bash "$APP_USER"
        log_success "Created user: $APP_USER"
    else
        log_warn "User $APP_USER already exists"
    fi
    
    # Add user to docker group
    usermod -aG docker "$APP_USER"
    
    # Create application directories
    mkdir -p "$APP_HOME"/{current,deployments,backups,logs}
    chown -R "$APP_USER:$APP_GROUP" "$APP_HOME"
    chmod 755 "$APP_HOME"
    
    log_success "Directories created: $APP_HOME"
}

################################################################################
# Firewall Configuration
################################################################################

configure_firewall() {
    log_info "Configuring firewall..."
    
    # Enable UFW
    ufw --force enable
    
    # Set default policies
    ufw default deny incoming
    ufw default allow outgoing
    
    # Allow SSH
    ufw allow 22/tcp
    
    # Allow HTTP
    ufw allow 80/tcp
    
    # Allow HTTPS
    ufw allow 443/tcp
    
    log_success "Firewall configured"
}

################################################################################
# System Limits
################################################################################

configure_system_limits() {
    log_info "Configuring system limits..."
    
    # Increase file descriptors
    cat >> /etc/security/limits.conf << EOF

# Sonesaye Application Limits
$APP_USER soft nofile 65536
$APP_USER hard nofile 65536
$APP_USER soft nproc 65536
$APP_USER hard nproc 65536
EOF
    
    log_success "System limits configured"
}

################################################################################
# Swap Configuration
################################################################################

configure_swap() {
    log_info "Checking swap configuration..."
    
    SWAP_SIZE=$(free -h | grep Swap | awk '{print $2}')
    
    if [[ "$SWAP_SIZE" == "0B" ]]; then
        log_warn "No swap detected, creating 2GB swap file..."
        
        fallocate -l 2G /swapfile
        chmod 600 /swapfile
        mkswap /swapfile
        swapon /swapfile
        
        echo "/swapfile none swap sw 0 0" >> /etc/fstab
        
        log_success "Swap configured (2GB)"
    else
        log_success "Swap already configured: $SWAP_SIZE"
    fi
}

################################################################################
# Kernel Tuning
################################################################################

tune_kernel() {
    log_info "Tuning kernel parameters..."
    
    cat >> /etc/sysctl.conf << EOF

# Sonesaye Kernel Tuning
net.core.somaxconn = 65535
net.ipv4.tcp_max_syn_backlog = 65535
net.ipv4.ip_local_port_range = 1024 65535
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_fin_timeout = 30
EOF
    
    sysctl -p > /dev/null
    
    log_success "Kernel parameters tuned"
}

################################################################################
# Verification
################################################################################

verify_installation() {
    log_info "Verifying installation..."
    
    echo ""
    echo "=== System Information ==="
    uname -a
    
    echo ""
    echo "=== Node.js ==="
    node -v
    npm -v
    pnpm -v
    
    echo ""
    echo "=== PostgreSQL ==="
    sudo -u postgres psql --version
    
    echo ""
    echo "=== Redis ==="
    redis-server --version
    
    echo ""
    echo "=== Nginx ==="
    nginx -v 2>&1
    
    echo ""
    echo "=== Docker ==="
    docker --version
    docker-compose --version
    
    echo ""
    echo "=== PM2 ==="
    pm2 -v
    
    echo ""
    echo "=== Services Status ==="
    systemctl status postgresql --no-pager | grep Active
    systemctl status redis-server --no-pager | grep Active
    systemctl status nginx --no-pager | grep Active
    systemctl status docker --no-pager | grep Active
    
    log_success "All installations verified"
}

################################################################################
# Main Execution
################################################################################

main() {
    clear
    
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║   Sonesaye Social Platform - Server Bootstrap Script          ║"
    echo "║   Target: $SERVER_IP                                    ║"
    echo "║   OS: Ubuntu 24.04 LTS                                       ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    
    check_root
    check_os
    
    log_info "Starting server bootstrap..."
    echo ""
    
    update_system
    install_essential_tools
    install_nodejs
    install_postgresql
    install_redis
    install_nginx
    install_certbot
    install_docker
    install_pm2
    setup_users_and_directories
    configure_firewall
    configure_system_limits
    configure_swap
    tune_kernel
    
    echo ""
    verify_installation
    
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║                  ✅ Bootstrap Complete!                        ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    echo "Next steps:"
    echo "1. Run: bash setup-app.sh"
    echo "2. Configure GitHub Secrets"
    echo "3. Push code to GitHub to trigger deployment"
    echo ""
}

main "$@"
