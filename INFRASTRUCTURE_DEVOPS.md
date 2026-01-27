# Lumina IDE - Infrastructure & DevOps Map

## Overview
**CI/CD Platform**: GitHub Actions
**Deployment Target**: GitHub Releases
**Distribution**: Homebrew Cask + Direct Download
**Build Platform**: macOS (for native builds)
**Security**: CodeQL, Gitleaks, Dependabot

---

## CI/CD Pipelines

### 1. Continuous Integration (ci.yml)
**Trigger**: Push to main, Pull requests to main
**Runner**: ubuntu-latest
**Purpose**: Quality gates for all code changes

**Pipeline Steps**:
```yaml
1. Checkout code (actions/checkout@v4)
2. Dependency Review (actions/dependency-review-action@v4)
   - Only on PRs
   - Checks for vulnerable dependencies
3. Setup Node.js v20 (actions/setup-node@v4)
   - With npm cache
4. Install dependencies (npm ci)
5. Lint (npm run lint)
   - ESLint with TypeScript + React rules
6. Unit tests (npm test)
   - Vitest with jsdom
7. Build (npm run build)
   - TypeScript compilation
   - Vite bundling
   - Electron compilation
```

**Concurrency**: 
- Group: `ci-${{ github.ref }}`
- Cancel in-progress on new push

**Permissions**:
- contents: read
- pull-requests: read

---

### 2. Build and Release (release.yml)
**Trigger**: 
- Push to tags matching `v*` (e.g., v1.0.0)
- Manual workflow_dispatch

**Jobs**:

#### Job 1: build-macos
**Runner**: macos-latest
**Purpose**: Build macOS application bundles

**Steps**:
```yaml
1. Checkout code
2. Setup Node.js v20 (with npm cache)
3. Install dependencies (npm ci)
4. Lint (npm run lint)
5. Unit tests (npm test)
6. Build application (npm run build)
   - Frontend: Vite build → dist/
   - Electron: TypeScript → dist-electron/
7. Package for macOS (npm run dist)
   - electron-builder
   - Creates DMG + ZIP
   - Universal binary (Intel + Apple Silicon)
   - Output: release/
8. Upload DMG artifact (retention: 30 days)
9. Upload ZIP artifact (retention: 30 days)
```

**Environment Variables**:
- `GH_TOKEN`: For GitHub API access
- Apple notarization (commented out, not yet configured):
  - `APPLE_ID`
  - `APPLE_APP_SPECIFIC_PASSWORD`
  - `APPLE_TEAM_ID`

#### Job 2: create-release
**Runner**: ubuntu-latest
**Depends On**: build-macos
**Condition**: Only on tag push (not manual dispatch)

**Steps**:
```yaml
1. Download DMG artifact
2. Download ZIP artifact
3. Create GitHub Release (softprops/action-gh-release@v2)
   - Name: "Lumina IDE {tag}"
   - Draft: false
   - Prerelease: auto-detect (if tag contains -beta or -alpha)
   - Generate release notes: true
   - Attach: DMG + ZIP files
```

**Permissions**:
- contents: write (for creating releases)

---

### 3. Security Scanning (security.yml)
**Trigger**: 
- Push to main
- Pull requests to main
- Weekly schedule (Sunday at midnight UTC)

**Jobs**:

#### Job 1: codeql
**Runner**: ubuntu-latest
**Purpose**: Static code analysis for security vulnerabilities
**Continue on Error**: true (non-blocking)

**Steps**:
```yaml
1. Checkout code
2. Initialize CodeQL (github/codeql-action/init@v3)
   - Languages: javascript-typescript
3. Autobuild (github/codeql-action/autobuild@v3)
4. Analyze (github/codeql-action/analyze@v3)
```

**Note**: CodeQL on private repos requires GitHub Advanced Security

#### Job 2: secret-scan
**Runner**: ubuntu-latest
**Purpose**: Scan for leaked secrets in git history

**Steps**:
```yaml
1. Checkout code (full history: fetch-depth: 0)
2. Run Gitleaks (gitleaks/gitleaks-action@v2)
   - Scans entire git history
   - Detects API keys, passwords, tokens
```

