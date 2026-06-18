# Sonesaye Production Deployment - Complete Step-by-Step Guide

**Deployment Target:** DigitalOcean Ubuntu 24.04 LTS  
**Domain:** sonesaye.com  
**Droplet:** sonesaye-prod (2 vCPU, 4GB RAM, 80GB SSD)  
**Date:** June 18, 2026

---

## Pre-Deployment Checklist

Before starting deployment, verify you have:

- [ ] DigitalOcean account with active Droplet (sonesaye-prod)
- [ ] SSH access to Droplet
- [ ] sonesaye.com domain registered and DNS configured
- [ ] Manus OAuth credentials (VITE_APP_ID, API keys)
- [ ] SendGrid API key for email
- [ ] Optional: Stripe keys for payments
- [ ] Optional: Sentry DSN for error tracking
- [ ] AWS S3 credentials for file storage

---

## Deployment Overview

The deployment consists of 10 phases:

| Phase | Task | Duration |
|-------|------|----------|
| 1 | System Setup | 2 min |
| 2 | Docker Installation | 3 min |
| 3 | Repository Setup | 2 min |
| 4 | Environment Configuration | 2 min |
| 5 | SSL Certificate Setup | 5 min |
| 6 | Docker Build & Start | 10 min |
| 7 | Database Initialization | 3 min |
| 8 | Firewall Configuration | 1 min |
| 9 | Backup Setup | 2 min |
| 10 | Verification | 2 min |
| **Total** | | **~32 minutes** |

---

## Step 1: Connect to Your Droplet

### 1.1 SSH into Droplet

```bash
# Replace <DROPLET_IP> with your actual IP
ssh -i ~/.ssh/id_rsa root@<DROPLET_IP>

# Example:
ssh -i ~/.ssh/id_rsa root@192.0.2.1
```

### 1.2 Verify Connection

```bash
# Check system info
uname -a

# Check Ubuntu version
lsb_release -a

# Expected output: Ubuntu 24.04 LTS
```

---

## Step 2: Prepare Deployment Files

### 2.1 Download Deployment Scripts

On your local machine, download the deployment scripts:

```bash
# Create deployment directory
mkdir -p ~/sonesaye-deployment
cd ~/sonesaye-deployment

# Download scripts (replace with actual URLs or copy from provided files)
# deploy-sonesaye.sh
# verify-sonesaye-deployment.sh
# .env.production.sonesaye
```

### 2.2 Transfer Scripts to Droplet

```bash
# From your local machine
scp -i ~/.ssh/id_rsa deploy-sonesaye.sh root@<DROPLET_IP>:/root/
scp -i ~/.ssh/id_rsa verify-sonesaye-deployment.sh root@<DROPLET_IP>:/root/
scp -i ~/.ssh/id_rsa .env.production.sonesaye root@<DROPLET_IP>:/root/
```

---

## Step 3: Configure DNS (Before SSL Setup)

### 3.1 Update Domain DNS Records

**Important:** Do this BEFORE running the deployment script, as SSL certificate generation requires DNS to be configured.

1. Log in to your domain registrar (e.g., Namecheap, GoDaddy, etc.)
2. Navigate to DNS settings for sonesaye.com
3. Add/Update these records:

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | @ | <DROPLET_IP> | 3600 |
| A | www | <DROPLET_IP> | 3600 |
| CNAME | api | sonesaye.com | 3600 |
| CNAME | admin | sonesaye.com | 3600 |

### 3.2 Verify DNS Propagation

```bash
# Wait 5-10 minutes for DNS to propagate, then test:
nslookup sonesaye.com
dig sonesaye.com
```

Expected output should show your Droplet IP.

---

## Step 4: Run Deployment Script

### 4.1 Execute Main Deployment Script

On your Droplet:

```bash
# Navigate to home directory
cd /root

# Make script executable
chmod +x deploy-sonesaye.sh

# Run deployment script
bash deploy-sonesaye.sh
```

### 4.2 Script Output

The script will:
1. Update system packages
2. Install Docker and Docker Compose
3. Clone the Sonesaye repository
4. Create environment configuration
5. Generate SSL certificates (requires DNS to be configured)
6. Build Docker images
7. Start services
8. Run database migrations
9. Configure firewall
10. Set up automated backups

### 4.3 During Execution

**Important prompts you may see:**

```
IMPORTANT: Before proceeding with SSL setup, ensure:
  1. Domain sonesaye.com DNS is pointing to this server
  2. Port 80 is accessible from the internet
  3. You have edited .env.production with production values
Press Enter to continue...
```

Verify DNS is configured, then press Enter.

---

## Step 5: Configure Environment Variables

### 5.1 Edit Production Environment File

```bash
# On your Droplet
nano /opt/sonesaye/.env.production
```

### 5.2 Required Credentials to Update

Find and update these sections with your actual credentials:

