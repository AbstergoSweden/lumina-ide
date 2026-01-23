import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import FileTree from './FileTree';
import { FileNode } from '../types';

const mockTree: FileNode = {
    id: 'root',
    name: 'project',
    path: '',
    kind: 'directory',
    children: [
        {
            id: 'src',
            name: 'src',
            path: 'src',
            kind: 'directory',
            children: [
                {
                    id: 'app',
                    name: 'App.tsx',
                    path: 'src/App.tsx',
                    kind: 'file',
                },
            ],
        },
        {
            id: 'readme',
            name: 'README.md',
            path: 'README.md',
            kind: 'file',
        },
    ],
};

describe('FileTree', () => {
    it('renders root node name', () => {
        render(<FileTree node={mockTree} onSelect={() => { }} />);
        expect(screen.getByText('project')).toBeInTheDocument();
    });

    it('expands directory on click', () => {
        render(<FileTree node={mockTree} onSelect={() => { }} />);

        // Initially collapsed, src folder not visible
        expect(screen.queryByText('App.tsx')).not.toBeInTheDocument();

        // Click to expand root
        fireEvent.click(screen.getByText('project'));

        // Now children should be visible
        expect(screen.getByText('src')).toBeInTheDocument();
        expect(screen.getByText('README.md')).toBeInTheDocument();
    });

    it('calls onSelect when file is clicked', () => {
        const onSelect = vi.fn();
        render(<FileTree node={mockTree} onSelect={onSelect} />);

        // Expand root
        fireEvent.click(screen.getByText('project'));

        // Click file
        fireEvent.click(screen.getByText('README.md'));

        expect(onSelect).toHaveBeenCalledWith(mockTree.children![1]);
    });

    it('highlights selected file', () => {
        render(<FileTree node={mockTree} onSelect={() => { }} selectedId="readme" />);

        // Expand root
        fireEvent.click(screen.getByText('project'));

        const readmeElement = screen.getByText('README.md').closest('div');
        expect(readmeElement).toHaveClass('bg-primary/20');
    });

    it('handles nested expansion', () => {
        render(<FileTree node={mockTree} onSelect={() => { }} />);

        // Expand root
        fireEvent.click(screen.getByText('project'));

        // Expand src
        fireEvent.click(screen.getByText('src'));

        // App.tsx should now be visible
        expect(screen.getByText('App.tsx')).toBeInTheDocument();
    });

    it('calls onContextMenu when right-clicked', () => {
        const onContextMenu = vi.fn();
        render(<FileTree node={mockTree} onSelect={() => { }} onContextMenu={onContextMenu} />);

        fireEvent.contextMenu(screen.getByText('project'));

        expect(onContextMenu).toHaveBeenCalled();
    });
});
