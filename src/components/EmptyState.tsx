import { FolderOpen, HardDrive, AlertCircle } from 'lucide-react';
import type { FsCapability } from '../fs/types';

type Props = {
  capability: FsCapability;
  onOpenLocal: () => void;
  onOpenBrowserStorage: () => void;
};

const CAPABILITY_COPY: Record<FsCapability, { label: string; tone: string }> = {
  'fs-access': { label: 'Native file access supported', tone: 'cta' },
  opfs: { label: 'Browser storage only · no native folder access', tone: 'warning' },
  unsupported: { label: 'Storage APIs not supported in this browser', tone: 'danger' }
};

export function EmptyState({ capability, onOpenLocal, onOpenBrowserStorage }: Props) {
  const cap = CAPABILITY_COPY[capability];
  const canPickLocal = capability === 'fs-access';

  return (
    <div className="flex-1 flex items-center justify-center bg-cera-base">
      <div className="max-w-md text-center px-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-cera-elevated border border-cera-border mb-4">
          <FolderOpen size={26} className="text-cera-accent" />
        </div>
        <h1 className="text-xl font-medium text-cera-text mb-2">
          Open a folder to get started
        </h1>
        <p className="text-sm text-cera-text-secondary mb-6 leading-relaxed">
          Your files stay on your disk. Nothing is uploaded to a server — edits write straight back where you picked them up.
        </p>

        <div className="flex flex-col gap-2 mb-6">
          <button
            onClick={onOpenLocal}
            disabled={!canPickLocal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-cera-cta text-cera-base font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-opacity"
          >
            <FolderOpen size={16} />
            Open local folder
          </button>
          <button
            onClick={onOpenBrowserStorage}
            disabled={capability === 'unsupported'}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-cera-elevated border border-cera-border text-cera-text-secondary hover:text-cera-text hover:border-cera-border-strong disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <HardDrive size={16} />
            Use browser storage (sandboxed)
          </button>
        </div>

        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs ${
          cap.tone === 'cta'
            ? 'border-cera-cta/30 bg-cera-cta/10 text-cera-cta'
            : cap.tone === 'warning'
            ? 'border-cera-warning/30 bg-cera-warning/10 text-cera-warning'
            : 'border-cera-danger/30 bg-cera-danger/10 text-cera-danger'
        }`}>
          {cap.tone === 'danger' ? <AlertCircle size={12} /> : <span className={`w-1.5 h-1.5 rounded-full ${
            cap.tone === 'cta' ? 'bg-cera-cta' : 'bg-cera-warning'
          }`} />}
          {cap.label}
        </div>

        <div className="mt-8 text-xs text-cera-text-muted leading-relaxed">
          <div>Best on Chrome, Edge, Opera, Arc (desktop)</div>
          <div>Safari and Firefox fall back to sandboxed browser storage</div>
        </div>
      </div>
    </div>
  );
}
