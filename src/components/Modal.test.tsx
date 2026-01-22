import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Modal from './Modal';

describe('Modal', () => {
    it('renders nothing when closed', () => {
        const { container } = render(
            <Modal isOpen={false} onClose={() => { }} title="Test">
                <div>Content</div>
            </Modal>
        );
        expect(container.firstChild).toBeNull();
    });

    it('renders content when open', () => {
        render(
            <Modal isOpen={true} onClose={() => { }} title="Test Modal">
                <div>Modal Content</div>
            </Modal>
        );
        expect(screen.getByText('Test Modal')).toBeInTheDocument();
        expect(screen.getByText('Modal Content')).toBeInTheDocument();
    });

    it('has correct ARIA attributes', () => {
        render(
            <Modal isOpen={true} onClose={() => { }} title="Accessible Modal" description="Modal description">
                <div>Content</div>
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
        expect(dialog).toHaveAttribute('aria-describedby', 'modal-description');
    });

    it('calls onClose when Escape is pressed', () => {
        const onClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={onClose} title="Test">
                <div>Content</div>
            </Modal>
        );
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalled();
    });

    it('calls onClose when clicking backdrop', () => {
        const onClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={onClose} title="Test">
                <div>Content</div>
            </Modal>
        );
        const backdrop = screen.getByRole('presentation');
        fireEvent.click(backdrop);
        expect(onClose).toHaveBeenCalled();
    });

    it('does not close when clicking modal content', () => {
        const onClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={onClose} title="Test">
                <div>Content</div>
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        fireEvent.click(dialog);
        expect(onClose).not.toHaveBeenCalled();
    });
});