**Permissions**:
- contents: read
- security-events: write

---

## Dependency Management

### Dependabot Configuration
**File**: `.github/dependabot.yml`
**Purpose**: Automated dependency updates

#### NPM Dependencies
- **Schedule**: Weekly (Monday)
- **Open PR Limit**: 5
- **Grouping Strategy**:
  - `dev-dependencies`: All devDependencies grouped
  - `production-dependencies`: All dependencies grouped
- **Commit Prefix**: `chore(deps)`
- **Labels**: `dependencies`, `automated`

#### GitHub Actions
- **Schedule**: Weekly
- **Commit Prefix**: `chore(ci)`
- **Labels**: `ci`, `automated`

**Benefits**:
- Reduces PR noise (grouped updates)
- Consistent commit messages
- Automatic labeling
- Weekly cadence balances freshness vs. noise

---

## Code Quality Tools

### 1. ESLint
**Config**: `eslint.config.js` (flat config format)
**Plugins**:
- @eslint/js (recommended rules)
- typescript-eslint (TypeScript rules)
- eslint-plugin-react (React best practices)
- eslint-plugin-react-hooks (hooks rules)

**Key Rules**:
```javascript
'react/react-in-jsx-scope': 'off',  // Not needed with new JSX transform
'react-hooks/rules-of-hooks': 'error',  // Enforce hooks rules
'react-hooks/exhaustive-deps': 'warn',  // Warn on missing deps
'@typescript-eslint/no-unused-vars': 'warn',  // Allow _ prefix for unused
'@typescript-eslint/no-explicit-any': 'warn',  // Discourage any
```

**Ignored Paths**:
- dist/
- dist-electron/
- release/
- node_modules/

**Execution**:
- `npm run lint`: Check for issues
- `npm run lint:fix`: Auto-fix issues

### 2. TypeScript
**Config**: `tsconfig.json`
**Strict Mode**: Enabled
**Target**: ES2020
**Module**: ESNext
**JSX**: react-jsx (new transform)

**Key Settings**:
- `strict: true`: All strict checks enabled
- `noUnusedLocals: false`: Disabled for flexibility
- `noUnusedParameters: false`: Disabled for flexibility
- `noFallthroughCasesInSwitch: true`: Prevent bugs
- `skipLibCheck: true`: Faster compilation

### 3. Vitest
**Config**: `vite.config.ts`
**Environment**: jsdom (for React testing)
**Setup**: `src/test/setup.ts`
**Coverage Provider**: v8
**Coverage Reporters**: text, json, html

**Test Patterns**:
- `src/**/*.{test,spec}.{ts,tsx}`
- `electron/**/*.{test,spec}.ts`

**Coverage Exclusions**:
- node_modules/
- dist/
- dist-electron/
- src/test/

---

## Git Hooks

### Pre-commit Hooks
**Tool**: Husky 9.1.7
**Config**: `.husky/pre-commit`

**Hooks**:
```bash
npm run lint && npm test
```

**Purpose**:
- Prevent committing code with lint errors
- Prevent committing code with failing tests
- Fast feedback loop

### Pre-commit Framework
**Tool**: pre-commit (Python-based)
**Config**: `.pre-commit-config.yaml`

**Hooks**:
1. **pre-commit-hooks** (v4.5.0):
   - trailing-whitespace: Remove trailing whitespace
   - end-of-file-fixer: Ensure files end with newline
   - check-yaml: Validate YAML syntax
   - check-added-large-files: Prevent large file commits

2. **gitleaks** (v8.18.2):
   - Scan for secrets before commit
   - Prevents accidental credential leaks

---

## Build Configuration

### Electron Builder
**Config**: `package.json` → `build` section

