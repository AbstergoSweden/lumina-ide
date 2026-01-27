import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        if (process.env.NODE_ENV !== 'production') {
            console.error('Uncaught error:', error, errorInfo);
        }
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="h-screen w-screen flex items-center justify-center bg-slate-900 text-white p-6">
                    <div className="max-w-md w-full bg-slate-800 p-8 rounded-xl border border-red-500/20 shadow-2xl">
                        <h1 className="text-2xl font-bold text-red-500 mb-4">Something went wrong</h1>
                        <p className="text-slate-300 mb-4">
                            Lumina IDE encountered a critical error and had to stop.
                        </p>
                        <div className="bg-slate-900 p-4 rounded text-xs font-mono mb-6 overflow-auto max-h-48 text-red-200">
                            {this.state.error?.message}
                        </div>
                        <button
                            className="w-full py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors"
                            onClick={() => window.location.reload()}
                        >
                            Reload Window
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
