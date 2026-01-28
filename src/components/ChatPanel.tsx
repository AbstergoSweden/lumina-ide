import React from 'react';
import { ChatMessage } from '../types';
import Spinner from './Spinner';
import { SendIcon } from './Icons';
import StopIcon from './StopIcon';
import DOMPurify from 'dompurify';

interface ChatPanelProps {
    messages: ChatMessage[];
    inputMsg: string;
    setInputMsg: (msg: string) => void;
    isChatLoading: boolean;
    handleSendMessage: () => void;
    handleStopGeneration: () => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({
    messages,
    inputMsg,
    setInputMsg,
    isChatLoading,
    handleSendMessage,
    handleStopGeneration
}) => {
    return (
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
    );
};

export default ChatPanel;
