import { Share2, Play, Square } from 'lucide-react';

type Props = {
  workspace: string;
  roomId: string;
  canRun: boolean;
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
};

export function WindowChrome({ workspace, roomId, canRun, isRunning, onRun, onStop }: Props) {
  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-cera-base border-b border-cera-border text-xs">
      <div className="flex gap-1.5">
        <span className="w-3 h-3 rounded-full bg-cera-danger" />
        <span className="w-3 h-3 rounded-full bg-cera-warning" />
        <span className="w-3 h-3 rounded-full bg-cera-cta" />
      </div>
      <span className="text-cera-text-secondary">webCodeEditor</span>
      <span className="text-cera-text-muted">·</span>
      <span className="font-mono text-cera-text-secondary">{workspace}</span>

      <div className="ml-3 flex items-center gap-1.5">
        {isRunning ? (
          <button
            onClick={onStop}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cera-danger text-cera-danger cursor-pointer hover:bg-cera-danger/10 transition-colors"
            title="Stop"
          >
            <Square size={11} fill="currentColor" />
            <span>Stop</span>
          </button>
        ) : (
          <button
            onClick={onRun}
            disabled={!canRun}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cera-cta text-cera-cta cursor-pointer hover:bg-cera-cta/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Run active file (F5)"
          >
            <Play size={11} />
            <span>Run</span>
          </button>
        )}
      </div>

      <div className="ml-auto flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-cera-cta/15 text-cera-cta text-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-cera-cta" />
          Room · {roomId}
        </span>
        <button
          aria-label="Share room link"
          className="text-cera-text-secondary hover:text-cera-text transition-colors cursor-pointer"
        >
          <Share2 size={14} />
        </button>
      </div>
    </div>
  );
}
