import { useState } from 'react';
import { Project, ContextMenuState } from '../types';

export const useFileOperations = (project: Project | null, _setProject: React.Dispatch<React.SetStateAction<Project | null>>) => {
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
            const result = await window.electronAPI.files.createFile(`${project.root.path}/${fullPath}`.replace('//', '/'));
            if (!result.success) {
                alert(`Failed to create file: ${result.error}`);
            }
        }
        setShowNewFileModal(false);
        setNewFileName('');
        setContextMenu(null);
    };

    const handleCreateFolder = async () => {
        if (!project || !contextMenu || !newFileName) return;
        const parentPath = contextMenu.node.kind === 'directory' ? contextMenu.node.path : contextMenu.node.path.split('/').slice(0, -1).join('/');
        const fullPath = parentPath ? `${parentPath}/${newFileName}` : newFileName;

        if (window.electronAPI?.files) {
            await window.electronAPI.files.createDirectory(`${project.root.path}/${fullPath}`.replace('//', '/'));
        }
        setShowNewFolderModal(false);
        setNewFileName('');
        setContextMenu(null);
    };

    const handleDeleteFile = async () => {
        if (!project || !contextMenu) return;
        if (!confirm(`Are you sure you want to delete ${contextMenu.node.name}?`)) return;

        if (window.electronAPI?.files) {
            await window.electronAPI.files.delete(`${project.root.path}/${contextMenu.node.path}`.replace('//', '/'));
        }
        setContextMenu(null);
    };

    const handleRename = async () => {
        if (!project || !contextMenu || !renameInput) return;
        const parentPath = contextMenu.node.path.split('/').slice(0, -1).join('/');
        const newPath = parentPath ? `${parentPath}/${renameInput}` : renameInput;

        if (window.electronAPI?.files) {
            await window.electronAPI.files.rename(
                `${project.root.path}/${contextMenu.node.path}`.replace('//', '/'),
                `${project.root.path}/${newPath}`.replace('//', '/')
            );
        }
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
            const result = await window.electronAPI.files.rename(
                `${project.root.path}/${srcPath}`.replace('//', '/'),
                `${project.root.path}/${newPath}`.replace('//', '/')
            );
            if (!result.success) {
                alert(`Failed to move file: ${result.error}`);
            }
        }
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
