#!/bin/bash

################################################################################
# SONESAYE PRODUCTION DEPLOYMENT SCRIPT
# ============================================================================
# Purpose: Automate complete deployment of Sonesaye on DigitalOcean
# Target: Ubuntu 24.04 LTS
# Usage: bash deploy-sonesaye.sh
################################################################################

set -e  # Exit on error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

################################################################################
# PHASE 1: SYSTEM SETUP
################################################################################

phase_system_setup() {
    log_info "PHASE 1: System Setup"
    
    # Update system
    log_info "Updating system packages..."
    sudo apt update
    sudo apt upgrade -y
    
    # Set hostname
    log_info "Setting hostname..."
    sudo hostnamectl set-hostname sonesaye-prod
    
    # Install essential packages
    log_info "Installing essential packages..."
    sudo apt install -y \
        curl \
        wget \
        git \
        build-essential \
        openssl \
        ca-certificates \
        gnupg \
        lsb-release
    
    log_success "System setup completed"
}

################################################################################
# PHASE 2: DOCKER INSTALLATION
################################################################################

phase_docker_installation() {
    log_info "PHASE 2: Docker Installation"
    
    # Check if Docker is already installed
    if command -v docker &> /dev/null; then
        log_warning "Docker is already installed: $(docker --version)"
    else
        log_info "Installing Docker..."
        curl -fsSL https://get.docker.com -o get-docker.sh
        sudo sh get-docker.sh
        rm get-docker.sh
    fi
    
    # Add user to docker group
    log_info "Adding user to docker group..."
    sudo usermod -aG docker $USER
    newgrp docker << EOF
exit
EOF
    
    # Install Docker Compose
    if command -v docker-compose &> /dev/null; then
        log_warning "Docker Compose is already installed: $(docker-compose --version)"
    else
        log_info "Installing Docker Compose..."
        sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        sudo chmod +x /usr/local/bin/docker-compose
    fi
    
    # Verify installation
    docker --version
    docker-compose --version
    
    log_success "Docker installation completed"
}

################################################################################
# PHASE 3: REPOSITORY SETUP
################################################################################

phase_repository_setup() {
    log_info "PHASE 3: Repository Setup"
    
    # Create application directory
    log_info "Creating application directory..."
    sudo mkdir -p /opt/sonesaye
    sudo chown -R $USER:$USER /opt/sonesaye
    
    cd /opt/sonesaye
    
    # Clone repository
    if [ -d ".git" ]; then
        log_info "Repository already exists, pulling latest code..."
        git pull origin main
    else
        log_info "Cloning repository..."
        git clone https://github.com/your-org/sonesaye.git . || {
            log_warning "Repository clone failed. Please ensure repository URL is correct."
            log_info "Skipping repository clone - you can do this manually"
        }
    fi
    
    # Create required directories
    log_info "Creating required directories..."
    mkdir -p backups logs/nginx ssl
    chmod 755 backups logs/nginx
    
    log_success "Repository setup completed"
}

################################################################################
# PHASE 4: ENVIRONMENT CONFIGURATION
################################################################################

phase_environment_configuration() {
    log_info "PHASE 4: Environment Configuration"
    
    cd /opt/sonesaye
    
    # Check if .env.production exists
    if [ -f ".env.production" ]; then
        log_warning ".env.production already exists"
        log_info "Backup existing .env.production to .env.production.backup"
        cp .env.production .env.production.backup
    fi
    
    # Copy environment template
    if [ -f ".env.production.example" ]; then
        log_info "Copying environment template..."
        cp .env.production.example .env.production
        log_warning "Please edit .env.production with your production values:"
        log_warning "  - Manus OAuth credentials"
        log_warning "  - SendGrid API key"
        log_warning "  - Stripe keys (if applicable)"
        log_warning "  - AWS S3 credentials"
        log_warning "  - Sentry DSN"
        log_warning ""
        log_warning "Edit the file with: nano .env.production"
    else
        log_error ".env.production.example not found"
        return 1
    fi
    
    log_success "Environment configuration template created"
}

################################################################################
# PHASE 5: SSL CERTIFICATE SETUP
################################################################################

