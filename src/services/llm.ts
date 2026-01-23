import { GoogleGenAI } from "@google/genai";
import { AppSettings, ChatMessage, FileNode } from "../types";
import { TOOL_DEFINITIONS, findNodeByPath, searchFiles } from "./tools";

const MAX_TOOL_TURNS = 5;

const executeTool = async (name: string, args: Record<string, unknown>, root: FileNode): Promise<string> => {
    try {
        if (name === 'list_dir') {
            const path = args.path as string;
            const node = findNodeByPath(root, path);
            if (!node) return `Error: Path '${path}' not found.`;
            if (node.kind !== 'directory') return `Error: '${path}' is not a directory.`;
            return node.children?.map(c => `${c.kind === 'directory' ? '[DIR]' : '[FILE]'} ${c.name}`).join('\n') || '(empty)';
        }

        if (name === 'read_file') {
            const path = args.path as string;
            const node = findNodeByPath(root, path);
            if (!node) return `Error: File '${path}' not found.`;
            if (node.kind === 'directory') return `Error: '${path}' is a directory.`;

            // Size guard
            if (node.fileHandle && node.fileHandle.size > 2000000) {
                return "Error: File too large to read (>2MB). Please open it directly in the editor.";
            }

            // Lazy load
            if (!node.content && node.fileHandle) {
                node.content = await node.fileHandle.text();
            }
            return node.content || "";
        }

        if (name === 'search_project') {
            const query = args.query as string;
            return await searchFiles(root, query);
        }

        return `Error: Unknown tool ${name}`;
    } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        return `Error: ${message}`;
    }
};

/**
 * Sends a chat message to the active AI provider (Gemini, OpenAI, or Venice).
 * Handles tool execution loops (up to MAX_TOOL_TURNS) for agentic capabilities.
 * 
 * @param messages - The full history of chat messages.
 * @param settings - Application settings containing API keys and provider config.
 * @param projectRoot - The root node of the current project (context for tools).
 * @returns A Promise resolving to the assistant's response message.
 * @throws Error if API keys are missing or provider is invalid.
 */
