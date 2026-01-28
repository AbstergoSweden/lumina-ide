import { useState } from 'react';
import { safeIPC } from '../utils/ipc';
import { Project, ContextMenuState, FileNode } from '../types';
import { findNodeByPath } from '../services/tools';
import { pushToast } from './useToast';

const cloneNode = (node: FileNode): FileNode => ({
    ...node,
    children: node.children?.map(cloneNode)
});

const updatePaths = (node: FileNode, oldPrefix: string, newPrefix: string) => {
    if (node.path.startsWith(oldPrefix)) {
        node.path = newPrefix + node.path.slice(oldPrefix.length);
    }
    node.children?.forEach(child => updatePaths(child, oldPrefix, newPrefix));
};

const detachNode = (node: FileNode, targetPath: string): FileNode | null => {
    if (!node.children) return null;
    const idx = node.children.findIndex(c => c.path === targetPath);
    if (idx >= 0) {
        const [detached] = node.children.splice(idx, 1);
        return detached;
    }
    for (const child of node.children) {
        if (child.kind === 'directory') {
            const found = detachNode(child, targetPath);
            if (found) return found;
        }
    }
    return null;
};

/**
 * Custom hook to manage file system operations (Create, Delete, Rename, Move).
 * Handles both in-memory logic and Electron IPC calls for disk operations.
 * 
 * @param project - Active project state.
 * @param setProject - State setter for project updates.
 * @returns File operation handlers and modal states.
 */
