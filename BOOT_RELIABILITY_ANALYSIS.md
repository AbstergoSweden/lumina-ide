# Phase 1: Boot Reliability Analysis

## Boot Sequence Map

### Electron Main Process (electron/main.ts)
1. **App Lifecycle**: `app.whenReady()` → `createWindow()`
2. **Window Creation**: BrowserWindow instantiated with security settings
3. **Content Loading**:
   - Dev: `mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)`
   - Prod: `mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))`
4. **IPC Handlers**: Registered synchronously (secure storage, file operations)

### React Application (src/index.tsx → App.tsx)
1. **Root Element Check**: `document.getElementById('root')` - throws if missing
2. **Error Boundary**: Wraps entire app, catches React errors
3. **App Component Mount**:
   - `useSettings()` hook initialization
   - `useProject()` hook initialization  
   - `useChat()` hook initialization
   - `useFileOperations()` hook initialization

### Boot Gates Identified

#### Gate 1: Settings/Security Check (useSettings.ts:33-51)
**Location**: `src/hooks/useSettings.ts:33-51`
**Type**: Async initialization in useEffect
**Behavior**:
- Checks `window.electronAPI.secureLoad('app-settings')` (Electron)
- Checks `hasEncryptedSettings()` (Web/IndexedDB)
- If encrypted settings exist → shows unlock modal (`setShowUnlock(true)`)
- **Convergence**: Always converges (either loads settings or shows modal)
- **Timeout**: None
- **Error Handling**: Silent failure (returns empty object on error)

#### Gate 2: Project Loading (useProject.ts:65-101)
**Location**: `src/hooks/useProject.ts:65-101`
**Type**: User-initiated (no automatic loading)
**Behavior**:
- App starts with no project loaded
- User must click "Open Folder" to load project
- **Convergence**: N/A (user action required)
- **No blocking behavior**

#### Gate 3: File Reading (useProject.ts:104-129)
**Location**: `src/hooks/useProject.ts:104-129`
**Type**: Async file read on file selection
**Behavior**:
- Large file handling (>2MB): truncates file
- Reads file content via `fileHandle.text()`
- **Convergence**: Always (either reads or shows error toast)
- **Timeout**: None (relies on browser File API)
- **Error Handling**: Try-catch with toast notification

#### Gate 4: Autosave (useProject.ts:31-63)
**Location**: `src/hooks/useProject.ts:31-63`
**Type**: Background async operation
**Behavior**:
- 1-second debounce timer
- Writes to disk via `window.electronAPI.files.createFile()`
- **Convergence**: Always (either succeeds or shows error toast)
- **Timeout**: None on IPC call
- **Error Handling**: Promise catch with toast notification

## Boot Instrumentation Assessment

### ✅ Present
- [x] Error Boundary at app root (ErrorBoundary.tsx)
- [x] Root element validation with throw (index.tsx:26)
- [x] Console error logging in ErrorBoundary (line 23)
- [x] Visible error state in ErrorBoundary (lines 28-46)
- [x] Toast notifications for async failures

### ❌ Missing
- [ ] Startup timeline markers (no timestamped boot logs)
- [ ] Global unhandled promise rejection handler
- [ ] Startup watchdog timeout (no 15s timeout)
- [ ] Boot diagnostics on timeout
- [ ] IPC timeout handling (secure storage, file operations)
- [ ] Network request timeouts (chat API calls)

## Boot Convergence Analysis

### Current State: **HEALTHY** ✅

**Rationale**:
1. **No splash screen** - App renders immediately, no stuck loading state possible
2. **No automatic async gates** - Settings load is non-blocking (shows unlock modal if needed)
3. **Error boundary present** - Catches React errors and shows visible recovery UI
4. **User-initiated actions** - Project loading and file operations are explicit user actions
5. **Graceful degradation** - App works without saved settings, without project loaded

### Potential Hang Points: **LOW RISK**

1. **Settings unlock modal** (Low Risk)
   - User can dismiss modal and continue without loading settings
   - No infinite loop or blocking behavior
   - **Mitigation**: Already has "Continue without loading" button

2. **Large file reading** (Low Risk)
   - Truncates files >2MB automatically
   - Has error handling with toast
   - **Mitigation**: Already implemented

3. **Autosave IPC calls** (Medium Risk)
   - No timeout on `window.electronAPI.files.createFile()`
   - Could hang if Electron main process is unresponsive
   - **Mitigation**: Add timeout wrapper (see recommendations)

4. **Chat API calls** (Medium Risk - out of scope for boot)
   - Not a boot gate (user-initiated after app is ready)
   - Should have timeout (need to check useChat.ts)

## Missing Instrumentation Details

### 1. Startup Timeline Markers
**Severity**: Low
**Impact**: Debugging boot issues is harder without timestamps
**Recommendation**: Add console.time/timeEnd markers:
```typescript
// src/index.tsx
console.time('BOOT: React mount');
const root = ReactDOM.createRoot(rootElement);
console.timeEnd('BOOT: React mount');

// src/App.tsx (in useEffect)
useEffect(() => {
  console.log('BOOT: App component mounted', Date.now());
}, []);
```

### 2. Global Unhandled Rejection Handler
**Severity**: Medium
**Impact**: Unhandled promise rejections could cause silent failures
**Recommendation**: Add to index.tsx:
```typescript
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  // Optionally show toast or error UI
});
```

### 3. Startup Watchdog Timeout
**Severity**: Low (not needed given current architecture)
**Impact**: No automatic boot timeout needed since no blocking gates
**Recommendation**: Skip for now, revisit if splash screen added

### 4. IPC Timeout Handling
**Severity**: Medium
**Impact**: IPC calls could hang indefinitely if main process unresponsive
**Recommendation**: Add timeout wrapper:
```typescript
// src/utils/ipc.ts
export const ipcWithTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number = 5000
): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('IPC timeout')), timeoutMs)
    )
  ]);
};
```

## Recommendations

### Immediate (Do Now)
None - boot reliability is already solid

### Short-term (This Week)
- [ ] Add global unhandled rejection handler (BOOT-001)
- [ ] Add IPC timeout wrapper for file operations (BOOT-002)
- [ ] Add startup timeline markers for debugging (BOOT-003)

### Medium-term (This Sprint)
- [ ] Add timeout to chat API calls (check useChat.ts) (BOOT-004)
- [ ] Add retry logic for failed autosaves (BOOT-005)

### Long-term (Backlog)
- [ ] Add telemetry for boot performance (if needed)
- [ ] Add health check endpoint (if backend added)

## Health Score: 8/10

**Strengths**:
- No blocking boot gates
- Error boundary with visible recovery
- Graceful degradation
- User-initiated async operations

**Weaknesses**:
- Missing global unhandled rejection handler
- No IPC timeout handling
- No startup timeline markers
- No watchdog timeout (not critical given architecture)

**Overall Assessment**: Boot reliability is **HEALTHY**. The app has a simple, non-blocking boot sequence with good error handling. The main risks are around IPC timeouts and unhandled promise rejections, which are medium priority improvements.
