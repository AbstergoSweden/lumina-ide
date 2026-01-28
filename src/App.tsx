import React from 'react';
import { AppSettings } from './types';
import Sidebar from './components/Sidebar';
import EditorArea from './components/EditorArea';
import ChatPanel from './components/ChatPanel';
import Modal from './components/Modal';
import { SettingsIcon, ShieldCheckIcon } from './components/Icons';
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
        <Sidebar
          project={project}
          setProject={setProject}
          activeFileId={activeFile?.id}
          handleDirectoryUpload={handleDirectoryUpload}
          handleFileSelect={handleFileSelect}
          contextMenu={contextMenu}
          setContextMenu={setContextMenu}
          handleMove={handleMove}
          onNewFile={() => setShowNewFileModal(true)}
          onNewFolder={() => setShowNewFolderModal(true)}
          onRename={() => {
            if (contextMenu?.node) {
              setRenameInput(contextMenu.node.name);
              setShowRenameModal(true);
            }
          }}
          onDelete={handleDeleteFile}
        />

        <EditorArea
          activeFile={activeFile}
          editorContent={editorContent}
          setEditorContent={(val) => {
            setEditorContent(val);
            setIsUnsaved(true);
          }}
          isUnsaved={isUnsaved}
        />

        <ChatPanel
          messages={messages}
          inputMsg={inputMsg}
          setInputMsg={setInputMsg}
          isChatLoading={isChatLoading}
          handleSendMessage={handleSendMessage}
          handleStopGeneration={handleStopGeneration}
        />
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
