export const normalizePath = (path: string): string => path.replace(/\\+/g, '/');
export const joinPath = (...parts: string[]): string => parts.filter(Boolean).join('/');
export const getParentPath = (path: string): string => path.split('/').slice(0, -1).join('/');
