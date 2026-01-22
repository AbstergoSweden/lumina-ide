import React, { useEffect } from 'react';
import Editor from '@monaco-editor/react';
import type { Monaco } from '@monaco-editor/react';

interface EditorPaneProps {
  content: string;
  fileName: string;
  language?: string;
  onChange?: (val: string) => void;
}

const EditorPane: React.FC<EditorPaneProps> = ({ content, fileName, language, onChange }) => {

  const handleEditorDidMount = (_editor: unknown, monaco: Monaco) => {
    // Define custom theme
    monaco.editor.defineTheme('lumina-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6272a4' },
        { token: 'keyword', foreground: 'ff79c6' },
        { token: 'string', foreground: 'f1fa8c' },
      ],
      colors: {
        'editor.background': '#0f172a',
        'editor.lineHighlightBackground': '#1e293b',
      }
    });
    monaco.editor.setTheme('lumina-dark');
  };

  // Determine language from extension
  const getLanguage = (name: string) => {
    if (language) return language;
    if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'typescript';
    if (name.endsWith('.js') || name.endsWith('.jsx')) return 'javascript';
    if (name.endsWith('.json')) return 'json';
    if (name.endsWith('.html')) return 'html';
    if (name.endsWith('.css')) return 'css';
    if (name.endsWith('.md')) return 'markdown';
    if (name.endsWith('.py')) return 'python';
    if (name.endsWith('.rs')) return 'rust';
    if (name.endsWith('.go')) return 'go';
    return 'plaintext';
  };

  return (
    <div className="h-full w-full overflow-hidden rounded-2xl bg-surface border border-slate-800 shadow-inner">
      <Editor
        height="100%"
        path={fileName}
        defaultLanguage="typescript"
        language={getLanguage(fileName)}
        value={content}
        theme="vs-dark"
        onMount={handleEditorDidMount}
        onChange={(val) => onChange && onChange(val || '')}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: 'Fira Code, monospace',
          padding: { top: 16 },
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
        }}
      />
    </div>
  );
};

export default EditorPane;