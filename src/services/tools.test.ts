import { describe, it, expect } from 'vitest';
import { findNodeByPath, flattenTree, searchFiles } from './tools';
import { FileNode } from '../types';

const mockFileTree: FileNode = {
    id: 'root',
    name: 'project',
    path: '',
    kind: 'directory',
    children: [
        {
            id: '1',
            name: 'src',
            path: 'src',
            kind: 'directory',
            children: [
                {
                    id: '2',
                    name: 'App.tsx',
                    path: 'src/App.tsx',
                    kind: 'file',
                    content: 'export default function App() { return <div>Hello</div>; }',
                },
                {
                    id: '3',
                    name: 'index.tsx',
                    path: 'src/index.tsx',
                    kind: 'file',
                    content: 'import App from "./App";',
                },
            ],
        },
        {
            id: '4',
            name: 'README.md',
            path: 'README.md',
            kind: 'file',
            content: '# Project',
        },
    ],
};

describe('findNodeByPath', () => {
    it('returns root for empty path', () => {
        const result = findNodeByPath(mockFileTree, '');
        expect(result).toBe(mockFileTree);
    });

    it('returns root for "/" path', () => {
        const result = findNodeByPath(mockFileTree, '/');
        expect(result).toBe(mockFileTree);
    });

    it('finds a nested file', () => {
        const result = findNodeByPath(mockFileTree, 'src/App.tsx');
        expect(result?.name).toBe('App.tsx');
        expect(result?.kind).toBe('file');
    });

    it('finds a directory', () => {
        const result = findNodeByPath(mockFileTree, 'src');
        expect(result?.name).toBe('src');
        expect(result?.kind).toBe('directory');
    });

    it('returns null for non-existent path', () => {
        const result = findNodeByPath(mockFileTree, 'nonexistent/file.ts');
        expect(result).toBeNull();
    });

    it('handles leading slash', () => {
        const result = findNodeByPath(mockFileTree, '/src/App.tsx');
        expect(result?.name).toBe('App.tsx');
    });
});

describe('flattenTree', () => {
    it('returns array of paths', () => {
        const result = flattenTree(mockFileTree);
        expect(result).toContain('src/App.tsx');
        expect(result).toContain('README.md');
    });
});

describe('searchFiles', () => {
    it('finds files by name', async () => {
        const result = await searchFiles(mockFileTree, 'App');
        expect(result).toContain('App.tsx');
    });

    it('finds content matches', async () => {
        const result = await searchFiles(mockFileTree, 'Hello');
        expect(result).toContain('App.tsx');
    });

    it('returns no matches message when nothing found', async () => {
        const result = await searchFiles(mockFileTree, 'zzzznotfound');
        expect(result).toBe('No matches found.');
    });
});
