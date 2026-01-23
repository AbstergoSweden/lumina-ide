/**
 * Represents a file or directory in the file system.
 */
export interface FileNode {
  /** Unique identifier for the node */
  id: string;
  /** Name of the file or directory */
  name: string;
  /** Relative path from the project root */
  path: string; // Relative path
  /** Type of the node: 'file' or 'directory' */
  kind: 'file' | 'directory';
  /** Children nodes if this is a directory */
  children?: FileNode[];
  /** Cached text content of the file (optional) */
  content?: string; // Cache for text content
  /** Reference to the original File object (browser mode) */
  fileHandle?: File; // Reference to original file object
  /** Whether the directory is expanded in the UI */
  isOpen?: boolean; // For directories
}

/**
 * Represents the currently active project.
 */
export interface Project {
  /** Unique project ID */
  id: string;
  /** Display name of the project */
  name: string;
  /** Root directory node of the project */
  root: FileNode;
  /** Absolute filesystem path for desktop mode (Electron File.path-derived). */
  fsRootPath?: string;
  /** Timestamp of project creation */
  createdAt: number;
}

/**
 * Represents a single message in the chat history.
 */
export interface ChatMessage {
  /** Unique message ID */
  id: string;
  /** Role of the sender */
  role: 'user' | 'model' | 'assistant' | 'system' | 'tool';
  /** Content of the message */
  content: string;
  /** Timestamp of the message */
  timestamp: number;
  /** Tool calls associated with the message (if any) */
  tool_calls?: unknown[];
  /** ID of the tool call (if this is a tool response) */
  tool_call_id?: string;
  /** Name of the function/tool called (optional) */
  name?: string;
}

/**
 * Global application settings.
 */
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

/**
 * Status of the security/encryption state.
 */
export enum SecurityStatus {
  LOCAL_MEMORY = 'LOCAL MEMORY',
  LOCAL_ENCRYPTED = 'LOCAL ENCRYPTED',
  KEYCHAIN = 'OS KEYCHAIN',
}

/**
 * State for the context menu.
 */
export interface ContextMenuState {
  x: number;
  y: number;
  /** The file/directory node the context menu was triggered on */
  node: FileNode;
}
