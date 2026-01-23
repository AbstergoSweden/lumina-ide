import { contextBridge, ipcRenderer } from 'electron';

// Expose a minimal, secure API to the renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // Secure storage using OS Keychain (via Electron safeStorage)
  secureSave: (key: string, value: string): Promise<boolean> =>
    ipcRenderer.invoke('secure-save', key, value),

  secureLoad: (key: string): Promise<string | null> =>
    ipcRenderer.invoke('secure-load', key),

  secureDelete: (key: string): Promise<boolean> =>
    ipcRenderer.invoke('secure-delete', key),

  // File Operations
  files: {
    createFile: (path: string, content?: string) => ipcRenderer.invoke('files:create-file', path, content),
    createDirectory: (path: string) => ipcRenderer.invoke('files:create-directory', path),
    delete: (path: string) => ipcRenderer.invoke('files:delete', path),
    rename: (oldPath: string, newPath: string) => ipcRenderer.invoke('files:rename', oldPath, newPath),
  },

  // Flag to detect desktop environment
  isDesktop: true
});