```bash
# Manus OAuth (from Manus dashboard)
VITE_APP_ID=YOUR_MANUS_APP_ID_HERE
BUILT_IN_FORGE_API_KEY=YOUR_FORGE_API_KEY_HERE
VITE_FRONTEND_FORGE_API_KEY=YOUR_FRONTEND_API_KEY_HERE
OWNER_OPEN_ID=YOUR_MANUS_OPEN_ID_HERE

# SendGrid Email
SENDGRID_API_KEY=YOUR_SENDGRID_API_KEY_HERE

# Stripe (if payments enabled)
STRIPE_SECRET_KEY=sk_live_YOUR_STRIPE_SECRET_KEY_HERE
STRIPE_PUBLISHABLE_KEY=pk_live_YOUR_STRIPE_PUBLISHABLE_KEY_HERE

# AWS S3
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_ACCESS_KEY

# Sentry (error tracking)
SENTRY_DSN=https://YOUR_SENTRY_DSN@sentry.io/YOUR_PROJECT_ID
```

### 5.3 Save and Exit

```bash
# In nano editor:
# Press Ctrl+X
# Press Y (yes)
# Press Enter (confirm filename)
```

### 5.4 Restart Application with New Configuration

```bash
cd /opt/sonesaye

# Restart the app service
docker-compose -f docker-compose.prod.yml restart app

# Check logs for any errors
docker-compose -f docker-compose.prod.yml logs -f app
```

---

## Step 6: Verify Deployment

### 6.1 Run Verification Script

```bash
# On your Droplet
cd /root
chmod +x verify-sonesaye-deployment.sh
bash verify-sonesaye-deployment.sh
```

### 6.2 Check Service Status

```bash
cd /opt/sonesaye

# View all services
docker-compose -f docker-compose.prod.yml ps

# Expected output:
# NAME                                    STATUS
# myanmarecommerce-postgres-prod          Up (healthy)
# myanmarecommerce-redis-prod             Up (healthy)
# myanmarecommerce-app-prod               Up (healthy)
# myanmarecommerce-queue-worker-prod      Up
# myanmarecommerce-nginx-prod             Up (healthy)
# myanmarecommerce-prometheus-prod        Up
# myanmarecommerce-grafana-prod           Up
```

### 6.3 Test Health Endpoints

```bash
# Test local health endpoint
curl http://localhost:3000/health

# Test HTTPS endpoint (after DNS propagates)
curl -k https://sonesaye.com/health

# Expected response:
# {"status":"ok"}
```

---

## Step 7: Access Your Application

### 7.1 Main Application

```
https://sonesaye.com
```

### 7.2 Monitoring Dashboards

**Grafana (Metrics & Dashboards)**
```
https://sonesaye.com:3001
Username: admin
Password: <GRAFANA_PASSWORD from .env.production>
```

**Prometheus (Metrics Collection)**
```
https://sonesaye.com:9090
```

### 7.3 Application Logs

```bash
# View application logs
docker-compose -f docker-compose.prod.yml logs -f app

# View Nginx logs
docker-compose -f docker-compose.prod.yml logs -f nginx

# View all logs
docker-compose -f docker-compose.prod.yml logs -f
```

---

## Step 8: Post-Deployment Configuration

### 8.1 Create Admin User (Optional)

```bash
cd /opt/sonesaye

# Create admin user
docker-compose -f docker-compose.prod.yml exec app npm run seed:admin
```

### 8.2 Verify Database

```bash
# Connect to database
docker-compose -f docker-compose.prod.yml exec postgres psql -U sonesaye_user -d sonesaye_prod

# List tables
\dt

# Check migrations
SELECT * FROM drizzle_migrations;

# Exit
\q
```

### 8.3 Test Redis

```bash
# Connect to Redis
docker-compose -f docker-compose.prod.yml exec redis redis-cli -a <REDIS_PASSWORD>

# Test connection
PING

# Should return: PONG

# Exit
exit
```

---

## Step 9: Backup Verification

### 9.1 Check Backups

```bash
# List backup files
ls -lh /opt/sonesaye/backups/

# Check backup schedule
sudo crontab -l | grep backup
```

### 9.2 Test Restore Procedure

```bash
# List available backups
ls -1 /opt/sonesaye/backups/*.sql.gz

# Note: Do NOT restore unless needed - this is just to verify the process works
```

---

## Step 10: SSL Certificate Renewal

### 10.1 Verify Auto-Renewal Setup

```bash
# Check renewal script
sudo cat /usr/local/bin/renew-ssl.sh

# Check cron job
sudo crontab -l | grep renew-ssl
```

### 10.2 Manual Renewal (if needed)

```bash
# Renew certificate manually
sudo certbot renew --force-renewal

# Restart Nginx
cd /opt/sonesaye
docker-compose -f docker-compose.prod.yml restart nginx
```

---

## Troubleshooting

### Issue: Services Won't Start

```bash
# Check logs
docker-compose -f docker-compose.prod.yml logs app

# Rebuild images
docker-compose -f docker-compose.prod.yml build --no-cache

# Restart services
docker-compose -f docker-compose.prod.yml up -d
```