export const sendMessage = async (
    messages: ChatMessage[],
    settings: AppSettings,
    projectRoot: FileNode | null
): Promise<ChatMessage> => {

    const systemPrompt = `You are Lumina, an intelligent coding assistant embedded in a local IDE.
You have access to the user's project files via tools. When asked about code:
1. Use list_dir to explore the project structure
2. Use read_file to view file contents
3. Use search_project to find files or code patterns

Be concise and helpful. Current Project: ${projectRoot ? projectRoot.name : 'None loaded'}.`;

    // --- GEMINI ---
    if (settings.activeProvider === 'gemini') {
        if (!settings.geminiApiKey) {
            throw new Error("Gemini API Key is required. Please configure it in Settings.");
        }

        const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey });
        const modelId = settings.enableThinking
            ? 'gemini-2.0-flash-thinking-exp-01-21'
            : 'gemini-2.0-flash';

        // Map roles for Gemini SDK (uses 'model' not 'assistant')
        const history = messages.map(m => ({
            role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }));

        const chat = ai.chats.create({
            model: modelId,
            config: {
                systemInstruction: systemPrompt,
                tools: projectRoot ? [{ functionDeclarations: TOOL_DEFINITIONS }] : [],
                ...(settings.enableThinking ? { thinkingConfig: { thinkingBudget: 2048 } } : {})
            },
            history: history.slice(0, -1)
        });

        let result = await chat.sendMessage({ message: messages[messages.length - 1].content });

        // Tool loop
        let turn = 0;
        while (turn < MAX_TOOL_TURNS) {
            const candidates = result.candidates;
            if (!candidates || candidates.length === 0) break;

            const content = candidates[0].content;
            if (!content || !content.parts) break;

            const parts = content.parts;
            const functionCalls = parts.filter(p => p.functionCall);

            if (functionCalls.length > 0 && projectRoot) {
                const responses: Array<{ functionResponse: { name: string; response: { result: string }; id: string } }> = [];
                for (const call of functionCalls) {
                    const fc = call.functionCall;
                    if (!fc || !fc.name) continue;
                    const output = await executeTool(fc.name, (fc.args || {}) as Record<string, unknown>, projectRoot);
                    responses.push({
                        functionResponse: {
                            name: fc.name,
                            response: { result: output },
                            id: fc.id || ''
                        }
                    });
                }
                if (responses.length > 0) {
                    result = await chat.sendMessage({ message: responses });
                    turn++;
                } else {
                    break;
                }
            } else {
                break;
            }
        }

        if (turn >= MAX_TOOL_TURNS) {
            return {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: `${result.text || ""}\n\n⚠️ Tool execution limit reached (${MAX_TOOL_TURNS} turns).`,
                timestamp: Date.now()
            };
        }

        return {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: result.text || "",
            timestamp: Date.now()
        };
    }

    // --- OPENAI / VENICE ---
    if (settings.activeProvider === 'openai' || settings.activeProvider === 'venice') {
        const isVenice = settings.activeProvider === 'venice';
        const apiKey = isVenice ? settings.veniceApiKey : settings.openaiApiKey;
        const baseUrl = isVenice ? 'https://api.venice.ai/api/v1' : settings.openaiBaseUrl;
        const model = isVenice ? (settings.veniceModel || 'llama-3.3-70b') : (settings.openaiModel || 'gpt-4o');

        if (!apiKey) {
            throw new Error(`${isVenice ? 'Venice' : 'OpenAI'} API Key is required. Please configure it in Settings.`);
        }

        // Build messages array with proper role mapping
        // OpenAI only accepts: system, user, assistant, tool
        interface ApiMessage {
            role: string;
            content: string | null;
            tool_calls?: unknown[];
            tool_call_id?: string;
        }

        const apiMessages: ApiMessage[] = [
            { role: 'system', content: systemPrompt },
            ...messages.map(m => {
                // Map 'model' -> 'assistant' for OpenAI compatibility
                const role = m.role === 'model' ? 'assistant' : m.role;
                return {
                    role,
                    content: m.content,
                    ...(m.tool_calls ? { tool_calls: m.tool_calls } : {}),
                    ...(m.tool_call_id ? { tool_call_id: m.tool_call_id } : {})
                };
            })
        ];

        const payload: Record<string, unknown> = {
            model,
            messages: apiMessages,
            ...(projectRoot ? {
                tools: TOOL_DEFINITIONS.map(t => ({ type: 'function', function: t }))
            } : {})
        };

        if (isVenice) {
            payload.venice_parameters = { include_venice_system_prompt: true };
        }

        interface ToolCall {
            id: string;
            function: {
                name: string;
                arguments: string;
            };
        }

        interface ApiResponse {
            choices: Array<{
                message: {
                    content: string | null;
                    tool_calls?: ToolCall[];
                };
            }>;
        }

        const doCall = async (p: Record<string, unknown>, signal?: AbortSignal): Promise<ApiResponse> => {
            const res = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify(p),
                signal
            });
            if (!res.ok) {
                const errorText = await res.text();
                throw new Error(`API Error (${res.status}): ${errorText}`);
            }
            return res.json();
        };

        let data = await doCall(payload, settings.abortSignal);
        let msg = data.choices[0].message;
        let turns = 0;

        // Tool loop
        while (msg.tool_calls && turns < MAX_TOOL_TURNS) {
            // Add assistant's tool call message
            (payload.messages as ApiMessage[]).push({
                role: 'assistant',
                content: null,
                tool_calls: msg.tool_calls
            });

            // Execute each tool and add responses
            for (const tool of msg.tool_calls) {
                const args = JSON.parse(tool.function.arguments);
                const output = await executeTool(tool.function.name, args, projectRoot!);

                (payload.messages as ApiMessage[]).push({
                    role: 'tool',
                    tool_call_id: tool.id,
                    content: output
                });
            }

            // Get next response
            data = await doCall(payload, settings.abortSignal);
            msg = data.choices[0].message;
            turns++;
        }

        if (turns >= MAX_TOOL_TURNS && msg.tool_calls) {
            return {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: `${msg.content || ""}\n\n⚠️ Tool execution limit reached (${MAX_TOOL_TURNS} turns).`,
                timestamp: Date.now()
            };
        }

        return {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: msg.content || "",
            timestamp: Date.now()
        };
    }

    throw new Error("Invalid provider. Please select Gemini, OpenAI, or Venice in Settings.");
};
