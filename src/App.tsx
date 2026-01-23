import React, { useState, useEffect, useRef } from 'react';
import { FileNode, Project, AppSettings, ChatMessage, SecurityStatus, ContextMenuState } from './types';
import FileTree from './components/FileTree';
import EditorPane from './components/Editor';
import Modal from './components/Modal';
import Spinner from './components/Spinner';
import ContextMenu from './components/ContextMenu';
import { SettingsIcon, ShieldCheckIcon, SendIcon } from './components/Icons';
import StopIcon from './components/StopIcon';
import { sendMessage } from './services/llm';
import { saveEncryptedSettings, loadEncryptedSettings, hasEncryptedSettings } from './services/db';

const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  openaiApiKey: '',
  openaiBaseUrl: 'https://api.openai.com/v1',
  openaiModel: 'gpt-4o',
  veniceApiKey: '', // SECURED: No hardcoded keys
  veniceModel: 'llama-3.3-70b',
  activeProvider: 'venice',
  enableThinking: false,
  persistenceEnabled: true,
};

const App: React.FC = () => {
  const [project, setProject] = useState<Project | null>(null);
  const [activeFile, setActiveFile] = useState<FileNode | null>(null);
  const [editorContent, setEditorContent] = useState('');
  const [isUnsaved, setIsUnsaved] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);

  // Chat
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Security
  const [securityStatus, setSecurityStatus] = useState<SecurityStatus>(SecurityStatus.LOCAL_MEMORY);
  const [passwordInput, setPasswordInput] = useState('');
  const [showUnlock, setShowUnlock] = useState(false);

  // File Operations
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [renameInput, setRenameInput] = useState('');

  // Initial Load
  useEffect(() => {
    const checkStorage = async () => {
      // Electron Secure Storage Check
      if (window.electronAPI) {
        const savedSettings = await window.electronAPI.secureLoad('app-settings');
        if (savedSettings) {
          setSettings(JSON.parse(savedSettings));
          setSecurityStatus(SecurityStatus.KEYCHAIN);
          return;
        }
      }

      // Fallback to IndexedDB check
      if (await hasEncryptedSettings()) {
        setShowUnlock(true);
      }
    };
    checkStorage();
  }, []);

  // Auto-save debounce
  useEffect(() => {
    if (!activeFile || !isUnsaved) return;
    const t = setTimeout(() => {
      // Immutable update of file content in memory
      if (activeFile) {
        activeFile.content = editorContent;
      }
      setIsUnsaved(false);
    }, 1000);
    return () => clearTimeout(t);
  }, [editorContent, activeFile, isUnsaved]);

  const handleDirectoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files) as File[];
    fileArray.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath));

    const root: FileNode = { id: 'root', name: fileArray[0].webkitRelativePath.split('/')[0], path: '', kind: 'directory', children: [], isOpen: true };

    const buildTree = (file: File) => {
      const parts = file.webkitRelativePath.split('/');
      let current = root;
      for (let i = 1; i < parts.length - 1; i++) {
        const part = parts[i];
        let child = current.children?.find(c => c.name === part);
        if (!child) {
          child = { id: crypto.randomUUID(), name: part, path: parts.slice(1, i + 1).join('/'), kind: 'directory', children: [] };
          current.children?.push(child);
        }
        current = child;
      }
      current.children?.push({ id: crypto.randomUUID(), name: parts[parts.length - 1], path: parts.slice(1).join('/'), kind: 'file', fileHandle: file });
    };

    fileArray.forEach(buildTree);
    setProject({ id: crypto.randomUUID(), name: root.name, root, createdAt: Date.now() });
  };

  const handleFileSelect = async (node: FileNode) => {
    if (node.kind === 'file') {
      if (activeFile && activeFile.id !== node.id) {
        activeFile.content = editorContent; // Save old before switch
      }
      if (!node.content && node.fileHandle) {
        // Large file handling - 2MB limit
        const MAX_SIZE = 2 * 1024 * 1024;
        if (node.fileHandle.size > MAX_SIZE) {
          try {
            const slice = node.fileHandle.slice(0, MAX_SIZE);
            const text = await slice.text();
            node.content = text + '\n\n/* [LUMINA: FILE TRUNCATED - TOO LARGE FOR PREVIEW] */';
          } catch (e) {
            alert(`Error reading large file: ${e}`);
            return;
          }
        } else {
          node.content = await node.fileHandle.text();
        }
      }
      setActiveFile(node);
      setEditorContent(node.content || '');
      setIsUnsaved(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMsg.trim() || isChatLoading) return;
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: inputMsg, timestamp: Date.now() };
    setMessages(p => [...p, userMsg]);
    setInputMsg('');
    setIsChatLoading(true);

    // Create abort controller for this request
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await sendMessage([...messages, userMsg], settings, project ? project.root : null);
      setMessages(p => [...p, response]);
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      setMessages(p => [...p, { id: crypto.randomUUID(), role: 'system', content: `Error: ${errorMessage}`, timestamp: Date.now() }]);
    } finally {
      setIsChatLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsChatLoading(false);
      setMessages(p => [...p, { id: crypto.randomUUID(), role: 'system', content: 'Generation stopped by user.', timestamp: Date.now() }]);
    }
  };

  // --- FILE OPERATIONS HANDLERS ---
  const handleCreateFile = async () => {
    if (!project || !contextMenu || !newFileName) return;
    const parentPath = contextMenu.node.kind === 'directory' ? contextMenu.node.path : contextMenu.node.path.split('/').slice(0, -1).join('/');
    const fullPath = parentPath ? `${parentPath}/${newFileName}` : newFileName;

    // Optimistic update or reload
    if (window.electronAPI?.files) {
      const result = await window.electronAPI.files.createFile(`${project.root.path}/${fullPath}`.replace('//', '/'));
      if (!result.success) {
        alert(`Failed to create file: ${result.error}`);
      }
    }
    setShowNewFileModal(false);
    setNewFileName('');
    setContextMenu(null);
  };

  const handleCreateFolder = async () => {
    if (!project || !contextMenu || !newFileName) return;
    const parentPath = contextMenu.node.kind === 'directory' ? contextMenu.node.path : contextMenu.node.path.split('/').slice(0, -1).join('/');
    const fullPath = parentPath ? `${parentPath}/${newFileName}` : newFileName;

    if (window.electronAPI?.files) {
      await window.electronAPI.files.createDirectory(`${project.root.path}/${fullPath}`.replace('//', '/'));
    }
    setShowNewFolderModal(false);
    setNewFileName('');
    setContextMenu(null);
  };

  const handleDeleteFile = async () => {
    if (!project || !contextMenu) return;
    if (!confirm(`Are you sure you want to delete ${contextMenu.node.name}?`)) return;

    if (window.electronAPI?.files) {
      await window.electronAPI.files.delete(`${project.root.path}/${contextMenu.node.path}`.replace('//', '/'));
    }
    setContextMenu(null);
  };

  const handleRename = async () => {
    if (!project || !contextMenu || !renameInput) return;
    const parentPath = contextMenu.node.path.split('/').slice(0, -1).join('/');
    const newPath = parentPath ? `${parentPath}/${renameInput}` : renameInput;

    if (window.electronAPI?.files) {
      await window.electronAPI.files.rename(
        `${project.root.path}/${contextMenu.node.path}`.replace('//', '/'),
        `${project.root.path}/${newPath}`.replace('//', '/')
      );
    }
    setShowRenameModal(false);
    setRenameInput('');
    setContextMenu(null);
  };

  const handleMove = async (srcPath: string, destPath: string) => {
    if (!project) return;
    const fileName = srcPath.split('/').pop();
    if (!fileName) return;

    // destPath is the directory we dropped into
    const newPath = `${destPath}/${fileName}`;

    if (window.electronAPI?.files) {
      const result = await window.electronAPI.files.rename(
        `${project.root.path}/${srcPath}`.replace('//', '/'),
        `${project.root.path}/${newPath}`.replace('//', '/')
      );
      if (!result.success) {
        alert(`Failed to move file: ${result.error}`);
      }
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowSettings(false);

    // Electron Path
    if (window.electronAPI) {
      try {
        await window.electronAPI.secureSave('app-settings', JSON.stringify(settings));
        setSecurityStatus(SecurityStatus.KEYCHAIN);
        alert("Settings saved to OS Keychain via SafeStorage.");
      } catch (_e) {
        alert("Failed to save to Keychain.");
      }
      return;
    }

    // Web Path
    if (settings.persistenceEnabled && passwordInput) {
      try {
        await saveEncryptedSettings(settings, passwordInput);
        setSecurityStatus(SecurityStatus.LOCAL_ENCRYPTED);
        alert("Settings encrypted and saved to browser storage.");
      } catch (_err) {
        alert("Failed to save encrypted settings.");
      }
    } else {
      setSecurityStatus(SecurityStatus.LOCAL_MEMORY);
    }
  };

  const handleUnlock = async () => {
    try {
      const loaded = await loadEncryptedSettings(passwordInput);
      if (loaded) {
        setSettings({ ...DEFAULT_SETTINGS, ...loaded, persistenceEnabled: true });
        setSecurityStatus(SecurityStatus.LOCAL_ENCRYPTED);
        setShowUnlock(false);
      } else {
        alert("Incorrect password.");
      }
    } catch (_e) {
      alert("Decryption failed.");
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface text-on-surface">
      {/* HEADER */}
      <div className="h-14 border-b border-slate-800 flex items-center justify-between px-4 bg-surface/50 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-bold text-white">L</div>
          <span className="font-medium text-sm">Lumina IDE</span>
          {project && <span className="px-2 py-0.5 bg-slate-800 rounded text-xs text-slate-400">{project.name}</span>}
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-2 py-1 rounded text-[10px] border ${securityStatus === SecurityStatus.LOCAL_MEMORY ? 'border-red-500/20 text-red-400' : 'border-green-500/20 text-green-400'
            }`}>
            <ShieldCheckIcon className="w-3 h-3" /> {securityStatus}
          </div>
          <button onClick={() => setShowSettings(true)} className="p-2 hover:bg-slate-800 rounded text-slate-400"><SettingsIcon className="w-4 h-4" /></button>
        </div>
      </div>

      {/* CONTENT */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        <div className="col-span-2 border-r border-slate-800 bg-surface-variant/30 flex flex-col p-2">
          {!project ? (
            <div className="mt-4 px-2">
              <label className="block w-full py-2 text-center bg-primary hover:bg-primary-container rounded cursor-pointer text-sm font-medium transition-colors">
                Open Folder
                <input type="file" className="hidden" multiple onChange={handleDirectoryUpload} webkitdirectory="" directory="" />
              </label>
            </div>

          ) : (
            <div className="flex flex-col flex-1 overflow-hidden relative">
              <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-800/50">
                <span className="text-xs font-medium text-slate-400 truncate">{project.name}</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      /* Create file logic reuse */
                      setContextMenu({ x: 0, y: 0, node: project.root });
                      setShowNewFileModal(true);
                    }}
                    className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                  </button>
                  <button
                    onClick={() => {
                      const collapseAll = (node: FileNode): FileNode => ({ ...node, isOpen: false, children: node.children?.map(collapseAll) });
                      setProject(p => p ? { ...p, root: collapseAll(p.root) } : null);
                    }}
                    className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto flex-1" onClick={() => setContextMenu(null)}>
                <FileTree
                  node={project.root}
                  onSelect={handleFileSelect}
                  selectedId={activeFile?.id}
                  onContextMenu={(e, node) => setContextMenu({ x: e.clientX, y: e.clientY, node })}
                  onMove={handleMove}
                />
              </div>
              {contextMenu && (
                <ContextMenu
                  x={contextMenu.x}
                  y={contextMenu.y}
                  onClose={() => setContextMenu(null)}
                  onNewFile={() => setShowNewFileModal(true)}
                  onNewFolder={() => setShowNewFolderModal(true)}
                  onRename={() => {
                    setRenameInput(contextMenu.node.name);
                    setShowRenameModal(true);
                  }}
                  onDelete={handleDeleteFile}
                />
              )}
            </div>
          )}
        </div>

        <div className="col-span-7 bg-surface flex flex-col relative border-r border-slate-800">
          {activeFile ? (
            <EditorPane fileName={activeFile.name} content={editorContent} onChange={val => { setEditorContent(val); setIsUnsaved(true); }} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-600 text-sm">Select a file</div>
          )}
        </div>

        <div className="col-span-3 bg-surface-variant/10 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(m => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[90%] p-3 rounded-xl text-sm ${m.role === 'user' ? 'bg-primary text-white' : 'bg-slate-800 text-slate-200'}`}>
                  {m.content}
                </div>
                <div className="text-[10px] text-slate-500 mt-1 capitalize">{m.role}</div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                <div className="flex items-center gap-2">
                  <Spinner size="sm" className="text-primary" />
                  <span className="text-xs text-slate-400">Thinking...</span>
                </div>
                <button
                  onClick={handleStopGeneration}
                  className="p-1.5 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
                  title="Stop generation"
                  aria-label="Stop generation"
                >
                  <StopIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          <div className="p-4 border-t border-slate-800">
            <div className="relative">
              <textarea
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:border-primary resize-none h-20 pr-10"
                placeholder="Ask about your code..."
                value={inputMsg}
                onChange={e => setInputMsg(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
              />
              <button onClick={handleSendMessage} className="absolute bottom-3 right-3 p-1.5 bg-primary rounded-lg text-white"><SendIcon className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      </div>

      {/* SETTINGS MODAL */}
      <Modal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title="Settings"
        description="Configure AI provider and API keys"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Select AI provider">
            {['venice', 'gemini', 'openai'].map(p => (
              <button
                key={p}
                onClick={() => setSettings(s => ({ ...s, activeProvider: p as AppSettings['activeProvider'] }))}
                aria-pressed={settings.activeProvider === p}
                className={`py-2 rounded capitalize text-sm ${settings.activeProvider === p ? 'bg-primary text-white' : 'bg-slate-800 text-slate-400'}`}
              >
                {p}
              </button>
            ))}
          </div>

          {settings.activeProvider === 'venice' && (
            <div>
              <label htmlFor="venice-key" className="sr-only">Venice API Key</label>
              <input
                id="venice-key"
                type="password"
                placeholder="Venice API Key"
                value={settings.veniceApiKey}
                onChange={e => setSettings(s => ({ ...s, veniceApiKey: e.target.value }))}
                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
              />
            </div>
          )}

          {settings.activeProvider === 'gemini' && (
            <div>
              <label htmlFor="gemini-key" className="sr-only">Gemini API Key</label>
              <input
                id="gemini-key"
                type="password"
                placeholder="Gemini API Key"
                value={settings.geminiApiKey}
                onChange={e => setSettings(s => ({ ...s, geminiApiKey: e.target.value }))}
                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
              />
            </div>
          )}

          {!window.electronAPI && (
            <div className="pt-4 border-t border-slate-800">
              <p className="text-xs text-amber-500 mb-2">Web Mode: Encryption requires password.</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.persistenceEnabled}
                  onChange={e => setSettings(s => ({ ...s, persistenceEnabled: e.target.checked }))}
                />
                <span className="text-sm">Save Encrypted</span>
              </label>
              {settings.persistenceEnabled && (
                <div className="mt-2">
                  <label htmlFor="encryption-password" className="sr-only">Encryption Password</label>
                  <input
                    id="encryption-password"
                    type="password"
                    placeholder="Encryption Password"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                  />
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={() => setShowSettings(false)} className="px-4 py-2 text-sm text-slate-400">Cancel</button>
          <button onClick={handleSaveSettings} className="px-4 py-2 bg-primary rounded text-sm text-white">Save</button>
        </div>
      </Modal>

      {/* NEW FILE MODAL */}
      <Modal isOpen={showNewFileModal} onClose={() => setShowNewFileModal(false)} title="New File">
        <input
          autoFocus
          className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm mb-4"
          placeholder="filename.ts"
          value={newFileName}
          onChange={e => setNewFileName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreateFile()}
        />
        <div className="flex justify-end gap-2">
          <button onClick={() => setShowNewFileModal(false)} className="px-4 py-2 text-sm text-slate-400">Cancel</button>
          <button onClick={handleCreateFile} className="px-4 py-2 bg-primary rounded text-sm text-white">Create</button>
        </div>
      </Modal>

      {/* NEW FOLDER MODAL */}
      <Modal isOpen={showNewFolderModal} onClose={() => setShowNewFolderModal(false)} title="New Folder">
        <input
          autoFocus
          className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm mb-4"
          placeholder="folder_name"
          value={newFileName}
          onChange={e => setNewFileName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
        />
        <div className="flex justify-end gap-2">
          <button onClick={() => setShowNewFolderModal(false)} className="px-4 py-2 text-sm text-slate-400">Cancel</button>
          <button onClick={handleCreateFolder} className="px-4 py-2 bg-primary rounded text-sm text-white">Create</button>
        </div>
      </Modal>

      {/* RENAME MODAL */}
      <Modal isOpen={showRenameModal} onClose={() => setShowRenameModal(false)} title="Rename">
        <input
          autoFocus
          className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm mb-4"
          value={renameInput}
          onChange={e => setRenameInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleRename()}
        />
        <div className="flex justify-end gap-2">
          <button onClick={() => setShowRenameModal(false)} className="px-4 py-2 text-sm text-slate-400">Cancel</button>
          <button onClick={handleRename} className="px-4 py-2 bg-primary rounded text-sm text-white">Rename</button>
        </div>
      </Modal>

      {/* UNLOCK MODAL */}
      <Modal
        isOpen={showUnlock}
        onClose={() => setShowUnlock(false)}
        title="Unlock Workspace"
        description="Enter your password to decrypt saved settings"
      >
        <div className="text-center">
          <label htmlFor="unlock-password" className="sr-only">Password</label>
          <input
            id="unlock-password"
            type="password"
            placeholder="Enter Password"
            value={passwordInput}
            onChange={e => setPasswordInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUnlock()}
            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm mb-4"
            autoFocus
          />
          <div className="flex gap-2">
            <button onClick={() => setShowUnlock(false)} className="flex-1 py-2 text-slate-400 text-sm">Skip</button>
            <button onClick={handleUnlock} className="flex-1 py-2 bg-primary text-white rounded text-sm">Unlock</button>
          </div>
        </div>
      </Modal>
    </div >
  );
};

export default App;