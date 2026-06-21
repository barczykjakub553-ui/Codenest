import { useEffect, useRef, useState } from 'react';
import { Search, X, FileCode, CaseSensitive } from 'lucide-react';
import type { FileNode } from '../types';
import type { FsProvider } from '../fs/types';
import { searchInFiles, type FileHits } from '../fs/search';

type Props = {
  open: boolean;
  provider: FsProvider | null;
  tree: FileNode | null;
  onClose: () => void;
  onOpenAt: (path: string, line: number) => void;
};

export function SearchPanel({ open, provider, tree, onClose, onOpenAt }: Props) {
  const [query, setQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [results, setResults] = useState<FileHits[]>([]);
  const [progress, setProgress] = useState<{ scanned: number; total: number; done: boolean } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open || !provider || !tree || !query) {
      setResults([]);
      setProgress(null);
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = setTimeout(() => {
      setProgress({ scanned: 0, total: 0, done: false });
      searchInFiles(provider, tree, query, {
        caseSensitive,
        signal: ctrl.signal,
        onProgress: (p) => setProgress(p)
      })
        .then((r) => {
          if (!ctrl.signal.aborted) setResults(r);
        })
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [open, provider, tree, query, caseSensitive]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const totalHits = results.reduce((sum, r) => sum + r.hits.length, 0);

  return (
    <div className="absolute inset-0 z-40 flex bg-cera-base/40" onClick={onClose}>
      <div
        className="w-[420px] h-full bg-cera-surface border-r border-cera-border flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-2 border-b border-cera-border flex items-center gap-2">
          <Search size={14} className="text-cera-text-muted" />
          <span className="text-xs text-cera-text-secondary tracking-wider">SEARCH</span>
          <button
            onClick={onClose}
            className="ml-auto text-cera-text-muted hover:text-cera-text cursor-pointer"
            aria-label="Close search"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-3 border-b border-cera-border flex flex-col gap-2">
          <div className="flex items-center gap-2 bg-cera-base border border-cera-border rounded px-2 py-1.5">
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search across workspace"
              className="flex-1 bg-transparent text-cera-text outline-none placeholder:text-cera-text-muted"
              style={{ fontSize: '12px' }}
            />
            <button
              aria-label="Toggle case sensitive"
              onClick={() => setCaseSensitive(!caseSensitive)}
              className={`p-1 rounded cursor-pointer transition-colors ${
                caseSensitive
                  ? 'bg-cera-highlight text-cera-accent'
                  : 'text-cera-text-muted hover:text-cera-text'
              }`}
            >
              <CaseSensitive size={13} />
            </button>
          </div>
          {progress && !progress.done && (
            <div className="text-cera-text-muted" style={{ fontSize: '11px' }}>
              Scanning {progress.scanned}/{progress.total}…
            </div>
          )}
          {progress?.done && query && (
            <div className="text-cera-text-muted" style={{ fontSize: '11px' }}>
              {totalHits} matches in {results.length} files
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {results.map((file) => (
            <div key={file.path} className="border-b border-cera-border/50">
              <div className="flex items-center gap-1.5 px-3 py-1.5 text-cera-text-secondary" style={{ fontSize: '11px' }}>
                <FileCode size={12} className="text-cera-info" />
                <span className="font-mono text-cera-text">{file.name}</span>
                <span className="font-mono text-cera-text-muted truncate" style={{ fontSize: '10px' }}>
                  {file.path}
                </span>
                <span className="ml-auto text-cera-text-muted">{file.hits.length}</span>
              </div>
              {file.hits.map((hit, i) => (
                <div
                  key={i}
                  onClick={() => onOpenAt(file.path, hit.line)}
                  className="flex gap-2 pl-7 pr-3 py-0.5 cursor-pointer hover:bg-cera-highlight font-mono"
                  style={{ fontSize: '11px' }}
                >
                  <span className="text-cera-text-muted shrink-0" style={{ width: '32px', textAlign: 'right' }}>
                    {hit.line}
                  </span>
                  <span className="text-cera-text-secondary truncate">
                    {hit.text.slice(0, hit.matchStart)}
                    <span className="bg-cera-accent/30 text-cera-text rounded-sm px-0.5">
                      {hit.text.slice(hit.matchStart, hit.matchEnd)}
                    </span>
                    {hit.text.slice(hit.matchEnd)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
