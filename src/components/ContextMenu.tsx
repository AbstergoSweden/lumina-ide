import React from 'react';

interface ContextMenuProps {
    x: number;
    y: number;
    onClose: () => void;
    onNewFile: () => void;
    onNewFolder: () => void;
    onRename: () => void;
    onDelete: () => void;
}

/**
 * Context menu component for file tree operations.
 * 
 * @param x - Horizontal position.
 * @param y - Vertical position.
 * @param onClose - Callback to close the menu.
 * @param onNewFile - Callback to trigger new file creation.
 */
const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, onClose, onNewFile, onNewFolder, onRename, onDelete }) => {
    React.useEffect(() => {
        const handleClick = () => onClose();
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, [onClose]);

    // Adjust position if close to edge
    const style = {
        top: y,
        left: x,
    };

    return (
        <div
            className="fixed bg-surface border border-slate-700 rounded-lg shadow-xl py-1 z-50 min-w-[160px]"
            style={style}
            onClick={(e) => e.stopPropagation()}
        >
            <button onClick={onNewFile} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                New File
            </button>
            <button onClick={onNewFolder} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                New Folder
            </button>
            <div className="h-px bg-slate-700 my-1" />
            <button onClick={onRename} className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white flex items-center gap-2">
                Rename
            </button>
            <button onClick={onDelete} className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2">
                Delete
            </button>
        </div>
    );
};

export default ContextMenu;
