import { app, BrowserWindow, ipcMain, safeStorage, shell, Menu } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { isSubPath, normalizePathSafe } from './pathUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- APPLICATION MENU ---
const isMac = process.platform === 'darwin';

const menuTemplate: Electron.MenuItemConstructorOptions[] = [
  ...(isMac ? [{
    label: 'Lumina IDE',
    submenu: [
      { role: 'about' as const },
      { type: 'separator' as const },
      { role: 'services' as const },
      { type: 'separator' as const },
      { role: 'hide' as const },
      { role: 'hideOthers' as const },
      { role: 'unhide' as const },
      { type: 'separator' as const },
      { role: 'quit' as const }
    ]
  }] : []),
  {
    label: 'File',
    submenu: [
      isMac ? { role: 'close' as const } : { role: 'quit' as const }
    ]
  },
  {
    label: 'Edit',
    submenu: [
      { role: 'undo' as const },
      { role: 'redo' as const },
      { type: 'separator' as const },
      { role: 'cut' as const },
      { role: 'copy' as const },
      { role: 'paste' as const },
      { role: 'selectAll' as const }
    ]
  },
  {
    label: 'View',
    submenu: [
      { role: 'reload' as const },
      { role: 'forceReload' as const },
      { role: 'toggleDevTools' as const },
      { type: 'separator' as const },
      { role: 'resetZoom' as const },
      { role: 'zoomIn' as const },
      { role: 'zoomOut' as const },
      { type: 'separator' as const },
      { role: 'togglefullscreen' as const }
    ]
  },
  {
    label: 'Window',
    submenu: [
      { role: 'minimize' as const },
      { role: 'zoom' as const },
      ...(isMac ? [
        { type: 'separator' as const },
        { role: 'front' as const },
        { type: 'separator' as const },
        { role: 'window' as const }
      ] : [
        { role: 'close' as const }
      ])
    ]
  },
  {
    role: 'help' as const,
    submenu: [
      {
        label: 'Documentation',
        click: async () => {
          await shell.openExternal('https://github.com/AbstergoSweden/lumina-ide');
        }
      }
    ]
  }
];

// --- SECURE STORAGE ---
const USER_DATA_PATH = app.getPath('userData');
const SECRETS_PATH = path.join(USER_DATA_PATH, 'secure-settings.enc');

interface SecureStore {
  [key: string]: string;
}

const loadStore = (): SecureStore => {
  if (!fs.existsSync(SECRETS_PATH)) return {};
  if (!safeStorage.isEncryptionAvailable()) return {};

  try {
    const raw = fs.readFileSync(SECRETS_PATH);
    const json = safeStorage.decryptString(raw);
    return JSON.parse(json);
  } catch (e) {
    console.error("[SecureStore] Failed to load:", e);
    return {};
  }
};

const saveStore = (store: SecureStore): boolean => {
  if (!safeStorage.isEncryptionAvailable()) {
    console.error("[SecureStore] Encryption not available");
    return false;
  }

  try {
    const encrypted = safeStorage.encryptString(JSON.stringify(store));
    fs.writeFileSync(SECRETS_PATH, encrypted);
    return true;
  } catch (e) {
    console.error("[SecureStore] Failed to save:", e);
    return false;
  }
};

// CSP Management
let cspAllowedOrigins = "https://generativelanguage.googleapis.com https://api.openai.com https://api.venice.ai https://api.anthropic.com";

const updateCspOrigins = (store: SecureStore) => {
  try {
    if (store['app-settings']) {
      const settings = JSON.parse(store['app-settings']);
      if (settings.openaiBaseUrl) {
        try {
          const url = new URL(settings.openaiBaseUrl);
          cspAllowedOrigins += ` ${url.origin}`;
        } catch { /* invalid url */ }
      }
    }
  } catch { /* parse error */ }
};

// Initialize types
updateCspOrigins(loadStore());

// IPC: Save a secret
ipcMain.handle('secure-save', async (_, key: string, value: string): Promise<boolean> => {
  const store = loadStore();
  store[key] = value;
  const success = saveStore(store);
  if (success && key === 'app-settings') {
    updateCspOrigins(store);
  }
  return success;
});

// IPC: Load a secret
ipcMain.handle('secure-load', async (_, key: string): Promise<string | null> => {
  const store = loadStore();
  return store[key] || null;
});

// IPC: Delete a secret
ipcMain.handle('secure-delete', async (_, key: string): Promise<boolean> => {
  const store = loadStore();
  if (key in store) {
    delete store[key];
    const success = saveStore(store);
    if (success && key === 'app-settings') {
      // Reset to defaults then re-add if needed (simplified: just reload from store which is now empty for this key)
      cspAllowedOrigins = "https://generativelanguage.googleapis.com https://api.openai.com https://api.venice.ai https://api.anthropic.com";
    }
    return success;
  }
  return true;
});

// --- FILE OPERATIONS ---

ipcMain.handle('files:create-file', async (_, filePath: string, content: string = '') => {
  try {
    const normalized = normalizePathSafe(filePath);
    if (!isSubPath(app.getPath('home'), normalized)) throw new Error('Invalid path');
    fs.writeFileSync(normalized, content, 'utf-8');
    return { success: true };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
});

ipcMain.handle('files:create-directory', async (_, dirPath: string) => {
  try {
    const normalized = normalizePathSafe(dirPath);
    if (!isSubPath(app.getPath('home'), normalized)) throw new Error('Invalid path');
    fs.mkdirSync(normalized, { recursive: true });
    return { success: true };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
});

ipcMain.handle('files:delete', async (_, targetPath: string) => {
  try {
    const normalized = normalizePathSafe(targetPath);
    if (!isSubPath(app.getPath('home'), normalized)) throw new Error('Invalid path');
    const stats = fs.statSync(normalized);
    if (stats.isDirectory()) {
      fs.rmSync(normalized, { recursive: true, force: true });
    } else {
      fs.unlinkSync(normalized);
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
});

ipcMain.handle('files:rename', async (_, oldPath: string, newPath: string) => {
  try {
    const normalizedOld = normalizePathSafe(oldPath);
    const normalizedNew = normalizePathSafe(newPath);
    if (!isSubPath(app.getPath('home'), normalizedOld) || !isSubPath(app.getPath('home'), normalizedNew)) {
      throw new Error('Invalid path');
    }
    if (fs.existsSync(normalizedNew)) {
      throw new Error('Destination already exists');
    }
    fs.renameSync(normalizedOld, normalizedNew);
    return { success: true };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
});

// --- WINDOW MANAGEMENT ---
let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 600,
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    },
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    vibrancy: 'sidebar',
    visualEffectState: 'active'
  });

  // Apply CSP headers in production
  if (app.isPackaged) {
    mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            // Allow 'self' and https: for user-configurable API endpoints
            // 'unsafe-eval' required for Monaco Editor
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-eval'; " +
            "style-src 'self' 'unsafe-inline'; " +
            `connect-src 'self' ${cspAllowedOrigins}; ` +
            "img-src 'self' data: blob:; " +
            "font-src 'self' data: https://fonts.gstatic.com; " +
            "worker-src 'self' blob:;"
          ]
        }
      });
    });
  }

  // Load app
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    // Open DevTools in development
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // External links open in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// --- APP LIFECYCLE ---
const menu = Menu.buildFromTemplate(menuTemplate);
Menu.setApplicationMenu(menu);

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
});
