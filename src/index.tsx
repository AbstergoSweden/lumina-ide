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