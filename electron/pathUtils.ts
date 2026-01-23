import path from 'path';

export const normalizePathSafe = (targetPath: string) => path.normalize(targetPath);

export const isSubPath = (base: string, target: string) => {
  const relative = path.relative(base, target);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
};
