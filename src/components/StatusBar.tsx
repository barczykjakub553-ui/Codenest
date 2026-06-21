import { GitBranch, Users } from 'lucide-react';
import type { SaveState } from '../state/workspace';

type RunnerLite =
  | { kind: 'idle' }
  | { kind: 'running'; engine: string }
  | { kind: 'done'; exitCode: number; engine: string };

type Props = {
  language: string;
  line: number;
  col: number;
  peerCount: number;
  branch: string;
  runner: RunnerLite;
  saveState: SaveState;
  workspaceName: string | null;
};

function saveLabel(s: SaveState): { label: string; dot: string } {
  switch (s) {
    case 'saving': return { label: 'Saving…', dot: 'bg-cera-warning' };
    case 'saved': return { label: 'Saved', dot: 'bg-cera-cta' };
    case 'dirty': return { label: 'Modified', dot: 'bg-cera-warning' };
    case 'error': return { label: 'Save failed', dot: 'bg-cera-danger' };
    default: return { label: '', dot: '' };
  }
}

export function StatusBar({ language, line, col, peerCount, branch, runner, saveState, workspaceName }: Props) {
  const save = saveLabel(saveState);
  const runnerLabel =
    runner.kind === 'running'
      ? `${runner.engine} running`
      : runner.kind === 'done'
      ? `${runner.engine} · exit ${runner.exitCode}`
      : 'runner idle';
  const runnerDot =
    runner.kind === 'running'
      ? 'bg-cera-warning'
      : runner.kind === 'done'
      ? runner.exitCode === 0 ? 'bg-cera-cta' : 'bg-cera-danger'
      : 'bg-cera-text-muted';
  return (
    <div
      className="flex items-center px-3 py-1 gap-3.5 text-cera-text"
      style={{ background: '#5C5040', fontSize: '11px' }}
    >
      <span className="inline-flex items-center gap-1.5">
        <GitBranch size={11} />
        {branch}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${runnerDot}`} />
        {runnerLabel}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Users size={11} />
        {peerCount} peers · P2P
      </span>
      {save.label && (
        <span className="inline-flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${save.dot}`} />
          {save.label}
        </span>
      )}
      {workspaceName && (
        <span className="text-cera-text/80 font-mono">{workspaceName}</span>
      )}
      <span className="ml-auto">{language}</span>
      <span>UTF-8</span>
      <span>LF</span>
      <span>Ln {line}, Col {col}</span>
      <span>Spaces: 2</span>
    </div>
  );
}
