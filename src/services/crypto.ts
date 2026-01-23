/**
 * Derives a cryptographic key from a password using PBKDF2.
 * 
 * @param password - The user's input password.
 * @param salt - A random salt.
 * @param iterations - Number of iterations (default: 600000).
 * @returns A Promise resolving to the AES-GCM CryptoKey.
 */
export const deriveKey = async (password: string, salt: Uint8Array, iterations = 600000): Promise<CryptoKey> => {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt.buffer as ArrayBuffer,
      iterations: iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

export const generateSalt = (): Uint8Array => window.crypto.getRandomValues(new Uint8Array(16));
export const generateIV = (): Uint8Array => window.crypto.getRandomValues(new Uint8Array(12));

/**
 * Encrypts a string using AES-GCM.
 * 
 * @param key - The CryptoKey derived from the password.
 * @param data - The plaintext string to encrypt.
 * @returns Object containing the ciphertext and IV (Initialization Vector).
 */
export const encryptData = async (key: CryptoKey, data: string): Promise<{ ciphertext: ArrayBuffer; iv: Uint8Array }> => {
  const enc = new TextEncoder();
  const iv = generateIV();
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv.buffer as ArrayBuffer },
    key,
    enc.encode(data)
  );
  return { ciphertext, iv };
};

/**
 * Decrypts AES-GCM ciphertext.
 * 
 * @param key - The CryptoKey derived from the password.
 * @param ciphertext - The encrypted data buffer.
 * @param iv - The initialization vector used during encryption.
 * @returns The decrypted plaintext string.
 */
export const decryptData = async (key: CryptoKey, ciphertext: ArrayBuffer, iv: Uint8Array): Promise<string> => {
  const decrypted = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv.buffer as ArrayBuffer },
    key,
    ciphertext
  );
  return new TextDecoder().decode(decrypted);
};

export const bufferToBase64 = (buffer: ArrayBuffer | Uint8Array): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return window.btoa(binary);
};

export const base64ToBuffer = (base64: string): Uint8Array => {
  const binary_string = window.atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary_string.charCodeAt(i);
  return bytes;
};