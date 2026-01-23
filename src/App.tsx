import React from 'react';
import { FileNode, AppSettings } from './types';
import FileTree from './components/FileTree';
import EditorPane from './components/Editor';
import Modal from './components/Modal';
import Spinner from './components/Spinner';
import ContextMenu from './components/ContextMenu';
import { SettingsIcon, ShieldCheckIcon, SendIcon } from './components/Icons';
import StopIcon from './components/StopIcon';
import DOMPurify from 'dompurify';
import { useToast } from './hooks/useToast';

// Hooks
import { useSettings } from './hooks/useSettings';
import { useChat } from './hooks/useChat';
import { useProject } from './hooks/useProject';
import { useFileOperations } from './hooks/useFileOperations';

/**
 * Main Application Component
 * 
 * Orchestrates the IDE layout, state management, and primary features:
 * - Project/File Management (FileTree, Editor)
 * - Chat/AI Integration (ChatPanel)
 * - Settings & Security (Modal, Local Storage)
 * - File Operations (Create, Rename, Delete)
 */
const App: React.FC = () => {
  // 1. Settings & Security
  const {
    settings, setSettings, securityStatus,
    showSettings, setShowSettings,
    showUnlock, setShowUnlock,
    passwordInput, setPasswordInput,
    handleSaveSettings, handleUnlock
  } = useSettings();

  // 2. Project & Files
  const {
    project, setProject,
    activeFile,
    editorContent, setEditorContent,
    isUnsaved, setIsUnsaved,
    handleDirectoryUpload, handleFileSelect
  } = useProject('');

  // 3. Chat
  const {
    messages, inputMsg, setInputMsg, isChatLoading,
    handleSendMessage, handleStopGeneration
  } = useChat(settings, project);

  // 4. File Operations
  const {
    contextMenu, setContextMenu,
    showNewFileModal, setShowNewFileModal,
    showNewFolderModal, setShowNewFolderModal,
    showRenameModal, setShowRenameModal,
    newFileName, setNewFileName,
    renameInput, setRenameInput,
    handleCreateFile, handleCreateFolder,
    handleDeleteFile, handleRename, handleMove
  } = useFileOperations(project, setProject);

  const { ToastContainer } = useToast();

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
          <div className={`flex items-center gap-2 px-2 py-1 rounded text-[10px] border ${securityStatus === 'LOCAL MEMORY' ? 'border-red-500/20 text-red-400' : 'border-green-500/20 text-green-400'}`}>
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

        {/* EDITOR */}
        <div className="col-span-7 flex flex-col bg-surface overflow-hidden relative">
          {activeFile ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="h-9 border-b border-slate-800 flex items-center px-4 bg-surface-variant/10">
                <span className="text-xs text-slate-400 font-mono">{activeFile.path}</span>
                {isUnsaved && <span className="ml-2 w-2 h-2 rounded-full bg-primary" />}
              </div>
              <div className="flex-1 relative">
                <EditorPane
                  fileName={activeFile.name}
                  content={editorContent}
                  onChange={(val) => {
                    setEditorContent(val || '');
                    setIsUnsaved(true);
                  }}
                  language={activeFile.name.split('.').pop() || 'typescript'}
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-600">
              <div className="text-center">
                <p className="mb-2">Select a file to edit</p>
                <div className="text-sm opacity-50">⌘O to open file</div>
              </div>
            </div>
          )}
        </div>

        {/* CHAT */}
        <div className="col-span-3 border-l border-slate-800 bg-surface-variant/30 flex flex-col">
          <div className="h-9 border-b border-slate-800 flex items-center px-4 bg-surface-variant/10 justify-between">
            <span className="text-xs font-bold text-slate-400">GEMINI ASSISTANT</span>
            {isChatLoading && (
              <button onClick={handleStopGeneration} title="Stop Generation" className="text-red-400 hover:text-red-300">
                <StopIcon className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(m => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[90%] p-3 rounded-lg text-sm ${m.role === 'user' ? 'bg-primary text-white' : 'bg-slate-800 text-slate-200'
                  }`}>
                  {m.role === 'user' ? m.content : (
                    <div
                      className="prose prose-invert prose-xs"
                      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(m.content) }}
                    />
                  )}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex justify-center py-2">
                <Spinner />
              </div>
            )}
          </div>
          <div className="p-3 border-t border-slate-800 bg-surface">
            <div className="relative">
              <textarea
                value={inputMsg}
                onChange={e => setInputMsg(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="Ask Gemini..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 pr-10 text-sm focus:outline-none focus:border-primary resize-none h-24"
              />
              <button
                onClick={handleSendMessage}
                disabled={isChatLoading || !inputMsg.trim()}
                className="absolute right-2 bottom-2 p-1.5 bg-primary text-white rounded-md hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <SendIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SETTINGS MODAL */}
      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="Settings">
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Active Provider</label>
            <select
              className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-300"
              value={settings.activeProvider}
              onChange={e => setSettings({ ...settings, activeProvider: e.target.value as AppSettings['activeProvider'] })}
            >
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="venice">Venice.ai</option>
            </select>
          </div>
          {settings.activeProvider === 'gemini' && (
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Gemini API Key</label>
              <input
                type="password"
                className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                value={settings.geminiApiKey}
                onChange={e => setSettings({ ...settings, geminiApiKey: e.target.value })}
              />
            </div>
          )}
          {settings.activeProvider === 'openai' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">OpenAI API Key</label>
                <input
                  type="password"
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                  value={settings.openaiApiKey}
                  onChange={e => setSettings({ ...settings, openaiApiKey: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">OpenAI Base URL</label>
                <input
                  type="text"
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                  value={settings.openaiBaseUrl}
                  onChange={e => setSettings({ ...settings, openaiBaseUrl: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">OpenAI Model</label>
                <input
                  type="text"
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                  value={settings.openaiModel}
                  onChange={e => setSettings({ ...settings, openaiModel: e.target.value })}
                />
              </div>
            </>
          )}
          {settings.activeProvider === 'venice' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Venice API Key</label>
                <input
                  type="password"
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                  value={settings.veniceApiKey}
                  onChange={e => setSettings({ ...settings, veniceApiKey: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Venice Model</label>
                <input
                  type="text"
                  className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm"
                  value={settings.veniceModel}
                  onChange={e => setSettings({ ...settings, veniceModel: e.target.value })}
                />
              </div>
            </>
          )}
          <div className="pt-4 border-t border-slate-800">
            <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.enableThinking}
                onChange={e => setSettings({ ...settings, enableThinking: e.target.checked })}
              />
              Enable Thinking (LLM will generate thought process)
            </label>
          </div>
          {!window.electronAPI && (
            <div className="pt-4 border-t border-slate-800">
              <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.persistenceEnabled}
                  onChange={e => setSettings({ ...settings, persistenceEnabled: e.target.checked })}
                />
                Enable Local Persistence (Encrypts settings in browser storage)
              </label>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-6">
            <button type="button" onClick={() => setShowSettings(false)} className="px-4 py-2 text-sm text-slate-400">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-primary rounded text-sm text-white">Save Settings</button>
          </div>
        </form>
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
        onClose={() => { }}
        title="Unlock Secure Storage"
        description="Enter your encryption password to load saved settings."
      >
        <div className="space-y-4">
          <input
            type="password"
            autoFocus
            placeholder="Enter password..."
            className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-sm"
            value={passwordInput}
            onChange={e => setPasswordInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleUnlock()}
          />
          <button
            onClick={handleUnlock}
            className="w-full bg-primary hover:bg-primary-container text-white py-2 rounded font-medium transition-colors"
          >
            Decrypt & Load
          </button>
          <button
            onClick={() => setShowUnlock(false)}
            className="w-full text-slate-500 text-xs hover:text-slate-300"
          >
            Continue without loading (Settings will be reset)
          </button>
        </div>
      </Modal>
      <ToastContainer />
    </div>
  );
};

export default App;
