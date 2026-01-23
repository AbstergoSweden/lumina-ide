import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Toast, { ToastType } from '../components/Toast';

type ToastItem = {
  id: string;
  message: string;
  type: ToastType;
};

let _toasts: ToastItem[] = [];
const listeners = new Set<(toasts: ToastItem[]) => void>();

const emit = () => {
  for (const l of listeners) l(_toasts);
};

export const pushToast = (message: string, type: ToastType = 'info') => {
  const id = crypto.randomUUID();
  _toasts = [..._toasts, { id, message, type }];
  emit();

  setTimeout(() => {
    _toasts = _toasts.filter(t => t.id !== id);
    emit();
  }, 4000);
};

/**
 * Global toast notification hook (event-based).
 * 
 * @returns pushToast function and ToastContainer component.
 */
export const useToast = () => {
  const [toasts, setToasts] = useState<ToastItem[]>(_toasts);

  useEffect(() => {
    const handler = (next: ToastItem[]) => setToasts(next);
    listeners.add(handler);
    handler(_toasts);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  const ToastContainer = useMemo(() => {
    return function ToastContainer() {
      if (toasts.length === 0) return null;
      return createPortal(
        <div className="fixed top-4 right-4 flex flex-col gap-2 z-50">
          {toasts.map(t => (
            <Toast key={t.id} message={t.message} type={t.type} />
          ))}
        </div>,
        document.body
      );
    };
  }, [toasts]);

  return { pushToast, ToastContainer };
};
