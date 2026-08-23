#!/bin/bash

################################################################################
# Sonesaye Social Platform - SSL/TLS Setup Script
# Target: 209.97.170.74
# Purpose: Configure Let's Encrypt SSL certificates with auto-renewal
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DOMAIN="www.sonesaye.com"
DOMAIN_ALT="sonesaye.com"
EMAIL="admin@sonesaye.com"
CERT_PATH="/etc/letsencrypt/live/$DOMAIN"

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

check_domain() {
    log_info "Checking domain DNS resolution..."
    
    if ! dig +short "$DOMAIN" @8.8.8.8 | grep -q "209.97.170.74"; then
        log_error "Domain $DOMAIN does not resolve to 209.97.170.74"
        log_info "Please configure DNS records first:"
        log_info "  A record: $DOMAIN -> 209.97.170.74"
        log_info "  A record: $DOMAIN_ALT -> 209.97.170.74"
        exit 1
    fi
    
    log_success "Domain DNS resolution verified"
}

################################################################################
# Certbot Installation & Configuration
################################################################################

setup_certbot() {
    log_info "Setting up Certbot..."
    
    # Check if certbot is installed
    if ! command -v certbot &> /dev/null; then
        log_error "Certbot not found. Please run bootstrap.sh first"
        exit 1
    fi
    
    log_success "Certbot is installed"
}

################################################################################
# Certificate Generation
################################################################################

generate_certificate() {
    log_info "Generating SSL certificate for $DOMAIN..."
    
    # Check if certificate already exists
    if [[ -f "$CERT_PATH/fullchain.pem" ]]; then
        log_warn "Certificate already exists at $CERT_PATH"
        log_info "To renew, run: certbot renew --force-renewal"
        return 0
    fi
    
    # Create certbot directory
    mkdir -p /var/www/certbot
    
    # Generate certificate using standalone mode first (Nginx must be stopped)
    log_info "Stopping Nginx temporarily..."
    systemctl stop nginx || true
    
    log_info "Requesting certificate from Let's Encrypt..."
    certbot certonly \
        --standalone \
        --agree-tos \
        --no-eff-email \
        --email "$EMAIL" \
        -d "$DOMAIN" \
        -d "$DOMAIN_ALT" \
        --non-interactive
    
    log_success "Certificate generated successfully"
    
    # Restart Nginx
    log_info "Restarting Nginx..."
    systemctl start nginx
}

################################################################################
# Nginx Configuration
################################################################################

configure_nginx() {
    log_info "Configuring Nginx for SSL..."
    
    NGINX_CONF="/etc/nginx/sites-available/sonesaye"
    NGINX_ENABLED="/etc/nginx/sites-enabled/sonesaye"
    
    # Backup existing config if it exists
    if [[ -f "$NGINX_CONF" ]]; then
        cp "$NGINX_CONF" "$NGINX_CONF.bak"
        log_info "Backed up existing Nginx config"
    fi
    
    # Copy our nginx config
    cp /opt/sonesaye/current/nginx.conf "$NGINX_CONF"
    
    # Enable site
    ln -sf "$NGINX_CONF" "$NGINX_ENABLED"
    
    # Remove default site
    rm -f /etc/nginx/sites-enabled/default
    
    # Test Nginx configuration
    if ! nginx -t; then
        log_error "Nginx configuration test failed"
        exit 1
    fi
    
    log_success "Nginx configured"
    
    # Reload Nginx
    systemctl reload nginx
    log_success "Nginx reloaded"
}

################################################################################
# Auto-Renewal Setup
################################################################################

setup_auto_renewal() {
    log_info "Setting up automatic certificate renewal..."
    
    # Create renewal hook script
    RENEWAL_HOOK="/etc/letsencrypt/renewal-hooks/post/nginx-reload.sh"
    mkdir -p /etc/letsencrypt/renewal-hooks/post
    
    cat > "$RENEWAL_HOOK" << 'EOF'
#!/bin/bash
systemctl reload nginx
EOF
    
    chmod +x "$RENEWAL_HOOK"
    
    # Enable certbot renewal timer
    systemctl enable certbot.timer
    systemctl start certbot.timer
    
    log_success "Auto-renewal configured"
    
    # Test renewal (dry-run)
    log_info "Testing certificate renewal (dry-run)..."
    certbot renew --dry-run --quiet
    
    log_success "Renewal test passed"
}

################################################################################
# Certificate Verification
################################################################################

verify_certificate() {
    log_info "Verifying SSL certificate..."
    
    echo ""
    echo "=== Certificate Information ==="
    openssl x509 -in "$CERT_PATH/fullchain.pem" -text -noout | grep -E "(Subject:|Issuer:|Not Before|Not After|Public-Key)"
    
    echo ""
    echo "=== Certificate Validity ==="
    EXPIRY=$(openssl x509 -in "$CERT_PATH/fullchain.pem" -noout -dates | grep notAfter | cut -d= -f2)
    echo "Expires: $EXPIRY"
    
    echo ""
    echo "=== Testing HTTPS Connection ==="
    curl -s -I https://"$DOMAIN" | head -5
    
    log_success "Certificate verification complete"
}

################################################################################
# Security Headers
################################################################################

setup_security_headers() {
    log_info "Configuring security headers..."
    
    # Headers are already in nginx.conf
    # Just verify they're present
    
    if grep -q "Strict-Transport-Security" /etc/nginx/sites-available/sonesaye; then
        log_success "Security headers configured"
    else
        log_warn "Security headers not found in Nginx config"
    fi
}

################################################################################
# Main Execution
################################################################################

main() {
    clear
    
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║   Sonesaye Social Platform - SSL/TLS Setup Script             ║"
    echo "║   Domain: $DOMAIN                                      ║"
    echo "║   Target: 209.97.170.74                                      ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    
    check_root
    setup_certbot
    check_domain
    generate_certificate
    configure_nginx
    setup_auto_renewal
    setup_security_headers
    verify_certificate
    
    echo ""
    echo "╔════════════════════════════════════════════════════════════════╗"
    echo "║                  ✅ SSL Setup Complete!                        ║"
    echo "╚════════════════════════════════════════════════════════════════╝"
    echo ""
    echo "Certificate Details:"
    echo "  Path: $CERT_PATH"
    echo "  Domain: $DOMAIN"
    echo "  Alt Domain: $DOMAIN_ALT"
    echo "  Auto-renewal: Enabled"
    echo ""
    echo "Next steps:"
    echo "1. Test HTTPS: curl https://$DOMAIN"
    echo "2. Check certificate: openssl s_client -connect $DOMAIN:443"
    echo "3. Monitor renewal: systemctl status certbot.timer"
    echo ""
    echo "Certificate renewal will happen automatically 30 days before expiry."
    echo ""
}

main "$@"
