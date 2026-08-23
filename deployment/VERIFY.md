# Sonesaye Bootstrap Package - Verification Guide

**Target Server:** 68.183.189.220 (Ubuntu 24.04 LTS)
**Purpose:** Verify each deployment phase succeeded

---

## Phase 1: System Bootstrap Verification

### Immediate Verification (after bootstrap.sh completes)

The script provides automatic verification. Check for:
```
✅ System updated
✅ Essential tools installed
✅ Node.js 22.x installed
✅ PostgreSQL installed
✅ Redis installed
✅ Nginx installed
✅ Certbot installed
✅ Docker installed
✅ PM2 installed
✅ All installations verified
```

### Manual Verification

#### 1.1 Node.js Installation
```bash
# Check Node.js version (should be v22.x)
node -v

# Check npm version
npm -v

# Check pnpm version
pnpm -v

# Expected output:
# v22.13.0
# 10.5.0
# 9.12.0
```

#### 1.2 PostgreSQL Installation
```bash
# Check PostgreSQL service
sudo systemctl status postgresql

# Expected output:
# ● postgresql.service - PostgreSQL RDBMS
#      Loaded: loaded (/lib/systemd/system/postgresql.service; enabled; preset: enabled)
#      Active: active (exited) since...

# Check PostgreSQL version
sudo -u postgres psql --version

# Expected output:
# psql (PostgreSQL) 15.x or higher
```

#### 1.3 Redis Installation
```bash
# Check Redis service
sudo systemctl status redis-server

# Expected output:
# ● redis-server.service - Redis In-Memory Data Store
#      Loaded: loaded (/lib/systemd/system/redis-server.service; enabled; preset: enabled)
#      Active: active (running) since...

# Check Redis version
redis-server --version

# Expected output:
# Redis server v=7.x.x
```

#### 1.4 Nginx Installation
```bash
# Check Nginx service
sudo systemctl status nginx

# Expected output:
# ● nginx.service - A high performance web server and a reverse proxy server
#      Loaded: loaded (/lib/systemd/system/nginx.service; enabled; preset: enabled)
#      Active: active (running) since...

# Check Nginx version
nginx -v

# Expected output:
# nginx/1.24.x or higher
```

#### 1.5 Docker Installation
```bash
# Check Docker service
sudo systemctl status docker

# Check Docker version
docker --version

# Expected output:
# Docker version 24.x.x or higher

# Check Docker Compose
docker-compose --version

# Expected output:
# Docker Compose version 2.x.x or higher
```

#### 1.6 Firewall Configuration
```bash
# Check UFW status
sudo ufw status

# Expected output:
# Status: active
# To                         Action      From
# --                         ------      ----
# 22/tcp                     ALLOW       Anywhere
# 80/tcp                     ALLOW       Anywhere
# 443/tcp                    ALLOW       Anywhere
# 22/tcp (v6)                ALLOW       Anywhere (v6)
# 80/tcp (v6)                ALLOW       Anywhere (v6)
# 443/tcp (v6)               ALLOW       Anywhere (v6)
```

#### 1.7 System Users and Directories
```bash
# Check deploy user exists
id deploy

# Expected output:
# uid=1001(deploy) gid=1001(deploy) groups=1001(deploy),999(docker)

# Check application directories
ls -la /opt/sonesaye/

# Expected output:
# drwxr-xr-x deploy deploy current/
# drwxr-xr-x deploy deploy deployments/
# drwxr-xr-x deploy deploy backups/
# drwxr-xr-x deploy deploy logs/
```

#### 1.8 System Limits
```bash
# Check file descriptors limit
ulimit -n

# Expected output: 65536 or higher

# Check process limit
ulimit -u

# Expected output: 65536 or higher
```

### Phase 1 Success Criteria
- ✅ All services running (PostgreSQL, Redis, Nginx, Docker)
- ✅ Node.js 22.x installed
- ✅ Firewall configured with SSH, HTTP, HTTPS ports
- ✅ Deploy user created with docker group access
- ✅ Application directories created at /opt/sonesaye/
- ✅ System limits configured (65536 file descriptors)

