import { useEffect, useMemo, useRef, useState } from 'react';
import { FileCode, Search } from 'lucide-react';
import type { FileNode } from '../types';
import { flattenTree, searchEntries, renderHighlighted } from '../fuzzy';

type Props = {
  open: boolean;
  tree: FileNode | null;
  onClose: () => void;
  onPick: (path: string, name: string, language?: string) => void;
};

export function QuickOpen({ open, tree, onClose, onPick }: Props) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = useMemo(() => flattenTree(tree), [tree]);
  const results = useMemo(() => searchEntries(query, entries, 30), [query, entries]);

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
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(i + 1, results.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(i - 1, 0));
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const r = results[activeIdx];
        if (r) {
          onPick(r.entry.path, r.entry.name, r.entry.language);
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, results, activeIdx, onClose, onPick]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-start justify-center pt-16 bg-cera-base/50"
      onClick={onClose}
    >
      <div
        className="w-[520px] max-w-[92%] bg-cera-elevated border border-cera-border rounded-lg overflow-hidden flex flex-col"
        style={{ maxHeight: '60vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-cera-border shrink-0">
          <Search size={14} className="text-cera-text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder={tree ? 'Go to file…' : 'No workspace open'}
            disabled={!tree}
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
        <div className="py-1 overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-3 py-3 text-cera-text-muted text-xs">
              {tree ? 'No matches' : 'Open a folder first'}
            </div>
          ) : (
            results.map((r, i) => {
              const active = i === activeIdx;
              const chars = renderHighlighted(r.entry.path, r.matchedIdx);
              const dirPath = r.entry.path.slice(0, r.entry.path.length - r.entry.name.length - 1);
              return (
                <div
                  key={r.entry.path}
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => {
                    onPick(r.entry.path, r.entry.name, r.entry.language);
                    onClose();
                  }}
                  className={`flex items-center gap-2.5 px-3 py-1.5 mx-1 rounded cursor-pointer ${
                    active ? 'bg-cera-highlight' : ''
                  }`}
                >
                  <FileCode size={13} className="text-cera-info shrink-0" />
                  <span className="font-mono text-xs text-cera-text truncate">
                    {chars.slice(r.entry.path.length - r.entry.name.length).map((c, j) => (
                      <span key={j} className={c.hit ? 'text-cera-accent font-medium' : ''}>
                        {c.char}
                      </span>
                    ))}
                  </span>
                  {dirPath && (
                    <span className="font-mono text-cera-text-muted truncate" style={{ fontSize: '11px' }}>
                      {dirPath}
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
