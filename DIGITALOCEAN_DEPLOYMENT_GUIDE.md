# DigitalOcean Production Deployment Guide

**Sonesaye Myanmar E-Commerce & Social Platform**

---

## Server Information

| Property | Value |
|----------|-------|
| Server Name | sonesaye-prod |
| IP Address | 128.199.141.246 |
| OS | Ubuntu 24.04 LTS |
| Region | Singapore |
| Specs | 2 vCPU / 4GB RAM / 80GB SSD |
| Domain | www.sonesaye.com |

---

## Deployment Steps

### Phase 1: Server Access & Verification

```bash
# SSH into server
ssh root@128.199.141.246

# Check system status
uname -a
df -h
free -h

# Check if Docker is installed
docker --version
docker-compose --version

# Check running processes
ps aux | grep docker
docker ps
```

### Phase 2: Clone Repository

```bash
# Navigate to home directory
cd /root

# Clone Sonesaye repository
git clone https://github.com/[owner]/sonesaye.git
cd sonesaye

# Verify files
ls -la
```

### Phase 3: Install Dependencies

```bash
# Update system packages
apt-get update
apt-get upgrade -y

# Install Docker if not present
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

### Phase 4: Configure Environment

```bash
# Copy environment template
cp DEPLOYMENT_ENV_TEMPLATE.env .env.production

# Edit environment variables
nano .env.production

# Required variables to set:
# - DATABASE_URL (PostgreSQL connection string)
# - JWT_SECRET (minimum 32 characters)
# - VITE_APP_ID (Manus OAuth ID)
# - OWNER_NAME (Business name)
# - OWNER_OPEN_ID (Owner's Manus OpenID)
# - BUILT_IN_FORGE_API_KEY (Manus API key)
# - VITE_FRONTEND_FORGE_API_KEY (Manus frontend API key)
```

### Phase 5: Start Services

```bash
# Build Docker images
docker-compose build

# Start services in background
docker-compose up -d

# Verify services are running
docker-compose ps
docker logs sonesaye-app
docker logs sonesaye-nginx

# Check if app is listening on port 3000
netstat -tlnp | grep 3000
```

### Phase 6: Configure Nginx Reverse Proxy

**File: /etc/nginx/sites-available/sonesaye**

```nginx
# HTTP redirect to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name www.sonesaye.com sonesaye.com;
    
    # Let's Encrypt verification
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    
    # Redirect to HTTPS
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# HTTPS server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name www.sonesaye.com sonesaye.com;
    
    # SSL certificates
    ssl_certificate /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/www.sonesaye.com/privkey.pem;
    
    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    
    # Proxy settings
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
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # API endpoints
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # WebSocket support for chat
    location /socket.io {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Phase 7: Enable Nginx Configuration

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/sonesaye /etc/nginx/sites-enabled/

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### Phase 8: Setup SSL Certificate

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx -y

# Obtain SSL certificate
sudo certbot certonly --webroot -w /var/www/certbot -d www.sonesaye.com -d sonesaye.com

# Auto-renewal setup
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Test renewal
sudo certbot renew --dry-run
```

### Phase 9: Configure Cloudflare DNS

1. Log into Cloudflare dashboard
2. Go to DNS settings for sonesaye.com
3. Update DNS records:
   - Type: A
   - Name: www
   - Content: 128.199.141.246
   - TTL: Auto
   - Proxy status: Proxied (orange cloud)

4. Also add root domain:
   - Type: A
   - Name: @
   - Content: 128.199.141.246
   - TTL: Auto
   - Proxy status: Proxied (orange cloud)

5. Set SSL/TLS mode to "Full" or "Full Strict"

### Phase 10: Verification

```bash
# Check if app is running
curl http://localhost:3000

# Check if Nginx is proxying correctly
curl https://www.sonesaye.com

# Check Docker logs
docker-compose logs -f

# Check Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Check system resources
top
free -h
df -h
```

---

## Monitoring & Maintenance

### View Logs

```bash
# Application logs
docker-compose logs -f sonesaye-app

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# System logs
sudo journalctl -u docker -f
```

### Restart Services

```bash
# Restart all services
docker-compose restart

# Restart specific service
docker-compose restart sonesaye-app

# Restart Nginx
sudo systemctl restart nginx
```

### Update Application

```bash
# Pull latest code
git pull origin main

# Rebuild Docker images
docker-compose build

# Restart services
docker-compose up -d
```

### Backup Database

```bash
# Backup PostgreSQL database
docker-compose exec postgres pg_dump -U postgres sonesaye > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
docker-compose exec -T postgres psql -U postgres sonesaye < backup_file.sql
```

---

## Troubleshooting

### Cloudflare 521 Error

**Cause:** Origin server not responding

**Solutions:**
1. Verify server is running: `docker-compose ps`
2. Check app logs: `docker-compose logs sonesaye-app`
3. Verify Nginx is running: `sudo systemctl status nginx`
4. Check firewall: `sudo ufw status`
5. Verify DNS points to correct IP: `nslookup www.sonesaye.com`

### Database Connection Errors

**Cause:** PostgreSQL not accessible

**Solutions:**
1. Verify DATABASE_URL in .env.production
2. Check PostgreSQL is running: `docker-compose ps postgres`
3. Test connection: `docker-compose exec postgres psql -U postgres -c "SELECT 1"`
4. Check credentials in .env.production

### SSL Certificate Errors

**Cause:** Certificate not installed or expired

**Solutions:**
1. Verify certificate exists: `sudo ls -la /etc/letsencrypt/live/www.sonesaye.com/`
2. Check expiration: `sudo certbot certificates`
3. Renew certificate: `sudo certbot renew --force-renewal`
4. Restart Nginx: `sudo systemctl restart nginx`

### High Memory Usage

**Cause:** Docker containers consuming too much memory

**Solutions:**
1. Check memory usage: `docker stats`
2. Restart services: `docker-compose restart`
3. Increase server RAM or optimize application
4. Check for memory leaks in logs

---

## Security Checklist

- [ ] SSH key-based authentication configured
- [ ] Firewall rules configured (only 22, 80, 443 open)
- [ ] SSL/TLS certificates installed and auto-renewal enabled
- [ ] Database backups configured
- [ ] Monitoring and alerting setup
- [ ] Regular security updates applied
- [ ] API keys and secrets secured in .env
- [ ] Database credentials not exposed in logs
- [ ] CORS properly configured
- [ ] Rate limiting enabled

---

## Performance Optimization

### Nginx Caching

```nginx
# Add to Nginx configuration
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=sonesaye_cache:10m max_size=1g inactive=60m;

location / {
    proxy_cache sonesaye_cache;
    proxy_cache_valid 200 10m;
    proxy_cache_key "$scheme$request_method$host$request_uri";
    add_header X-Cache-Status $upstream_cache_status;
    ...
}
```

### Database Connection Pooling

Configured in docker-compose.yml with environment variables:
- `DB_POOL_MIN=5`
- `DB_POOL_MAX=20`

### CDN Configuration

For static assets, configure Cloudflare:
1. Enable Caching
2. Set cache level to "Cache Everything"
3. Set browser cache TTL to 1 hour
4. Enable Gzip compression

---

## Support & Escalation

**Issues to monitor:**
- CPU usage > 80%
- Memory usage > 85%
- Disk usage > 90%
- Error rate > 1%
- Response time > 1000ms

**Escalation contacts:**
- DigitalOcean Support: https://support.digitalocean.com
- Cloudflare Support: https://support.cloudflare.com
- Application Team: [contact info]

---

**Last Updated:** June 23, 2026
**Status:** Ready for Deployment
