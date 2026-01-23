import React, { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { useProject } from './useProject';
import type { Project, FileNode } from '../types';

type ElectronAPI = {
  files?: {
    createFile?: (path: string, content: string) => Promise<{ success: boolean; error?: string }>;
  };
};

const HookHarness: React.FC<{ project: Project; file: FileNode; content: string; markUnsaved?: boolean }> = ({ project, file, content, markUnsaved = true }) => {
  const { setProject, setActiveFile, setEditorContent, setIsUnsaved } = useProject('');

  useEffect(() => {
    setProject(project);
    setActiveFile(file);
    setEditorContent(content);
    setIsUnsaved(markUnsaved);
  }, [project, file, content, markUnsaved, setProject, setActiveFile, setEditorContent, setIsUnsaved]);

  return null;
};

describe('useProject autosave', () => {
  it('writes file via electronAPI after debounce when unsaved', async () => {
    vi.useFakeTimers();

    const createFile = vi.fn().mockResolvedValue({ success: true });
    // override test setup mock
    (window as unknown as { electronAPI?: ElectronAPI }).electronAPI = {
      ...(window as unknown as { electronAPI?: ElectronAPI }).electronAPI,
      files: {
        ...((window as unknown as { electronAPI?: ElectronAPI }).electronAPI?.files || {}),
        createFile,
      },
    };

    const project: Project = {
      id: 'p1',
      name: 'proj',
      createdAt: Date.now(),
      fsRootPath: '/tmp/project',
      root: { id: 'r', name: 'proj', path: '', kind: 'directory', children: [] },
    };

    const file: FileNode = {
      id: 'f1',
      name: 'App.tsx',
      path: 'src/App.tsx',
      kind: 'file',
    };

    render(<HookHarness project={project} file={file} content={'hello'} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(createFile).toHaveBeenCalledWith('/tmp/project/src/App.tsx', 'hello');

    vi.useRealTimers();
  });

  it('does not write when electronAPI is missing', async () => {
    vi.useFakeTimers();

    const prev = (window as unknown as { electronAPI?: ElectronAPI }).electronAPI;
    (window as unknown as { electronAPI?: ElectronAPI }).electronAPI = undefined;

    const project: Project = {
      id: 'p1',
      name: 'proj',
      createdAt: Date.now(),
      fsRootPath: '/tmp/project',
      root: { id: 'r', name: 'proj', path: '', kind: 'directory', children: [] },
    };

    const file: FileNode = {
      id: 'f1',
      name: 'App.tsx',
      path: 'src/App.tsx',
      kind: 'file',
    };

    render(<HookHarness project={project} file={file} content={'hello'} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    // nothing to assert besides not throwing
    (window as unknown as { electronAPI?: ElectronAPI }).electronAPI = prev;
    vi.useRealTimers();
  });
});
