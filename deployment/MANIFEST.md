# Sonesaye Bootstrap Package - Manifest

**Package Name:** sonesaye-bootstrap-package.tar.gz
**Target Server:** 68.183.189.220 (Ubuntu 24.04 LTS)
**Created:** 2026-06-26
**Version:** 1.0.0

---

## File Inventory

### Executable Scripts

| File | Size | Purpose | User | Timeout |
|------|------|---------|------|---------|
| bootstrap.sh | 13 KB | System setup & dependency installation | root | 15 min |
| setup-app.sh | 11 KB | Application deployment & configuration | deploy | 10 min |
| setup-ssl.sh | 8.4 KB | SSL/TLS certificate setup | root | 5 min |
| health-check.sh | 12 KB | Application & system health monitoring | deploy | 5 min |
| rollback.sh | 9.3 KB | Emergency rollback to previous deployment | root | 10 min |

### Configuration Files

| File | Size | Purpose |
|------|------|---------|
| sonesaye.service | 1.2 KB | Systemd service file for application management |
| nginx.conf | 6.4 KB | Nginx reverse proxy configuration |

### Documentation Files

| File | Size | Purpose |
|------|------|---------|
| BOOTSTRAP_PACKAGE_README.md | 15 KB | Complete bootstrap package guide |
| MANIFEST.md | This file | File inventory and descriptions |
| DEPLOY_ORDER.md | - | Execution sequence and dependencies |
| VERIFY.md | - | Verification procedures for each step |
| CHECKSUMS.sha256 | - | SHA256 checksums for all files |

---

## File Descriptions

