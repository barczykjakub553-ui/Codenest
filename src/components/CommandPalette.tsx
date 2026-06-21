import { useEffect, useRef, useState } from 'react';
import { Search, Play, Square, FileCode, FolderOpen, SplitSquareHorizontal, Trash2 } from 'lucide-react';

type Command = {
  id: string;
  label: string;
  hint?: string;
  icon: typeof Play;
  iconClass: string;
  run?: () => void;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenFolder: () => void;
  onOpenBrowserStorage: () => void;
  onQuickOpen: () => void;
  onSearchInFiles: () => void;
  onSplitEditor: () => void;
  onRunActive: () => void;
  onStopRun: () => void;
  onClearOutput: () => void;
  canRunActive: boolean;
  isRunning: boolean;
};

export function CommandPalette({
  open,
  onClose,
  onOpenFolder,
  onOpenBrowserStorage,
  onQuickOpen,
  onSearchInFiles,
  onSplitEditor,
  onRunActive,
  onStopRun,
  onClearOutput,
  canRunActive,
  isRunning
}: Props) {
  const COMMANDS: Command[] = [
    ...(canRunActive
      ? [{ id: 'run-active', label: 'Run active file', hint: 'F5', icon: Play, iconClass: 'text-cera-cta', run: onRunActive }]
      : []),
    ...(isRunning
      ? [{ id: 'stop-run', label: 'Stop running', hint: '', icon: Square, iconClass: 'text-cera-danger', run: onStopRun }]
      : []),
    { id: 'clear-output', label: 'Clear terminal output', hint: '', icon: Trash2, iconClass: 'text-cera-text-secondary', run: onClearOutput },
    { id: 'quick-open', label: 'Go to file…', hint: 'Ctrl+P', icon: FileCode, iconClass: 'text-cera-info', run: onQuickOpen },
    { id: 'search-files', label: 'Search in files', hint: 'Ctrl+Shift+F', icon: Search, iconClass: 'text-cera-accent', run: onSearchInFiles },
    { id: 'split-editor', label: 'Split editor', hint: 'Ctrl+\\', icon: SplitSquareHorizontal, iconClass: 'text-cera-accent', run: onSplitEditor },
    { id: 'open-folder', label: 'Open local folder…', hint: 'Ctrl+K Ctrl+O', icon: FolderOpen, iconClass: 'text-cera-info', run: onOpenFolder },
    { id: 'open-opfs', label: 'Open browser storage', hint: 'OPFS', icon: FolderOpen, iconClass: 'text-cera-text-secondary', run: onOpenBrowserStorage }
  ];
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      setQuery('');
      setActiveIdx(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, filtered.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
      }
      if (e.key === 'Enter') {
        const cmd = filtered[activeIdx];
        if (cmd?.run) cmd.run();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, filtered, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-start justify-center pt-16 bg-cera-base/40"
      onClick={onClose}
    >
      <div
        className="w-[480px] max-w-[90%] bg-cera-elevated border border-cera-border rounded-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-cera-border">
          <Search size={14} className="text-cera-text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="> run task"
            className="flex-1 bg-transparent text-cera-text outline-none placeholder:text-cera-text-muted"
            style={{ fontSize: '13px' }}
          />
          <span
            className="text-cera-text-muted border border-cera-border rounded px-1.5"
            style={{ fontSize: '10px' }}
          >
            Esc
          </span>
        </div>
        <div className="py-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-3 text-cera-text-muted text-xs">No matches</div>
          ) : (
            filtered.map((c, i) => {
              const Icon = c.icon;
              const active = i === activeIdx;
              return (
                <div
                  key={c.id}
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => {
                    c.run?.();
                    onClose();
                  }}
                  className={`flex items-center gap-2.5 px-3 py-1.5 mx-1 rounded cursor-pointer text-xs ${
                    active ? 'bg-cera-highlight text-cera-text' : 'text-cera-text-secondary'
                  }`}
                >
                  <Icon size={13} className={c.iconClass} />
                  <span>{c.label}</span>
                  {c.hint && (
                    <span className="ml-auto font-mono text-cera-text-muted" style={{ fontSize: '10px' }}>
                      {c.hint}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
