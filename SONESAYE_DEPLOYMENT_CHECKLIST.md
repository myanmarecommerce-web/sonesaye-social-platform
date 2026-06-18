# Sonesaye Production Deployment Checklist

**Deployment Date:** June 18, 2026  
**Target:** DigitalOcean Ubuntu 24.04  
**Domain:** sonesaye.com  
**Droplet:** sonesaye-prod (2 vCPU, 4GB RAM, 80GB SSD)

---

## Pre-Deployment Phase

### Infrastructure Setup
- [ ] DigitalOcean account created and verified
- [ ] Droplet created (sonesaye-prod, Ubuntu 24.04, 2vCPU/4GB RAM/80GB SSD)
- [ ] Droplet is running and accessible
- [ ] SSH key configured and tested
- [ ] Droplet IP address noted: `_________________`

### Domain Configuration
- [ ] Domain sonesaye.com registered
- [ ] Domain registrar access available
- [ ] DNS records pointing to DigitalOcean nameservers
- [ ] A record created for sonesaye.com → `_________________` (Droplet IP)
- [ ] A record created for www.sonesaye.com → `_________________` (Droplet IP)
- [ ] DNS propagation verified (nslookup/dig)
- [ ] Domain registrar access credentials saved securely

### Credentials & API Keys
- [ ] Manus OAuth credentials obtained
  - [ ] VITE_APP_ID: `_________________`
  - [ ] BUILT_IN_FORGE_API_KEY: `_________________`
  - [ ] VITE_FRONTEND_FORGE_API_KEY: `_________________`
  - [ ] OWNER_OPEN_ID: `_________________`
- [ ] SendGrid API key obtained: `_________________`
- [ ] Stripe keys obtained (if payments enabled)
  - [ ] Secret Key: `_________________`
  - [ ] Publishable Key: `_________________`
- [ ] AWS S3 credentials obtained
  - [ ] Access Key ID: `_________________`
  - [ ] Secret Access Key: `_________________`
  - [ ] S3 Bucket Name: `_________________`
- [ ] Sentry DSN obtained (if error tracking): `_________________`
- [ ] All credentials stored securely (password manager)

### Deployment Files
- [ ] deploy-sonesaye.sh downloaded
- [ ] verify-sonesaye-deployment.sh downloaded
- [ ] .env.production.sonesaye template downloaded
- [ ] SONESAYE_DEPLOYMENT_STEPS.md reviewed
- [ ] Files transferred to Droplet via SCP

---

## Phase 1: System Setup

- [ ] SSH connection to Droplet established
- [ ] System packages updated (apt update && apt upgrade -y)
- [ ] Hostname set to sonesaye-prod
- [ ] Essential packages installed (curl, wget, git, build-essential, openssl)
- [ ] System time verified (date command)
- [ ] Locale set to en_US.UTF-8

---

## Phase 2: Docker Installation

- [ ] Docker installed successfully (docker --version)
- [ ] Docker daemon running (systemctl status docker)
- [ ] User added to docker group (docker ps works without sudo)
- [ ] Docker Compose installed (docker-compose --version)
- [ ] Docker Compose version >= 2.0
- [ ] Docker network created (myanmarecommerce-prod-network)

---

## Phase 3: Repository Setup

- [ ] Application directory created (/opt/sonesaye)
- [ ] Repository cloned successfully
- [ ] Git history available (git log shows commits)
- [ ] Required directories created:
  - [ ] /opt/sonesaye/backups
  - [ ] /opt/sonesaye/logs/nginx
  - [ ] /opt/sonesaye/ssl
- [ ] Directory permissions correct (user ownership)

---

## Phase 4: Environment Configuration

- [ ] .env.production.example exists in repository
- [ ] .env.production created from template
- [ ] Database credentials configured:
  - [ ] DB_USER: sonesaye_user
  - [ ] DB_PASSWORD: `_________________` (strong password)
  - [ ] DB_NAME: sonesaye_prod
  - [ ] DATABASE_URL: postgresql://sonesaye_user:password@postgres:5432/sonesaye_prod
- [ ] Redis credentials configured:
  - [ ] REDIS_PASSWORD: `_________________` (strong password)
  - [ ] REDIS_URL: redis://:password@redis:6379
- [ ] JWT secrets configured:
  - [ ] JWT_SECRET: `_________________` (32+ chars)
  - [ ] CSRF_SECRET: `_________________` (32+ chars)
- [ ] Manus OAuth configured:
  - [ ] VITE_APP_ID: `_________________`
  - [ ] OAUTH_SERVER_URL: https://api.manus.im
  - [ ] VITE_OAUTH_PORTAL_URL: https://auth.manus.im
  - [ ] BUILT_IN_FORGE_API_KEY: `_________________`
  - [ ] VITE_FRONTEND_FORGE_API_KEY: `_________________`
