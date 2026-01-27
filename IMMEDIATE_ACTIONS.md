# Immediate Actions - Implementation-Ready Patches

**Repository**: https://github.com/AbstergoSweden/lumina-ide  
**Analysis Date**: January 26, 2026  

---

## BOOT-001: Add Global Unhandled Rejection Handler

**Problem**: Unhandled promise rejections crash app silently  
**Root Cause**: No global error handlers for async errors  
**Risk**: Low — Additive change, doesn't modify existing logic  

**⚠️ BEHAVIOR CHANGE**: None (adds safety net only)

### File: `src/index.tsx`

```diff
--- a/src/index.tsx
+++ b/src/index.tsx
@@ -3,6 +3,7 @@ import ReactDOM from 'react-dom/client';
 import App from './App';
 import ErrorBoundary from './components/ErrorBoundary';
 import './index.css';
+import { pushToast } from './hooks/useToast';
 
 // Type definitions for Electron API exposed via preload
 declare global {
@@ -22,6 +23,20 @@ declare global {
   }
 }
 
+// Global error handlers for unhandled promise rejections and errors
+window.addEventListener('unhandledrejection', (event) => {
+  console.error('[BOOT] Unhandled promise rejection:', event.reason);
+  pushToast('An unexpected error occurred. Please try again.', 'error');
+  // Prevent default browser behavior (console warning)
+  event.preventDefault();
+});
+\n+window.addEventListener('error', (event) => {
+  console.error('[BOOT] Uncaught error:', event.error);
+  pushToast('An unexpected error occurred. Please try again.', 'error');
+  // Don't prevent default - let ErrorBoundary handle React errors
+});
+\n const rootElement = document.getElementById('root');
 if (!rootElement) throw new Error("Could not find root element");
 \n const root = ReactDOM.createRoot(rootElement);
```

**Verification**:
1. Run: `npm run dev`
   - Expected: App starts normally
2. Test unhandled rejection:
   ```javascript
   // In browser console:
   Promise.reject(new Error('Test unhandled rejection'));
   ```
   - Expected: Toast appears with error message, console shows error
3. Manual: Trigger async error in app
   - Expected: User sees toast notification

**Rollback**: Remove added event listeners (lines 26-39)

---

## BOOT-002: Add IPC Timeout Wrapper

**Problem**: IPC calls have no timeout, could hang indefinitely  
**Root Cause**: No timeout mechanism for Electron IPC  
**Risk**: Low — New utility, doesn't modify existing code until adopted  

**⚠️ BEHAVIOR CHANGE**: None (utility only, not yet used)

### File: `src/utils/ipc.ts` (NEW FILE)

```typescript
/**
 * Wraps an IPC promise with a timeout.
 * Rejects if the promise doesn't resolve within the specified time.
 * 
 * @param promise - The IPC promise to wrap
 * @param timeoutMs - Timeout in milliseconds (default: 5000)
 * @returns Promise that resolves with the IPC result or rejects on timeout
 * 
 * @example
 * const result = await ipcWithTimeout(
 *   window.electronAPI.files.createFile(path, content),
 *   5000
 * );
 */
export const ipcWithTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number = 5000
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`IPC timeout after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
};

/**
 * Wraps an IPC call with timeout and error handling.
 * Returns a result object instead of throwing.
 * 
 * @param promise - The IPC promise to wrap
 * @param timeoutMs - Timeout in milliseconds (default: 5000)
 * @returns Promise that always resolves with success/error result
 * 
 * @example
 * const result = await safeIPC(
 *   window.electronAPI.files.createFile(path, content)
 * );
 * if (!result.success) {
 *   console.error(result.error);
 * }
 */
export const safeIPC = async <T>(
  promise: Promise<T>,
  timeoutMs: number = 5000
): Promise<{ success: true; data: T } | { success: false; error: string }> => {
  try {
    const data = await ipcWithTimeout(promise, timeoutMs);
    return { success: true, data };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    return { success: false, error };
  }
};
```

**Verification**:
1. Run: `npm run build`
   - Expected: TypeScript compilation succeeds
2. Import in test file:
   ```typescript
   import { ipcWithTimeout, safeIPC } from './utils/ipc';
   ```
   - Expected: No import errors
3. Manual: Test with mock IPC call
   ```typescript
   const slowPromise = new Promise(resolve => setTimeout(resolve, 10000));
   await ipcWithTimeout(slowPromise, 1000); // Should reject after 1s
   ```
   - Expected: Rejects with timeout error

**Rollback**: Delete `src/utils/ipc.ts`

---

## BOOT-003: Add Startup Timeline Markers

**Problem**: No visibility into boot performance  
**Root Cause**: No instrumentation for boot sequence  
**Risk**: Low — Console logging only, no functional changes  

**⚠️ BEHAVIOR CHANGE**: None (adds logging only)

### File: `src/index.tsx`

```diff
--- a/src/index.tsx
+++ b/src/index.tsx
@@ -39,10 +39,15 @@ window.addEventListener('error', (event) => {
 });
 \n+console.time('[BOOT] React mount');
 const rootElement = document.getElementById('root');
 if (!rootElement) throw new Error("Could not find root element");
 \n const root = ReactDOM.createRoot(rootElement);