---

## Phase 2: Application Deployment Verification

### Immediate Verification (after setup-app.sh completes)

The script provides automatic verification. Check for:
```
✅ Directories created
✅ SSH keys configured
✅ Repository cloned
✅ Dependencies installed
✅ Environment file created
✅ Database created
✅ Redis configured
✅ Application built
✅ Permissions configured
```

### Manual Verification

#### 2.1 Repository Cloned
```bash
# List deployments
ls -la /opt/sonesaye/deployments/

# Expected output:
# drwxr-xr-x deploy deploy deploy-20260626-120000/
# drwxr-xr-x deploy deploy deploy-20260626-110000/

# Check current symlink
readlink /opt/sonesaye/current

# Expected output:
# /opt/sonesaye/deployments/deploy-20260626-120000/app
```

#### 2.2 Dependencies Installed
```bash
# Check node_modules exists
ls -la /opt/sonesaye/current/node_modules | head -10

# Expected output:
# drwxr-xr-x deploy deploy @types/
# drwxr-xr-x deploy deploy @vitejs/
# drwxr-xr-x deploy deploy express/
# drwxr-xr-x deploy deploy react/
# ...

# Check pnpm lock file
ls -la /opt/sonesaye/current/pnpm-lock.yaml

# Expected output:
# -rw-r--r-- deploy deploy pnpm-lock.yaml
```

#### 2.3 Environment Configuration
```bash
# Check .env exists
test -f /opt/sonesaye/current/.env && echo "✅ .env exists"

# Check .env permissions (should be 600)
ls -la /opt/sonesaye/current/.env

# Expected output:
# -rw------- deploy deploy .env

# Check .env content (without sensitive values)
grep -E "^(NODE_ENV|PORT|HOSTNAME)" /opt/sonesaye/current/.env

# Expected output:
# NODE_ENV=production
# PORT=3000
# HOSTNAME=0.0.0.0
```

#### 2.4 Build Artifacts
```bash
# Check frontend build
ls -la /opt/sonesaye/current/dist/client/ | head -10

# Expected output:
# -rw-r--r-- deploy deploy index.html
# drwxr-xr-x deploy deploy assets/
# -rw-r--r-- deploy deploy favicon.ico
# ...

# Check backend build
ls -la /opt/sonesaye/current/dist/server/ | head -10

# Expected output:
# -rw-r--r-- deploy deploy index.js
# drwxr-xr-x deploy deploy _core/
# ...
```

#### 2.5 Database Created
```bash
# Check PostgreSQL database
sudo -u postgres psql -l | grep sonesaye

# Expected output:
# sonesaye  | sonesaye | UTF8     | en_US.UTF-8 | en_US.UTF-8 |

# Test database connection
sudo -u postgres psql -d sonesaye -c "SELECT 1"

# Expected output:
#  ?column?
# ----------
#         1
# (1 row)
```

#### 2.6 Redis Configuration
```bash
# Test Redis connection
redis-cli ping

# Expected output:
# PONG

# Check Redis info
redis-cli info server | grep redis_version

# Expected output:
# redis_version:7.x.x
```

### Phase 2 Success Criteria
- ✅ Repository cloned to /opt/sonesaye/deployments/
- ✅ Current symlink points to latest deployment
- ✅ Dependencies installed (node_modules exists)
- ✅ Environment file created with correct permissions (600)
- ✅ Frontend and backend built successfully
- ✅ PostgreSQL database created and accessible
- ✅ Redis configured and responding

---

## Phase 3: Configuration Verification

### Manual Verification

#### 3.1 Environment Variables
```bash
# Check DATABASE_URL is set
grep "^DATABASE_URL=" /opt/sonesaye/current/.env

# Expected output:
# DATABASE_URL=postgresql://sonesaye:PASSWORD@localhost:5432/sonesaye?sslmode=require

# Check JWT_SECRET is set
grep "^JWT_SECRET=" /opt/sonesaye/current/.env

# Expected output:
# JWT_SECRET=<32+ character random string>

# Check REDIS_URL is set
grep "^REDIS_URL=" /opt/sonesaye/current/.env

# Expected output:
# REDIS_URL=redis://:PASSWORD@localhost:6379/0
```

