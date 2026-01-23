import { useState, useEffect } from 'react';
import { AppSettings, SecurityStatus } from '../types';
import { saveEncryptedSettings, loadEncryptedSettings, hasEncryptedSettings } from '../services/db';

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
                    setSettings(JSON.parse(savedSettings));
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
                alert("Settings saved to OS Keychain via SafeStorage.");
            } catch (_e) {
                alert("Failed to save to Keychain.");
            }
            return;
        }

        // Web Path
        if (settings.persistenceEnabled && passwordInput) {
            try {
                await saveEncryptedSettings(settings, passwordInput);
                setSecurityStatus(SecurityStatus.LOCAL_ENCRYPTED);
                alert("Settings encrypted and saved to browser storage.");
            } catch (_err) {
                alert("Failed to save encrypted settings.");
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
                alert("Incorrect password.");
            }
        } catch (_e) {
            alert("Decryption failed.");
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
