# Sonesaye Bootstrap Package - Deployment Order

**Target Server:** 68.183.189.220 (Ubuntu 24.04 LTS)
**Total Deployment Time:** ~45 minutes
**Estimated Downtime:** 0 minutes (green deployment)

---

## Deployment Phases

### Phase 1: System Bootstrap (15 minutes)
**User:** root
**Script:** bootstrap.sh
**Dependencies:** None
**Rollback:** Not applicable (initial setup)

#### Steps:
1. SSH into production server as root
2. Copy bootstrap.sh to server
3. Run: `bash bootstrap.sh`
4. Verify installation (script provides verification report)

#### Expected Output:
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

#### Verification:
- Check Node.js: `node -v` (should be v22.x)
- Check npm: `npm -v`
- Check pnpm: `pnpm -v`
- Check PostgreSQL: `sudo systemctl status postgresql`
- Check Redis: `sudo systemctl status redis-server`
- Check Nginx: `sudo systemctl status nginx`
- Check Docker: `docker --version`

#### Rollback:
Not applicable. If bootstrap fails, restart server and retry.

---

### Phase 2: Application Deployment (10 minutes)
**User:** deploy
**Script:** setup-app.sh
**Dependencies:** Phase 1 must be completed
**Rollback:** Supported (previous deployment symlink)

#### Prerequisites:
- Phase 1 (bootstrap.sh) completed successfully
- SSH key configured for deploy user
- GitHub repository access verified

#### Steps:
1. Switch to deploy user: `sudo -u deploy bash`
2. Copy setup-app.sh to /opt/sonesaye/
3. Run: `bash setup-app.sh`
4. Wait for completion (script provides status)

#### Expected Output:
```
✅ Directories created
✅ SSH keys configured
✅ Repository cloned to /opt/sonesaye/deployments/deploy-YYYYMMDD-HHMMSS
✅ Dependencies installed
✅ Environment file created
✅ Database created
✅ Redis configured
✅ Application built
✅ Permissions configured
```

#### Verification:
- Check deployment directory: `ls -la /opt/sonesaye/deployments/`
- Check current symlink: `readlink /opt/sonesaye/current`
- Check environment file: `ls -la /opt/sonesaye/current/.env`
- Check Node.js version: `node -v`
- Check dependencies: `pnpm list | head -10`

#### Rollback:
If setup-app.sh fails:
1. Fix the issue (usually environment or permissions)
2. Re-run: `bash setup-app.sh`
3. Or rollback to previous deployment: `sudo bash rollback.sh`

---

### Phase 3: Configuration Setup (5 minutes)
**User:** deploy
**Files:** .env configuration
**Dependencies:** Phase 2 must be completed
**Rollback:** Supported (restore from backup)

#### Steps:
1. Edit environment file: `nano /opt/sonesaye/current/.env`
2. Update these critical values:
   - DATABASE_URL (PostgreSQL connection string)
   - JWT_SECRET (32+ character random string)
   - REDIS_URL (Redis connection string)
3. Save and exit

#### Environment Variables:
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

#### Verification:
- Check .env exists: `test -f /opt/sonesaye/current/.env && echo "OK"`
- Check .env readable: `cat /opt/sonesaye/current/.env | grep DATABASE_URL`
- Check permissions: `ls -la /opt/sonesaye/current/.env` (should be 600)

#### Rollback:
- Restore from backup: `cp /opt/sonesaye/backups/latest/.env /opt/sonesaye/current/.env`

---

### Phase 4: SSL/TLS Setup (5 minutes)
**User:** root
**Script:** setup-ssl.sh
**Dependencies:** Phase 1, 2, 3 completed; DNS configured
**Rollback:** Supported (previous certificate)

#### Prerequisites:
- DNS A records configured:
  - www.sonesaye.com → 68.183.189.220
  - sonesaye.com → 68.183.189.220
- Nginx installed and running
- Port 80 and 443 accessible

#### Steps:
1. Verify DNS: `dig www.sonesaye.com @8.8.8.8`
2. Run: `sudo bash setup-ssl.sh`
3. Wait for certificate generation and verification

#### Expected Output:
```
✅ Domain DNS resolution verified
✅ Certbot is installed
✅ Certificate generated successfully
✅ Nginx configured
✅ Auto-renewal configured
✅ Certificate verification complete
```

#### Verification:
- Check certificate: `sudo openssl x509 -in /etc/letsencrypt/live/www.sonesaye.com/fullchain.pem -text -noout | grep -E "(Subject|Issuer|Not Before|Not After)"`
- Test HTTPS: `curl -I https://www.sonesaye.com`
- Check renewal: `sudo systemctl status certbot.timer`

#### Rollback:
- Previous certificate automatically preserved
- If renewal fails, Let's Encrypt keeps previous cert active

---

### Phase 5: Service Activation (2 minutes)
**User:** root
**Files:** sonesaye.service, nginx.conf
**Dependencies:** Phase 1-4 completed
**Rollback:** Supported (systemctl commands)

#### Steps:
1. Copy systemd service: `sudo cp sonesaye.service /etc/systemd/system/`
2. Reload systemd: `sudo systemctl daemon-reload`
3. Enable service: `sudo systemctl enable sonesaye`
4. Start service: `sudo systemctl start sonesaye`
5. Reload Nginx: `sudo systemctl reload nginx`

#### Expected Output:
```
✅ Service file copied
✅ Systemd reloaded
✅ Service enabled
✅ Service started
✅ Nginx reloaded
```