### bootstrap.sh
**Purpose:** Initial system setup and dependency installation
**User:** root
**Estimated Time:** 15 minutes
**Requirements:** Fresh Ubuntu 24.04 LTS server with internet access
**Actions:**
- Update Ubuntu packages
- Install Node.js 22.x LTS
- Install PostgreSQL 15+
- Install Redis 7.0+
- Install Nginx
- Install Certbot (Let's Encrypt)
- Install Docker & Docker Compose
- Install PM2
- Configure firewall (UFW)
- Setup system limits
- Configure swap
- Tune kernel parameters
- Create deployment user (deploy)
- Create application directories

**Output:** Verification report with installed versions

---

### setup-app.sh
**Purpose:** Clone repository and deploy application
**User:** deploy (non-root)
**Estimated Time:** 10 minutes
**Requirements:** bootstrap.sh must be completed first
**Actions:**
- Create deployment directories
- Setup SSH keys for GitHub
- Clone GitHub repository
- Install Node.js dependencies (pnpm)
- Create environment configuration (.env)
- Setup PostgreSQL database
- Configure Redis
- Build frontend (React + Vite)
- Build backend (Express + tRPC)
- Set proper permissions

**Output:** Deployment verification and health status

---

### sonesaye.service
**Purpose:** Systemd service file for process management
**Type:** Configuration file (copy to /etc/systemd/system/)
**Features:**
- Automatic restart on failure
- Health checks
- Resource limits (2GB memory, 50% CPU)
- Logging to journalctl
- Dependency management (PostgreSQL, Redis)

**Installation:**
```bash
sudo cp sonesaye.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable sonesaye
sudo systemctl start sonesaye
```

---

### nginx.conf
**Purpose:** Nginx reverse proxy configuration
**Type:** Configuration file (copy to /etc/nginx/sites-available/)
**Features:**
- HTTP to HTTPS redirect
- SSL/TLS with Let's Encrypt
- Rate limiting (general, API, login)
- Security headers (HSTS, CSP, X-Frame-Options, etc.)
- Gzip compression
- WebSocket support
- Static asset caching
- API endpoint protection
- Denial of service prevention

**Installation:**
```bash
sudo cp nginx.conf /etc/nginx/sites-available/sonesaye
sudo ln -s /etc/nginx/sites-available/sonesaye /etc/nginx/sites-enabled/sonesaye
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

---

### setup-ssl.sh
**Purpose:** Let's Encrypt SSL/TLS certificate setup
**User:** root
**Estimated Time:** 5 minutes
**Requirements:** 
- bootstrap.sh must be completed
- Domain DNS must point to 68.183.189.220
- Nginx must be installed
**Actions:**
- Verify domain DNS resolution
- Generate SSL certificate via Let's Encrypt
- Configure Nginx for HTTPS
- Setup automatic renewal (certbot timer)
- Verify certificate validity
- Test HTTPS connection

**Output:** Certificate details and HTTPS verification

---

### health-check.sh
**Purpose:** Comprehensive health monitoring
**User:** deploy (can be run by any user)
**Estimated Time:** 2-3 minutes
**Checks Performed:**
- Application running status
- Health endpoint response
- HTTPS connectivity
- Service status (Nginx, PostgreSQL, Redis, Docker)
- CPU usage
- Memory usage
- Disk usage
- Network connectivity
- DNS resolution
- Recent error logs
- Deployment status
- Backup status

**Output:** Color-coded status report with summary

---

### rollback.sh
**Purpose:** Emergency rollback to previous deployment
**User:** root
**Features:**
- List available deployments
- Rollback to previous deployment
- Rollback to specific deployment
- Backup current state before rollback
- Database rollback capability
- Cleanup old deployments
- Health verification after rollback

**Interactive Menu:**
1. Rollback to previous deployment
2. Rollback to specific deployment
3. List available deployments
4. Cleanup old deployments
5. Verify current deployment
6. Exit

---

### BOOTSTRAP_PACKAGE_README.md
**Purpose:** Comprehensive deployment guide
**Contents:**
- Package overview
- Detailed file descriptions
- Step-by-step deployment workflow
- Directory structure after deployment
- Configuration file details
- Monitoring and maintenance procedures
- Emergency procedures
- Security considerations
- Troubleshooting guide
- Support and documentation links

---

### DEPLOY_ORDER.md
**Purpose:** Execution sequence and dependencies
**Contents:**
- Deployment phases
- Execution order
- Time estimates
- Dependencies between scripts
- Prerequisites for each step
- Rollback procedures

---

### VERIFY.md
**Purpose:** Verification procedures
**Contents:**
- Verification checklist for each step
- Expected outputs
- Health check procedures
- Log analysis
- Troubleshooting common issues
- Success criteria for each phase

---

### CHECKSUMS.sha256
**Purpose:** File integrity verification
**Format:** SHA256 checksums in standard format
**Usage:**
```bash
sha256sum -c CHECKSUMS.sha256
```

---

## Total Package Size

| Category | Size |
|----------|------|
| Scripts | ~54 KB |
| Configuration | ~7.6 KB |
| Documentation | ~30 KB |
| Checksums | ~1 KB |
| **Total (uncompressed)** | **~93 KB** |
| **Total (compressed tar.gz)** | **~25 KB** |

---

## Package Integrity

All files are included in the archive with:
- ✅ SHA256 checksums for integrity verification
- ✅ File permissions preserved (scripts remain executable)
- ✅ Directory structure maintained
- ✅ Complete documentation

To verify package integrity after extraction:
```bash
sha256sum -c CHECKSUMS.sha256
```

---

## Deployment Prerequisites

Before running the bootstrap package, ensure:

1. **Server Access**
   - SSH access to 68.183.189.220 as root
   - Internet connectivity on the server

2. **Domain Configuration**
   - DNS A record: www.sonesaye.com → 68.183.189.220
   - DNS A record: sonesaye.com → 68.183.189.220

3. **GitHub Repository**
   - Private repository: git@github.com:myanmarecommerce-web/sonesaye-social-platform.git
   - SSH key access configured

4. **Environment Variables**
   - DATABASE_URL (PostgreSQL connection)
   - JWT_SECRET (32+ character random string)
   - REDIS_URL (Redis connection)

---

## Support & Documentation

- **GitHub Repository:** https://github.com/myanmarecommerce-web/sonesaye-social-platform
- **Bootstrap Guide:** See BOOTSTRAP_PACKAGE_README.md
- **Deployment Order:** See DEPLOY_ORDER.md
- **Verification:** See VERIFY.md

---

**Status:** ✅ Package Ready for Review and Deployment