+console.timeEnd('[BOOT] React mount');
+\n+console.time('[BOOT] Initial render');
 root.render(
   <React.StrictMode>
     <ErrorBoundary>
@@ -50,3 +55,4 @@ root.render(
     </ErrorBoundary>
   </React.StrictMode>
 );
+console.log('[BOOT] Initial render complete at', Date.now());
```

### File: `src/App.tsx`

```diff
--- a/src/App.tsx
+++ b/src/App.tsx
@@ -27,6 +27,11 @@ import { useFileOperations } from './hooks/useFileOperations';
  */
 const App: React.FC = () => {
+  // Boot instrumentation
+  useEffect(() => {
+    console.log('[BOOT] App component mounted at', Date.now());
+  }, []);
+\n   // 1. Settings & Security
   const {
     settings, setSettings, securityStatus,
```

**Verification**:
1. Run: `npm run dev`
   - Expected: Console shows boot timeline:
     ```
     [BOOT] React mount: 12.34ms
     [BOOT] Initial render complete at 1706308800000
     [BOOT] App component mounted at 1706308800012
     ```
2. Check DevTools console
   - Expected: All boot markers visible

**Rollback**: Remove console.time/timeEnd/log calls

---

## DEBT-005: Extract Path Utilities

**Problem**: Path manipulation logic duplicated 5+ times  
**Root Cause**: No path utility module  
**Risk**: Low — Pure utility functions, easy to test  

**⚠️ BEHAVIOR CHANGE**: None (refactoring only)

### File: `src/utils/paths.ts` (NEW FILE)

```typescript
import { Project } from '../types';

/**
 * Joins project base path with relative path parts.
 * Handles multiple slashes and empty parts.
 * 
 * @param project - The project containing the base path
 * @param parts - Path parts to join
 * @returns Normalized absolute path
 * 
 * @example
 * joinProjectPath(project, 'src', 'App.tsx')
 * // => '/Users/user/project/src/App.tsx'
 */
export const joinProjectPath = (project: Project, ...parts: string[]): string => {
  const base = project.fsRootPath || project.root.path || '';
  const joined = parts.filter(Boolean).join('/');
  return `${base}/${joined}`.replace(/\\/+/g, '/');
};

/**
 * Gets the parent directory path from a file/directory path.
 * 
 * @param path - The file or directory path
 * @returns Parent directory path
 * 
 * @example
 * getParentPath('src/components/App.tsx')
 * // => 'src/components'
 */
export const getParentPath = (path: string): string => {
  return path.split('/').slice(0, -1).join('/');
};

/**
 * Joins path parts with forward slashes.
 * Filters out empty parts.
 * 
 * @param parts - Path parts to join
 * @returns Joined path
 * 
 * @example
 * joinPath('src', '', 'components', 'App.tsx')
 * // => 'src/components/App.tsx'
 */
export const joinPath = (...parts: string[]): string => {
  return parts.filter(Boolean).join('/');
};

/**
 * Normalizes a path by removing duplicate slashes.
 * 
 * @param path - Path to normalize
 * @returns Normalized path
 * 
 * @example
 * normalizePath('/path//to///file.txt')
 * // => '/path/to/file.txt'
 */
export const normalizePath = (path: string): string => {
  return path.replace(/\\/+/g, '/');
};
```

**Verification**:
1. Run: `npm run build`
   - Expected: TypeScript compilation succeeds
2. Run unit tests:
   ```typescript
   import { joinProjectPath, getParentPath, joinPath } from './utils/paths';
   
   // Test joinProjectPath
   const project = { fsRootPath: '/base', ... };
   expect(joinProjectPath(project, 'src', 'App.tsx')).toBe('/base/src/App.tsx');
   
   // Test getParentPath
   expect(getParentPath('src/components/App.tsx')).toBe('src/components');
   
   // Test joinPath
   expect(joinPath('src', '', 'App.tsx')).toBe('src/App.tsx');
   ```
   - Expected: All tests pass

**Rollback**: Delete `src/utils/paths.ts`

**Note**: This creates the utility file. Actual refactoring to use it in `useFileOperations.ts` and `useProject.ts` should be done in a separate commit.

---

## SEC-005: Disable Console Logging in Production

**Problem**: Stack traces logged to console in production  
**Root Cause**: No environment check  
**Risk**: Low — Only affects logging, not functionality  

**⚠️ BEHAVIOR CHANGE**: Console errors hidden in production builds

### File: `src/components/ErrorBoundary.tsx`

```diff
--- a/src/components/ErrorBoundary.tsx
+++ b/src/components/ErrorBoundary.tsx
@@ -20,7 +20,9 @@ class ErrorBoundary extends Component<Props, State> {
     }
 \n     public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
-        console.error('Uncaught error:', error, errorInfo);
+        if (process.env.NODE_ENV !== 'production') {
+            console.error('Uncaught error:', error, errorInfo);
+        }
     }
 \n     public render() {
```

### File: `src/services/db.ts`

```diff
--- a/src/services/db.ts
+++ b/src/services/db.ts
@@ -82,7 +82,9 @@ export const loadEncryptedSettings = async (password: string): Promise<Partial<
         const jsonStr = await decryptData(key, ciphertext.buffer as ArrayBuffer, iv);
         resolve(JSON.parse(jsonStr));
       } catch (e) {
-        console.error("Decryption failed", e);
+        if (process.env.NODE_ENV !== 'production') {
+          console.error("Decryption failed", e);
+        }
         reject(new Error("Invalid password or corrupted data"));
       }
     };
```

**Verification**:
1. Run: `npm run build`
   - Expected: Production build succeeds
2. Test in development:
   - Expected: Console errors still visible
3. Test in production build:
   - Expected: Console errors hidden, user still sees error UI

**Rollback**: Remove `if (process.env.NODE_ENV !== 'production')` checks

---

## DEBT-007: Document Empty Catch Blocks

**Problem**: Empty catch blocks without explanation  
**Root Cause**: Missing comments  
**Risk**: Low — Documentation only  

**⚠️ BEHAVIOR CHANGE**: None (comments only)

### File: `src/services/tools.ts`

```diff
--- a/src/services/tools.ts
+++ b/src/services/tools.ts
@@ -76,7 +76,8 @@ export const searchFiles = async (root: FileNode, query: string): Promise<strin
       if (!node.content && node.fileHandle && node.fileHandle.size <= MAX_LAZY_READ_SIZE) {
         try {
           node.content = await node.fileHandle.text();
-        } catch {
+        } catch (e) {
+          // Intentionally ignore read errors - file may be binary or inaccessible
           // Skip files that can't be read
         }
       }
```

**Verification**:
1. Run: `npm run build`
   - Expected: TypeScript compilation succeeds
2. Code review
   - Expected: Comment explains why error is ignored

**Rollback**: Remove added comment

---

## Summary of Immediate Actions

| ID | Title | Risk | Files Changed | Lines Changed |
|----|-------|------|---------------|---------------|
| BOOT-001 | Global Error Handlers | Low | 1 | +14 |
| BOOT-002 | IPC Timeout Wrapper | Low | 1 (new) | +56 |
| BOOT-003 | Startup Timeline | Low | 2 | +8 |
| DEBT-005 | Path Utilities | Low | 1 (new) | +72 |
| SEC-005 | Production Logging | Low | 2 | +6 |
| DEBT-007 | Document Catches | Low | 1 | +1 |
| **Total** | | | **8 files** | **+157 lines** |

**Total Risk**: Low — All changes are additive or documentation-only  
**Estimated Time**: 2-3 hours (including testing)  
**Dependencies**: None — all changes are independent

**Recommended Order**:
1. BOOT-002 (utility file, no dependencies)
2. DEBT-005 (utility file, no dependencies)
3. BOOT-001 (uses existing pushToast)
4. BOOT-003 (logging only)
5. SEC-005 (simple conditional)
6. DEBT-007 (comment only)

**Testing Checklist**:
- [ ] All TypeScript compilation succeeds
- [ ] App starts and runs normally
- [ ] Unhandled rejection triggers toast
- [ ] Boot timeline visible in console
- [ ] Production build hides console errors
- [ ] All existing tests pass
"}}]