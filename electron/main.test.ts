import { describe, expect, it } from 'vitest';
import path from 'path';
import { isSubPath, normalizePathSafe } from './pathUtils';

describe('path utils', () => {
  const cwd = path.resolve('/tmp/project');

  it('normalizes slashes', () => {
    expect(normalizePathSafe('/tmp/project//src/../file.txt')).toBe('/tmp/project/file.txt');
  });

  it('rejects relative paths', () => {
    expect(() => normalizePathSafe('relative/path.txt')).toThrow('Path must be absolute');
  });

  it('accepts direct child paths', () => {
    const target = '/tmp/project/src/file.txt';
    expect(isSubPath(cwd, target)).toBe(true);
  });

  it('accepts base itself', () => {
    expect(isSubPath(cwd, cwd)).toBe(true);
  });

  it('rejects parent traversal', () => {
    const target = '/tmp/other/../project/../etc/passwd';
    expect(isSubPath(cwd, target)).toBe(false);
  });

  it('rejects absolute different root', () => {
    const target = '/etc/passwd';
    expect(isSubPath(cwd, target)).toBe(false);
  });
});
