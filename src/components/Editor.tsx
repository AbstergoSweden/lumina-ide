import React from 'react';
import Editor from '@monaco-editor/react';
import type { Monaco } from '@monaco-editor/react';

interface EditorPaneProps {
  content: string;
  fileName: string;
  language?: string;
  onChange?: (val: string) => void;
}

/**
 * Monaco Editor wrapper component.
 * Configures the editor with a custom dark theme and handles language detection.
 */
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
  const getLanguage = (name: string): string => {
    if (language) return language;

    const ext = name.split('.').pop()?.toLowerCase() || '';
    const languageMap: Record<string, string> = {
      // JavaScript/TypeScript
      ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
      mjs: 'javascript', cjs: 'javascript',
      // Web
      html: 'html', htm: 'html', css: 'css', scss: 'scss', sass: 'scss', less: 'less',
      // Data
      json: 'json', yaml: 'yaml', yml: 'yaml', xml: 'xml', toml: 'ini',
      // Config
      env: 'ini', ini: 'ini', conf: 'ini', properties: 'ini',
      // Documentation
      md: 'markdown', mdx: 'markdown', rst: 'restructuredtext', txt: 'plaintext',
      // Systems
      py: 'python', rb: 'ruby', php: 'php', java: 'java', kt: 'kotlin', kts: 'kotlin',
      scala: 'scala', clj: 'clojure', cljs: 'clojure',
      // Low-level
      c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', cc: 'cpp', cxx: 'cpp',
      rs: 'rust', go: 'go', swift: 'swift', m: 'objective-c', mm: 'objective-c',
      // Shell
      sh: 'shell', bash: 'shell', zsh: 'shell', fish: 'shell', ps1: 'powershell',
      // Build
      dockerfile: 'dockerfile', makefile: 'makefile', cmake: 'cmake',
      // SQL
      sql: 'sql', mysql: 'sql', pgsql: 'pgsql',
      // Misc
      graphql: 'graphql', gql: 'graphql', vue: 'vue', svelte: 'svelte',
      prisma: 'prisma', tf: 'hcl', hcl: 'hcl',
    };

    // Handle special filenames
    const filename = name.toLowerCase();
    if (filename === 'dockerfile') return 'dockerfile';
    if (filename === 'makefile') return 'makefile';
    if (filename.startsWith('.env')) return 'ini';
    if (filename === '.gitignore' || filename === '.dockerignore') return 'ini';

    return languageMap[ext] || 'plaintext';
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