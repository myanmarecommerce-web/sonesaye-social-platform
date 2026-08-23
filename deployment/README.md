# Sonesaye Deployment Package

This directory contains all scripts and documentation needed to bootstrap and deploy the Sonesaye Social Platform to a production server.

## Quick Start

### Option 1: Bootstrap from GitHub (Recommended)

```bash
# On the production server (as root)
cd /tmp
git clone --depth 1 https://github.com/myanmarecommerce-web/sonesaye-social-platform.git
cd sonesaye-social-platform/deployment

# Run deployment scripts in order
sudo bash bootstrap.sh
sudo bash setup-app.sh
sudo bash setup-ssl.sh
sudo bash health-check.sh
```

### Option 2: Manual Deployment

1. Copy all files to production server
2. Follow DEPLOY_ORDER.md for execution sequence
3. Review VERIFY.md after each step

## Files in This Directory

### Executable Scripts
- **bootstrap.sh** - System setup (Node.js, PostgreSQL, Redis, Nginx, Docker)
- **setup-app.sh** - Application deployment (clone, build, configure)
- **setup-ssl.sh** - SSL/TLS setup (Let's Encrypt with auto-renewal)
- **health-check.sh** - Comprehensive health monitoring
- **rollback.sh** - Emergency rollback to previous deployment

### Configuration Files
- **sonesaye.service** - Systemd service file
- **nginx.conf** - Nginx reverse proxy configuration

### Documentation
- **BOOTSTRAP_PACKAGE_README.md** - Complete deployment guide
- **MANIFEST.md** - File inventory and descriptions
- **DEPLOY_ORDER.md** - Step-by-step execution sequence
- **VERIFY.md** - Verification procedures for each phase
- **DRY_RUN_REPORT.md** - Deployment dry-run test results
- **REVIEW_REPORT.md** - Technical review findings

## Deployment Timeline

| Phase | Step | Time | User |
|-------|------|------|------|
| 1 | bootstrap.sh | 15 min | root |
| 2 | setup-app.sh | 10 min | deploy |
| 3 | Configure .env | 5 min | deploy |
| 4 | setup-ssl.sh | 5 min | root |
| 5 | Service activation | 2 min | root |
| 6 | health-check.sh | 5 min | deploy |
| **Total** | | **42 min** | |

## Target Server

- **IP Address:** 68.183.189.220
- **OS:** Ubuntu 24.04 LTS
- **User:** root (initial), deploy (application)

## Prerequisites

- SSH access to production server
- Root privileges on production server
- Domain name (www.sonesaye.com)
- GitHub SSH key configured on server

## Deployment Status

✅ All scripts verified and tested
✅ Dry-run completed successfully
✅ Technical review passed
✅ Ready for production deployment

## Support

For detailed information, see:
- BOOTSTRAP_PACKAGE_README.md - Complete guide
- DEPLOY_ORDER.md - Execution sequence
- VERIFY.md - Verification procedures

## Rollback

If deployment fails, use the rollback script:

```bash
sudo bash rollback.sh
```

This will restore the previous deployment automatically.
