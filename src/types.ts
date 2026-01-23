export interface FileNode {
  id: string;
  name: string;
  path: string; // Relative path
  kind: 'file' | 'directory';
  children?: FileNode[];
  content?: string; // Cache for text content
  fileHandle?: File; // Reference to original file object
  isOpen?: boolean; // For directories
}

export interface Project {
  id: string;
  name: string;
  root: FileNode;
  /** Absolute filesystem path for desktop mode (Electron File.path-derived). */
  fsRootPath?: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: number;
  tool_calls?: unknown[];
  tool_call_id?: string;
  name?: string;
}

export interface AppSettings {
  geminiApiKey: string;
  openaiApiKey: string;
  openaiBaseUrl: string;
  openaiModel: string;
  veniceApiKey: string;
  veniceModel: string;
  activeProvider: 'gemini' | 'openai' | 'venice';
  enableThinking: boolean;
  persistenceEnabled: boolean;
  abortSignal?: AbortSignal;
}

export enum SecurityStatus {
  LOCAL_MEMORY = 'LOCAL MEMORY',
  LOCAL_ENCRYPTED = 'LOCAL ENCRYPTED',
  KEYCHAIN = 'OS KEYCHAIN',
}

export interface ContextMenuState {
  x: number;
  y: number;
  node: FileNode;
}
