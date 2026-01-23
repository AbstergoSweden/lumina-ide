import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock window.electronAPI for tests
Object.defineProperty(window, 'electronAPI', {
    value: {
        secureSave: vi.fn().mockResolvedValue(true),
        secureLoad: vi.fn().mockResolvedValue(null),
        secureDelete: vi.fn().mockResolvedValue(true),
        files: {
            createFile: vi.fn().mockResolvedValue({ success: true }),
            createDirectory: vi.fn().mockResolvedValue({ success: true }),
            delete: vi.fn().mockResolvedValue({ success: true }),
            rename: vi.fn().mockResolvedValue({ success: true }),
        },
        isDesktop: false,
    },
    writable: true,
});

// Mock crypto.randomUUID
Object.defineProperty(globalThis, 'crypto', {
    value: {
        ...globalThis.crypto,
        randomUUID: () => 'test-uuid-1234',
        getRandomValues: (arr: Uint8Array) => {
            for (let i = 0; i < arr.length; i++) {
                arr[i] = Math.floor(Math.random() * 256);
            }
            return arr;
        },
    },
});
