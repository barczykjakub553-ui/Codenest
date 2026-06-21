export type FileNode = {
  name: string;
  path: string;
  kind: 'file' | 'folder';
  children?: FileNode[];
  language?: string;
};

export type OpenTab = {
  path: string;
  name: string;
  language: string;
  dirty: boolean;
};

export type Peer = {
  id: string;
  nick: string;
  color: string;
  activeFile?: string;
  isSelf?: boolean;
};

export type RunnerStatus =
  | { kind: 'idle' }
  | { kind: 'starting'; engine: string }
  | { kind: 'ready'; engine: string; details?: string }
  | { kind: 'error'; message: string };
