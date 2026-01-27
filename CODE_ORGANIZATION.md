# Lumina IDE - Code Organization Patterns

## Overview
**Architecture Style**: Component-Based React with Custom Hooks
**Pattern**: Separation of Concerns (Presentation / Logic / Services)
**State Management**: React Hooks (no Redux/MobX)
**Type System**: TypeScript with strict mode

---

## Directory Structure

```
lumina-ide/
├── src/                          # Frontend source code
│   ├── App.tsx                   # Main application orchestrator
│   ├── index.tsx                 # React entry point
│   ├── index.css                 # Global styles (Tailwind)
│   ├── types.ts                  # Shared TypeScript interfaces
│   ├── declarations.d.ts         # Type declarations
│   │
│   ├── components/               # UI Components (Presentation Layer)
│   │   ├── FileTree.tsx          # Project file browser
│   │   ├── Editor.tsx            # Monaco editor wrapper
│   │   ├── Modal.tsx             # Settings/dialog modals
│   │   ├── ContextMenu.tsx       # Right-click context menus
│   │   ├── ErrorBoundary.tsx    # Error handling boundary
│   │   ├── Spinner.tsx           # Loading indicator
│   │   ├── Toast.tsx             # Toast notifications
│   │   ├── Icons.tsx             # Lucide icon wrappers
│   │   ├── StopIcon.tsx          # Stop generation icon
│   │   ├── FileTree.test.tsx     # Component tests
│   │   └── Modal.test.tsx        # Component tests
│   │
│   ├── hooks/                    # Custom React Hooks (Logic Layer)
│   │   ├── useSettings.ts        # Settings & security management
│   │   ├── useChat.ts            # AI chat state & interactions
│   │   ├── useProject.ts         # Project/file state management
│   │   ├── useFileOperations.ts  # File CRUD operations
│   │   ├── useToast.tsx          # Toast notification hook
│   │   ├── useChat.test.ts       # Hook tests
│   │   ├── useFileOperations.test.ts
│   │   ├── useProject.test.ts
│   │   ├── useProject.test.tsx
│   │   └── useSettings.test.ts
│   │
│   ├── services/                 # Business Logic Layer
│   │   ├── llm.ts                # AI provider integration (Gemini/OpenAI/Venice)
│   │   ├── tools.ts              # AI tool definitions & execution
│   │   ├── crypto.ts             # Encryption utilities
│   │   ├── db.ts                 # Local storage abstraction
│   │   └── tools.test.ts         # Service tests
│   │
│   ├── test/                     # Test utilities
│   │   └── setup.ts              # Vitest setup
│   │
│   └── reproduction.test.tsx     # Reproduction test cases
│
├── electron/                     # Electron Main Process
│   ├── main.ts                   # Main process entry point
│   ├── preload.ts                # Context bridge (security boundary)
│   ├── pathUtils.ts              # Path validation utilities
│   ├── tsconfig.json             # Electron TypeScript config
│   └── main.test.ts              # Main process tests
│
├── build/                        # Build resources
│   ├── icon.icns                 # macOS app icon
│   └── entitlements.mac.plist    # macOS entitlements
│
├── scripts/                      # Build/utility scripts
├── .github/                      # GitHub configuration
│   ├── workflows/                # CI/CD pipelines
│   │   ├── ci.yml                # Continuous integration
│   │   ├── release.yml           # Release automation
│   │   └── security.yml          # Security scanning
│   ├── ISSUE_TEMPLATE/           # Issue templates
│   ├── PULL_REQUEST_TEMPLATE.md  # PR template
│   ├── CODEOWNERS                # Code ownership
│   └── dependabot.yml            # Dependency updates
│
├── index.html                    # HTML entry point
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript config (frontend)
├── vite.config.ts                # Vite bundler config
├── tailwind.config.js            # Tailwind CSS config
├── postcss.config.js             # PostCSS config
├── eslint.config.js              # ESLint config
├── .pre-commit-config.yaml       # Pre-commit hooks
├── README.md                     # Documentation
├── CONTRIBUTING.md               # Contribution guide
├── SECURITY.md                   # Security policy
├── LICENSE                       # MIT license
└── AGENTS.md                     # AI agent documentation
```

---

## Code Organization Patterns

### 1. Component Layer (Presentation)
**Location**: `src/components/`
**Responsibility**: UI rendering, user interactions, visual presentation
**Pattern**: Functional components with TypeScript

