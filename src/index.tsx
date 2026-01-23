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

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);