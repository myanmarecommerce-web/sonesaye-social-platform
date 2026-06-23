# GITHUB EXPORT GUIDE
**Sonesaye Myanmar E-Commerce & Social Platform**

**Document Date:** June 23, 2026  
**Version:** 1.0  
**Status:** READY FOR EXPORT

---

## EXECUTIVE SUMMARY

This guide provides step-by-step instructions for exporting the Sonesaye platform source code to GitHub for version control, collaboration, and external deployment.

**Repository Details:**
- **Type:** Full-stack web application
- **Size:** ~640 MB (with node_modules)
- **Size (clean):** ~50 MB (without node_modules)
- **Files:** 2,000+ source files
- **Branches:** main, develop, staging
- **License:** MIT (recommended)

---

## PRE-EXPORT CHECKLIST

### Step 1: Verify Repository Cleanliness

```bash
cd /home/ubuntu/myanmarecommerce-social

# Check git status
git status

# Verify no secrets are committed
git log --all --source -S "password" -S "secret" -S "key" --oneline | head -10

# Check for large files
git ls-files -l | sort -k5 -rn | head -10
```

**Expected Output:**
- ✅ Working tree clean
- ✅ No secrets in history
- ✅ No files >10 MB

### Step 2: Verify .gitignore Coverage

```bash
# Check .gitignore is comprehensive
cat .gitignore | grep -E "\.env|node_modules|dist|build"

# Verify environment files are ignored
git status | grep -E "\.env|\.key|\.pem"
```

**Expected Output:**
- ✅ .env files ignored
- ✅ node_modules ignored
- ✅ build artifacts ignored
- ✅ No sensitive files in status

### Step 3: Clean Build Artifacts

```bash
# Remove build artifacts
rm -rf dist/ build/ .next/ .nuxt/ .cache/ .parcel-cache/ coverage/

# Remove dependency cache
rm -rf node_modules/.cache/ .pnpm-store/

# Remove logs
rm -rf logs/ *.log

# Verify clean
git status --short
```

**Expected Output:**
- ✅ No untracked files
- ✅ Working tree clean

---

## GITHUB EXPORT PROCESS

### Method 1: Using Manus Management UI (Recommended)

**Steps:**

1. **Open Manus Management UI**
   - Navigate to project dashboard
   - Click "More" menu (⋯) in header
   - Select "Export to GitHub"

2. **Configure GitHub Connection**
   - Select GitHub account (or authorize)
   - Choose repository owner (personal or organization)
   - Enter repository name: `myanmarecommerce-social`
   - Select visibility: Private (recommended for production)

3. **Configure Export Settings**
   - Select branches: main, develop, staging
   - Include .gitignore: ✅ YES
   - Include README: ✅ YES
   - Include LICENSE: ✅ YES

4. **Review & Confirm**
   - Verify repository name
   - Verify owner
   - Verify visibility
   - Click "Export"

5. **Verify Export**
   - Check GitHub repository created
   - Verify all files present
   - Verify branches created
   - Verify no secrets in files

**Time:** ~2-5 minutes

---

### Method 2: Manual GitHub Export (Alternative)

**Step 1: Create GitHub Repository**

```bash
# Go to https://github.com/new
# Fill in:
# - Repository name: myanmarecommerce-social
# - Description: Myanmar E-Commerce & Social Platform
# - Visibility: Private
# - Initialize with: None (we have existing repo)
# Click "Create repository"
```

**Step 2: Add GitHub Remote**

```bash
cd /home/ubuntu/myanmarecommerce-social

# Add GitHub remote
git remote add github https://github.com/YOUR_USERNAME/myanmarecommerce-social.git

# Verify remote
git remote -v
```

**Expected Output:**
```
github  https://github.com/YOUR_USERNAME/myanmarecommerce-social.git (fetch)
github  https://github.com/YOUR_USERNAME/myanmarecommerce-social.git (push)
```

**Step 3: Push to GitHub**

```bash
# Push main branch
git push github main

# Push develop branch (if exists)
git push github develop

# Push staging branch (if exists)
git push github staging

# Push all tags
git push github --tags

# Set main as default branch (optional)
# Go to GitHub → Settings → Default branch → Select "main"
```

**Step 4: Verify Export**

```bash
# Verify all commits pushed
git log --oneline | head -10

# Verify branches
git branch -a

# Verify tags
git tag | head -10
```

---

## POST-EXPORT VERIFICATION

### Verify Repository Structure

```bash
# Check file count
find . -type f | wc -l

# Check directory structure
tree -L 2 -I 'node_modules'

# Check total size
du -sh .
```

**Expected Output:**
- ✅ 2,000+ files
- ✅ Proper directory structure
- ✅ ~50 MB (without node_modules)

### Verify No Secrets Exposed

