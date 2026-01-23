import path from 'path';

/**
 * Normalize an absolute filesystem path.
 *
 * Security note: IPC file operations should only operate on absolute paths.
 */
export const normalizePathSafe = (targetPath: string) => {
  if (!path.isAbsolute(targetPath)) {
    throw new Error('Path must be absolute');
  }
  return path.normalize(targetPath);
};

/**
 * Returns true when `target` is within `base` (or equals `base`).
 */
export const isSubPath = (base: string, target: string) => {
  const relative = path.relative(base, target);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
};