**Settings**:
```json
{
  "appId": "com.lumina.ide",
  "productName": "Lumina IDE",
  "artifactName": "${productName}-${version}-${os}-${arch}.${ext}",
  "directories": {
    "output": "release",
    "buildResources": "build"
  },
  "files": [
    "dist/**/*",
    "dist-electron/**/*"
  ],
  "mac": {
    "target": [
      { "target": "dmg", "arch": ["universal"] },
      { "target": "zip", "arch": ["universal"] }
    ],
    "icon": "build/icon.icns",
    "category": "public.app-category.developer-tools",
    "hardenedRuntime": true,
    "gatekeeperAssess": false,
    "entitlements": "build/entitlements.mac.plist",
    "entitlementsInherit": "build/entitlements.mac.plist"
  },
  "publish": {
    "provider": "github",
    "owner": "AbstergoSweden",
    "repo": "lumina-ide",
    "private": true
  }
}
```

**Key Features**:
- **Universal Binary**: Supports Intel + Apple Silicon
- **Hardened Runtime**: macOS security requirement
- **Entitlements**: Required for Keychain access (safeStorage)
- **DMG + ZIP**: Two distribution formats
- **GitHub Publishing**: Integrated with GitHub Releases

### Vite Configuration
**Config**: `vite.config.ts`

**Settings**:
```typescript
{
  plugins: [react()],
  base: './',  // Relative paths for Electron
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: { provider: 'v8' }
  }
}
```

---

## Environment Management

### Environment Variables
**Development**:
- `VITE_DEV_SERVER_URL`: Set by dev:electron script
- No .env files committed (in .gitignore)

**Production**:
- No environment variables needed
- API keys stored encrypted via Electron safeStorage

### Secrets Management
**GitHub Secrets** (for CI/CD):
- `GITHUB_TOKEN`: Auto-provided by GitHub Actions
- `APPLE_ID`: (Not yet configured)
- `APPLE_APP_SPECIFIC_PASSWORD`: (Not yet configured)
- `APPLE_TEAM_ID`: (Not yet configured)

**Local Development**:
- API keys entered via UI
- Encrypted with Electron safeStorage
- Stored in macOS Keychain
- Never in environment variables or files

---

## Version Control

### .gitignore
**Ignored Paths**:
```
# Dependencies
node_modules/

# Build outputs
dist/
dist-electron/
dist-ssr/
release/

# Environment files
.env
.env.local
.env.*.local

# Logs
logs/
*.log

# Editor
.vscode/* (except extensions.json)
.idea/
.DS_Store

# Build artifacts
*.dmg
*.zip
*.app

# TypeScript cache
*.tsbuildinfo

# Test coverage
coverage/
```

### Branch Strategy
**Main Branch**: `main`
- Protected branch
- Requires PR for changes
- CI must pass before merge

**Release Strategy**:
- Tag-based releases (v1.0.0, v1.1.0, etc.)
- Semantic versioning
- Auto-generated release notes
- Pre-release detection (beta/alpha in tag)

---

## Distribution Channels

### 1. GitHub Releases
**Primary Distribution**
- Automated via release.yml
- DMG + ZIP artifacts
- Release notes auto-generated
- Version tagged (v*)

**Download URL Pattern**:
```
https://github.com/AbstergoSweden/lumina-ide/releases/download/v{version}/Lumina-IDE-{version}-mac-universal.dmg
```

### 2. Homebrew Cask
**Tap**: `AbstergoSweden/homebrew-lumina`
**Installation**:
```bash
brew tap AbstergoSweden/homebrew-lumina
brew install --cask lumina-ide
```

**Update Process**:
- Manual cask update after GitHub release
- Points to GitHub Releases for download

### 3. Manual Download
**Source**: GitHub Releases page
**Process**:
1. Download DMG
2. Open DMG
3. Drag to Applications folder
4. First launch: Right-click → Open (Gatekeeper)

---

## Monitoring & Observability

### Build Monitoring
- GitHub Actions dashboard
- Email notifications on failure
- PR status checks

### Security Monitoring
- CodeQL weekly scans
- Gitleaks on every commit
- Dependabot security alerts
- GitHub Security tab

### No Application Telemetry
- Zero data collection
- No crash reporting
- No usage analytics
- Privacy-first design

---

## Infrastructure Requirements

### Development Environment
- **OS**: macOS 11.0+ (for full development)
- **Node.js**: v18+ (v20 recommended)
- **npm**: v9+ (comes with Node.js)
- **Git**: v2.x
- **Xcode Command Line Tools**: For native builds

