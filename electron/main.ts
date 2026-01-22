import { app, BrowserWindow, ipcMain, safeStorage, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// IPC: Save a secret
ipcMain.handle('secure-save', async (_, key: string, value: string): Promise<boolean> => {
  const store = loadStore();
  store[key] = value;
  return saveStore(store);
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
    return saveStore(store);
  }
  return true;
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
            "connect-src 'self' https:; " +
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