export const useFileOperations = (project: Project | null, setProject: React.Dispatch<React.SetStateAction<Project | null>>) => {
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
    const [showNewFileModal, setShowNewFileModal] = useState(false);
    const [showNewFolderModal, setShowNewFolderModal] = useState(false);
    const [showRenameModal, setShowRenameModal] = useState(false);
    const [newFileName, setNewFileName] = useState('');
    const [renameInput, setRenameInput] = useState('');

    const handleCreateFile = async () => {
        if (!project || !contextMenu || !newFileName) return;
        const parentPath = contextMenu.node.kind === 'directory' ? contextMenu.node.path : contextMenu.node.path.split('/').slice(0, -1).join('/');
        const fullPath = parentPath ? `${parentPath}/${newFileName}` : newFileName;

        if (window.electronAPI?.files) {
            const base = project.fsRootPath || project.root.path || '';
            const { success: ipcSuccess, data: result, error: ipcError } = await safeIPC(
                window.electronAPI.files.createFile(`${base}/${fullPath}`.replace(/\/+/g, '/'))
            );
            if (!ipcSuccess) {
                pushToast(`System Error: ${ipcError}`, 'error');
                return;
            }
            if (!result?.success) {
                pushToast(`Failed to create file: ${result?.error || 'Unknown error'}`, 'error');
                return;
            }
        }
        setProject(prev => {
            if (!prev) return prev;
            const newRoot = cloneNode(prev.root);
            const parent = findNodeByPath(newRoot, parentPath || '');
            if (parent && parent.kind === 'directory') {
                parent.children = [...(parent.children || []), {
                    id: crypto.randomUUID(),
                    name: newFileName,
                    path: fullPath,
                    kind: 'file'
                }];
                parent.isOpen = true;
            }
            return { ...prev, root: newRoot };
        });
        setShowNewFileModal(false);
        setNewFileName('');
        setContextMenu(null);
    };

    const handleCreateFolder = async () => {
        if (!project || !contextMenu || !newFileName) return;
        const parentPath = contextMenu.node.kind === 'directory' ? contextMenu.node.path : contextMenu.node.path.split('/').slice(0, -1).join('/');
        const fullPath = parentPath ? `${parentPath}/${newFileName}` : newFileName;

        if (window.electronAPI?.files) {
            const base = project.fsRootPath || project.root.path || '';
            const { success: ipcSuccess, data: result, error: ipcError } = await safeIPC(
                window.electronAPI.files.createDirectory(`${base}/${fullPath}`.replace(/\/+/g, '/'))
            );
            if (!ipcSuccess) {
                pushToast(`System Error: ${ipcError}`, 'error');
                return;
            }
            if (!result?.success && result?.error) {
                pushToast(`Failed to create folder: ${result.error}`, 'error');
                return;
            }
        }
        setProject(prev => {
            if (!prev) return prev;
            const newRoot = cloneNode(prev.root);
            const parent = findNodeByPath(newRoot, parentPath || '');
            if (parent && parent.kind === 'directory') {
                parent.children = [...(parent.children || []), {
                    id: crypto.randomUUID(),
                    name: newFileName,
                    path: fullPath,
                    kind: 'directory',
                    children: [],
                    isOpen: true
                }];
                parent.isOpen = true;
            }
            return { ...prev, root: newRoot };
        });
        setShowNewFolderModal(false);
        setNewFileName('');
        setContextMenu(null);
    };

    const handleDeleteFile = async () => {
        if (!project || !contextMenu) return;

        if (!confirm(`Are you sure you want to delete ${contextMenu.node.name}?`)) return;

        const base = project.fsRootPath || project.root.path || '';
        const targetPath = `${base}/${contextMenu.node.path}`.replace(/\/+/g, '/');
        if (window.electronAPI?.files) {
            const { success: ipcSuccess, data: result, error: ipcError } = await safeIPC(
                window.electronAPI.files.delete(targetPath)
            );
            if (!ipcSuccess) {
                pushToast(`System Error: ${ipcError}`, 'error');
                return;
            }
            if (!result?.success && result?.error) {
                pushToast(`Failed to delete: ${result.error}`, 'error');
                return;
            }
        }
        setProject(prev => {
            if (!prev) return prev;
            const newRoot = cloneNode(prev.root);
            const parentPath = contextMenu.node.path.split('/').slice(0, -1).join('/');
            const parent = findNodeByPath(newRoot, parentPath || '');
            if (parent && parent.children) {
                parent.children = parent.children.filter(c => c.path !== contextMenu.node.path);
            }
            return { ...prev, root: newRoot };
        });
        setContextMenu(null);
    };

    const handleRename = async () => {
        if (!project || !contextMenu || !renameInput) return;
        const parentPath = contextMenu.node.path.split('/').slice(0, -1).join('/');
        const newPath = parentPath ? `${parentPath}/${renameInput}` : renameInput;

        if (window.electronAPI?.files) {
            const base = project.fsRootPath || project.root.path || '';
            const { success: ipcSuccess, data: result, error: ipcError } = await safeIPC(
                window.electronAPI.files.rename(
                    `${base}/${contextMenu.node.path}`.replace(/\/+/g, '/'),
                    `${base}/${newPath}`.replace(/\/+/g, '/')
                )
            );
            if (!ipcSuccess) {
                pushToast(`System Error: ${ipcError}`, 'error');
                return;
            }
            if (!result?.success && result?.error) {
                pushToast(`Failed to rename: ${result.error}`, 'error');
                return;
            }
        }
        setProject(prev => {
            if (!prev) return prev;
            const newRoot = cloneNode(prev.root);
            const target = findNodeByPath(newRoot, contextMenu.node.path);
            if (target) {
                const oldPath = target.path;
                target.name = renameInput;
                target.path = newPath;
                if (target.children) {
                    updatePaths(target, `${oldPath}/`, `${newPath}/`);
                }
                const parentPath = oldPath.split('/').slice(0, -1).join('/');
                if (parentPath !== newPath.split('/').slice(0, -1).join('/')) {
                    // If path changed hierarchy, ensure parent lists are consistent
                    const parent = findNodeByPath(newRoot, parentPath || '');
                    if (parent?.children) {
                        parent.children = parent.children.filter(c => c.path !== oldPath);
                    }
                    const destParentPath = newPath.split('/').slice(0, -1).join('/');
                    const destParent = findNodeByPath(newRoot, destParentPath || '');
                    if (destParent && destParent.kind === 'directory') {
                        destParent.children = [...(destParent.children || []), target];
                        destParent.isOpen = true;
                    }
                }
            }
            return { ...prev, root: newRoot };
        });
        setShowRenameModal(false);
        setRenameInput('');
        setContextMenu(null);
    };

    const handleMove = async (srcPath: string, destPath: string) => {
        if (!project) return;
        const fileName = srcPath.split('/').pop();
        if (!fileName) return;

        // destPath is the directory we dropped into
        const newPath = `${destPath}/${fileName}`;

        if (window.electronAPI?.files) {
            const base = project.fsRootPath || project.root.path || '';
            const { success: ipcSuccess, data: result, error: ipcError } = await safeIPC(
                window.electronAPI.files.rename(
                    `${base}/${srcPath}`.replace(/\/+/g, '/'),
                    `${base}/${newPath}`.replace(/\/+/g, '/')
                )
            );
            if (!ipcSuccess) {
                pushToast(`System Error: ${ipcError}`, 'error');
                return;
            }
            if (!result?.success) {
                pushToast(`Failed to move file: ${result?.error || 'Unknown error'}`, 'error');
                return;
            }
        }
        setProject(prev => {
            if (!prev) return prev;
            const newRoot = cloneNode(prev.root);
            const moved = detachNode(newRoot, srcPath);
            if (moved) {
                const oldPath = moved.path;
                moved.path = newPath;
                updatePaths(moved, `${oldPath}/`, `${newPath}/`);
                const dest = findNodeByPath(newRoot, destPath);
                if (dest && dest.kind === 'directory') {
                    dest.children = [...(dest.children || []), moved];
                    dest.isOpen = true;
                }
            }
            return { ...prev, root: newRoot };
        });
    };

    return {
        contextMenu,
        setContextMenu,
        showNewFileModal,
        setShowNewFileModal,
        showNewFolderModal,
        setShowNewFolderModal,
        showRenameModal,
        setShowRenameModal,
        newFileName,
        setNewFileName,
        renameInput,
        setRenameInput,
        handleCreateFile,
        handleCreateFolder,
        handleDeleteFile,
        handleRename,
        handleMove
    };
};
