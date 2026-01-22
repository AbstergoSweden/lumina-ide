import React, { useEffect, useRef, useCallback } from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    description?: string;
}

/**
 * Accessible Modal component with focus trap and ARIA support.
 */
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, description }) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    // Store previous focus and focus modal on open
    useEffect(() => {
        if (isOpen) {
            previousFocusRef.current = document.activeElement as HTMLElement;
            // Focus the modal container after a short delay
            setTimeout(() => {
                modalRef.current?.focus();
            }, 10);
        } else {
            // Restore focus when modal closes
            previousFocusRef.current?.focus();
        }
    }, [isOpen]);

    // Handle Escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    // Focus trap
    const handleKeyDownFocusTrap = useCallback((e: React.KeyboardEvent) => {
        if (e.key !== 'Tab' || !modalRef.current) return;

        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
        }
    }, []);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50"
            role="presentation"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                aria-describedby={description ? 'modal-description' : undefined}
                tabIndex={-1}
                onKeyDown={handleKeyDownFocusTrap}
                className="bg-surface border border-slate-700 rounded-2xl w-[500px] max-h-[90vh] overflow-y-auto p-6 shadow-2xl focus:outline-none"
            >
                <h2 id="modal-title" className="text-xl font-bold mb-4">{title}</h2>
                {description && (
                    <p id="modal-description" className="sr-only">{description}</p>
                )}
                {children}
            </div>
        </div>
    );
};

export default Modal;