- [ ] Owner information configured:
  - [ ] OWNER_NAME: Sonesaye
  - [ ] OWNER_OPEN_ID: `_________________`
- [ ] Branding configured:
  - [ ] VITE_APP_TITLE: Sonesaye - Myanmar's Digital Ecosystem
  - [ ] VITE_APP_LOGO: https://sonesaye.com/logo.png
- [ ] Domain security configured:
  - [ ] ALLOWED_ORIGINS: https://sonesaye.com,https://www.sonesaye.com
- [ ] Email service configured:
  - [ ] SENDGRID_API_KEY: `_________________`
  - [ ] SENDGRID_FROM_EMAIL: noreply@sonesaye.com
- [ ] Payment service configured (if applicable):
  - [ ] STRIPE_SECRET_KEY: `_________________`
  - [ ] STRIPE_PUBLISHABLE_KEY: `_________________`
- [ ] AWS S3 configured:
  - [ ] AWS_REGION: ap-southeast-1
  - [ ] AWS_ACCESS_KEY_ID: `_________________`
  - [ ] AWS_SECRET_ACCESS_KEY: `_________________`
  - [ ] AWS_S3_BUCKET: `_________________`
- [ ] Monitoring configured:
  - [ ] SENTRY_DSN: `_________________`
  - [ ] ENABLE_METRICS: true
  - [ ] ENABLE_TRACING: true
- [ ] Grafana password configured:
  - [ ] GRAFANA_PASSWORD: `_________________` (strong password)

---

## Phase 5: SSL Certificate Setup

- [ ] Certbot installed (certbot --version)
- [ ] DNS records verified pointing to Droplet
- [ ] Port 80 accessible from internet (for ACME challenge)
- [ ] SSL certificate generated for sonesaye.com
- [ ] SSL certificate generated for www.sonesaye.com
- [ ] Certificate files copied to /opt/sonesaye/ssl/:
  - [ ] cert.pem (fullchain)
  - [ ] key.pem (private key)
- [ ] Certificate validity verified (openssl x509 -enddate -noout)
- [ ] Certificate CN matches domain (openssl x509 -noout -subject)
- [ ] SSL renewal script created (/usr/local/bin/renew-ssl.sh)
- [ ] Renewal script added to crontab (sudo crontab -l | grep renew-ssl)
- [ ] Renewal script is executable (chmod +x)

---

## Phase 6: Docker Build & Start

- [ ] docker-compose.prod.yml exists and is valid
- [ ] Docker images built successfully:
  - [ ] Main application image
  - [ ] Queue worker image
  - [ ] Nginx image
- [ ] Build completed without errors (check build logs)
- [ ] Docker services started (docker-compose -f docker-compose.prod.yml up -d)
- [ ] All services running (docker-compose -f docker-compose.prod.yml ps):
  - [ ] PostgreSQL (Up - healthy)
  - [ ] Redis (Up - healthy)
  - [ ] App (Up - healthy)
  - [ ] Nginx (Up - healthy)
  - [ ] Prometheus (Up)
  - [ ] Grafana (Up)
  - [ ] Queue Worker (Up)
- [ ] Services have correct resource limits configured
- [ ] Services set to restart: always

---

## Phase 7: Database Initialization

- [ ] PostgreSQL container is healthy (pg_isready)
- [ ] Database sonesaye_prod exists
- [ ] Database user sonesaye_user created
- [ ] Database migrations executed (npm run migrate)
- [ ] Migration status verified (npm run migrate:status)
- [ ] Tables created successfully:
  - [ ] users table exists
  - [ ] posts table exists
  - [ ] products table exists
  - [ ] orders table exists
  - [ ] Other required tables exist
- [ ] Drizzle migrations table populated
- [ ] Database connection working from app container

---

## Phase 8: Firewall Configuration

- [ ] UFW firewall enabled (sudo ufw enable)
- [ ] SSH port allowed (sudo ufw allow 22/tcp)
- [ ] HTTP port allowed (sudo ufw allow 80/tcp)
- [ ] HTTPS port allowed (sudo ufw allow 443/tcp)
- [ ] Firewall status verified (sudo ufw status)
- [ ] Rules show as ALLOW for required ports
- [ ] No unnecessary ports exposed

---

## Phase 9: Backup Setup

- [ ] Backup directory created (/opt/sonesaye/backups)
- [ ] Backup script created (/usr/local/bin/backup-sonesaye.sh)
- [ ] Backup script is executable
- [ ] Backup script added to crontab (daily at 2 AM)
- [ ] Initial backup created successfully
- [ ] Backup file exists and has reasonable size (> 1MB)
- [ ] Backup retention set to 30 days
- [ ] Backup log file created (/var/log/sonesaye-backup.log)

