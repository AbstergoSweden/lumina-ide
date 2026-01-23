import { useState, useRef } from 'react';
import { ChatMessage, AppSettings, Project } from '../types';
import { sendMessage } from '../services/llm';

/**
 * Custom hook to manage chat state and interactions with the LLM service.
 * Handles message history, loading states, and cancellation.
 * 
 * @param settings - Current application settings.
 * @param project - Active project context.
 * @returns Chat state and handler functions.
 */
export const useChat = (settings: AppSettings, project: Project | null) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputMsg, setInputMsg] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);
    const abortControllerRef = useRef<AbortController | null>(null);

    const handleSendMessage = async () => {
        if (!inputMsg.trim() || isChatLoading) return;
        const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: inputMsg, timestamp: Date.now() };
        setMessages(p => [...p, userMsg]);
        setInputMsg('');
        setIsChatLoading(true);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
            const response = await sendMessage(
                [...messages, userMsg],
                { ...settings, abortSignal: controller.signal },
                project ? project.root : null
            );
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

    return {
        messages,
        setMessages,
        inputMsg,
        setInputMsg,
        isChatLoading,
        handleSendMessage,
        handleStopGeneration
    };
};