#### 3.2 Database Connectivity
```bash
# Test database connection with configured URL
PGPASSWORD="PASSWORD" psql -h localhost -U sonesaye -d sonesaye -c "SELECT 1"

# Expected output:
#  ?column?
# ----------
#         1
# (1 row)
```

#### 3.3 Redis Connectivity
```bash
# Test Redis connection with configured URL
redis-cli -h localhost -p 6379 PING

# Expected output:
# PONG
```

### Phase 3 Success Criteria
- ✅ DATABASE_URL configured with correct credentials
- ✅ JWT_SECRET set to 32+ character random string
- ✅ REDIS_URL configured with correct credentials
- ✅ Database connectivity verified
- ✅ Redis connectivity verified

---

## Phase 4: SSL/TLS Verification

### Immediate Verification (after setup-ssl.sh completes)

The script provides automatic verification. Check for:
```
✅ Domain DNS resolution verified
✅ Certificate generated successfully
✅ Nginx configured
✅ Auto-renewal configured
✅ Certificate verification complete
```

### Manual Verification

#### 4.1 Certificate Exists
```bash
# Check certificate file
ls -la /etc/letsencrypt/live/www.sonesaye.com/

# Expected output:
# -rw-r--r-- root root fullchain.pem
# -rw-r--r-- root root privkey.pem

# Check certificate validity
sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -noout -dates

# Expected output:
# notBefore=Jun 26 12:00:00 2026 GMT
# notAfter=Sep 24 12:00:00 2026 GMT
```

#### 4.2 Certificate Details
```bash
# Check certificate subject
sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -noout -subject

# Expected output:
# subject=CN = www.sonesaye.com

# Check certificate issuer
sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -noout -issuer

# Expected output:
# issuer=C = US, O = Let's Encrypt, CN = R3
```

#### 4.3 Nginx Configuration
```bash
# Check Nginx SSL configuration
sudo grep -E "ssl_certificate|ssl_protocols" /etc/nginx/sites-available/sonesaye

# Expected output:
# ssl_certificate /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem;
# ssl_certificate_key /etc/letsencrypt/live/www.sonesaye.com/privkey.pem;
# ssl_protocols TLSv1.2 TLSv1.3;

# Test Nginx configuration
sudo nginx -t

# Expected output:
# nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
# nginx: configuration file /etc/nginx/nginx.conf test is successful
```

#### 4.4 HTTPS Connectivity
```bash
# Test HTTPS connection
curl -I https://www.sonesaye.com

# Expected output:
# HTTP/2 200
# server: nginx/1.24.x
# strict-transport-security: max-age=31536000; includeSubDomains; preload

# Test with certificate details
curl -v https://www.sonesaye.com 2>&1 | grep -E "SSL|certificate"

# Expected output:
# SSL certificate verify ok
# subject: CN=www.sonesaye.com
# issuer: C=US, O=Let's Encrypt, CN=R3
```

#### 4.5 Auto-Renewal Configuration
```bash
# Check certbot timer
sudo systemctl status certbot.timer

# Expected output:
# ● certbot.timer - Run certbot twice daily
#      Loaded: loaded (/lib/systemd/system/certbot.timer; enabled; preset: enabled)
#      Active: active (waiting) since...

# Check renewal hook
ls -la /etc/letsencrypt/renewal-hooks/post/

# Expected output:
# -rwxr-xr-x root root nginx-reload.sh
```

### Phase 4 Success Criteria
- ✅ SSL certificate generated by Let's Encrypt
- ✅ Certificate valid for www.sonesaye.com and sonesaye.com
- ✅ Certificate not expired (notAfter in future)
- ✅ Nginx SSL configuration correct
- ✅ HTTPS connection successful
- ✅ Auto-renewal configured and enabled

