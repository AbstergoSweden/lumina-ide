import { useState, useEffect } from 'react';
import { safeIPC } from '../utils/ipc';
import { FileNode, Project } from '../types';
import { pushToast } from './useToast';

/**
 * Custom hook to manage the active project, file tree, and editor state.
 * Handles directory upload (folder ingest), file selection, and auto-saving.
 * 
 * @param _editorContent - Initial or external editor content (currently unused/managed internally).
 * @returns Project state, active file, and file handlers.
 */
export const useProject = (_editorContent: string) => {
    const [project, setProject] = useState<Project | null>(null);
    const [activeFile, setActiveFile] = useState<FileNode | null>(null);
    // We need to manage editorContent separately or pass setter, 
    // but to keep useProject focused it usually manages the Project state.
    // Ideally App.tsx manages editorContent b/c it's tied to the Editor component.
    // But useProject needs to know when to save content to activeFile before switching.
    // Let's pass setEditorContent or return a wrapped handler.

    // Actually, let's keep editorContent state in App.tsx or useProject? 
    // If useProject manages activeFile, specific content loading logic is here.

    // Refactor choice: Keep editorContent state outside to avoid circular dependency if Editor needs it directly.
    // Wait, useProject can return editorContent and setEditorContent.

    const [localEditorContent, setLocalEditorContent] = useState('');
    const [isUnsaved, setIsUnsaved] = useState(false);

    // Autosave simulation
    useEffect(() => {
        if (!activeFile || !isUnsaved) return;
        const t = setTimeout(() => {
            // Safety check: Never save truncated files to disk
            if (localEditorContent.includes('/* [LUMINA: FILE TRUNCATED')) {
                console.warn('Lumina: Prevented save of truncated file.');
                return;
            }

            activeFile.content = localEditorContent;

            // Desktop: only clear unsaved state if the disk write succeeds.
            if (window.electronAPI?.files && activeFile.path) {
                const fullPath = `${project?.fsRootPath || project?.root.path || ''}/${activeFile.path}`.replace(/\/+/g, '/');
                safeIPC(window.electronAPI.files.createFile(fullPath, localEditorContent))
                    .then(({ success, data: res, error }) => {
                        if (!success) {
                            pushToast(`System Error saving file: ${error}`, 'error');
                            return;
                        }
                        if (!res?.success) {
                            pushToast(`Failed to save file: ${res?.error || 'Unknown error'}`, 'error');
                            return;
                        }
                        setIsUnsaved(false);
                    });
                return;
            }

            // Web/in-memory: autosave always "succeeds".
            setIsUnsaved(false);
        }, 1000);
        return () => clearTimeout(t);
    }, [localEditorContent, activeFile, isUnsaved, project?.fsRootPath, project?.root.path]);

    const handleDirectoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const fileArray = Array.from(files) as File[];
        fileArray.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath));

        const rootName = fileArray[0].webkitRelativePath.split('/')[0];

        // Electron provides absolute disk paths on File objects (non-standard). Use it to enable desktop saves.
        const firstAny = fileArray[0] as unknown as { path?: string; webkitRelativePath: string };
        const abs = typeof firstAny.path === 'string' ? firstAny.path.replace(/\\/g, '/') : '';
        const rel = firstAny.webkitRelativePath.replace(/\\/g, '/');
        let fsRootPath: string | undefined;
        if (abs && rel && abs.endsWith(rel)) {
            const base = abs.slice(0, abs.length - rel.length);
            fsRootPath = `${base}${rootName}`.replace(/\/+/g, '/');
        }

        const root: FileNode = { id: crypto.randomUUID(), name: rootName, path: '', kind: 'directory', children: [], isOpen: true };

        const buildTree = (file: File) => {
            const parts = file.webkitRelativePath.split('/');
            let current = root;
            for (let i = 1; i < parts.length - 1; i++) {
                const part = parts[i];
                let child = current.children?.find(c => c.name === part);
                if (!child) {
                    child = { id: crypto.randomUUID(), name: part, path: parts.slice(1, i + 1).join('/'), kind: 'directory', children: [] };
                    current.children?.push(child);
                }
                current = child;
            }
            current.children?.push({ id: crypto.randomUUID(), name: parts[parts.length - 1], path: parts.slice(1).join('/'), kind: 'file', fileHandle: file });
        };

        fileArray.forEach(buildTree);
        setProject({ id: crypto.randomUUID(), name: root.name, root, fsRootPath, createdAt: Date.now() });
    };

    const handleFileSelect = async (node: FileNode) => {
        if (node.kind === 'file') {
            if (activeFile && activeFile.id !== node.id) {
                activeFile.content = localEditorContent; // Save old before switch
            }
            if (!node.content && node.fileHandle) {
                // Large file handling - 2MB limit
                const MAX_SIZE = 2 * 1024 * 1024;
                if (node.fileHandle.size > MAX_SIZE) {
                    try {
                        const head = await node.fileHandle.slice(0, MAX_SIZE / 2).text();
                        const tail = await node.fileHandle.slice(node.fileHandle.size - MAX_SIZE / 2).text();
                        node.content = `${head}\n/* [LUMINA: FILE TRUNCATED - HEAD] */\n...\n/* [LUMINA: FILE TRUNCATED - TAIL] */\n${tail}`;
                    } catch (e) {
                        pushToast(`Error reading large file: ${String(e)}`, 'error');
                        return;
                    }
                } else {
                    node.content = await node.fileHandle.text();
                }
            }
            setActiveFile(node);
            setLocalEditorContent(node.content || '');
            setIsUnsaved(false);
        }
    };

    return {
        project,
        setProject,
        activeFile,
        setActiveFile,
        editorContent: localEditorContent,
        setEditorContent: setLocalEditorContent,
        isUnsaved,
        setIsUnsaved,
        handleDirectoryUpload,
        handleFileSelect
    };
};
