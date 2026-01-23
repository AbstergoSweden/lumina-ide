import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useChat } from './useChat';
import * as llmService from '../services/llm';
import { AppSettings, Project } from '../types';

// Mock LLM service
vi.mock('../services/llm', () => ({
    sendMessage: vi.fn(),
}));

const mockSettings: AppSettings = {
    geminiApiKey: 'test-key',
    openaiApiKey: '',
    openaiBaseUrl: '',
    openaiModel: '',
    veniceApiKey: '',
    veniceModel: '',
    activeProvider: 'gemini',
    enableThinking: false,
    persistenceEnabled: false,
};

const mockProject: Project = {
    id: 'p1',
    name: 'test-project',
    root: { id: 'r1', name: 'root', kind: 'directory', path: '', children: [] },
    createdAt: Date.now(),
};

describe('useChat', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        // Mock global crypto for randomUUID
        Object.defineProperty(global, 'crypto', {
            value: {
                randomUUID: () => 'test-uuid',
            },
            writable: true
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should initialize with empty messages', () => {
        const { result } = renderHook(() => useChat(mockSettings, mockProject));
        expect(result.current.messages).toEqual([]);
        expect(result.current.isChatLoading).toBe(false);
    });

    it('should send user message and receive response', async () => {
        const mockResponse = { id: 'resp-1', role: 'assistant', content: 'Hello', timestamp: Date.now() };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.mocked(llmService.sendMessage).mockResolvedValue(mockResponse as any);

        const { result } = renderHook(() => useChat(mockSettings, mockProject));

        // Type input
        act(() => {
            result.current.setInputMsg('Hi');
        });

        // Send
        await act(async () => {
            await result.current.handleSendMessage();
        });

        // Check user message added
        expect(result.current.messages).toHaveLength(2);
        expect(result.current.messages[0].content).toBe('Hi');
        expect(result.current.messages[1].content).toBe('Hello');
        expect(result.current.isChatLoading).toBe(false);
    });

    it('should handle API error gracefully', async () => {
        vi.mocked(llmService.sendMessage).mockRejectedValue(new Error('API Failure'));

        const { result } = renderHook(() => useChat(mockSettings, mockProject));

        act(() => {
            result.current.setInputMsg('Fail me');
        });

        await act(async () => {
            await result.current.handleSendMessage();
        });

        expect(result.current.messages).toHaveLength(2);
        expect(result.current.messages[1].role).toBe('system');
        expect(result.current.messages[1].content).toContain('Error: API Failure');
    });

    it('should not send empty message', async () => {
        const { result } = renderHook(() => useChat(mockSettings, mockProject));

        await act(async () => {
            await result.current.handleSendMessage();
        });

        expect(result.current.messages).toHaveLength(0);
        expect(llmService.sendMessage).not.toHaveBeenCalled();
    });

    it('should abort generation', async () => {
        // Mock a long running request
        vi.mocked(llmService.sendMessage).mockImplementation(() => new Promise(() => { }));

        const { result } = renderHook(() => useChat(mockSettings, mockProject));

        act(() => {
            result.current.setInputMsg('Long run');
        });

        // Start sending (intentional loose promise)
        act(() => {
            result.current.handleSendMessage();
        });

        expect(result.current.isChatLoading).toBe(true);

        // Stop
        act(() => {
            result.current.handleStopGeneration();
        });

        expect(result.current.isChatLoading).toBe(false);
        const lastMsg = result.current.messages[result.current.messages.length - 1];
        expect(lastMsg.role).toBe('system');
        expect(lastMsg.content).toBe('Generation stopped by user.');
    });
});
