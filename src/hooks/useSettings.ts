import { useState, useEffect } from 'react';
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
                const savedSettings = await window.electronAPI.secureLoad('app-settings');
                if (savedSettings) {
                    const parsed = JSON.parse(savedSettings);
                    setSettings({ ...DEFAULT_SETTINGS, ...parsed });
                    setSecurityStatus(SecurityStatus.KEYCHAIN);
                    return;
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
            try {
                await window.electronAPI.secureSave('app-settings', JSON.stringify(settings));
                setSecurityStatus(SecurityStatus.KEYCHAIN);
                pushToast('Settings saved to OS Keychain.', 'success');
            } catch (_e) {
                pushToast('Failed to save to Keychain.', 'error');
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
