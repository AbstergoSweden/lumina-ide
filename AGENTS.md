# Lumina IDE - AI Coding Agent Guide

## Project Overview

Lumina IDE is a **local-first, secure, AI-enhanced mini-IDE** built with Electron and React. It provides VSCode-like file browsing with Monaco Editor integration and multi-provider AI support (Venice.ai, Google Gemini, OpenAI-compatible APIs).

### Key Architecture Principles
- **Local-first**: All files stay on disk, no cloud sync required
- **Security-first**: API keys stored in OS Keychain (macOS), encrypted storage for web
- **AI-enhanced**: Multi-provider support with tool execution capabilities
- **Cross-platform**: Electron-based desktop app with web fallback

## Technology Stack

### Core Technologies
- **Frontend**: React 18 + TypeScript + Vite
- **Desktop**: Electron 29.x with secure IPC
- **Editor**: Monaco Editor (VSCode's editor)
- **Styling**: Tailwind CSS with custom dark theme
- **Build**: Vite for bundling, electron-builder for packaging

### Key Dependencies
- `@monaco-editor/react`: Monaco Editor React wrapper
- `@google/genai`: Google Gemini SDK
- `lucide-react`: Icon components
- `clsx` + `tailwind-merge`: Utility classes

## Project Structure

```
lumina-ide/
├── src/                          # React renderer process
│   ├── components/               # UI components
│   │   ├── FileTree.tsx         # File browser component
│   │   ├── Editor.tsx           # Monaco Editor wrapper
│   │   └── Icons.tsx            # Lucide icon components
│   ├── services/                # Business logic
│   │   ├── llm.ts               # AI provider integrations
│   │   ├── tools.ts             # File system tools for AI
│   │   ├── db.ts                # Encrypted local storage
│   │   └── crypto.ts            # Encryption utilities
│   ├── App.tsx                  # Main application component
│   ├── index.tsx                # React entry point
│   └── types.ts                 # TypeScript interfaces
├── electron/                     # Electron main process
│   ├── main.ts                  # Main process entry
│   ├── preload.ts               # Secure IPC bridge
│   └── tsconfig.json            # Electron TypeScript config
├── build/                       # Build resources
│   ├── entitlements.mac.plist   # macOS sandbox permissions
│   └── icon.icns               # App icon
├── Casks/                       # Homebrew cask template
│   └── lumina-ide.rb           # Homebrew formula
└── scripts/                     # Build and deployment scripts
    └── update-cask.sh          # Homebrew cask updater
```

## Build and Development Commands

### Development
```bash
npm run dev              # Start dev server (Vite + Electron concurrently)
npm run dev:vite         # Start Vite dev server only
npm run dev:electron     # Start Electron with dev server
```

### Building
```bash
npm run build            # Build for production (TypeScript + Vite)
npm run dist             # Build and package DMG/ZIP for macOS
npm run dist:publish     # Build, package, and publish to GitHub
```

### Maintenance
```bash
npm run clean            # Clean all build artifacts
npm run lint             # Run ESLint on src/
```

## Code Style Guidelines

### TypeScript Configuration
- **Target**: ES2020 with strict mode enabled
- **Module**: ESNext with bundler resolution
- **JSX**: react-jsx transform
- **No unused locals/parameters**: Disabled for development flexibility

### Component Architecture
- **Functional components** with React hooks
- **TypeScript interfaces** for all props and state
- **Custom hooks** for business logic separation
- **Controlled components** for form inputs

### Styling Conventions
- **Tailwind CSS** utility classes preferred
- **Custom color palette** defined in tailwind.config.js:
  - `surface`: #0f172a (slate-900)
  - `surface-variant`: #1e293b (slate-800)
  - `primary`: #6366f1 (indigo-500)
  - `secondary`: #14b8a6 (teal-500)

### File Naming
- **Components**: PascalCase (e.g., `FileTree.tsx`)
- **Services/utilities**: camelCase (e.g., `crypto.ts`)
- **Types**: camelCase with descriptive names

## Security Considerations

### API Key Storage
- **Desktop (Electron)**: Uses `safeStorage` API → macOS Keychain
- **Web (Browser)**: PBKDF2 + AES-256-GCM encryption in IndexedDB
- **Never logged**: API keys are masked in UI and never logged

### Electron Security Hardening
- ✅ `contextIsolation: true` - Renderer isolated from Node.js
- ✅ `nodeIntegration: false` - No Node.js APIs in renderer
- ✅ `sandbox: true` - Renderer process sandboxed
- ✅ CSP enforced with strict policies
- ✅ External links open in system browser

### Content Security Policy
```
default-src 'self';
script-src 'self' 'unsafe-eval';  # Monaco Editor requirement
style-src 'self' 'unsafe-inline';
connect-src 'self' https:;        # Allow any HTTPS API endpoint
```

## AI Integration Architecture

### Supported Providers
1. **Venice.ai** (default) - Privacy-focused, no data retention
2. **Google Gemini** - With thinking mode support
3. **OpenAI-compatible** - Any OpenAI API compatible endpoint

### Tool System
AI models can execute these file system tools:
- `list_dir`: Explore directory structure
- `read_file`: Read file contents (≤2MB)
- `search_project`: Search by filename and content

### Message Flow
```
User Input → React State → LLM Service → Provider API
                ↓
            Tool Execution ← File System Tools
                ↓
            Response ← AI Provider
```

## Testing Strategy

### Current State
- **Unit tests**: Vitest (`src/**` and `electron/**`)
- **Manual testing** for core functionality
- **Security testing** via code review and static analysis

### Recommended Testing Approach
- **Unit tests**: Service functions (crypto, tools, LLM adapters)
- **Integration tests**: Electron IPC, file operations
- **E2E tests**: Full user workflows with Playwright

## Deployment Process

### macOS Distribution
1. **Code signing** with Apple Developer certificate
2. **Notarization** for macOS Gatekeeper
3. **DMG creation** with universal binary (Intel + Apple Silicon)
4. **Homebrew cask** publishing to custom tap

### Environment Variables for Publishing
```bash
export APPLE_ID="your@email.com"
export APPLE_APP_SPECIFIC_PASSWORD="xxxx-xxxx-xxxx-xxxx"
export APPLE_TEAM_ID="XXXXXXXXXX"
```

### Release Process
1. Update version in `package.json`
2. Run `npm run dist:publish`
3. Update Homebrew cask with `./scripts/update-cask.sh v1.0.0 <you>`
4. Commit cask changes to tap repository

## Development Workflow

### Getting Started
1. **Prerequisites**: Node.js 18+, macOS 11.0+ (for Electron)
2. **Install**: `npm install`
3. **Develop**: `npm run dev` (starts both Vite and Electron)

### Key Files to Understand
- `src/App.tsx`: Main application logic and state management
- `src/services/llm.ts`: AI provider integrations and tool execution
- `electron/main.ts`: Electron main process with secure storage
- `src/types.ts`: All TypeScript interfaces and enums

### Common Development Tasks
- **Add new AI provider**: Extend `llm.ts` with new provider logic
- **Add new tool**: Update `tools.ts` TOOL_DEFINITIONS and executeTool function
- **Modify UI**: Edit React components in `src/components/`
- **Update styling**: Modify Tailwind config or component classes

## Known Limitations

### Monaco Editor
- Requires `unsafe-eval` in CSP for language features
- Large file handling (>2MB) limited for performance

### File System Access
- Browser mode limited by Web File System API
- No write operations currently implemented (read-only)

### AI Provider Constraints
- Tool execution limited to 5 turns per conversation
- File size limits for AI reading (2MB max)
- Search results limited to 50 matches

## Performance Considerations

### File Handling
- **Lazy loading**: File contents loaded on demand
- **Size limits**: 2MB for AI reading, 256KB for search indexing
- **Tree flattening**: Efficient path-based file operations

### Memory Management
- **Content caching**: File contents cached in memory after first read
- **Auto-save debouncing**: 1-second delay to prevent excessive saves
- **Component unmounting**: Proper cleanup of Monaco Editor instances

### Build Optimization
- **Vite bundling**: Fast development builds with HMR
- **Tree shaking**: Dead code elimination in production
- **Electron packaging**: Optimized for macOS universal binaries