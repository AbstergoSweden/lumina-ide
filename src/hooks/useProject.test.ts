import { renderHook, act } from '@testing-library/react'; // Correct import for React 18+
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useProject } from './useProject';

// Mock dependencies
vi.mock('./useToast', () => ({
    pushToast: vi.fn(),
}));

// Mock crypto.randomUUID
Object.defineProperty(global, 'crypto', {
    value: {
        randomUUID: () => 'test-uuid',
    },
});

// Mock File object with webkitRelativePath
class MockFile extends File {
    webkitRelativePath: string;
    path?: string; // Electron property
    _text: string;

    constructor(parts: BlobPart[], name: string, options?: FilePropertyBag & { webkitRelativePath?: string, path?: string }) {
        super(parts, name, options);
        this.webkitRelativePath = options?.webkitRelativePath || '';
        this.path = options?.path;
        // blob parts to string (simplified)
        this._text = parts.join('');
    }

    async text(): Promise<string> {
        return this._text;
    }
}

describe('useProject', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should initialize with null project', () => {
        const { result } = renderHook(() => useProject(''));
        expect(result.current.project).toBeNull();
        expect(result.current.activeFile).toBeNull();
    });

    it('should handle directory upload', async () => {
        const { result } = renderHook(() => useProject(''));

        const file1 = new MockFile(['content1'], 'file1.txt', { webkitRelativePath: 'root/file1.txt', type: 'text/plain' });
        const file2 = new MockFile(['content2'], 'sub/file2.txt', { webkitRelativePath: 'root/sub/file2.txt', type: 'text/plain' });

        const event = {
            target: {
                files: [file1, file2],
            },
        } as unknown as React.ChangeEvent<HTMLInputElement>;

        await act(async () => {
            await result.current.handleDirectoryUpload(event);
        });

        expect(result.current.project).not.toBeNull();
        expect(result.current.project?.name).toBe('root');
        expect(result.current.project?.root.children).toHaveLength(2); // file1.txt and sub/

        const subDir = result.current.project?.root.children?.find(c => c.name === 'sub');
        expect(subDir).toBeDefined();
        expect(subDir?.kind).toBe('directory');
        expect(subDir?.children).toHaveLength(1);
    });

    it('should handle file selection', async () => {
        const { result } = renderHook(() => useProject(''));

        // Setup project first
        const file1 = new MockFile(['hello world'], 'file1.txt', { webkitRelativePath: 'root/file1.txt' });
        const event = { target: { files: [file1] } } as unknown as React.ChangeEvent<HTMLInputElement>;

        await act(async () => {
            await result.current.handleDirectoryUpload(event);
        });

        const fileNode = result.current.project?.root.children?.[0];
        expect(fileNode).toBeDefined();

        if (fileNode) {
            await act(async () => {
                await result.current.handleFileSelect(fileNode);
            });

            expect(result.current.activeFile).toBe(fileNode);
            expect(result.current.editorContent).toBe('hello world');
        }
    });

    it('should autosave content', async () => {
        const { result } = renderHook(() => useProject(''));

        // Setup project
        const file1 = new MockFile(['initial'], 'file1.txt', { webkitRelativePath: 'root/file1.txt' });
        const event = { target: { files: [file1] } } as unknown as React.ChangeEvent<HTMLInputElement>;

        await act(async () => {
            await result.current.handleDirectoryUpload(event);
        });

        const fileNode = result.current.project?.root.children?.[0];
        if (!fileNode) throw new Error('File node not created');

        await act(async () => {
            await result.current.handleFileSelect(fileNode);
        });

        // Modify content
        act(() => {
            result.current.setEditorContent('updated content');
            result.current.setIsUnsaved(true);
        });

        // Fast forward time
        await act(async () => {
            vi.runAllTimers();
        });

        expect(result.current.isUnsaved).toBe(false);
        expect(result.current.activeFile?.content).toBe('updated content');
    });

    it('should handle truncated files gracefully', async () => {
        const { result } = renderHook(() => useProject(''));
        const fileNode = {
            id: '1',
            name: 'large.txt',
            kind: 'file' as const,
            path: 'large.txt',
            content: '/* [LUMINA: FILE TRUNCATED - HEAD] */ ...',
        };

        act(() => {
            result.current.setActiveFile(fileNode);
            result.current.setEditorContent(fileNode.content);
            result.current.setIsUnsaved(true);
        });

        const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => { });

        await act(async () => {
            vi.runAllTimers();
        });

        expect(consoleSpy).toHaveBeenCalledWith('Lumina: Prevented save of truncated file.');
        expect(result.current.isUnsaved).toBe(true); // Should remain unsaved/dirty
    });
});