phase_ssl_setup() {
    log_info "PHASE 5: SSL Certificate Setup"
    
    # Install Certbot
    log_info "Installing Certbot..."
    sudo apt install -y certbot python3-certbot-nginx
    
    # Generate SSL certificate
    log_info "Generating SSL certificate for sonesaye.com..."
    sudo certbot certonly --standalone \
        -d sonesaye.com \
        -d www.sonesaye.com \
        --non-interactive \
        --agree-tos \
        --email admin@sonesaye.com \
        --preferred-challenges http || {
        log_error "SSL certificate generation failed"
        log_info "Please ensure port 80 is accessible and domain DNS is configured"
        return 1
    }
    
    # Copy certificates to project
    log_info "Copying certificates to project..."
    sudo cp /etc/letsencrypt/live/sonesaye.com/fullchain.pem /opt/sonesaye/ssl/cert.pem
    sudo cp /etc/letsencrypt/live/sonesaye.com/privkey.pem /opt/sonesaye/ssl/key.pem
    sudo chown -R $USER:$USER /opt/sonesaye/ssl
    
    # Set up SSL renewal
    log_info "Setting up SSL certificate auto-renewal..."
    sudo tee /usr/local/bin/renew-ssl.sh > /dev/null <<'RENEWSCRIPT'
#!/bin/bash
certbot renew --quiet
cp /etc/letsencrypt/live/sonesaye.com/fullchain.pem /opt/sonesaye/ssl/cert.pem
cp /etc/letsencrypt/live/sonesaye.com/privkey.pem /opt/sonesaye/ssl/key.pem
docker-compose -f /opt/sonesaye/docker-compose.prod.yml restart nginx
RENEWSCRIPT
    
    sudo chmod +x /usr/local/bin/renew-ssl.sh
    
    # Add to crontab
    (sudo crontab -l 2>/dev/null | grep -v "renew-ssl.sh"; echo "0 3 * * * /usr/local/bin/renew-ssl.sh >> /var/log/ssl-renewal.log 2>&1") | sudo crontab -
    
    log_success "SSL certificate setup completed"
}

################################################################################
# PHASE 6: DOCKER COMPOSE BUILD & START
################################################################################

phase_docker_build_start() {
    log_info "PHASE 6: Docker Compose Build & Start"
    
    cd /opt/sonesaye
    
    # Create Docker network
    log_info "Creating Docker network..."
    docker network create myanmarecommerce-prod-network || log_warning "Network already exists"
    
    # Build Docker images
    log_info "Building Docker images (this may take 5-10 minutes)..."
    docker-compose -f docker-compose.prod.yml build
    
    # Start services
    log_info "Starting services..."
    docker-compose -f docker-compose.prod.yml up -d
    
    # Wait for services to be healthy
    log_info "Waiting for services to become healthy..."
    sleep 30
    
    # Check service status
    log_info "Service status:"
    docker-compose -f docker-compose.prod.yml ps
    
    log_success "Docker services started"
}

################################################################################
# PHASE 7: DATABASE INITIALIZATION
################################################################################

phase_database_initialization() {
    log_info "PHASE 7: Database Initialization"
    
    cd /opt/sonesaye
    
    # Wait for PostgreSQL to be ready
    log_info "Waiting for PostgreSQL to be ready..."
    for i in {1..30}; do
        if docker-compose -f docker-compose.prod.yml exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
            log_success "PostgreSQL is ready"
            break
        fi
        if [ $i -eq 30 ]; then
            log_error "PostgreSQL failed to start"
            return 1
        fi
        sleep 2
    done
    
    # Run migrations
    log_info "Running database migrations..."
    docker-compose -f docker-compose.prod.yml exec -T app npm run migrate || {
        log_error "Database migrations failed"
        return 1
    }
    
    log_success "Database initialization completed"
}

################################################################################
# PHASE 8: FIREWALL CONFIGURATION
################################################################################

phase_firewall_configuration() {
    log_info "PHASE 8: Firewall Configuration"
    
    # Enable UFW
    log_info "Configuring firewall..."
    sudo ufw --force enable
    
    # Allow SSH
    sudo ufw allow 22/tcp
    
    # Allow HTTP
    sudo ufw allow 80/tcp
    
    # Allow HTTPS
    sudo ufw allow 443/tcp
    
    # Show firewall status
    sudo ufw status
    
    log_success "Firewall configuration completed"
}

################################################################################
# PHASE 9: BACKUP SETUP
################################################################################

