# Master TODO Backlog - Lumina IDE

**Repository**: https://github.com/AbstergoSweden/lumina-ide  
**Analysis Date**: January 26, 2026  
**Health Score**: 7.8/10  

---

## Priority Matrix

| Priority | Count | Categories |
|----------|-------|------------|
| Critical | 0 | - |
| High | 1 | BUG |
| Medium | 10 | SEC (3), DEBT (5), BOOT (2) |
| Low | 12 | SEC (4), DEBT (8) |
| **Total** | **23** | |

---

## Critical (P0) - Stop the Line

**None** ✅

---

## High Priority (P1) - This Week

### BUG-001: Inconsistent Error Handling Patterns
**Severity**: High | **Risk**: Medium | **Category**: Code Quality  
**Files**: Multiple (`useProject.ts`, `useFileOperations.ts`, `llm.ts`, `tools.ts`, `main.ts`)  
**Root Cause**: No error handling guidelines or utilities  
**Impact**: Inconsistent UX, hard to debug, some errors invisible to users  
**Blocked By**: None

---

## Medium Priority (P2) - This Sprint

### SEC-001: Outdated Electron Version
**Severity**: Medium | **Risk**: High | **Category**: Security  
**File**: `package.json:70`  
**Root Cause**: Dependency not updated since initial development  
**Evidence**: `"electron": "^29.1.0"` (current stable: 33.x)  
**Impact**: Missing security patches from Electron 30-33  
**Blocked By**: None

### SEC-002: CSP Allows All HTTPS Connections
**Severity**: Medium | **Risk**: Medium | **Category**: Security  
**File**: `electron/main.ts:241`  
**Root Cause**: CSP designed for flexibility with custom API endpoints  
**Evidence**: `"connect-src 'self' https:; "`  
**Impact**: Malicious code could exfiltrate data to any HTTPS server  
**Blocked By**: Need to decide on approach (whitelist vs. user-configurable)

### SEC-003: No Session Timeout
**Severity**: Medium | **Risk**: Medium | **Category**: Security  
**File**: `src/hooks/useSettings.ts`  
**Root Cause**: No inactivity detection implemented  
**Evidence**: Settings state never cleared after load  
**Impact**: Unattended IDE exposes API keys in memory  
**Blocked By**: None

### BOOT-001: Add Global Unhandled Rejection Handler
**Severity**: Medium | **Risk**: Medium | **Category**: Boot Reliability  
**File**: `src/index.tsx`  
**Root Cause**: No global handler for unhandled promise rejections  
**Impact**: Unhandled async errors crash app silently  
**Blocked By**: None

### BOOT-002: Add IPC Timeout Wrapper
**Severity**: Medium | **Risk**: Medium | **Category**: Boot Reliability  
**File**: `src/utils/ipc.ts` (new file)  
**Root Cause**: IPC calls have no timeout  
**Impact**: UI freeze if Electron main process unresponsive  
**Blocked By**: None

### DEBT-001: Circular Dependency Risk
**Severity**: Medium | **Risk**: Medium | **Category**: Architecture  
**Files**: `src/hooks/useProject.ts:40`, `src/hooks/useFileOperations.ts`  
**Root Cause**: Direct state mutation, tight coupling  
**Impact**: Tight coupling, breaks React immutability, hard to reason about  
**Blocked By**: None

### DEBT-002: `any` Type Usage
**Severity**: Medium | **Risk**: Low | **Category**: Type Safety  
**Files**: `electron/main.ts:74`, `src/services/llm.ts:52,167,171,200,206`  
**Root Cause**: Missing type definitions for Electron extensions and LLM APIs  
**Impact**: Loses type safety benefits  
**Blocked By**: None

### DEBT-005: Duplicated Path Manipulation Logic
**Severity**: Medium | **Risk**: Low | **Category**: Code Quality  
**Files**: `useFileOperations.ts:52,85,147,196`, `useProject.ts:44`  
**Root Cause**: No path utility module  
**Impact**: Maintenance burden, inconsistency risk  
**Blocked By**: None

---

## Low Priority (P3) - Backlog

### SEC-004: No Request Timeout on API Calls
**Severity**: Low | **Risk**: Medium | **Category**: Security  
**File**: `src/services/llm.ts:217-232`  
**Fix**: Add 30-second timeout with AbortController

### SEC-005: Console Logging in Production
**Severity**: Low | **Risk**: Low | **Category**: Security  
**File**: `src/components/ErrorBoundary.tsx:23`  
**Fix**: Wrap in `NODE_ENV !== 'production'` check

### SEC-006: No File Size Limit on Write
**Severity**: Low | **Risk**: Low | **Category**: Security  
**File**: `electron/main.ts:151-160`  
**Fix**: Add 100MB size limit

### SEC-007: No Input Validation for File Names
**Severity**: Low | **Risk**: Low | **Category**: Security  
**File**: `src/hooks/useFileOperations.ts`  
**Fix**: Validate against invalid characters

### DEBT-006 through DEBT-019: Various low-priority technical debt items

---

## Implementation Roadmap

### Week 1: Critical Security & Reliability
- [ ] SEC-001: Upgrade Electron to 33.x
- [ ] BUG-001: Standardize error handling
- [ ] BOOT-001: Add global error handlers
- [ ] BOOT-002: Add IPC timeout wrapper

### Week 2: Security Hardening
- [ ] SEC-002: Restrict CSP
- [ ] SEC-003: Add session timeout
- [ ] SEC-004: Add API request timeout

### Week 3: Code Quality & Performance
- [ ] DEBT-001: Integrate Immer
- [ ] DEBT-005: Extract path utilities
- [ ] DEBT-002: Add proper type definitions

### Week 4: Testing & Documentation
- [ ] Run test coverage report
- [ ] Add missing tests
- [ ] Update documentation
