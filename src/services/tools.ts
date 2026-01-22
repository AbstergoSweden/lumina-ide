import { FileNode } from '../types';
import { Type, FunctionDeclaration } from '@google/genai';

/**
 * Find a node by relative path from the root.
 * Handles paths like "", "/", ".", "src/App.tsx", "/src/App.tsx"
 */
export const findNodeByPath = (root: FileNode, path: string): FileNode | null => {
  if (path === '/' || path === '' || path === '.') return root;

  // Normalize: remove leading slash and split
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  const parts = normalizedPath.split('/').filter(p => p !== '' && p !== '.');

  let current = root;

  for (const part of parts) {
    if (current.kind !== 'directory' || !current.children) return null;
    const found = current.children.find(c => c.name === part);
    if (!found) return null;
    current = found;
  }
  return current;
};

/**
 * Flatten the tree to a list of relative paths.
 * Returns paths relative to root (e.g., "src/App.tsx", not "projectName/src/App.tsx")
 */
export const flattenTree = (node: FileNode, parentPath = ''): string[] => {
  // For root node, use empty string as path
  const currentPath = parentPath === ''
    ? (node.path || '')
    : (parentPath + '/' + node.name);

  const paths: string[] = [];

  // Don't add root itself, only its contents
  if (parentPath !== '' || node.kind === 'file') {
    paths.push(currentPath || node.name);
  }

  if (node.kind === 'directory' && node.children) {
    for (const child of node.children) {
      const childPath = parentPath === '' ? '' : currentPath;
      paths.push(...flattenTree(child, childPath));
    }
  }

  return paths;
};

/**
 * Search files by name and optionally by content.
 * Lazy-loads file content for files ≤256KB that haven't been loaded yet.
 */
export const searchFiles = async (root: FileNode, query: string): Promise<string> => {
  const results: string[] = [];
  const q = query.toLowerCase();
  const MAX_LAZY_READ_SIZE = 256 * 1024; // 256KB
  const MAX_RESULTS = 50;

  const traverse = async (node: FileNode, currentPath: string) => {
    if (results.length >= MAX_RESULTS) return;

    const fullPath = currentPath ? `${currentPath}/${node.name}` : node.name;

    // Match filename
    if (node.name.toLowerCase().includes(q)) {
      results.push(`📄 ${fullPath}`);
    }

    // Search content for files
    if (node.kind === 'file') {
      // Lazy load small files for content search
      if (!node.content && node.fileHandle && node.fileHandle.size <= MAX_LAZY_READ_SIZE) {
        try {
          node.content = await node.fileHandle.text();
        } catch {
          // Skip files that can't be read
        }
      }

      // Search in loaded content
      if (node.content) {
        const lines = node.content.split('\n');
        for (let i = 0; i < lines.length && results.length < MAX_RESULTS; i++) {
          if (lines[i].toLowerCase().includes(q)) {
            const lineNum = i + 1;
            const snippet = lines[i].trim().substring(0, 80);
            results.push(`📍 ${fullPath}:${lineNum} → ${snippet}`);
            break; // Only first match per file for brevity
          }
        }
      }
    }

    // Recurse into directories
    if (node.children) {
      for (const child of node.children) {
        if (results.length >= MAX_RESULTS) break;
        await traverse(child, fullPath);
      }
    }
  };

  await traverse(root, '');

  if (results.length === 0) {
    return "No matches found.";
  }

  if (results.length >= MAX_RESULTS) {
    results.push(`\n... and more (showing first ${MAX_RESULTS} results)`);
  }

  return results.join('\n');
};

export const TOOL_DEFINITIONS: FunctionDeclaration[] = [
  {
    name: 'list_dir',
    description: 'List all files and subdirectories in a directory. Use "/" or "" for root.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'Relative path to the directory (e.g., "src", "src/components", or "/" for root)'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'read_file',
    description: 'Read the content of a file. Returns error if file is too large (>2MB).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'Relative path to the file (e.g., "src/App.tsx")'
        }
      },
      required: ['path']
    }
  },
  {
    name: 'search_project',
    description: 'Search for files by name or content. Returns matching files and line numbers.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Search query (searches filenames and file contents)'
        }
      },
      required: ['query']
    }
  }
];