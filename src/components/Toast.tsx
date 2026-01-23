import React from 'react';

export type ToastType = 'info' | 'success' | 'error';

export interface ToastProps {
  message: string;
  type?: ToastType;
}

/**
 * Toast notification component.
 * Displays a temporary message with a specific type style.
 */
const Toast: React.FC<ToastProps> = ({ message, type = 'info' }) => {
  const classes =
    type === 'error'
      ? 'bg-red-900/80 border-red-500/40 text-red-50'
      : type === 'success'
        ? 'bg-emerald-900/70 border-emerald-500/40 text-emerald-50'
        : 'bg-slate-800/90 border-slate-700 text-slate-100';

  return (
    <div className={`px-3 py-2 rounded-md text-sm shadow-lg border ${classes}`}>{message}</div>
  );
};

export default Toast;