---

## Phase 5: Service Activation Verification

### Manual Verification

#### 5.1 Systemd Service
```bash
# Check service file
ls -la /etc/systemd/system/sonesaye.service

# Expected output:
# -rw-r--r-- root root sonesaye.service

# Check service status
sudo systemctl status sonesaye

# Expected output:
# ● sonesaye.service - Sonesaye Social Platform Application
#      Loaded: loaded (/etc/systemd/system/sonesaye.service; enabled; preset: enabled)
#      Active: active (running) since...
```

#### 5.2 Application Running
```bash
# Check if application is listening on port 3000
lsof -i :3000

# Expected output:
# COMMAND   PID  USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
# node    12345 deploy   18u  IPv4 123456      0t0  TCP localhost:3000 (LISTEN)

# Check process details
ps aux | grep "node /opt/sonesaye/current"

# Expected output:
# deploy   12345  0.5  2.3 1234567 89012 ?  Sl  12:00  0:05 node /opt/sonesaye/current/dist/server/index.js
```

#### 5.3 Nginx Configuration
```bash
# Check if Nginx is listening on ports 80 and 443
lsof -i :80
lsof -i :443

# Expected output:
# COMMAND PID USER   FD   TYPE DEVICE SIZE/OFF NODE NAME
# nginx   123 root    6u  IPv4 123456      0t0  TCP *:http (LISTEN)
# nginx   123 root    7u  IPv4 123456      0t0  TCP *:https (LISTEN)

# Check Nginx status
sudo systemctl status nginx

# Expected output:
# ● nginx.service - A high performance web server and a reverse proxy server
#      Loaded: loaded (/lib/systemd/system/nginx.service; enabled; preset: enabled)
#      Active: active (running) since...
```

#### 5.4 Service Logs
```bash
# Check recent application logs
sudo journalctl -u sonesaye -n 20

# Expected output:
# Jun 26 12:00:00 server sonesaye[12345]: [Server] Running on http://localhost:3000/
# Jun 26 12:00:01 server sonesaye[12345]: [Database] Connected to PostgreSQL
# Jun 26 12:00:01 server sonesaye[12345]: [Redis] Connected to Redis

# Check for errors
sudo journalctl -u sonesaye -p err

# Expected output:
# (no errors if everything is working)
```

### Phase 5 Success Criteria
- ✅ Systemd service file installed and enabled
- ✅ Application service running and active
- ✅ Application listening on port 3000
- ✅ Nginx service running and active
- ✅ Nginx listening on ports 80 and 443
- ✅ No errors in recent logs

---

## Phase 6: Health Check Verification

### Run Automated Health Check
```bash
# Run health check script
bash health-check.sh

# Expected output:
# ✅ Application is running on port 3000
# ✅ Health endpoint returned HTTP 200
# ✅ HTTPS connection successful
# ✅ Nginx is running
# ✅ PostgreSQL is running
# ✅ PostgreSQL database is accessible
# ✅ Redis is running
# ✅ Redis is responding to PING
# ✅ CPU usage: 15% (threshold: 80%)
# ✅ Memory usage: 35% (threshold: 85%)
# ✅ Disk usage: 25% (threshold: 85%)
# ✅ Overall Status: HEALTHY
```

### Manual Health Checks

#### 6.1 Application Health Endpoint
```bash
# Test health endpoint
curl https://www.sonesaye.com/health

# Expected output:
# {"status":"ok","timestamp":"2026-06-26T12:00:00Z"}
```

#### 6.2 API Connectivity
```bash
# Test API endpoint
curl -H "Content-Type: application/json" https://www.sonesaye.com/api/health

# Expected output:
# {"status":"ok"}
```

