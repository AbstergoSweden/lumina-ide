# Security Policy

## Overview

Lumina IDE is designed with a **local-first, privacy-focused** architecture. Your code and conversations stay on your machine unless you explicitly interact with an AI provider.

## Threat Model

### In Scope

| Threat | Mitigation |
| -------- | ------------ |
| API key theft from disk | Keys encrypted using macOS Keychain (Electron safeStorage) |
| API key exposure in logs | Keys never logged; masked in UI |
| Malicious external scripts | No CDN dependencies; CSP blocks inline scripts |
| Man-in-the-middle attacks | HTTPS only for API calls; CSP enforced |
| Renderer code injection | Context isolation enabled; no nodeIntegration |

### Out of Scope

| Threat | Reason |
| -------- | -------- |
| Physical device access | If attacker has device access, Keychain extraction is possible |
| Compromised AI provider | We cannot control provider-side security |
| Malicious project files | Opening untrusted code is inherently risky |

## Secret Storage

### Desktop (Electron)

API keys are stored using Electron's `safeStorage` API, which uses:

- **macOS**: Keychain Services (encrypted with user password)
- **Windows**: DPAPI
- **Linux**: libsecret (GNOME Keyring)

Keys are encrypted at rest and only accessible to the Lumina IDE process.

```text
~/Library/Application Support/Lumina IDE/secure-settings.enc
```

### Web (Browser - if applicable)

When running in a browser context, keys are encrypted using:

- PBKDF2 key derivation (600,000 iterations)
- AES-256-GCM encryption
- Stored in IndexedDB

This protects against casual inspection but not against sophisticated browser-based attacks.

## Content Security Policy

The app enforces a strict CSP:

```text
default-src 'self';
script-src 'self' 'unsafe-eval';  # Required for Monaco Editor
style-src 'self' 'unsafe-inline'; # Required for styled components
connect-src 'self' https:;        # Allows user-configured API endpoints
img-src 'self' data: blob:;
font-src 'self' data: https://fonts.gstatic.com;
worker-src 'self' blob:;
```

### Why `connect-src https:`?

Users can configure custom OpenAI-compatible endpoints. Rather than maintaining a whitelist, we allow any HTTPS endpoint. This is a conscious tradeoff for flexibility.

### Why `unsafe-eval`?

Monaco Editor requires `eval()` for language features. This is a known limitation of Monaco.

## Electron Security Hardening

- ✅ `contextIsolation: true` - Renderer cannot access Node.js
- ✅ `nodeIntegration: false` - No Node.js APIs in renderer
- ✅ `sandbox: true` - Renderer process sandboxed
- ✅ `webSecurity: true` - Same-origin policy enforced
- ✅ External links open in system browser
- ✅ Window creation blocked from renderer

## Data Flow

```text
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  Renderer   │────>│  IPC Bridge  │────>│    Main     │
│  (UI/React) │     │  (Preload)   │     │  (Electron) │
└─────────────┘     └──────────────┘     └─────────────┘
       │                                        │
       │ HTTPS                                  │ Keychain
       ▼                                        ▼
┌─────────────┐                         ┌─────────────┐
│ AI Provider │                         │  macOS      │
│ (External)  │                         │  Keychain   │
└─────────────┘                         └─────────────┘
```

## Reporting Vulnerabilities

If you discover a security vulnerability:

1. **Do NOT** open a public issue
2. Prefer GitHub Security Advisories (if enabled):
   - https://github.com/AbstergoSweden/lumina-ide/security/advisories
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We aim to respond within 48 hours and will work with you on responsible disclosure.

## Updates

Security updates are released as soon as possible. Enable automatic updates or watch the GitHub releases page.

## Audit Status

This is a personal/small-team project and has not undergone a formal security audit. Use at your own risk for sensitive data.

---

Last updated: 2026-01-22
