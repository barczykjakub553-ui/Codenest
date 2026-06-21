import type { FileNode } from '../types';

export type FsCapability = 'fs-access' | 'opfs' | 'unsupported';

export type FsProvider = {
  kind: FsCapability;
  rootName: string;
  listTree(): Promise<FileNode>;
  readFile(path: string): Promise<string>;
  writeFile(path: string, contents: string): Promise<void>;
  createFile(path: string): Promise<void>;
  createFolder(path: string): Promise<void>;
  remove(path: string, isFolder: boolean): Promise<void>;
  rename(oldPath: string, newName: string): Promise<string>;
};

export function detectCapability(): FsCapability {
  if (typeof window === 'undefined') return 'unsupported';
  if ('showDirectoryPicker' in window) return 'fs-access';
  if (navigator.storage && 'getDirectory' in navigator.storage) return 'opfs';
  return 'unsupported';
}

const TEXT_EXT = new Set([
  'ts','tsx','js','jsx','mjs','cjs','json','md','txt','css','scss','sass','less',
  'html','htm','xml','svg','yaml','yml','toml','sh','bash','zsh','py','rb','go',
  'rs','java','kt','swift','c','h','cpp','hpp','cs','php','sql','env','gitignore',
  'editorconfig','prettierrc','eslintrc','vue','svelte','astro'
]);

export function isTextFile(name: string): boolean {
  if (name.startsWith('.')) return TEXT_EXT.has(name.slice(1));
  const dot = name.lastIndexOf('.');
  if (dot === -1) return false;
  return TEXT_EXT.has(name.slice(dot + 1).toLowerCase());
}

export function languageFor(name: string): string {
  const dot = name.lastIndexOf('.');
  const ext = dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
  const map: Record<string, string> = {
    ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
    mjs: 'javascript', cjs: 'javascript', json: 'json', md: 'markdown',
    css: 'css', scss: 'scss', less: 'less', html: 'html', htm: 'html',
    xml: 'xml', svg: 'xml', yaml: 'yaml', yml: 'yaml', toml: 'ini',
    sh: 'shell', bash: 'shell', zsh: 'shell', py: 'python', rb: 'ruby',
    go: 'go', rs: 'rust', java: 'java', kt: 'kotlin', swift: 'swift',
    c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', cs: 'csharp', php: 'php',
    sql: 'sql', vue: 'html', svelte: 'html', astro: 'html'
  };
  return map[ext] ?? 'plaintext';
}

const IGNORED_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.cache', '.turbo',
  '.parcel-cache', 'out', '.vercel', '.netlify', '.svelte-kit', '__pycache__',
  '.pytest_cache', '.mypy_cache', '.tox', 'venv', '.venv', 'target', '.idea',
  '.vscode', 'coverage', '.nyc_output'
]);

export function shouldIgnore(name: string): boolean {
  return IGNORED_DIRS.has(name);
}
