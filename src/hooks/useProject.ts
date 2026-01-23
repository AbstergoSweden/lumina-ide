import { useState, useEffect } from 'react';
import { FileNode, Project } from '../types';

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
            // In a real app, write to disk here
            // For now just update the node content in memory
            activeFile.content = localEditorContent;
            setIsUnsaved(false);
        }, 1000);
        return () => clearTimeout(t);
    }, [localEditorContent, activeFile, isUnsaved]);

    const handleDirectoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const fileArray = Array.from(files) as File[];
        fileArray.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath));

        const root: FileNode = { id: crypto.randomUUID(), name: fileArray[0].webkitRelativePath.split('/')[0], path: '', kind: 'directory', children: [], isOpen: true };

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
        setProject({ id: crypto.randomUUID(), name: root.name, root, createdAt: Date.now() });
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
                        const slice = node.fileHandle.slice(0, MAX_SIZE);
                        const text = await slice.text();
                        node.content = text + '\n\n/* [LUMINA: FILE TRUNCATED - TOO LARGE FOR PREVIEW] */';
                    } catch (e) {
                        alert(`Error reading large file: ${e}`);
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
