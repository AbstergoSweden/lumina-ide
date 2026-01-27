import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSettings } from './useSettings';
import * as dbService from '../services/db';
import { SecurityStatus } from '../types';

// Mock DB service
vi.mock('../services/db', () => ({
    hasEncryptedSettings: vi.fn(),
    saveEncryptedSettings: vi.fn(),
    loadEncryptedSettings: vi.fn(),
}));

describe('useSettings', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        // Clear electronAPI
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).electronAPI = undefined;
    });

    afterEach(() => {
        vi.restoreAllMocks();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).electronAPI = undefined;
    });

    it('should initialize with default settings and LOCAL_MEMORY status', () => {
        const { result } = renderHook(() => useSettings());
        expect(result.current.settings.activeProvider).toBe('venice');
        expect(result.current.securityStatus).toBe(SecurityStatus.LOCAL_MEMORY);
    });

    it('should check for encrypted settings on mount (Web)', async () => {
        vi.mocked(dbService.hasEncryptedSettings).mockResolvedValue(true);
        const { result } = renderHook(() => useSettings());

        await waitFor(() => {
            expect(dbService.hasEncryptedSettings).toHaveBeenCalled();
        });

        await waitFor(() => {
            expect(result.current.showUnlock).toBe(true);
        });
    });

    it('should load settings from Electron secure storage on mount', async () => {
        const mockLoad = vi.fn().mockResolvedValue(JSON.stringify({ activeProvider: 'openai' }));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).electronAPI = {
            secureLoad: mockLoad,
        };

        const { result } = renderHook(() => useSettings());

        await waitFor(() => {
            expect(mockLoad).toHaveBeenCalledWith('app-settings');
        });

        await waitFor(() => {
            expect(result.current.settings.activeProvider).toBe('openai');
        });
        expect(result.current.securityStatus).toBe(SecurityStatus.KEYCHAIN);
    });

    it('should save settings to Electron secure storage', async () => {
        const mockSave = vi.fn().mockResolvedValue(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).electronAPI = {
            secureSave: mockSave,
            secureLoad: vi.fn(), // Add this to prevent crash in checkStorage
        };

        const { result } = renderHook(() => useSettings());

        await act(async () => {
            await result.current.handleSaveSettings();
        });

        expect(mockSave).toHaveBeenCalled();
        expect(result.current.securityStatus).toBe(SecurityStatus.KEYCHAIN);
    });

    it('should save settings to IndexedDB when persistence enabled', async () => {
        vi.mocked(dbService.saveEncryptedSettings).mockResolvedValue(undefined);
        const { result } = renderHook(() => useSettings());

        // Enable persistence and set password
        act(() => {
            result.current.setSettings(s => ({ ...s, persistenceEnabled: true }));
            result.current.setPasswordInput('password123');
        });

        await act(async () => {
            await result.current.handleSaveSettings();
        });

        expect(dbService.saveEncryptedSettings).toHaveBeenCalledWith(
            expect.objectContaining({ persistenceEnabled: true }),
            'password123'
        );
        expect(result.current.securityStatus).toBe(SecurityStatus.LOCAL_ENCRYPTED);
    });

    it('should unlock settings with correct password', async () => {
        const savedSettings = { activeProvider: 'gemini' };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.mocked(dbService.loadEncryptedSettings).mockResolvedValue(savedSettings as any);

        const { result } = renderHook(() => useSettings());

        act(() => {
            result.current.setPasswordInput('correct-password');
        });

        await act(async () => {
            await result.current.handleUnlock();
        });

        expect(dbService.loadEncryptedSettings).toHaveBeenCalledWith('correct-password');
        expect(result.current.settings.activeProvider).toBe('gemini');
        expect(result.current.securityStatus).toBe(SecurityStatus.LOCAL_ENCRYPTED);
        expect(result.current.showUnlock).toBe(false);
    });
});