```bash
# Search for common secrets
git grep -i "password\|secret\|key\|token\|api_key" -- '*.ts' '*.js' '*.env' | head -20

# Check for AWS keys
git grep -E "AKIA[0-9A-Z]{16}" | head -10

# Check for private keys
git grep -E "BEGIN (RSA|DSA|EC) PRIVATE KEY" | head -10
```

**Expected Output:**
- ✅ No exposed secrets
- ✅ No AWS keys
- ✅ No private keys

### Verify .gitignore Effectiveness

```bash
# Check ignored files
git check-ignore -v .env .env.local node_modules/

# Verify environment files not tracked
git ls-files | grep -E "\.env|\.key|\.pem"
```

**Expected Output:**
- ✅ .env files ignored
- ✅ No environment files in repo
- ✅ No secrets in tracked files

### Verify Documentation

```bash
# Check README exists
ls -la README.md

# Check LICENSE exists
ls -la LICENSE

# Check DEPLOYMENT_DEPENDENCIES.md exists
ls -la DEPLOYMENT_DEPENDENCIES.md

# Check PROJECT_STRUCTURE_REPORT.md exists
ls -la PROJECT_STRUCTURE_REPORT.md
```

**Expected Output:**
- ✅ README.md present
- ✅ LICENSE present
- ✅ Deployment docs present
- ✅ Architecture docs present

---

## GITHUB REPOSITORY SETUP

### Step 1: Configure Repository Settings

**Go to GitHub → Settings:**

1. **General**
   - [ ] Repository name: `myanmarecommerce-social`
   - [ ] Description: "Myanmar E-Commerce & Social Platform"
   - [ ] Visibility: Private
   - [ ] Default branch: main

2. **Branches**
   - [ ] Add branch protection rule for `main`
   - [ ] Require pull request reviews: 1
   - [ ] Dismiss stale pull request approvals: ✅
   - [ ] Require status checks to pass: ✅

3. **Secrets and variables**
   - [ ] Add production secrets (see DEPLOYMENT_ENV_TEMPLATE.env)
   - [ ] Add CI/CD variables

4. **Security & analysis**
   - [ ] Enable Dependabot alerts: ✅
   - [ ] Enable Dependabot security updates: ✅
   - [ ] Enable secret scanning: ✅

### Step 2: Add Collaborators

```bash
# Go to GitHub → Settings → Collaborators
# Add team members:
# - Owner: Admin access
# - Lead Developer: Maintain access
# - Developers: Write access
# - DevOps: Admin access
```

### Step 3: Setup CI/CD (Optional)

**GitHub Actions Workflow (.github/workflows/deploy.yml):**

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '22'
      - run: pnpm install --frozen-lockfile
      - run: pnpm run build
      - run: pnpm test
      - name: Deploy
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          VITE_APP_ID: ${{ secrets.VITE_APP_ID }}
          JWT_SECRET: ${{ secrets.JWT_SECRET }}
        run: |
          # Add deployment commands here
```

---

## CLONING FROM GITHUB

### For Team Members

```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/myanmarecommerce-social.git
cd myanmarecommerce-social

# Install dependencies
pnpm install

# Create .env file from template
cp .env.production.example .env.production

# Edit with actual values
nano .env.production

# Start development server
pnpm run dev
```

### For Production Deployment

```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/myanmarecommerce-social.git
cd myanmarecommerce-social

# Checkout production branch
git checkout main

# Install dependencies
pnpm install --frozen-lockfile

# Setup environment
cp .env.production.example .env.production
# Edit with production values

# Apply database migrations
pnpm run db:push

# Build application
pnpm run build

# Start server
NODE_ENV=production pnpm start
```

---

## GITHUB COMMANDS REFERENCE

### Basic Commands

```bash
# Check remote
git remote -v

# Add remote
git remote add github https://github.com/USERNAME/REPO.git

# Remove remote
git remote remove github

# Push to GitHub
git push github main
git push github develop
git push github --tags

# Pull from GitHub
git pull github main

# Fetch from GitHub
git fetch github
```

### Branch Management

```bash
# Create new branch
git checkout -b feature/new-feature

# Push branch to GitHub
git push github feature/new-feature

# Create pull request
# Go to GitHub and click "Compare & pull request"

# Merge pull request
# Go to GitHub and click "Merge pull request"

# Delete branch locally
git branch -d feature/new-feature

# Delete branch on GitHub
git push github --delete feature/new-feature
```

### Tag Management

```bash
# Create tag
git tag -a v1.0.0 -m "Release version 1.0.0"

# Push tag to GitHub
git push github v1.0.0

# Push all tags
git push github --tags

# List tags
git tag -l

# Delete tag locally
git tag -d v1.0.0

