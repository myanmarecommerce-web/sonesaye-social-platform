#!/bin/bash

################################################################################
# SONESAYE DIGITALOCEAN AUTOMATED DEPLOYMENT SCRIPT
# 
# Usage: bash deploy-digitalocean.sh
# 
# This script automates the complete deployment of Sonesaye to DigitalOcean
# Prerequisites: Run this on your DigitalOcean server as root
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
REPO_URL="https://github.com/[OWNER]/sonesaye.git"
APP_DIR="/opt/sonesaye"
DOMAIN="www.sonesaye.com"
EMAIL="admin@sonesaye.com"

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}SONESAYE DIGITALOCEAN DEPLOYMENT${NC}"
echo -e "${GREEN}========================================${NC}"

# Function to print status
print_status() {
    echo -e "${YELLOW}[*]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

# 1. Update system
print_status "Updating system packages..."
apt-get update
apt-get upgrade -y
print_success "System updated"

# 2. Install Docker
print_status "Installing Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    usermod -aG docker root
    print_success "Docker installed"
else
    print_success "Docker already installed"
fi

# 3. Install Docker Compose
print_status "Installing Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    print_success "Docker Compose installed"
else
    print_success "Docker Compose already installed"
fi

# 4. Install Nginx
print_status "Installing Nginx..."
apt-get install -y nginx
systemctl enable nginx
print_success "Nginx installed"

# 5. Install Certbot for SSL
print_status "Installing Certbot..."
apt-get install -y certbot python3-certbot-nginx
print_success "Certbot installed"

# 6. Clone repository
print_status "Cloning Sonesaye repository..."
if [ -d "$APP_DIR" ]; then
    print_status "Repository already exists, pulling latest changes..."
    cd "$APP_DIR"
    git pull origin main
else
    git clone "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
    print_success "Repository cloned"
fi

# 7. Create .env.production file
print_status "Creating .env.production file..."
if [ ! -f "$APP_DIR/.env.production" ]; then
    cp "$APP_DIR/DEPLOYMENT_ENV_TEMPLATE.env" "$APP_DIR/.env.production"
    print_status "Please edit .env.production with your actual values:"
    print_status "nano $APP_DIR/.env.production"
    print_error "DEPLOYMENT PAUSED: Edit .env.production and run this script again"
    exit 1
else
    print_success ".env.production already exists"
fi

# 8. Build Docker images
print_status "Building Docker images..."
cd "$APP_DIR"
docker-compose build
print_success "Docker images built"

# 9. Start Docker containers
print_status "Starting Docker containers..."
docker-compose up -d
print_success "Docker containers started"

# 10. Verify app is running
print_status "Verifying app is running..."
sleep 5
if curl -s http://localhost:3000 > /dev/null; then
    print_success "App is running on port 3000"
else
    print_error "App failed to start. Check logs: docker-compose logs"
    exit 1
fi

# 11. Configure Nginx reverse proxy
print_status "Configuring Nginx reverse proxy..."
cat > /etc/nginx/sites-available/sonesaye << 'EOF'
server {
    listen 80;
    server_name www.sonesaye.com sonesaye.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

ln -sf /etc/nginx/sites-available/sonesaye /etc/nginx/sites-enabled/sonesaye
rm -f /etc/nginx/sites-enabled/default

# Test Nginx configuration
if nginx -t; then
    systemctl restart nginx
    print_success "Nginx configured and restarted"
else
    print_error "Nginx configuration error"
    exit 1
fi

# 12. Setup SSL certificate
print_status "Setting up SSL certificate with Let's Encrypt..."
certbot certonly --nginx -d www.sonesaye.com -d sonesaye.com --non-interactive --agree-tos -m "$EMAIL" --redirect

# Update Nginx to use SSL
cat > /etc/nginx/sites-available/sonesaye << 'EOF'
server {
    listen 80;
    server_name www.sonesaye.com sonesaye.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name www.sonesaye.com sonesaye.com;

    ssl_certificate /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/www.sonesaye.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

systemctl restart nginx
print_success "SSL certificate installed"

# 13. Setup auto-renewal for SSL
print_status "Setting up SSL auto-renewal..."
systemctl enable certbot.timer
systemctl start certbot.timer
print_success "SSL auto-renewal configured"

# 14. Verify deployment
print_status "Verifying deployment..."
sleep 3

if curl -s https://www.sonesaye.com > /dev/null 2>&1; then
    print_success "HTTPS is working!"
else
    print_status "HTTPS check: Please verify manually"
fi

# 15. Display status
print_status "Checking Docker containers..."
docker-compose ps

# 16. Display logs
print_status "Recent application logs:"
docker-compose logs --tail=20

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}DEPLOYMENT COMPLETE!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${GREEN}✓ Docker containers running${NC}"
echo -e "${GREEN}✓ Nginx reverse proxy configured${NC}"
echo -e "${GREEN}✓ SSL certificate installed${NC}"
echo -e "${GREEN}✓ Auto-renewal enabled${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Verify www.sonesaye.com is accessible"
echo "2. Check Cloudflare DNS settings (should point to 128.199.141.246)"
echo "3. Monitor logs: docker-compose logs -f"
echo "4. Check app health: curl https://www.sonesaye.com"
echo ""
echo -e "${YELLOW}Useful commands:${NC}"
echo "- View logs: docker-compose logs -f"
echo "- Restart app: docker-compose restart"
echo "- Stop app: docker-compose down"
echo "- Start app: docker-compose up -d"
echo "- SSH into container: docker-compose exec app bash"
echo ""
