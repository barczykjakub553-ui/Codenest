import { useEffect, useRef, useState } from 'react';
import { FileCode, FileText, File, X } from 'lucide-react';

export type FileTypeOption = {
  id: string;
  label: string;
  ext: string;
  description: string;
  icon: typeof FileCode;
  iconClass: string;
};

const FILE_TYPES: FileTypeOption[] = [
  { id: 'plain',      label: 'Empty file',  ext: '',       description: 'No extension', icon: File,     iconClass: 'text-cera-text-muted' },
  { id: 'python',     label: 'Python',      ext: '.py',    description: 'Python source', icon: FileCode, iconClass: 'text-cera-info' },
  { id: 'javascript', label: 'JavaScript',  ext: '.js',    description: 'ECMAScript module', icon: FileCode, iconClass: 'text-cera-warning' },
  { id: 'typescript', label: 'TypeScript',  ext: '.ts',    description: 'Typed JavaScript', icon: FileCode, iconClass: 'text-cera-info' },
  { id: 'tsx',        label: 'TSX',         ext: '.tsx',   description: 'React + TypeScript', icon: FileCode, iconClass: 'text-cera-info' },
  { id: 'html',       label: 'HTML',        ext: '.html',  description: 'Web page', icon: FileCode, iconClass: 'text-cera-cta' },
  { id: 'css',        label: 'CSS',         ext: '.css',   description: 'Stylesheet', icon: FileCode, iconClass: 'text-cera-accent' },
  { id: 'json',       label: 'JSON',        ext: '.json',  description: 'Data file', icon: FileCode, iconClass: 'text-cera-text-secondary' },
  { id: 'markdown',   label: 'Markdown',    ext: '.md',    description: 'Docs / notes', icon: FileText, iconClass: 'text-cera-text-secondary' },
  { id: 'yaml',       label: 'YAML',        ext: '.yaml',  description: 'Config', icon: FileCode, iconClass: 'text-cera-text-secondary' }
];

type Props = {
  open: boolean;
  mode: 'file' | 'folder';
  parentPath: string;
  onClose: () => void;
  onCreate: (name: string) => void;
};

function stripKnownExt(name: string): string {
  for (const t of FILE_TYPES) {
    if (t.ext && name.toLowerCase().endsWith(t.ext)) {
      return name.slice(0, -t.ext.length);
    }
  }
  return name;
}

export function NewFileDialog({ open, mode, parentPath, onClose, onCreate }: Props) {
  const [name, setName] = useState('');
  const [typeId, setTypeId] = useState<string>('plain');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setTypeId(mode === 'file' ? 'plain' : 'plain');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedType = FILE_TYPES.find((t) => t.id === typeId) ?? FILE_TYPES[0];
  const trimmed = name.trim();
  const baseName = stripKnownExt(trimmed);
  const finalName =
    mode === 'folder'
      ? trimmed
      : baseName
        ? baseName + selectedType.ext
        : '';
  const canCreate = finalName.length > 0;

  const submit = () => {
    if (!canCreate) return;
    onCreate(finalName);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  const title = mode === 'file' ? 'New File' : 'New Folder';
  const parentLabel = parentPath === '' || parentPath === '/' ? '/' : parentPath;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[520px] max-w-[92vw] bg-cera-surface border border-cera-border rounded-lg shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cera-border">
          <div className="flex flex-col">
            <span className="text-cera-text text-sm font-medium">{title}</span>
            <span className="text-cera-text-muted font-mono" style={{ fontSize: '11px' }}>
              in {parentLabel}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-cera-text-muted hover:text-cera-text cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <label className="block text-cera-text-muted mb-1.5 tracking-wider" style={{ fontSize: '10px' }}>
              NAME
            </label>
            <div className="flex items-stretch border border-cera-border rounded-md overflow-hidden focus-within:border-cera-accent transition-colors">
              <input
                ref={inputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={mode === 'file' ? 'untitled' : 'new-folder'}
                className="flex-1 bg-cera-base px-3 py-2 text-sm font-mono text-cera-text outline-none"
              />
              {mode === 'file' && selectedType.ext && (
                <span className="flex items-center px-2.5 bg-cera-elevated text-cera-text-muted font-mono text-xs border-l border-cera-border">
                  {selectedType.ext}
                </span>
              )}
            </div>
          </div>

          {mode === 'file' && (
            <div>
              <label className="block text-cera-text-muted mb-1.5 tracking-wider" style={{ fontSize: '10px' }}>
                FILE TYPE
              </label>
              <div className="grid grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
                {FILE_TYPES.map((t) => {
                  const Icon = t.icon;
                  const active = t.id === typeId;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTypeId(t.id)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-left cursor-pointer transition-colors ${
                        active
                          ? 'border-cera-accent bg-cera-accent/10'
                          : 'border-cera-border hover:border-cera-text-muted bg-cera-base'
                      }`}
                    >
                      <Icon size={14} className={t.iconClass} />
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs text-cera-text font-medium truncate">
                          {t.label}
                          {t.ext && <span className="ml-1 text-cera-text-muted font-mono">{t.ext}</span>}
                        </span>
                        <span className="text-cera-text-muted truncate" style={{ fontSize: '10px' }}>
                          {t.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-cera-border bg-cera-base/50">
          <span className="text-cera-text-muted font-mono truncate" style={{ fontSize: '11px' }}>
            {finalName ? finalName : '—'}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-cera-border text-cera-text-secondary hover:text-cera-text text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={!canCreate}
              className="px-3 py-1.5 rounded-md bg-cera-accent text-cera-base text-xs font-medium cursor-pointer hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Create
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