**Key Components**:
- **FileTree.tsx**: Recursive tree view for project files
- **Editor.tsx**: Monaco editor integration with file content
- **Modal.tsx**: Reusable modal for settings/dialogs
- **ErrorBoundary.tsx**: React error boundary for graceful failures
- **ContextMenu.tsx**: Right-click context menus
- **Toast.tsx**: Notification system

**Conventions**:
- Pure presentation logic
- Props-driven (no direct state management)
- Event handlers passed from parent
- TypeScript interfaces for props
- Co-located tests (*.test.tsx)

### 2. Hooks Layer (Business Logic)
**Location**: `src/hooks/`
**Responsibility**: State management, side effects, business logic
**Pattern**: Custom React hooks

**Key Hooks**:

#### useSettings.ts
- Manages app settings (API keys, provider selection)
- Handles encryption/decryption via Electron safeStorage
- Security status tracking
- Modal state for settings UI

#### useChat.ts
- Chat message history
- LLM interaction orchestration
- Loading states
- Abort controller for cancellation
- Error handling

#### useProject.ts
- Project state (file tree, active file)
- Directory upload handling
- File selection logic
- Unsaved changes tracking
- Editor content management

#### useFileOperations.ts
- File CRUD operations (create, rename, delete)
- Context menu state
- IPC communication with Electron
- Error handling for file operations

#### useToast.tsx
- Toast notification queue
- Auto-dismiss timers
- Toast state management

**Conventions**:
- Prefix with `use`
- Return state + handler functions
- Encapsulate related logic
- Co-located tests (*.test.ts)

### 3. Services Layer (Core Logic)
**Location**: `src/services/`
**Responsibility**: API integration, data transformation, utilities
**Pattern**: Pure functions and classes

**Key Services**:

#### llm.ts
- AI provider integration (Gemini, OpenAI, Venice)
- Message formatting for each provider
- Tool execution loop (agentic capabilities)
- Streaming response handling
- Error handling and retries
- MAX_TOOL_TURNS limit (5 iterations)

#### tools.ts
- AI tool definitions (list_dir, read_file, search_project)
- File tree traversal utilities
- Path resolution (findNodeByPath)
- Tree flattening (flattenTree)
- Search functionality

#### crypto.ts
- Encryption/decryption utilities
- Key derivation
- Secure storage helpers

#### db.ts
- LocalStorage abstraction
- Settings persistence
- Data serialization

**Conventions**:
- Pure functions where possible
- Explicit error handling
- Type-safe interfaces
- Comprehensive tests

### 4. Type System
**Location**: `src/types.ts`
**Responsibility**: Shared TypeScript interfaces and enums

**Key Types**:

```typescript
// File system representation
interface FileNode {
  id: string;
  name: string;
  path: string;
  kind: 'file' | 'directory';
  children?: FileNode[];
  content?: string;
  fileHandle?: File;
  isOpen?: boolean;
}

// Project structure
interface Project {
  id: string;
  name: string;
  root: FileNode;
  fsRootPath?: string;
  createdAt: number;
}

// Chat messages
interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: number;
  tool_calls?: unknown[];
  tool_call_id?: string;
  name?: string;
}

// Application settings
interface AppSettings {
  geminiApiKey: string;
  openaiApiKey: string;
  openaiBaseUrl: string;
  openaiModel: string;
  veniceApiKey: string;
  veniceModel: string;
  activeProvider: 'gemini' | 'openai' | 'venice';
  enableThinking: boolean;
  persistenceEnabled: boolean;
  abortSignal?: AbortSignal;
}

// Security status
enum SecurityStatus {
  LOCAL_MEMORY = 'LOCAL MEMORY',
  LOCAL_ENCRYPTED = 'LOCAL ENCRYPTED',
  // ...
}
```

---

## Data Flow Architecture

### Application Bootstrap
```
index.html
  ↓
src/index.tsx (React entry)
  ↓
<ErrorBoundary>
  ↓
<App /> (Main orchestrator)
```

### Component Hierarchy
```
App.tsx (State orchestrator)
  ├── useSettings()        # Settings & security
  ├── useProject()         # Project & files
  ├── useChat()            # AI chat
  ├── useFileOperations()  # File CRUD
  └── useToast()           # Notifications
  ↓
  ├── <FileTree />         # Left sidebar
  ├── <Editor />           # Center pane
  ├── <ChatPanel />        # Right sidebar
  ├── <Modal />            # Settings dialog
  ├── <ContextMenu />      # Right-click menu
  └── <Toast />            # Notifications
```

