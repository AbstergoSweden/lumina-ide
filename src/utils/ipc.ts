
export const ipcWithTimeout = <T>(promise: Promise<T>, timeoutMs: number = 5000): Promise<T> => {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error(`IPC timeout after ${timeoutMs}ms`)), timeoutMs)
        )
    ]);
};

export const safeIPC = async <T>(promise: Promise<T>, timeoutMs: number = 5000) => {
    try {
        const data = await ipcWithTimeout(promise, timeoutMs);
        return { success: true, data };
    } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
    }
};