#### 6.3 System Resources
```bash
# Check CPU usage
top -bn1 | grep "Cpu(s)"

# Expected output:
# Cpu(s):  15.2%us,  5.3%sy,  0.0%ni, 79.5%id,  0.0%wa,  0.0%hi,  0.0%si,  0.0%st

# Check memory usage
free -h

# Expected output:
# total       used       free     shared    buffers     cached
# Mem:        3.9Gi      1.4Gi      2.5Gi       ...

# Check disk usage
df -h /

# Expected output:
# Filesystem      Size  Used Avail Use% Mounted on
# /dev/vda1        80G   20G   60G  25% /
```

#### 6.4 Service Status Summary
```bash
# Quick status check
sudo systemctl status sonesaye nginx postgresql redis-server

# Expected output:
# ● sonesaye.service - Sonesaye Social Platform Application
#      Active: active (running)
# ● nginx.service - A high performance web server and a reverse proxy server
#      Active: active (running)
# ● postgresql.service - PostgreSQL RDBMS
#      Active: active (exited)
# ● redis-server.service - Redis In-Memory Data Store
#      Active: active (running)
```

### Phase 6 Success Criteria
- ✅ Health endpoint returns HTTP 200
- ✅ Application responds to API requests
- ✅ HTTPS connection successful
- ✅ All services running and healthy
- ✅ CPU usage below 80%
- ✅ Memory usage below 85%
- ✅ Disk usage below 85%
- ✅ No recent errors in logs

---

## Complete Deployment Verification Checklist

### Pre-Deployment
- [ ] Server 68.183.189.220 accessible
- [ ] DNS configured (www.sonesaye.com, sonesaye.com)
- [ ] GitHub repository accessible

### Phase 1: System Bootstrap
- [ ] Node.js 22.x installed
- [ ] PostgreSQL running
- [ ] Redis running
- [ ] Nginx running
- [ ] Docker installed
- [ ] Firewall configured
- [ ] Deploy user created

### Phase 2: Application Deployment
- [ ] Repository cloned
- [ ] Dependencies installed
- [ ] Frontend built
- [ ] Backend built
- [ ] Database created
- [ ] Current symlink correct

### Phase 3: Configuration
- [ ] .env file created
- [ ] DATABASE_URL configured
- [ ] JWT_SECRET configured
- [ ] REDIS_URL configured
- [ ] Database connectivity verified
- [ ] Redis connectivity verified

### Phase 4: SSL/TLS
- [ ] Certificate generated
- [ ] Certificate valid
- [ ] Nginx SSL configured
- [ ] HTTPS working
- [ ] Auto-renewal enabled

### Phase 5: Service Activation
- [ ] Systemd service installed
- [ ] Service running
- [ ] Nginx running
- [ ] Ports 80, 443, 3000 listening

### Phase 6: Health Verification
- [ ] Health endpoint responds
- [ ] All services healthy
- [ ] CPU usage normal
- [ ] Memory usage normal
- [ ] Disk usage normal
- [ ] No errors in logs

### Post-Deployment
- [ ] GitHub Secrets configured
- [ ] CI/CD pipeline enabled
- [ ] Monitoring setup
- [ ] Backups configured
- [ ] Alerts configured

---

## Troubleshooting Failed Verification

### If Application Won't Start
```bash
# Check logs
sudo journalctl -u sonesaye -n 100

# Check environment variables
cat /opt/sonesaye/current/.env

# Check database connectivity
sudo -u postgres psql -d sonesaye -c "SELECT 1"

# Check Redis connectivity
redis-cli ping

# Restart service
sudo systemctl restart sonesaye
```

### If HTTPS Not Working
```bash
# Check certificate
sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -noout -dates

# Check Nginx configuration
sudo nginx -t

# Check Nginx logs
sudo tail -f /var/log/nginx/sonesaye_error.log

# Reload Nginx
sudo systemctl reload nginx
```

### If Health Check Fails
```bash
# Run detailed health check
bash health-check.sh

# Check specific service
sudo systemctl status sonesaye
sudo systemctl status nginx
sudo systemctl status postgresql
sudo systemctl status redis-server

# Check resource usage
top
free -h
df -h
```

---

**Status:** ✅ Verification Guide Ready for Use
