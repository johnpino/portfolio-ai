import { CONTENT } from '@/lib/dictionary';

interface StatusBarProps {
    loading: boolean;
    notice: string;
    showReset: boolean;
    onReset: () => void;
}

export function StatusBar({ loading, notice, showReset, onReset }: StatusBarProps) {
    return (
        <div className="max-w-4xl mx-auto px-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="status" className="flex-1 text-sm text-slate-600">
                    {loading && (
                        <span className="flex items-center gap-2">
                            <span className="size-2 shrink-0 rounded-full bg-accent-pink motion-safe:animate-pulse" />
                            {CONTENT.generative.statusMessage}
                        </span>
                    )}
                    {notice}
                </div>
                {showReset && (
                    <button type="button" onClick={onReset}
                        className="text-sm font-medium text-rose-600 hover:underline cursor-pointer py-2.5">
                        ← Back to overview
                    </button>
                )}
            </div>
            {showReset && <div className="mt-4 mb-10 border-b border-slate-200" />}
        </div>
    );
}
