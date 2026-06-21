import type { FileNode, OpenTab, Peer, RunnerStatus } from './types';

export const mockTree: FileNode = {
  name: 'auth-service',
  path: '/',
  kind: 'folder',
  children: [
    {
      name: 'src',
      path: '/src',
      kind: 'folder',
      children: [
        { name: 'auth.ts', path: '/src/auth.ts', kind: 'file', language: 'typescript' },
        { name: 'LoginForm.tsx', path: '/src/LoginForm.tsx', kind: 'file', language: 'typescript' },
        { name: 'session.ts', path: '/src/session.ts', kind: 'file', language: 'typescript' },
        { name: 'index.ts', path: '/src/index.ts', kind: 'file', language: 'typescript' }
      ]
    },
    { name: 'tests', path: '/tests', kind: 'folder', children: [] },
    { name: 'package.json', path: '/package.json', kind: 'file', language: 'json' },
    { name: 'README.md', path: '/README.md', kind: 'file', language: 'markdown' }
  ]
};

export const mockTabs: OpenTab[] = [
  { path: '/src/auth.ts', name: 'auth.ts', language: 'typescript', dirty: true },
  { path: '/src/LoginForm.tsx', name: 'LoginForm.tsx', language: 'typescript', dirty: false },
  { path: '/README.md', name: 'README.md', language: 'markdown', dirty: false }
];

export const mockPeers: Peer[] = [
  { id: 'self', nick: 'kuba', color: '#A8B373', isSelf: true },
  { id: 'maya', nick: 'maya', color: '#E69A8D', activeFile: '/src/auth.ts' },
  { id: 'alex', nick: 'alex', color: '#B89AC9', activeFile: '/tests' }
];

export const mockRunner: RunnerStatus = {
  kind: 'ready',
  engine: 'WebContainer',
  details: 'node 20.5'
};

export const sampleCode = `import { sign, verify } from 'jsonwebtoken';
import { awareness } from './crdt';

// HS256, 24h TTL
export function issueToken(userId: string) {
  const payload = { sub: userId, iat: Date.now() };
  return sign(payload, SECRET, { expiresIn: '24h' });
}

export async function validate(token: string) {
  try {
    const decoded = verify(token, SECRET);
    return { ok: true, user: decoded };
  } catch {
    return { ok: false };
  }
}
`;
