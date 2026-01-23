import React, { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { useProject } from './hooks/useProject';
import type { Project, FileNode } from './types';

// Mock Electron API
type ElectronAPI = {
    files?: {
        createFile?: (path: string, content: string) => Promise<{ success: boolean; error?: string }>;
    };
};

// Harness to drive the hook
const HookHarness: React.FC<{ project: Project; file: FileNode; markUnsaved?: boolean }> = ({ project, file, markUnsaved = true }) => {
    const { setProject, setActiveFile, setEditorContent, setIsUnsaved } = useProject('');

    useEffect(() => {
        setProject(project);
        setActiveFile(file);
        // Simulate what happens when file is truncated
        setEditorContent(file.content || '');
        setIsUnsaved(markUnsaved);
    }, [project, file, markUnsaved, setProject, setActiveFile, setEditorContent, setIsUnsaved]);

    return null;
};

describe('Data Loss Reproduction', () => {
    it('overwrites original file with truncated content on autosave', async () => {
        vi.useFakeTimers();

        const createFile = vi.fn().mockResolvedValue({ success: true });
        (window as unknown as { electronAPI?: ElectronAPI }).electronAPI = {
            files: { createFile }
        };

        const project: Project = {
            id: 'p1',
            name: 'proj',
            createdAt: Date.now(),
            fsRootPath: '/tmp/project',
            root: { id: 'r', name: 'root', path: '', kind: 'directory', children: [] },
        };

        const truncatedContent = 'First part of file\n/* [LUMINA: FILE TRUNCATED - HEAD] */\n...\n/* [LUMINA: FILE TRUNCATED - TAIL] */\nLast part';

        // Simulate a large file that was truncated on load
        const largeFile: FileNode = {
            id: 'f1',
            name: 'large.txt',
            path: 'large.txt',
            kind: 'file',
            content: truncatedContent
        };

        render(<HookHarness project={project} file={largeFile} />);

        // Fast-forward autosave debounce (1000ms)
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1100);
        });

        // ASSERTION: Autosave should be blocked for truncated files.
        expect(createFile).not.toHaveBeenCalled();

        vi.useRealTimers();
        Object.defineProperty(window, 'electronAPI', { value: undefined });
    });
});