### Issue: Database Connection Error

```bash
# Check PostgreSQL status
docker-compose -f docker-compose.prod.yml exec postgres pg_isready

# Check environment variables
grep DATABASE_URL /opt/sonesaye/.env.production

# Verify database exists
docker-compose -f docker-compose.prod.yml exec postgres psql -U postgres -l
```

### Issue: SSL Certificate Error

```bash
# Check certificate validity
openssl x509 -enddate -noout -in /opt/sonesaye/ssl/cert.pem

# Check certificate CN
openssl x509 -noout -subject -in /opt/sonesaye/ssl/cert.pem

# Renew certificate
sudo certbot renew --force-renewal
```

### Issue: High Memory Usage

```bash
# Check memory usage
docker stats

# Check which container is using most memory
docker-compose -f docker-compose.prod.yml stats

# Restart container if needed
docker-compose -f docker-compose.prod.yml restart app
```

---

## Daily Maintenance

### Check Service Status

```bash
cd /opt/sonesaye
docker-compose -f docker-compose.prod.yml ps
```

### Monitor Logs

```bash
# View recent logs
docker-compose -f docker-compose.prod.yml logs --tail=100

# Monitor in real-time
docker-compose -f docker-compose.prod.yml logs -f
```

### Check Disk Space

```bash
df -h
```

### Check Memory Usage

```bash
free -h
```

---

## Weekly Maintenance

### Backup Verification

```bash
# Verify backups exist
ls -lh /opt/sonesaye/backups/

# Check backup size
du -sh /opt/sonesaye/backups/
```

### Update Docker Images

```bash
cd /opt/sonesaye

# Pull latest images
docker-compose -f docker-compose.prod.yml pull

# Restart services with new images
docker-compose -f docker-compose.prod.yml up -d
```

### Review Logs for Errors

```bash
# Check for errors
docker-compose -f docker-compose.prod.yml logs | grep ERROR
```

---

## Monthly Maintenance

### Clean Up Docker Resources

```bash
# Remove unused images
docker image prune -a

# Remove unused volumes
docker volume prune

# Remove unused networks
docker network prune
```

### Database Optimization

```bash
cd /opt/sonesaye

# Analyze database
docker-compose -f docker-compose.prod.yml exec postgres psql -U postgres -d sonesaye_prod -c "ANALYZE;"

# Vacuum database
docker-compose -f docker-compose.prod.yml exec postgres psql -U postgres -d sonesaye_prod -c "VACUUM;"
```

### Review Monitoring Dashboards

```
Access Grafana: https://sonesaye.com:3001
Review:
- CPU usage
- Memory usage
- Disk usage
- Request latency
- Error rates
```

---

## Emergency Procedures

### Stop All Services

```bash
cd /opt/sonesaye
docker-compose -f docker-compose.prod.yml down
```

### Restart All Services

```bash
cd /opt/sonesaye
docker-compose -f docker-compose.prod.yml up -d
```

### Restore from Backup

```bash
# List available backups
ls -1 /opt/sonesaye/backups/*.sql.gz

# Restore database
gunzip < /opt/sonesaye/backups/db_20260618_020000.sql.gz | \
  docker-compose -f /opt/sonesaye/docker-compose.prod.yml exec -T postgres psql -U postgres sonesaye_prod

# Restart services
docker-compose -f docker-compose.prod.yml restart
```

### View Application Logs

```bash
# Real-time logs
docker-compose -f docker-compose.prod.yml logs -f app

# Last 100 lines
docker-compose -f docker-compose.prod.yml logs --tail=100 app

# Logs from specific time
docker-compose -f docker-compose.prod.yml logs --since 1h app
```

---

## Success Criteria

After deployment, verify:

- [ ] All Docker services are running and healthy
- [ ] Application is accessible at https://sonesaye.com
- [ ] SSL certificate is valid and auto-renews
- [ ] Database is initialized with tables
- [ ] Redis is responding
- [ ] Backups are created daily
- [ ] Monitoring dashboards are accessible
- [ ] Firewall is configured
- [ ] Logs show no critical errors

---

## Support & Troubleshooting

**For issues:**

1. Check service logs: `docker-compose -f docker-compose.prod.yml logs -f`
2. Review troubleshooting section above
3. Check DigitalOcean Droplet metrics
4. Review Grafana dashboards for performance issues

---

## Next Steps

1. **User Onboarding:** Set up initial users and test flows
2. **Creator Program:** Activate creator verification
3. **Merchant Setup:** Configure merchant onboarding
4. **Payment Processing:** Test Stripe integration
5. **Email Service:** Verify SendGrid integration
6. **Monitoring:** Set up alerts in Grafana
7. **Backup Testing:** Perform backup restore test
8. **Performance Tuning:** Monitor and optimize based on usage

---

**Deployment Date:** June 18, 2026  
**Status:** Production Ready ✅  
**Support:** Contact deployment team for assistance
