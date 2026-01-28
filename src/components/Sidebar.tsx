import React from 'react';
import { Project, FileNode, ContextMenuState } from '../types';
import FileTree from './FileTree';
import ContextMenu from './ContextMenu';

interface SidebarProps {
    project: Project | null;
    setProject: React.Dispatch<React.SetStateAction<Project | null>>;
    activeFileId: string | undefined;
    handleDirectoryUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleFileSelect: (node: FileNode) => void;
    contextMenu: ContextMenuState | null;
    setContextMenu: (cm: ContextMenuState | null) => void;
    handleMove: (src: string, dest: string) => void;
    // Modal Triggers
    onNewFile: () => void;
    onNewFolder: () => void;
    onRename: (name: string) => void;
    onDelete: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
    project,
    setProject,
    activeFileId,
    handleDirectoryUpload,
    handleFileSelect,
    contextMenu,
    setContextMenu,
    handleMove,
    onNewFile,
    onNewFolder,
    onRename,
    onDelete
}) => {
    return (
        <div className="col-span-2 border-r border-slate-800 bg-surface-variant/30 flex flex-col p-2">
            {!project ? (
                <div className="mt-4 px-2">
                    <label className="block w-full py-2 text-center bg-primary hover:bg-primary-container rounded cursor-pointer text-sm font-medium transition-colors">
                        Open Folder
                        <input type="file" className="hidden" multiple onChange={handleDirectoryUpload} webkitdirectory="" directory="" />
                    </label>
                </div>
            ) : (
                <div className="flex flex-col flex-1 overflow-hidden relative">
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-800/50">
                        <span className="text-xs font-medium text-slate-400 truncate">{project.name}</span>
                        <div className="flex gap-1">
                            <button
                                onClick={() => {
                                    setContextMenu({ x: 0, y: 0, node: project.root });
                                    onNewFile();
                                }}
                                className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-slate-300 transition-colors"
                                title="New File"
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                            </button>
                            <button
                                onClick={() => {
                                    const collapseAll = (node: FileNode): FileNode => ({ ...node, isOpen: false, children: node.children?.map(collapseAll) });
                                    setProject(p => p ? { ...p, root: collapseAll(p.root) } : null);
                                }}
                                className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-slate-300 transition-colors"
                                title="Collapse All"
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
                            </button>
                        </div>
                    </div>
                    <div className="overflow-y-auto flex-1" onClick={() => setContextMenu(null)}>
                        <FileTree
                            node={project.root}
                            onSelect={handleFileSelect}
                            selectedId={activeFileId}
                            onContextMenu={(e, node) => setContextMenu({ x: e.clientX, y: e.clientY, node })}
                            onMove={handleMove}
                        />
                    </div>
                    {contextMenu && (
                        <ContextMenu
                            x={contextMenu.x}
                            y={contextMenu.y}
                            onClose={() => setContextMenu(null)}
                            onNewFile={onNewFile}
                            onNewFolder={onNewFolder}
                            onRename={() => onRename(contextMenu.node.name)}
                            onDelete={onDelete}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

export default Sidebar;