### State Flow
```
User Action (UI)
  ↓
Event Handler (Component)
  ↓
Custom Hook (Logic)
  ↓
Service Layer (API/Business Logic)
  ↓
Electron IPC / HTTP API
  ↓
External System (File System / AI API)
  ↓
Response
  ↓
State Update (Hook)
  ↓
Re-render (Component)
```

### IPC Communication (Electron)
```
Renderer Process (React)
  ↓ (window.electronAPI)
Preload Script (Context Bridge)
  ↓ (ipcRenderer.invoke)
Main Process (electron/main.ts)
  ↓ (ipcMain.handle)
Node.js APIs (fs, safeStorage)
```

---

## Naming Conventions

### Files
- **Components**: PascalCase (e.g., `FileTree.tsx`)
- **Hooks**: camelCase with `use` prefix (e.g., `useChat.ts`)
- **Services**: camelCase (e.g., `llm.ts`, `tools.ts`)
- **Types**: camelCase (e.g., `types.ts`)
- **Tests**: Same as source + `.test` (e.g., `FileTree.test.tsx`)
- **Config**: kebab-case or standard names (e.g., `vite.config.ts`)

### Code
- **Interfaces**: PascalCase (e.g., `FileNode`, `AppSettings`)
- **Enums**: PascalCase (e.g., `SecurityStatus`)
- **Functions**: camelCase (e.g., `findNodeByPath`, `sendMessage`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_TOOL_TURNS`)
- **React Components**: PascalCase (e.g., `FileTree`, `Editor`)
- **Custom Hooks**: camelCase with `use` prefix (e.g., `useChat`)

---

## Key Architectural Decisions

### 1. Why Custom Hooks?
- **Reusability**: Logic can be shared across components
- **Testability**: Hooks can be tested independently
- **Separation**: Business logic separated from UI
- **Composition**: Multiple hooks can be combined

### 2. Why No State Management Library?
- **Simplicity**: React hooks sufficient for app complexity
- **Performance**: No overhead from external libraries
- **Type Safety**: Direct TypeScript integration
- **Learning Curve**: Easier for contributors

### 3. Why Services Layer?
- **Abstraction**: API details hidden from components
- **Testability**: Pure functions easy to test
- **Reusability**: Services used by multiple hooks
- **Maintainability**: Changes isolated to service layer

### 4. Why Electron Preload?
- **Security**: Context isolation prevents direct Node.js access
- **Type Safety**: electronAPI interface defined in index.tsx
- **Controlled API**: Only expose necessary functions
- **Sandboxing**: Renderer process remains sandboxed

---

## Entry Points

### Frontend Entry
1. **index.html**: HTML shell with CSP headers
2. **src/index.tsx**: React bootstrap with ErrorBoundary
3. **src/App.tsx**: Main application component

### Electron Entry
1. **electron/main.ts**: Main process entry
   - Creates BrowserWindow
   - Sets up IPC handlers
   - Configures menu
   - Manages app lifecycle

2. **electron/preload.ts**: Context bridge
   - Exposes electronAPI to renderer
   - Wraps IPC calls
   - Type-safe interface

### Build Entry
1. **vite.config.ts**: Frontend build configuration
2. **electron/tsconfig.json**: Electron TypeScript config
3. **package.json**: Build scripts and dependencies

---

## Routing & Navigation

**No Router**: Single-page application with modal-based navigation
- Settings: Modal overlay
- File selection: State-based active file
- No URL routing (desktop app)

---

## State Management Strategy

### Local State (useState)
- Component-specific UI state
- Form inputs
- Toggle states

### Shared State (Custom Hooks)
- Settings (useSettings)
- Project/Files (useProject)
- Chat (useChat)
- File operations (useFileOperations)

### Persistent State
- **localStorage**: Settings (if not encrypted)
- **Electron safeStorage**: Encrypted API keys
- **File System**: Project files (not in app state)

### No Global State
- Props drilling from App.tsx
- Context API not used (app complexity doesn't require it)

---

## API Layer Patterns

### AI Provider Abstraction
```typescript
// services/llm.ts
export const sendMessage = async (
  messages: ChatMessage[],
  settings: AppSettings,
  root: FileNode | null
): Promise<ChatMessage> => {
  // Route to appropriate provider
  switch (settings.activeProvider) {
    case 'gemini': return sendGemini(...);
    case 'openai': return sendOpenAI(...);
    case 'venice': return sendVenice(...);
  }
}
```

### Tool Execution Pattern
```typescript
// Agentic loop with tool execution
for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
  const response = await model.generateContent(...);
  
  if (hasToolCalls(response)) {
    const results = await executeTools(response.tool_calls);
    messages.push(toolResults);
    continue; // Next iteration
  }
  
  return response; // Final answer
}
```

### IPC Pattern (Electron)
```typescript
// Renderer (React)
const result = await window.electronAPI.files.createFile(path, content);