#### Verification:
- Check service status: `sudo systemctl status sonesaye`
- Check Nginx status: `sudo systemctl status nginx`
- Check port 3000: `lsof -i :3000`
- Check port 80: `lsof -i :80`
- Check port 443: `lsof -i :443`

#### Rollback:
- Stop service: `sudo systemctl stop sonesaye`
- Restart previous: `sudo systemctl start sonesaye`

---

### Phase 6: Health Verification (5 minutes)
**User:** deploy
**Script:** health-check.sh
**Dependencies:** Phase 1-5 completed
**Rollback:** Not applicable (monitoring only)

#### Steps:
1. Run health check: `bash health-check.sh`
2. Review output for any warnings or errors
3. Fix any issues identified

#### Expected Output:
```
=== Application Checks ===
✅ Application is running on port 3000
✅ Health endpoint returned HTTP 200
✅ HTTPS connection successful

=== Service Checks ===
✅ Nginx is running
✅ PostgreSQL is running
✅ PostgreSQL database is accessible
✅ Redis is running
✅ Redis is responding to PING

=== System Resource Checks ===
✅ CPU usage: 15% (threshold: 80%)
✅ Memory usage: 35% (threshold: 85%)
✅ Disk usage: 25% (threshold: 85%)

✅ Overall Status: HEALTHY
```

#### Verification Checklist:
- [ ] Application running on port 3000
- [ ] Health endpoint returns HTTP 200
- [ ] HTTPS connection successful
- [ ] Nginx running
- [ ] PostgreSQL running and accessible
- [ ] Redis running and responding
- [ ] CPU usage normal
- [ ] Memory usage normal
- [ ] Disk usage normal
- [ ] No recent errors in logs

#### Rollback:
If health check fails:
1. Review error messages
2. Check logs: `sudo journalctl -u sonesaye -n 50`
3. Fix issues or rollback: `sudo bash rollback.sh`

---

## Complete Deployment Timeline

| Phase | Step | Time | User | Status |
|-------|------|------|------|--------|
| 1 | bootstrap.sh | 15 min | root | ⏳ |
| 2 | setup-app.sh | 10 min | deploy | ⏳ |
| 3 | Configure .env | 5 min | deploy | ⏳ |
| 4 | setup-ssl.sh | 5 min | root | ⏳ |
| 5 | Service activation | 2 min | root | ⏳ |
| 6 | health-check.sh | 5 min | deploy | ⏳ |
| **Total** | | **42 min** | | |

---

## Execution Checklist

### Pre-Deployment
- [ ] Server 68.183.189.220 is accessible via SSH
- [ ] Server has internet connectivity
- [ ] DNS records configured (www.sonesaye.com, sonesaye.com)
- [ ] GitHub repository is private and accessible
- [ ] SSH keys configured for deploy user
- [ ] Bootstrap package extracted on server

### Phase 1: System Bootstrap
- [ ] Run: `bash bootstrap.sh`
- [ ] Verify all installations
- [ ] Check systemctl services running

### Phase 2: Application Deployment
- [ ] Run: `sudo -u deploy bash setup-app.sh`
- [ ] Verify repository cloned
- [ ] Verify dependencies installed
- [ ] Verify build completed

### Phase 3: Configuration
- [ ] Edit: `/opt/sonesaye/current/.env`
- [ ] Set DATABASE_URL
- [ ] Set JWT_SECRET
- [ ] Set REDIS_URL
- [ ] Verify file permissions (600)

### Phase 4: SSL/TLS
- [ ] Verify DNS resolution
- [ ] Run: `sudo bash setup-ssl.sh`
- [ ] Verify certificate generated
- [ ] Verify HTTPS working

### Phase 5: Service Activation
- [ ] Copy sonesaye.service
- [ ] Reload systemd
- [ ] Enable service
- [ ] Start service
- [ ] Reload Nginx

### Phase 6: Health Verification
- [ ] Run: `bash health-check.sh`
- [ ] Verify all checks pass
- [ ] Review logs for errors

### Post-Deployment
- [ ] Test HTTPS: `curl https://www.sonesaye.com/health`
- [ ] Monitor logs: `sudo journalctl -u sonesaye -f`
- [ ] Setup automated health checks (cron)
- [ ] Configure GitHub Secrets
- [ ] Enable CI/CD pipeline

---

## Rollback Procedures

### Quick Rollback (if deployment fails)
```bash
sudo bash rollback.sh
# Select option 1: Rollback to previous deployment
```

### Manual Rollback
```bash
# List deployments
ls -t /opt/sonesaye/deployments/

# Rollback to specific deployment
sudo ln -sfn /opt/sonesaye/deployments/DEPLOYMENT_NAME/app /opt/sonesaye/current

# Restart service
sudo systemctl restart sonesaye
```

### Database Rollback
```bash
# Restore from backup
sudo -u postgres psql sonesaye < /opt/sonesaye/backups/database.sql
```

---

## Emergency Contacts

If deployment fails and cannot be resolved:

1. **Check logs:** `sudo journalctl -u sonesaye -n 100`
2. **Review errors:** `cat /var/log/nginx/sonesaye_error.log`
3. **Rollback:** `sudo bash rollback.sh`
4. **Verify:** `bash health-check.sh`

---

## Next Steps After Deployment

1. **Configure GitHub Secrets** (6 secrets required)
2. **Push code to GitHub** to trigger CI/CD
3. **Monitor deployment** in GitHub Actions
4. **Setup monitoring** (Datadog, New Relic, etc.)
5. **Configure backups** (automated daily backups)
6. **Setup alerts** (email, Slack, PagerDuty)

---

**Status:** ✅ Deployment Order Ready for Review