### CI/CD Environment
- **GitHub Actions**: Free tier sufficient
- **macOS Runner**: For building macOS apps
- **Ubuntu Runner**: For CI and release creation
- **Storage**: Artifacts retained 30 days

### No External Infrastructure
- No servers
- No databases
- No CDN
- No monitoring services
- Fully GitHub-hosted

---

## Deployment Process

### Manual Release
```bash
# 1. Update version in package.json
npm version patch|minor|major

# 2. Push tag
git push origin v1.0.0

# 3. GitHub Actions automatically:
#    - Builds macOS app
#    - Runs tests
#    - Creates GitHub Release
#    - Uploads DMG + ZIP

# 4. Update Homebrew cask (manual)
#    - Update version in cask file
#    - Update SHA256 checksum
#    - Submit PR to homebrew-lumina
```

### Automated Release (via workflow_dispatch)
```bash
# Trigger from GitHub UI:
# Actions → Build and Release → Run workflow
# Input: version tag (e.g., v1.0.0)
```

---

## Rollback Strategy

### GitHub Release Rollback
1. Mark release as pre-release or draft
2. Users can download previous version from Releases page
3. Homebrew users: `brew install --cask lumina-ide@{version}`

### No Auto-Update
- App does not auto-update
- Users manually download new versions
- Reduces risk of forced bad updates

---

## Security Hardening

### Code Scanning
- **CodeQL**: Weekly static analysis
- **Gitleaks**: Secret detection on every commit
- **Dependabot**: Vulnerability alerts
- **Dependency Review**: On every PR

### Build Security
- **Hardened Runtime**: macOS security feature
- **Code Signing**: Required for macOS distribution
- **Entitlements**: Minimal permissions (Keychain only)
- **Gatekeeper**: macOS verification on first launch

### Supply Chain Security
- **npm ci**: Uses package-lock.json (reproducible builds)
- **Dependabot**: Keeps dependencies updated
- **No postinstall scripts**: Prevents malicious code execution

---

## Performance Optimization

### Build Performance
- **npm cache**: Cached in GitHub Actions
- **Incremental builds**: TypeScript incremental compilation
- **Parallel jobs**: CI and release jobs run in parallel

### Artifact Management
- **Retention**: 30 days (balances storage vs. availability)
- **Compression**: ZIP format for smaller downloads
- **Universal Binary**: Single download for all Macs

---

## Known Limitations

### Apple Notarization
- **Status**: Not yet configured
- **Impact**: Users see Gatekeeper warning on first launch
- **Workaround**: Right-click → Open
- **Future**: Configure APPLE_ID secrets for notarization

### Windows/Linux Builds
- **Status**: Not configured
- **Reason**: macOS-focused development
- **Future**: Add Windows/Linux targets to electron-builder

### Auto-Update
- **Status**: Not implemented
- **Reason**: Privacy-first design
- **Future**: Optional auto-update with user consent

---

## Maintenance Tasks

### Weekly
- Review Dependabot PRs
- Merge dependency updates
- Check security scan results

### Monthly
- Review GitHub Actions usage
- Update documentation
- Triage issues

### Quarterly
- Review and update CI/CD workflows
- Update GitHub Actions versions
- Review security policies

---

## Disaster Recovery

### GitHub Outage
- **Impact**: No CI/CD, no releases
- **Mitigation**: Local builds still work (`npm run dist`)
- **Recovery**: Wait for GitHub restoration

### Build Failure
- **Detection**: GitHub Actions notification
- **Diagnosis**: Check workflow logs
- **Resolution**: Fix issue, re-run workflow

### Corrupted Release
- **Detection**: User reports, download verification
- **Resolution**: Delete release, rebuild, re-release
- **Prevention**: Test builds locally before tagging

---

## Future Improvements

### Short-term
1. Configure Apple notarization
2. Add E2E tests to CI
3. Implement auto-update (optional)
4. Add Windows/Linux builds

### Long-term
1. Self-hosted runners for faster builds
2. Automated Homebrew cask updates
3. Beta/nightly release channels
4. Performance benchmarking in CI
5. Visual regression testing
