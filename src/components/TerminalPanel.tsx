import { useEffect, useRef, useState } from 'react';
import { Cpu, Trash2 } from 'lucide-react';
import type { OutputEvent, OutputLevel } from '../runtime/types';

type Tab = 'terminal' | 'output' | 'debug';

type Props = {
  output: OutputEvent[];
  isRunning: boolean;
  engine: string | null;
  lastExitCode: number | null;
  lastDurationMs: number | null;
  canRun: boolean;
  onClear: () => void;
};

function levelColor(level: OutputLevel) {
  switch (level) {
    case 'error': return 'text-cera-danger';
    case 'warn': return 'text-cera-warning';
    case 'info': return 'text-cera-info';
    case 'system': return 'text-cera-text-muted';
    case 'result': return 'text-cera-accent';
    default: return 'text-cera-text-secondary';
  }
}

function formatTs(ts: number) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function OutputLine({ event, showTs }: { event: OutputEvent; showTs: boolean }) {
  if (event.kind === 'started') {
    return (
      <div className="flex gap-2 text-cera-text-muted">
        {showTs && <span style={{ width: '64px' }}>{formatTs(event.ts)}</span>}
        <span>── started · {event.engine} ──</span>
      </div>
    );
  }
  if (event.kind === 'done') {
    const ok = event.exitCode === 0;
    return (
      <div className={`flex gap-2 ${ok ? 'text-cera-cta' : 'text-cera-danger'}`}>
        {showTs && <span style={{ width: '64px' }} className="text-cera-text-muted">{formatTs(event.ts)}</span>}
        <span>── done · exit {event.exitCode} · {Math.round(event.durationMs)}ms ──</span>
      </div>
    );
  }
  return (
    <div className={`flex gap-2 ${levelColor(event.level)}`}>
      {showTs && <span style={{ width: '64px' }} className="text-cera-text-muted">{formatTs(event.ts)}</span>}
      <pre className="whitespace-pre-wrap break-words flex-1" style={{ margin: 0 }}>{event.text}</pre>
    </div>
  );
}

export function TerminalPanel({
  output,
  isRunning,
  engine,
  lastExitCode,
  lastDurationMs,
  canRun,
  onClear
}: Props) {
  const [tab, setTab] = useState<Tab>('terminal');
  const [showTs, setShowTs] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [output.length]);

  const statusLabel = isRunning
    ? `running · ${engine}`
    : lastExitCode !== null
    ? `last exit ${lastExitCode} · ${Math.round(lastDurationMs ?? 0)}ms`
    : 'idle';

  return (
    <div className="h-44 bg-cera-surface border-t border-cera-border flex flex-col">
      <div className="flex items-center gap-1 px-3 py-1 border-b border-cera-border text-xs shrink-0">
        <button
          onClick={() => setTab('terminal')}
          className={`px-2 py-1 cursor-pointer ${
            tab === 'terminal'
              ? 'text-cera-text border-b-2 border-cera-info -mb-[5px] pb-1'
              : 'text-cera-text-muted hover:text-cera-text-secondary'
          }`}
        >
          Terminal
        </button>
        <button
          onClick={() => setTab('output')}
          className={`px-2 py-1 cursor-pointer ${
            tab === 'output'
              ? 'text-cera-text border-b-2 border-cera-info -mb-[5px] pb-1'
              : 'text-cera-text-muted hover:text-cera-text-secondary'
          }`}
        >
          Output
        </button>
        <button
          onClick={() => setTab('debug')}
          className={`px-2 py-1 cursor-pointer ${
            tab === 'debug'
              ? 'text-cera-text border-b-2 border-cera-info -mb-[5px] pb-1'
              : 'text-cera-text-muted hover:text-cera-text-secondary'
          }`}
        >
          Debug
        </button>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setShowTs(!showTs)}
            className={`text-xs px-2 py-0.5 rounded border cursor-pointer transition-colors ${
              showTs
                ? 'border-cera-accent text-cera-accent'
                : 'border-cera-border text-cera-text-muted hover:text-cera-text-secondary'
            }`}
          >
            ts
          </button>
          <button
            onClick={onClear}
            aria-label="Clear"
            className="text-cera-text-muted hover:text-cera-text cursor-pointer"
          >
            <Trash2 size={12} />
          </button>
          <span className="text-cera-text-muted inline-flex items-center gap-1 pl-2 border-l border-cera-border">
            <Cpu size={11} />
            {statusLabel}
          </span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-2 font-mono"
        style={{ fontSize: '11.5px', lineHeight: '1.5' }}
      >
        {tab === 'debug' ? (
          <div className="text-cera-text-muted">Debug adapter not yet connected.</div>
        ) : output.length === 0 ? (
          <div className="text-cera-text-muted">
            {canRun
              ? 'Press F5 or the run button to execute the active file.'
              : 'Open a runnable file (JS, TS, HTML, Markdown, Python) to enable run.'}
          </div>
        ) : (
          (tab === 'terminal'
            ? output.slice(-200)
            : output
          ).map((e, i) => <OutputLine key={i} event={e} showTs={showTs} />)
        )}
      </div>
    </div>
  );
}
