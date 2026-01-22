import React, { useState } from 'react';
import { FileNode } from '../types';
import { FolderIcon, FolderOpenIcon, FileIcon } from './Icons';

interface FileTreeProps {
  node: FileNode;
  onSelect: (node: FileNode) => void;
  selectedId?: string;
  depth?: number;
}

const FileTree: React.FC<FileTreeProps> = ({ node, onSelect, selectedId, depth = 0 }) => {
  const [isOpen, setIsOpen] = useState(node.isOpen || false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.kind === 'directory') {
      setIsOpen(!isOpen);
    } else {
      onSelect(node);
    }
  };

  const isSelected = node.id === selectedId;

  return (
    <div className="select-none text-sm text-slate-300">
      <div 
        onClick={handleClick}
        className={`flex items-center py-1 px-2 cursor-pointer transition-colors duration-150 rounded-lg mx-1
          ${isSelected ? 'bg-primary/20 text-primary-200 font-medium' : 'hover:bg-slate-800'}
        `}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <span className="mr-2 opacity-70">
          {node.kind === 'directory' ? (
            isOpen ? <FolderOpenIcon className="w-4 h-4 text-secondary" /> : <FolderIcon className="w-4 h-4 text-secondary" />
          ) : (
            <FileIcon className="w-4 h-4 text-slate-400" />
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
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FileTree;