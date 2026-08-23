# Sonesaye Social Platform - Server Bootstrap Package

Complete production-ready bootstrap package for deploying Sonesaye to server **68.183.189.220**.

## Package Contents

### 1. **bootstrap.sh** (System Setup)
Installs and configures all system dependencies on a fresh Ubuntu 24.04 LTS server.

**Installs:**
- Node.js 22.x LTS
- npm & pnpm
- PostgreSQL 15+
- Redis 7.0+
- Nginx
- Certbot (Let's Encrypt)
- Docker & Docker Compose
- PM2 (process manager)
- Essential development tools

**Configures:**
- Firewall (UFW)
- System limits
- Swap (if needed)
- Kernel parameters
- User and directory setup

**Usage:**
```bash
# On production server (as root)
bash bootstrap.sh
```

**Time:** ~10-15 minutes

---

### 2. **setup-app.sh** (Application Deployment)
Clones the GitHub repository, installs dependencies, and prepares the application.

**Tasks:**
- Clone from GitHub repository
- Install Node.js dependencies
- Create environment configuration
- Setup PostgreSQL database
- Configure Redis
- Build frontend and backend
- Set proper permissions

**Usage:**
```bash
# On production server (as deploy user)
sudo -u deploy bash setup-app.sh
```

**Time:** ~5-10 minutes

---

### 3. **sonesaye.service** (Systemd Service)
Systemd service file for managing the Sonesaye application.

**Features:**
- Automatic restart on failure
- Health checks
- Resource limits
- Logging to journalctl
- Process management

**Installation:**
```bash
# Copy to systemd directory
sudo cp sonesaye.service /etc/systemd/system/

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable sonesaye
sudo systemctl start sonesaye
```

**Commands:**
```bash
# Check status
sudo systemctl status sonesaye

# View logs
sudo journalctl -u sonesaye -f

# Restart
sudo systemctl restart sonesaye
```

---

### 4. **nginx.conf** (Reverse Proxy)
Nginx configuration for reverse proxy, SSL/TLS, and security headers.

**Features:**
- HTTP to HTTPS redirect
- SSL/TLS with Let's Encrypt
- Rate limiting
- Security headers (HSTS, CSP, etc.)
- Gzip compression
- WebSocket support
- Static asset caching
- API rate limiting

**Installation:**
```bash
# Copy to Nginx sites-available
sudo cp nginx.conf /etc/nginx/sites-available/sonesaye

# Enable site
sudo ln -s /etc/nginx/sites-available/sonesaye /etc/nginx/sites-enabled/sonesaye

# Remove default site
sudo rm -f /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

### 5. **setup-ssl.sh** (SSL/TLS Setup)
Configures Let's Encrypt SSL certificates with automatic renewal.

**Features:**
- Automatic certificate generation
- Domain verification
- Auto-renewal setup
- Security headers
- HTTPS verification

**Usage:**
```bash
# On production server (as root)
bash setup-ssl.sh
```

**Prerequisites:**
- Domain DNS must be configured to point to 68.183.189.220
- Nginx must be installed

**Time:** ~5 minutes

---

### 6. **health-check.sh** (Monitoring)
Comprehensive health check script for monitoring application and system status.

**Checks:**
- Application running status
- Health endpoint response
- HTTPS connectivity
- Service status (Nginx, PostgreSQL, Redis, Docker)
- CPU, memory, disk usage
- Network connectivity
- DNS resolution
- Recent error logs
- Deployment status
- Backup status

**Usage:**
```bash
# Run health checks
bash health-check.sh

# Run periodically (cron)
*/5 * * * * /opt/sonesaye/health-check.sh >> /var/log/sonesaye-health.log 2>&1
```

**Output:**
- Color-coded status (✅ success, ⚠️ warning, ❌ error)
- Summary report
- Detailed metrics

---

### 7. **rollback.sh** (Emergency Recovery)
Emergency rollback script for reverting to previous deployments.

**Features:**
- List available deployments
- Rollback to previous deployment
- Rollback to specific deployment
- Backup current state before rollback
- Database rollback capability
- Cleanup old deployments
- Health verification after rollback

**Usage:**
```bash
# Interactive menu
sudo bash rollback.sh

# Options:
# 1) Rollback to previous deployment
# 2) Rollback to specific deployment
# 3) List available deployments
# 4) Cleanup old deployments
# 5) Verify current deployment
# 6) Exit
```

---

## Deployment Workflow

### Step 1: Bootstrap System (One-time)

```bash
# SSH into production server
ssh root@68.183.189.220

# Run bootstrap script
bash bootstrap.sh

# This will:
# - Update Ubuntu
# - Install all dependencies
# - Configure firewall
# - Setup users and directories
# - Verify installation
```

**Time:** ~15 minutes

---

### Step 2: Setup Application

```bash
# Switch to deploy user
sudo -u deploy bash setup-app.sh

# This will:
# - Clone GitHub repository
# - Install dependencies
# - Create environment configuration
# - Setup database
# - Build application
```

**Time:** ~10 minutes

---

### Step 3: Configure Environment

```bash
# Edit environment file
sudo nano /opt/sonesaye/current/.env

# Update these values:
# - DATABASE_URL (PostgreSQL connection)
# - JWT_SECRET (random 32+ character string)
# - REDIS_URL (Redis connection)
```

---

### Step 4: Setup SSL/TLS

```bash
# Ensure domain DNS is configured
# Then run SSL setup
sudo bash setup-ssl.sh

# This will:
# - Generate Let's Encrypt certificate
# - Configure Nginx for HTTPS
# - Setup auto-renewal
# - Verify certificate
```

**Time:** ~5 minutes

---

### Step 5: Verify Deployment

```bash
# Run health checks
bash health-check.sh

# Check application status
sudo systemctl status sonesaye

# View application logs
sudo journalctl -u sonesaye -f

# Test HTTPS
curl https://www.sonesaye.com/health
```

---

## Directory Structure

After bootstrap and setup, the server will have:

```
/opt/sonesaye/
├── current/                          # Symlink to active deployment
│   ├── app/                          # Application code
│   ├── dist/                         # Built application
│   ├── .env                          # Environment variables
│   └── node_modules/                 # Dependencies
├── deployments/
│   ├── deploy-20260626-120000-abc1234/
│   │   ├── app/                      # Application snapshot
│   │   └── .env                      # Environment snapshot
│   └── deploy-20260626-110000-xyz9876/
├── backups/
│   ├── 20260626-120000/
│   │   ├── app/                      # Application backup
│   │   └── database.sql              # Database backup
│   └── rollback-20260626-120000/
└── logs/
    ├── app.log
    ├── nginx/
    └── postgresql/
```

---

## Configuration Files

### Environment Variables (.env)

```bash
# Database
DATABASE_URL=postgresql://sonesaye:PASSWORD@localhost:5432/sonesaye?sslmode=require

# Authentication
JWT_SECRET=CHANGE_ME_WITH_STRONG_SECRET_32_CHARS_MIN

# Redis
REDIS_URL=redis://:PASSWORD@localhost:6379/0

# Application
NODE_ENV=production
PORT=3000
HOSTNAME=0.0.0.0
```

### Nginx Configuration

Located at: `/etc/nginx/sites-available/sonesaye`

Key features:
- HTTP → HTTPS redirect
- SSL/TLS with Let's Encrypt
- Rate limiting
- Security headers
- Reverse proxy to Node.js

### Systemd Service

Located at: `/etc/systemd/system/sonesaye.service`

Key features:
- Auto-restart on failure
- Health checks
- Resource limits
- Logging

---

## Monitoring & Maintenance

### Health Checks

```bash
# Run manual health check
bash health-check.sh

# Setup automated health checks (cron)
sudo crontab -e

# Add this line:
*/5 * * * * /opt/sonesaye/health-check.sh >> /var/log/sonesaye-health.log 2>&1
```

### View Logs

```bash
# Application logs
sudo journalctl -u sonesaye -f

# Nginx access logs
sudo tail -f /var/log/nginx/sonesaye_access.log

# Nginx error logs
sudo tail -f /var/log/nginx/sonesaye_error.log

# PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql.log
```

### Database Maintenance

```bash
# Connect to PostgreSQL
sudo -u postgres psql -d sonesaye

# Backup database
sudo -u postgres pg_dump sonesaye > /opt/sonesaye/backups/manual-backup.sql

# Restore database
sudo -u postgres psql sonesaye < /opt/sonesaye/backups/manual-backup.sql
```

---

## Emergency Procedures

### Application Crash

```bash
# Check status
sudo systemctl status sonesaye

# View recent logs
sudo journalctl -u sonesaye -n 50

# Restart application
sudo systemctl restart sonesaye

# If restart fails, rollback
sudo bash rollback.sh
```

### Database Issues

```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql

# Check database connectivity
sudo -u postgres psql -d sonesaye -c "SELECT 1"
```

### Disk Space Issues

```bash
# Check disk usage
df -h

# Clean old deployments
sudo bash rollback.sh
# Select option 4: Cleanup old deployments

# Clean old backups
sudo find /opt/sonesaye/backups -mtime +30 -delete

# Clean logs
sudo journalctl --vacuum=30d
```

### Rollback to Previous Deployment

```bash
# Interactive rollback
sudo bash rollback.sh

# Or rollback automatically
sudo bash rollback.sh << EOF
1
EOF
```

---

## Security Considerations

### SSH Access

```bash
# Only allow SSH key authentication
sudo nano /etc/ssh/sshd_config

# Set these options:
PasswordAuthentication no
PubkeyAuthentication yes
PermitRootLogin no
```

### Firewall

```bash
# Check firewall status
sudo ufw status

# Allow only necessary ports
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
```

### SSL/TLS

```bash
# Check certificate expiry
sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -noout -dates

# Auto-renewal is configured
sudo systemctl status certbot.timer
```

---

## Troubleshooting

### Application won't start

```bash
# Check logs
sudo journalctl -u sonesaye -n 100

# Check environment variables
cat /opt/sonesaye/current/.env

# Check database connectivity
sudo -u postgres psql -d sonesaye -c "SELECT 1"

# Check Redis connectivity
redis-cli ping
```

### HTTPS not working

```bash
# Check Nginx configuration
sudo nginx -t

# Check certificate
sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -text -noout

# Check Nginx logs
sudo tail -f /var/log/nginx/sonesaye_error.log
```

### High CPU/Memory usage

```bash
# Check process usage
top -b -n 1 | head -20

# Check Node.js process
ps aux | grep node

# Restart application
sudo systemctl restart sonesaye
```

---

## Next Steps

1. **Run bootstrap.sh** on production server
2. **Run setup-app.sh** to deploy application
3. **Configure .env** with correct credentials
4. **Run setup-ssl.sh** to setup HTTPS
5. **Run health-check.sh** to verify everything
6. **Configure GitHub Secrets** for automatic deployment
7. **Push code to GitHub** to trigger CI/CD pipeline

---

## Support & Documentation

- **GitHub Repository:** https://github.com/myanmarecommerce-web/sonesaye-social-platform
- **Deployment Architecture:** See DEPLOYMENT_ARCHITECTURE.md
- **Server Requirements:** See SERVER_REQUIREMENTS.md
- **GitHub Secrets:** See GITHUB_SECRETS.md

---

**Status:** ✅ Ready for production deployment

**Target Server:** 68.183.189.220 (Ubuntu 24.04 LTS)

**Estimated Total Time:** ~45 minutes (bootstrap + setup + SSL)
