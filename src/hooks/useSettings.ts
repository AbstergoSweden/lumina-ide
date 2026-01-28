import { useState, useEffect } from 'react';
import { safeIPC } from '../utils/ipc';
import { AppSettings, SecurityStatus } from '../types';
import { saveEncryptedSettings, loadEncryptedSettings, hasEncryptedSettings } from '../services/db';
import { pushToast } from './useToast';

const DEFAULT_SETTINGS: AppSettings = {
    geminiApiKey: '',
    openaiApiKey: '',
    openaiBaseUrl: 'https://api.openai.com/v1',
    openaiModel: 'gpt-4o',
    veniceApiKey: '',
    veniceModel: 'llama-3.3-70b',
    activeProvider: 'venice',
    enableThinking: false,
    persistenceEnabled: true,
};

/**
 * Custom hook to manage application settings and security.
 * Handles loading/saving settings to persistence (Keychain or IndexedDB).
 * 
 * @returns Settings state, security status, and UI toggle handlers.
 */
export const useSettings = () => {
    const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
    const [securityStatus, setSecurityStatus] = useState<SecurityStatus>(SecurityStatus.LOCAL_MEMORY);
    const [showSettings, setShowSettings] = useState(false);

    // Unlock Modal State
    const [showUnlock, setShowUnlock] = useState(false);
    const [passwordInput, setPasswordInput] = useState('');

    useEffect(() => {
        const checkStorage = async () => {
            // Electron Secure Storage Check
            if (window.electronAPI) {
                const { success, data, error } = await safeIPC(window.electronAPI.secureLoad('app-settings'));
                if (success && data) {
                    try {
                        const parsed = JSON.parse(data);
                        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
                        setSecurityStatus(SecurityStatus.KEYCHAIN);
                        return;
                    } catch (e) {
                        console.error('Failed to parse settings', e);
                    }
                } else if (error) {
                    console.error('Failed to load settings from Keychain via IPC', error);
                }
            }

            // Fallback to IndexedDB check
            if (await hasEncryptedSettings()) {
                setShowUnlock(true);
            }
        };
        checkStorage();
    }, []);

    const handleSaveSettings = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setShowSettings(false);

        // Electron Path
        if (window.electronAPI) {
            const { success, error } = await safeIPC(
                window.electronAPI.secureSave('app-settings', JSON.stringify(settings))
            );

            if (success) {
                setSecurityStatus(SecurityStatus.KEYCHAIN);
                pushToast('Settings saved to OS Keychain.', 'success');
            } else {
                pushToast('Failed to save to Keychain.', 'error');
                console.error(error);
            }
            return;
        }

        // Web Path
        if (settings.persistenceEnabled && passwordInput) {
            try {
                await saveEncryptedSettings(settings, passwordInput);
                setSecurityStatus(SecurityStatus.LOCAL_ENCRYPTED);
                pushToast('Settings encrypted and saved locally.', 'success');
            } catch (_err) {
                pushToast('Failed to save encrypted settings.', 'error');
            }
        } else {
            setSecurityStatus(SecurityStatus.LOCAL_MEMORY);
        }
    };

    const handleUnlock = async () => {
        try {
            const loaded = await loadEncryptedSettings(passwordInput);
            if (loaded) {
                setSettings({ ...DEFAULT_SETTINGS, ...loaded, persistenceEnabled: true });
                setSecurityStatus(SecurityStatus.LOCAL_ENCRYPTED);
                setShowUnlock(false);
            } else {
                pushToast('Incorrect password.', 'error');
            }
        } catch (_e) {
            pushToast('Decryption failed.', 'error');
        }
    };

    // Session Timeout (30 minutes)
    useEffect(() => {
        const TIMEOUT_MS = 30 * 60 * 1000;
        let timeoutId: NodeJS.Timeout;

        const handleTimeout = () => {
            setSettings(prev => {
                // Only clear if we actually have keys to clear
                if (!prev.geminiApiKey && !prev.openaiApiKey && !prev.veniceApiKey) return prev;

                pushToast('Session timed out. API keys cleared.', 'info');
                if (!window.electronAPI && prev.persistenceEnabled) {
                    setShowUnlock(true);
                }
                return {
                    ...prev,
                    geminiApiKey: '',
                    openaiApiKey: '',
                    veniceApiKey: ''
                };
            });
        };

        const resetTimer = () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(handleTimeout, TIMEOUT_MS);
        };

        window.addEventListener('mousemove', resetTimer);
        window.addEventListener('keydown', resetTimer);
        window.addEventListener('click', resetTimer);

        resetTimer();

        return () => {
            window.removeEventListener('mousemove', resetTimer);
            window.removeEventListener('keydown', resetTimer);
            window.removeEventListener('click', resetTimer);
            clearTimeout(timeoutId);
        };
    }, []);

    return {
        settings,
        setSettings,
        securityStatus,
        setSecurityStatus,
        showSettings,
        setShowSettings,
        showUnlock,
        setShowUnlock,
        passwordInput,
        setPasswordInput,
        handleSaveSettings,
        handleUnlock,
        DEFAULT_SETTINGS
    };
};
