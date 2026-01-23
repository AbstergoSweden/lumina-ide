import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useFileOperations } from './useFileOperations';
import { Project, FileNode } from '../types';

// Mock toast
vi.mock('./useToast', () => ({
    pushToast: vi.fn(),
}));

// Mock crypto
Object.defineProperty(global, 'crypto', {
    value: {
        randomUUID: () => 'uuid-' + Math.random(),
    },
});

describe('useFileOperations', () => {
    let mockProject: Project;
    let setProject: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        vi.clearAllMocks();

        const root: FileNode = {
            id: 'root',
            name: 'root',
            kind: 'directory',
            path: '',
            children: [
                { id: '1', name: 'src', kind: 'directory', path: 'src', children: [] },
                { id: '2', name: 'readme.md', kind: 'file', path: 'readme.md' }
            ]
        };

        mockProject = {
            id: 'p1',
            name: 'test-project',
            createdAt: Date.now(),
            root
        };

        setProject = vi.fn((update) => {
            if (typeof update === 'function') {
                mockProject = update(mockProject);
            } else {
                mockProject = update;
            }
        });
    });

    it('should create a new file', async () => {
        const { result } = renderHook(() => useFileOperations(mockProject, setProject as unknown as React.Dispatch<React.SetStateAction<Project | null>>));

        const node = mockProject.root.children![0]; // src
        act(() => {
            result.current.setContextMenu({ node, x: 0, y: 0 });
            result.current.setNewFileName('newUtils.ts');
        });

        await act(async () => {
            await result.current.handleCreateFile();
        });

        // Verify project update
        expect(setProject).toHaveBeenCalled();
        const srcFolder = mockProject.root.children!.find(c => c.name === 'src');
        expect(srcFolder?.children).toHaveLength(1);
        expect(srcFolder?.children![0].name).toBe('newUtils.ts');
        expect(srcFolder?.children![0].path).toBe('src/newUtils.ts');
    });

    it('should delete a file', async () => {
        const { result } = renderHook(() => useFileOperations(mockProject, setProject as unknown as React.Dispatch<React.SetStateAction<Project | null>>));

        const node = mockProject.root.children![1]; // readme.md

        // Mock confirm
        global.confirm = vi.fn(() => true);

        act(() => {
            result.current.setContextMenu({ node, x: 0, y: 0 });
        });

        await act(async () => {
            await result.current.handleDeleteFile();
        });

        expect(setProject).toHaveBeenCalled();
        const deleted = mockProject.root.children!.find(c => c.name === 'readme.md');
        expect(deleted).toBeUndefined();
    });

    it('should rename a file', async () => {
        const { result } = renderHook(() => useFileOperations(mockProject, setProject as unknown as React.Dispatch<React.SetStateAction<Project | null>>));

        const node = mockProject.root.children![1]; // readme.md
        act(() => {
            result.current.setContextMenu({ node, x: 0, y: 0 });
            result.current.setRenameInput('README.md'); // Uppercase
        });

        await act(async () => {
            await result.current.handleRename();
        });

        expect(setProject).toHaveBeenCalled();
        const renamed = mockProject.root.children!.find(c => c.name === 'README.md');
        expect(renamed).toBeDefined();
        expect(renamed?.path).toBe('README.md');
    });

    it('should move a file', async () => {
        const { result } = renderHook(() => useFileOperations(mockProject, setProject as unknown as React.Dispatch<React.SetStateAction<Project | null>>));

        // Move readme.md into src/
        await act(async () => {
            await result.current.handleMove('readme.md', 'src');
        });

        expect(setProject).toHaveBeenCalled();
        const oldFile = mockProject.root.children!.find(c => c.name === 'readme.md');
        expect(oldFile).toBeUndefined();

        const srcFolder = mockProject.root.children!.find(c => c.name === 'src');
        const movedFile = srcFolder?.children!.find(c => c.name === 'readme.md');
        expect(movedFile).toBeDefined();
        expect(movedFile?.path).toBe('src/readme.md');
    });
});