---

## Phase 10: Verification

### Service Health
- [ ] All Docker services running (docker-compose -f docker-compose.prod.yml ps)
- [ ] No services in "Exited" or "Restarting" state
- [ ] Health checks passing for all services

### Database Connectivity
- [ ] PostgreSQL responding (pg_isready)
- [ ] Database sonesaye_prod accessible
- [ ] Tables created and populated
- [ ] Migrations completed successfully

### Redis Connectivity
- [ ] Redis responding (redis-cli PING)
- [ ] Redis password authentication working
- [ ] Redis memory usage reasonable

### API Endpoints
- [ ] Health endpoint responding (curl http://localhost:3000/health)
- [ ] HTTPS health endpoint responding (curl -k https://sonesaye.com/health)
- [ ] API endpoints accessible from internet
- [ ] WebSocket connections working

### SSL/TLS
- [ ] HTTPS working (https://sonesaye.com)
- [ ] Certificate valid and not expired
- [ ] Certificate chain complete
- [ ] Mixed content warnings absent
- [ ] SSL Labs rating: A or higher

### Nginx
- [ ] Nginx container running
- [ ] Nginx configuration valid (nginx -t)
- [ ] Reverse proxy working (requests forwarded to app)
- [ ] Static files served correctly
- [ ] Gzip compression enabled
- [ ] Security headers present

### Monitoring
- [ ] Prometheus accessible (http://localhost:9090)
- [ ] Prometheus scraping metrics
- [ ] Grafana accessible (http://localhost:3001)
- [ ] Grafana dashboards displaying data
- [ ] Default admin user login working

### Logs
- [ ] Application logs showing normal operation
- [ ] No ERROR level logs in application
- [ ] Nginx logs showing successful requests
- [ ] No 5xx errors in Nginx logs
- [ ] Docker logs clean and informative

### Disk & Memory
- [ ] Disk usage < 80% (df -h)
- [ ] Available disk space > 10GB
- [ ] Memory usage < 80% (free -h)
- [ ] No memory pressure warnings

---

## Post-Deployment Phase

### Application Configuration
- [ ] Admin user created (npm run seed:admin)
- [ ] Initial configuration completed
- [ ] Feature flags set correctly
- [ ] Email service tested (test email sent)
- [ ] Payment service tested (if applicable)

### Monitoring Setup
- [ ] Grafana dashboards customized
- [ ] Alert rules configured
- [ ] Notification channels set up
- [ ] Performance baselines established

### Security Hardening
- [ ] SSH key-only authentication enabled
- [ ] Root login disabled (PermitRootLogin no)
- [ ] Firewall rules restricted to necessary ports
- [ ] Regular security updates scheduled
- [ ] Fail2ban configured (optional)

### Documentation
- [ ] Deployment documented
- [ ] Credentials stored securely
- [ ] Backup/restore procedures documented
- [ ] Runbook created for common tasks
- [ ] Emergency procedures documented

### Team Training
- [ ] Team trained on deployment process
- [ ] Team trained on monitoring
- [ ] Team trained on backup/restore
- [ ] Team trained on troubleshooting
- [ ] On-call procedures established

---

## Launch Readiness

### Final Verification
- [ ] All checklist items completed
- [ ] No critical issues remaining
- [ ] Performance metrics acceptable
- [ ] Security audit passed
- [ ] Backup/restore tested
- [ ] Disaster recovery plan in place

### Go-Live Approval
- [ ] Product team approval obtained
- [ ] Security team approval obtained
- [ ] Operations team approval obtained
- [ ] Management approval obtained
- [ ] Go-live date confirmed

### Launch Execution
- [ ] DNS TTL reduced to 300 (if switching from old server)
- [ ] Traffic switched to new server
- [ ] Old server monitored for residual traffic
- [ ] New server monitored for issues
- [ ] User support team on standby
- [ ] Incident response team on alert

---

## Post-Launch Monitoring (First 24 Hours)

- [ ] Application performance metrics normal
- [ ] Error rates within acceptable range
- [ ] User reports monitored
- [ ] Database performance acceptable
- [ ] Backup completed successfully
- [ ] No security incidents
- [ ] SSL certificate auto-renewal tested
- [ ] All integrations working (email, payments, etc.)

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| DevOps Lead | _________________ | _________________ | _________________ |
| Security Lead | _________________ | _________________ | _________________ |
| Product Manager | _________________ | _________________ | _________________ |
| Operations Lead | _________________ | _________________ | _________________ |

---

**Deployment Status:** ✅ READY FOR PRODUCTION

**Notes:**
```
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
```

---

**Document Version:** 1.0  
**Last Updated:** June 18, 2026  
**Next Review:** After first week of production operation