# Delete tag on GitHub
git push github --delete v1.0.0
```

---

## REPOSITORY STRUCTURE

```
myanmarecommerce-social/
├── .github/
│   ├── workflows/
│   │   ├── deploy.yml
│   │   ├── test.yml
│   │   └── lint.yml
│   └── ISSUE_TEMPLATE/
├── client/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   ├── index.html
│   └── vite.config.ts
├── server/
│   ├── _core/
│   ├── routers/
│   ├── repositories/
│   ├── services/
│   ├── db.ts
│   ├── routers.ts
│   └── socket.ts
├── drizzle/
│   ├── schema.ts
│   ├── schema-*.ts
│   ├── migrations/
│   └── relations.ts
├── shared/
│   ├── _core/
│   ├── const.ts
│   └── types.ts
├── storage/
│   └── storage.ts
├── .env.production.example
├── .env.postgresql
├── .gitignore
├── .prettierignore
├── .prettierrc
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── drizzle.config.ts
├── README.md
├── LICENSE
├── DEPLOYMENT_DEPENDENCIES.md
├── PROJECT_STRUCTURE_REPORT.md
├── DEPLOYMENT_VALIDATION_REPORT.md
└── GITHUB_EXPORT_GUIDE.md
```

---

## SECURITY BEST PRACTICES

### 1. Protect Secrets

✅ **DO:**
- Store secrets in GitHub Secrets
- Use environment variables
- Use .env files (not committed)
- Rotate credentials regularly

❌ **DON'T:**
- Commit .env files
- Hardcode secrets in code
- Share credentials in commits
- Use weak secrets

### 2. Protect Main Branch

✅ **DO:**
- Require pull request reviews
- Require status checks to pass
- Dismiss stale reviews
- Require up-to-date branches

❌ **DON'T:**
- Push directly to main
- Force push to main
- Merge without reviews
- Skip CI checks

### 3. Manage Access

✅ **DO:**
- Use role-based access
- Require 2FA for admins
- Audit access logs
- Remove inactive members

❌ **DON'T:**
- Share credentials
- Use personal tokens
- Grant excessive permissions
- Leave old members with access

---

## TROUBLESHOOTING

### Issue: "fatal: remote origin already exists"

**Solution:**
```bash
git remote remove origin
git remote add github https://github.com/USERNAME/REPO.git
```

### Issue: "Permission denied (publickey)"

**Solution:**
```bash
# Generate SSH key
ssh-keygen -t ed25519 -C "your_email@example.com"

# Add to GitHub
# Go to GitHub → Settings → SSH and GPG keys → New SSH key

# Test connection
ssh -T git@github.com
```

### Issue: "fatal: The current branch main has no upstream branch"

**Solution:**
```bash
git push -u github main
```

### Issue: "Updates were rejected because the tip of your current branch is behind"

**Solution:**
```bash
git pull github main
git push github main
```

---

## NEXT STEPS

1. **Export to GitHub** (using Manus UI or manual method)
2. **Verify repository** (check structure, no secrets)
3. **Configure GitHub** (settings, branch protection, secrets)
4. **Setup CI/CD** (GitHub Actions workflows)
5. **Add team members** (collaborators with appropriate roles)
6. **Document deployment** (add deployment instructions to README)
7. **Setup monitoring** (configure alerts and notifications)

---

## DEPLOYMENT FROM GITHUB

### For DigitalOcean App Platform

1. Go to DigitalOcean → App Platform
2. Click "Create App"
3. Select "GitHub" as source
4. Authorize and select repository
5. Configure build and deploy settings
6. Add environment variables from GitHub Secrets
7. Deploy

### For AWS Elastic Beanstalk

1. Go to AWS → Elastic Beanstalk
2. Create new environment
3. Select Node.js platform
4. Configure source as GitHub
5. Select repository and branch
6. Add environment variables
7. Deploy

### For Heroku

1. Go to Heroku Dashboard
2. Create new app
3. Connect to GitHub repository
4. Enable automatic deploys
5. Add environment variables
6. Deploy

---

## MAINTENANCE

### Regular Tasks

- [ ] Review and merge pull requests
- [ ] Monitor CI/CD pipeline
- [ ] Update dependencies (Dependabot)
- [ ] Review security alerts
- [ ] Backup repository
- [ ] Archive old branches
- [ ] Update documentation

### Monthly Tasks

- [ ] Review access logs
- [ ] Audit collaborators
- [ ] Review security settings
- [ ] Update deployment docs
- [ ] Test disaster recovery

### Quarterly Tasks

- [ ] Security audit
- [ ] Performance review
- [ ] Dependency updates
- [ ] Documentation refresh
- [ ] Team training

---

## SUPPORT & RESOURCES

- GitHub Docs: https://docs.github.com/
- Git Documentation: https://git-scm.com/doc
- GitHub Actions: https://github.com/features/actions
- GitHub Security: https://github.com/security

---

**Document Status:** ✅ COMPLETE  
**Last Updated:** June 23, 2026  
**Version:** 1.0  
**Ready for Export:** YES
