# Lumina IDE - Architecture & Tech Stack Map

## Executive Summary
**Project Type**: Desktop Application (Electron-based IDE)
**Architecture Pattern**: Local-First, Privacy-Focused
**Primary Platform**: macOS (with potential cross-platform support)
**Build System**: Vite + TypeScript + Electron Builder

---

## Tech Stack Inventory

### Frontend Layer
- **Framework**: React 18.2.0 (JSX transform)
- **Language**: TypeScript 5.3.3 (strict mode, ES2020 target)
- **Styling**: Tailwind CSS 3.4.1 (custom color scheme)
- **UI Components**: Custom components + Lucide React icons
- **Code Editor**: Monaco Editor (@monaco-editor/react 4.6.0)
- **State Management**: React Hooks (custom hooks pattern)

### Desktop Layer (Electron)
- **Runtime**: Electron 29.1.0
  - Node.js integration
  - IPC (Inter-Process Communication)
  - safeStorage API (macOS Keychain integration)
- **Main Process**: electron/main.ts
- **Preload Script**: electron/preload.ts (context bridge)
- **Security**: 
  - Hardened runtime
  - Code signing with entitlements
  - Context isolation enabled

### Build & Development Tools
- **Bundler**: Vite 5.1.4
  - @vitejs/plugin-react 4.2.1
  - Base path: './' (relative)
  - Output: dist/ (frontend), dist-electron/ (electron)
- **Package Manager**: npm (with package-lock.json)
- **Build Tool**: electron-builder 26.5.0
  - Target: macOS DMG + ZIP (universal binary)
  - Output: release/

### Testing Infrastructure
- **Test Runner**: Vitest 4.0.18
- **Test Environment**: jsdom 27.4.0
- **Testing Library**: @testing-library/react 16.3.2
- **Coverage**: @vitest/coverage-v8 4.0.18
- **Setup**: src/test/setup.ts

### Code Quality & CI/CD
- **Linter**: ESLint 9.39.2
  - eslint-plugin-react 7.37.5
  - eslint-plugin-react-hooks 7.0.1
  - typescript-eslint 8.53.1
- **Git Hooks**: Husky 9.1.7 + lint-staged 16.2.7
- **Pre-commit**: .pre-commit-config.yaml
- **CI**: GitHub Actions
  - ci.yml: Lint, test, build on PR/push
  - release.yml: Build and publish releases
  - security.yml: Security scanning
  - Dependency review on PRs

### AI Integration
- **Primary AI SDK**: @google/genai 1.0.0 (Google Gemini)
- **Supported Models**:
  - Google Gemini 2.0
  - Venice.ai (privacy-focused)
  - OpenAI-compatible endpoints
- **Security**: API keys encrypted via Electron safeStorage

### Utilities & Libraries
- **Class Management**: clsx 2.1.0, tailwind-merge 2.2.1
- **Sanitization**: dompurify 3.1.6 (XSS protection)
- **Dev Utilities**:
  - concurrently 8.2.2 (parallel script execution)
  - wait-on 7.2.0 (resource waiting)
  - autoprefixer 10.4.18 (CSS vendor prefixes)
  - postcss 8.4.35

---

## Architecture Patterns

### 1. Frontend Architecture
```
src/
├── App.tsx                 # Main orchestrator component
├── index.tsx              # React entry point with ErrorBoundary
├── components/            # UI components
│   ├── FileTree           # Project file browser
│   ├── Editor             # Monaco editor wrapper
│   ├── Modal              # Settings/dialogs
│   ├── ContextMenu        # Right-click menus
│   ├── ErrorBoundary      # Error handling
│   └── Icons              # Lucide icon wrappers
├── hooks/                 # Custom React hooks
│   ├── useSettings        # Settings & security management
│   ├── useChat            # AI chat integration
│   ├── useProject         # Project/file state
│   ├── useFileOperations  # File CRUD operations
│   └── useToast           # Toast notifications
├── services/              # Business logic layer
├── types.ts               # TypeScript type definitions
└── test/                  # Test utilities
```

### 2. Electron Architecture
```
electron/
├── main.ts                # Main process (Node.js)
│   ├── BrowserWindow management
│   ├── IPC handlers (file ops, security)
│   ├── Menu setup (macOS-specific)
│   └── safeStorage integration
├── preload.ts             # Context bridge (security boundary)
│   └── Exposes electronAPI to renderer
├── pathUtils.ts           # Path validation & security
└── tsconfig.json          # Electron-specific TS config
```

### 3. Data Flow
```
Renderer Process (React)
    ↕ (IPC via contextBridge)
Preload Script (sandboxed)
    ↕ (IPC)
Main Process (Electron)
    ↕
macOS Keychain (safeStorage)
File System (fs)
AI APIs (HTTPS)
```

### 4. Security Model
- **Context Isolation**: Enabled (preload.ts as bridge)
- **Node Integration**: Disabled in renderer
- **API Key Storage**: Encrypted via safeStorage → macOS Keychain
- **Path Validation**: isSubPath() checks to prevent directory traversal
- **Content Sanitization**: DOMPurify for AI responses
- **No Telemetry**: Zero data collection

---

## Key Technical Decisions

### 1. Why Electron?
- Native file system access
- macOS Keychain integration (safeStorage)
- Cross-platform potential
- Monaco Editor integration

### 2. Why Vite?
- Fast HMR for development
- Modern ESM-based build
- TypeScript support out-of-box
- Vitest integration

### 3. Why Local-First?
- Privacy guarantee (no cloud uploads)
- IP protection for developers
- Works offline
- User owns their data

---

## Version Constraints

### Current Versions (from package.json)
- **Node.js**: v18+ required (v20 in CI)
- **macOS**: 11.0 (Big Sur) or later
- **React**: 18.2.0 (using new JSX transform)
- **Electron**: 29.1.0
- **TypeScript**: 5.3.3 (ES2020 target)

### Compatibility Notes
- **Electron 29**: Uses Chromium 122, Node 20.9.0, V8 12.2
- **React 18**: Concurrent features, automatic batching
- **Vite 5**: Requires Node 18+
- **macOS Only**: Current build targets macOS exclusively
