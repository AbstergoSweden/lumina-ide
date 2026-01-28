import React from 'react';
import { FileNode } from '../types';
import EditorPane from './Editor';

interface EditorAreaProps {
    activeFile: FileNode | null;
    editorContent: string;
    setEditorContent: (content: string) => void;
    isUnsaved: boolean;
}

const EditorArea: React.FC<EditorAreaProps> = ({
    activeFile,
    editorContent,
    setEditorContent,
    isUnsaved
}) => {
    return (
        <div className="col-span-7 flex flex-col bg-surface overflow-hidden relative">
            {activeFile ? (
                <div className="flex-1 flex flex-col min-h-0">
                    <div className="h-9 border-b border-slate-800 flex items-center px-4 bg-surface-variant/10">
                        <span className="text-xs text-slate-400 font-mono">{activeFile.path}</span>
                        {isUnsaved && <span className="ml-2 w-2 h-2 rounded-full bg-primary" />}
                    </div>
                    <div className="flex-1 relative">
                        <EditorPane
                            fileName={activeFile.name}
                            content={editorContent}
                            onChange={(val) => {
                                setEditorContent(val || '');
                            }}
                            language={activeFile.name.split('.').pop() || 'typescript'}
                        />
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center text-slate-600">
                    <div className="text-center">
                        <p className="mb-2">Select a file to edit</p>
                        <div className="text-sm opacity-50">⌘O to open file</div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EditorArea;
