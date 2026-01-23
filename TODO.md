# Lumina IDE - Project TODOs

This file tracks known issues, technical debt, and planned improvements for the Lumina IDE repository.

## 🔴 Critical / Bugs

- [x] **Type Safety**: Fix `any` types in `App.tsx` (lines 128, 206, 259) and `types.ts` (line 24).
- [x] **Unused Variables**: Remove unused `clearLocalData` in `App.tsx` or expose it in UI for data reset.
- [x] **Error Handling**: Improve error boundaries. Currently `App.tsx` catches some errors but blank screens can occur.
- [x] **Settings Modal**: Fix accessibility (missing ARIA descriptions, focus trap).
- [x] **Large Files**: `handleFileSelect` has a 2MB limit alert but doesn't handle streams or partial reads.
- [x] **Memory Leaks**: `FileTree` components might leak listeners if not careful (currently clean, but verify).

## 🟠 Testing Gaps

- [ ] **App Integration**: Add `src/App.test.tsx` to test main integration flow (mocking Electron).
- [x] **Components**: Add tests for `FileTree`, `Editor`, and `SidePanel`.
- [ ] **E2E Tests**: Setup Playwright or similar for full Electron app testing.
- [ ] **Mocking**: Improve `electronAPI` mock in `setup.ts` to simulate more IPC events.

## 🟡 Features / UI Improvements

### Editor

- [ ] **Tabs**: Support multiple open files with tabs.
- [ ] **Diff View**: Show git diffs or file comparisons.
- [x] **Language Detection**: Improve extension-based detection in `Editor.tsx`.
- [ ] **Theme Config**: Allow user to pick themes (Monokai, Github Light, etc.).

### File Explorer

- [x] **File Operations**: Add Create File, Delete, Rename (right-click context menu).
- [x] **Drag & Drop**: Allow moving files via drag and drop.
- [x] **Icons**: Specific file icons (ts, js, react, css, json) added.
- [x] **Collapse All**: Button to collapse all folders.

### AI Integration

- [ ] **Context Selection**: Allow user to explicitly select files to "add to context" rather than just active file.
- [ ] **History Persistence**: Save chat history to disk (JSON/SQLite) so it persists across reloads.
- [x] **Thinking Mode UI**: Improve the "Thinking..." indicator (add spinner or progress step).
- [x] **Stop Generation**: Add button to abort AI request.

### Electron / Native

- [x] **Native Menu**: Add macOS application menu (File -> Open, Edit -> Copy/Paste).
- [ ] **Touch Bar**: Add Touch Bar support for Mac.
- [ ] **Auto-Updater**: Configure electron-updater.

## 🟢 Refactoring / Technical Debt

- [x] **State Management**: `App.tsx` giant component refactor. Move state to Context or Zustand (Hooks).
- [ ] **Crypto**: `db.ts` uses direct `window.crypto`. Abstract into a `CryptoService` class.
- [ ] **LLM Service**: `llm.ts` is growing large. Split providers (Gemini, OpenAI, Venice) into separate strategies.
- [ ] **CSS Variables**: Normalize colors in `index.css` vs `tailwind.config.js`.

## 🔵 Performance

- [ ] **Virtualization**: Use `react-window` for the File Tree and Chat Message list (crucial for large projects).
- [ ] **Web Workers**: Move syntax highlighting or large search operations to a Web Worker.
- [ ] **Bundle Size**: Analyze `dist` size. Lazy load `monaco-editor` more aggressively.

## 🟣 Security

- [x] **Input Sanitization**: Ensure all AI inputs are sanitized before rendering markdown (DOMPurify).
- [x] **Dependency Review (CI)**: Run `actions/dependency-review-action` on PRs to block risky dependency changes.
- [x] **CodeQL (CI)**: Add a non-blocking CodeQL scan workflow (may require GitHub Advanced Security on private repos).
- [ ] **CSP Strictness**: Try to remove `'unsafe-eval'` from CSP (difficult with Monaco, but investigate `monaco-vscode-textmate`).
- [ ] **Secret Rotation**: Add UI for rotating or clearing stored secrets explicitly.
