import { AppSettings } from '../types';
import { encryptData, decryptData, bufferToBase64, base64ToBuffer, generateSalt, deriveKey } from './crypto';

const DB_NAME = 'lumina_ide_db';
const DB_VERSION = 1;
const STORE_SETTINGS = 'settings';
const ITERATIONS = 600000;

interface EncryptedRecord {
  id: string;
  salt: string;
  iv: string;
  ciphertext: string;
  iterations: number;
  version: number;
}

/**
 * Initializes the IndexedDB database for secure storage.
 * Creates the 'settings' object store if it doesn't exist.
 */
export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'id' });
      }
    };
  });
};

/**
 * Encrypts and saves application settings to IndexedDB.
 * 
 * @param settings - The settings object to save.
 * @param password - The user's password for key derivation.
 */
export const saveEncryptedSettings = async (settings: AppSettings, password: string): Promise<void> => {
  const salt = generateSalt();
  const key = await deriveKey(password, salt, ITERATIONS);

  const dataToEncrypt = JSON.stringify(settings);
  const { ciphertext, iv } = await encryptData(key, dataToEncrypt);

  const record: EncryptedRecord = {
    id: 'user_settings',
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    ciphertext: bufferToBase64(ciphertext),
    iterations: ITERATIONS,
    version: 1
  };

  const db = await initDB();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put(record);
};

export const loadEncryptedSettings = async (password: string): Promise<Partial<AppSettings> | null> => {
  const db = await initDB();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');

  return new Promise((resolve, reject) => {
    const request = tx.objectStore(STORE_SETTINGS).get('user_settings');
    request.onsuccess = async () => {
      const record = request.result as EncryptedRecord;
      if (!record) {
        resolve(null);
        return;
      }
      try {
        const salt = base64ToBuffer(record.salt);
        const iv = base64ToBuffer(record.iv);
        const ciphertext = base64ToBuffer(record.ciphertext);
        const iterations = record.iterations || 100000; // Fallback for old data

        const key = await deriveKey(password, salt, iterations);
        const jsonStr = await decryptData(key, ciphertext.buffer as ArrayBuffer, iv);
        resolve(JSON.parse(jsonStr));
      } catch (e) {
        if (process.env.NODE_ENV !== 'production') {
          console.error("Decryption failed", e);
        }
        reject(new Error("Invalid password or corrupted data"));
      }
    };
    request.onerror = () => reject(request.error);
  });
};

export const hasEncryptedSettings = async (): Promise<boolean> => {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const req = tx.objectStore(STORE_SETTINGS).count();
    req.onsuccess = () => resolve(req.result > 0);
    req.onerror = () => resolve(false);
  });
};

export const clearLocalData = async () => {
  const db = await initDB();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).clear();
};