// Preload (Context Bridge)
contextBridge.exposeInMainWorld('electronAPI', {
  files: {
    createFile: (path, content) => ipcRenderer.invoke('create-file', path, content)
  }
});

// Main (Electron)
ipcMain.handle('create-file', async (event, path, content) => {
  // Validate path
  // Write file
  // Return result
});
```

---

## Testing Strategy

### Unit Tests
- **Hooks**: Test state changes and side effects
- **Services**: Test pure functions and API calls
- **Components**: Test rendering and interactions
- **Utilities**: Test helper functions

### Test Files
- Co-located with source files
- Naming: `*.test.ts` or `*.test.tsx`
- Runner: Vitest
- Environment: jsdom (for React components)

### Coverage
- Target: Critical paths covered
- Provider: @vitest/coverage-v8
- Reports: text, json, html

---

## Error Handling Patterns

### Component Level
```typescript
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

### Hook Level
```typescript
try {
  const response = await sendMessage(...);
  setMessages(p => [...p, response]);
} catch (e: unknown) {
  const errorMessage = e instanceof Error ? e.message : String(e);
  setMessages(p => [...p, { role: 'system', content: `Error: ${errorMessage}` }]);
}
```

### Service Level
```typescript
const executeTool = async (name: string, args: Record<string, unknown>): Promise<string> => {
  try {
    // Tool execution
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    return `Error: ${message}`;
  }
};
```

---

## Security Patterns

### Content Security Policy
```html
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; 
               script-src 'self' 'unsafe-eval'; 
               style-src 'self' 'unsafe-inline'; 
               connect-src 'self' https:; 
               img-src 'self' data: blob:;" />
```

### XSS Prevention
```typescript
import DOMPurify from 'dompurify';

const sanitized = DOMPurify.sanitize(aiResponse);
```

### Path Traversal Prevention
```typescript
// electron/pathUtils.ts
export const isSubPath = (parent: string, child: string): boolean => {
  const relative = path.relative(parent, child);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
};
```

### API Key Encryption
```typescript
// Electron safeStorage (macOS Keychain)
const encrypted = safeStorage.encryptString(apiKey);
const decrypted = safeStorage.decryptString(encrypted);
```

---

## Performance Patterns

### Lazy Loading
```typescript
// Load file content only when needed
if (!node.content && node.fileHandle) {
  node.content = await node.fileHandle.text();
}
```

### File Size Guards
```typescript
if (node.fileHandle && node.fileHandle.size > 2000000) {
  return "Error: File too large to read (>2MB)";
}
```

### Abort Controllers
```typescript
const controller = new AbortController();
const response = await fetch(url, { signal: controller.signal });
// Later: controller.abort();
```

---

## Code Quality Patterns

### TypeScript Strict Mode
- No implicit any
- Strict null checks
- No unused locals/parameters (disabled for flexibility)
- Fallthrough case checks

### ESLint Rules
- React hooks rules
- React best practices
- TypeScript ESLint

### Pre-commit Hooks
- Husky + lint-staged
- Lint on commit
- Format on commit

---

## Documentation Patterns

### JSDoc Comments
```typescript
/**
 * Sends a chat message to the active AI provider.
 * Handles tool execution loops for agentic capabilities.
 * 
 * @param messages - Chat history
 * @param settings - App settings with API keys
 * @param root - Project root for tool execution
 * @returns AI response message
 */
export const sendMessage = async (...) => { ... }
```

### Inline Comments
- Explain "why" not "what"
- Document edge cases
- Note security considerations
- Explain complex algorithms

---

## Build & Development Patterns

### Development Mode
```bash
npm run dev
# Runs: concurrently "vite" "wait-on tcp:5173 && electron ."
```

### Production Build
```bash
npm run build
# Runs: tsc && vite build && tsc -p electron/tsconfig.json
```

### Distribution
```bash
npm run dist
# Runs: npm run build && electron-builder --mac
```

---

## Key Takeaways

1. **Clear Separation**: Components, Hooks, Services are distinct layers
2. **Type Safety**: TypeScript strict mode throughout
3. **Security First**: Context isolation, CSP, encryption, sanitization
4. **Testability**: Co-located tests, pure functions, mockable services
5. **Performance**: Lazy loading, size guards, abort controllers
6. **Maintainability**: Consistent naming, clear patterns, documentation
7. **Local-First**: No external state, file system as source of truth
