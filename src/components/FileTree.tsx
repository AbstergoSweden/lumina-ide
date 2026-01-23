import React, { useState } from 'react';
import { FileNode } from '../types';
import { FolderIcon, FolderOpenIcon, FileIcon, TSIcon, JSIcon, ReactIcon, CSSIcon, JSONIcon, MarkdownIcon, ImageIcon } from './Icons';

/**
 * Props for the FileTree component.
 */
interface FileTreeProps {
  /** The current file or directory node to render */
  node: FileNode;
  /** Callback when a file is selected */
  onSelect: (node: FileNode) => void;
  /** ID of the currently selected file */
  selectedId?: string;
  /** Current indentation depth (recursive) */
  depth?: number;
  /** Callback for context menu events */
  onContextMenu?: (e: React.MouseEvent, node: FileNode) => void;
  /** Callback for drag-and-drop move events */
  onMove?: (srcPath: string, destPath: string) => void;
}

/**
 * Recursive File Tree Component
 * 
 * Renders a hierarchical file system tree with support for:
 * - Expanding/collapsing directories
 * - File icons based on extension
 * - Selection highlighting
 * - Context menus
 * - Drag and drop file moving
 */
const FileTree: React.FC<FileTreeProps> = ({ node, onSelect, selectedId, depth = 0, onContextMenu, onMove }) => {
  const [isOpen, setIsOpen] = useState(node.isOpen || false);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.kind === 'directory') {
      setIsOpen(!isOpen);
    } else {
      onSelect(node);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onContextMenu) {
      onContextMenu(e, node);
    }
  };

  // Drag & Drop
  const handleDragStart = (e: React.DragEvent) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', node.path);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (node.kind === 'directory') {
      e.preventDefault(); // Allow drop
      e.stopPropagation();
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (node.kind === 'directory') {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (node.kind === 'directory') {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      const srcPath = e.dataTransfer.getData('text/plain');
      if (srcPath && srcPath !== node.path && onMove) {
        onMove(srcPath, node.path);
      }
    }
  };

  const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'ts': return <TSIcon className="w-4 h-4 text-blue-400" />;
      case 'tsx': return <ReactIcon className="w-4 h-4 text-blue-400" />;
      case 'js': return <JSIcon className="w-4 h-4 text-yellow-400" />;
      case 'jsx': return <ReactIcon className="w-4 h-4 text-yellow-400" />;
      case 'css': case 'scss': return <CSSIcon className="w-4 h-4 text-blue-300" />;
      case 'json': return <JSONIcon className="w-4 h-4 text-yellow-200" />;
      case 'md': return <MarkdownIcon className="w-4 h-4 text-slate-200" />;
      case 'png': case 'jpg': case 'svg': return <ImageIcon className="w-4 h-4 text-purple-300" />;
      default: return <FileIcon className="w-4 h-4 text-slate-400" />;
    }
  };

  const isSelected = node.id === selectedId;

  return (
    <div className="select-none text-sm text-slate-300">
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        className={`flex items-center py-1 px-2 cursor-pointer transition-colors duration-150 rounded-lg mx-1
          ${isSelected ? 'bg-primary/20 text-primary-200 font-medium' : ''}
          ${isDragOver ? 'bg-primary/40 ring-1 ring-primary-300' : 'hover:bg-slate-800'}
        `}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <span className="mr-2 opacity-90">
          {node.kind === 'directory' ? (
            isOpen ? <FolderOpenIcon className="w-4 h-4 text-secondary" /> : <FolderIcon className="w-4 h-4 text-secondary" />
          ) : (
            getFileIcon(node.name)
          )}
        </span>
        <span className="truncate">{node.name}</span>
      </div>

      {node.kind === 'directory' && isOpen && node.children && (
        <div className="flex flex-col">
          {node.children.map(child => (
            <FileTree
              key={child.id}
              node={child}
              onSelect={onSelect}
              selectedId={selectedId}
              depth={depth + 1}
              onContextMenu={onContextMenu}
              onMove={onMove}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FileTree;