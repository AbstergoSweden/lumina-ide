import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

// Type definitions for Electron API exposed via preload
declare global {
  interface Window {
    electronAPI?: {
      secureSave: (key: string, value: string) => Promise<boolean>;
      secureLoad: (key: string) => Promise<string | null>;
      secureDelete: (key: string) => Promise<boolean>;
      files: {
        createFile: (path: string, content?: string) => Promise<{ success: boolean; error?: string }>;
        createDirectory: (path: string) => Promise<{ success: boolean; error?: string }>;
        delete: (path: string) => Promise<{ success: boolean; error?: string }>;
        rename: (oldPath: string, newPath: string) => Promise<{ success: boolean; error?: string }>;
      };
      isDesktop: boolean;
    };
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Could not find root element");

// [BOOT-001] Global Error Handlers
import { pushToast } from './hooks/useToast';
window.addEventListener('unhandledrejection', (event) => {
  console.error('[BOOT] Unhandled promise rejection:', event.reason);
  pushToast('An unexpected error occurred. Please try again.', 'error');
  event.preventDefault();
});

window.addEventListener('error', (event) => {
  console.error('[BOOT] Uncaught error:', event.error);
  pushToast('An unexpected error occurred. Please try again.', 'error');
});

// [BOOT-003] Startup Timeline
console.time('[BOOT] React mount');
const root = ReactDOM.createRoot(rootElement);
console.timeEnd('[BOOT] React mount');

console.time('[BOOT] Initial render');
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
console.log('[BOOT] Initial render complete at', Date.now());