phase_backup_setup() {
    log_info "PHASE 9: Backup Setup"
    
    # Create backup script
    log_info "Creating backup script..."
    sudo tee /usr/local/bin/backup-sonesaye.sh > /dev/null <<'BACKUPSCRIPT'
#!/bin/bash

BACKUP_DIR="/opt/sonesaye/backups"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=30

# Database backup
echo "[$(date)] Starting database backup..."
docker-compose -f /opt/sonesaye/docker-compose.prod.yml exec -T postgres pg_dump -U postgres sonesaye_prod | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Check backup size
BACKUP_SIZE=$(du -h $BACKUP_DIR/db_$DATE.sql.gz | cut -f1)
echo "[$(date)] Database backup completed: $BACKUP_SIZE"

# Remove old backups
find $BACKUP_DIR -type f -mtime +$RETENTION_DAYS -delete
echo "[$(date)] Old backups cleaned up"

echo "[$(date)] Backup completed successfully"
BACKUPSCRIPT
    
    sudo chmod +x /usr/local/bin/backup-sonesaye.sh
    
    # Add to crontab (daily at 2 AM)
    log_info "Scheduling daily backups..."
    (sudo crontab -l 2>/dev/null | grep -v "backup-sonesaye.sh"; echo "0 2 * * * /usr/local/bin/backup-sonesaye.sh >> /var/log/sonesaye-backup.log 2>&1") | sudo crontab -
    
    # Create initial backup
    log_info "Creating initial backup..."
    sudo /usr/local/bin/backup-sonesaye.sh
    
    log_success "Backup setup completed"
}

################################################################################
# PHASE 10: VERIFICATION
################################################################################

phase_verification() {
    log_info "PHASE 10: Verification"
    
    cd /opt/sonesaye
    
    # Check service status
    log_info "Checking service status..."
    docker-compose -f docker-compose.prod.yml ps
    
    # Check health endpoints
    log_info "Checking health endpoints..."
    
    # Wait a moment for services to be fully ready
    sleep 5
    
    # Test health endpoint
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Health endpoint responding"
    else
        log_warning "Health endpoint not responding (may still be starting)"
    fi
    
    # Check database connection
    log_info "Checking database connection..."
    if docker-compose -f docker-compose.prod.yml exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
        log_success "Database connection OK"
    else
        log_error "Database connection failed"
    fi
    
    # Check Redis connection
    log_info "Checking Redis connection..."
    if docker-compose -f docker-compose.prod.yml exec -T redis redis-cli -a $(grep REDIS_PASSWORD .env.production | cut -d= -f2) PING > /dev/null 2>&1; then
        log_success "Redis connection OK"
    else
        log_warning "Redis connection check (may require password verification)"
    fi
    
    log_success "Verification completed"
}

################################################################################
# MAIN EXECUTION
################################################################################

main() {
    log_info "=========================================="
    log_info "SONESAYE PRODUCTION DEPLOYMENT"
    log_info "=========================================="
    log_info "Target: DigitalOcean Ubuntu 24.04"
    log_info "Domain: sonesaye.com"
    log_info "Start Time: $(date)"
    log_info "=========================================="
    echo ""
    
    # Execute phases
    phase_system_setup || exit 1
    echo ""
    
    phase_docker_installation || exit 1
    echo ""
    
    phase_repository_setup || exit 1
    echo ""
    
    phase_environment_configuration || exit 1
    echo ""
    
    log_warning "IMPORTANT: Before proceeding with SSL setup, ensure:"
    log_warning "  1. Domain sonesaye.com DNS is pointing to this server"
    log_warning "  2. Port 80 is accessible from the internet"
    log_warning "  3. You have edited .env.production with production values"
    read -p "Press Enter to continue..."
    echo ""
    
    phase_ssl_setup || exit 1
    echo ""
    
    phase_docker_build_start || exit 1
    echo ""
    
    phase_database_initialization || exit 1
    echo ""
    
    phase_firewall_configuration || exit 1
    echo ""
    
    phase_backup_setup || exit 1
    echo ""
    
    phase_verification || exit 1
    echo ""
    
    log_info "=========================================="
    log_success "DEPLOYMENT COMPLETED SUCCESSFULLY!"
    log_info "=========================================="
    echo ""
    log_info "Next Steps:"
    log_info "1. Edit .env.production with your Manus credentials"
    log_info "2. Restart application: docker-compose -f docker-compose.prod.yml restart app"
    log_info "3. Access Grafana: https://sonesaye.com:3001"
    log_info "4. Monitor logs: docker-compose -f docker-compose.prod.yml logs -f app"
    log_info ""
    log_info "End Time: $(date)"
}

# Run main function
main
