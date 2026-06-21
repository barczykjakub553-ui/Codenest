import type { FileNode } from '../types';
import { type FsProvider, isTextFile, languageFor, shouldIgnore } from './types';

type DirHandle = FileSystemDirectoryHandle;
type FileHandle = FileSystemFileHandle;

declare global {
  interface Window {
    showDirectoryPicker(options?: {
      mode?: 'read' | 'readwrite';
      id?: string;
      startIn?: string;
    }): Promise<DirHandle>;
  }
}

async function ensurePermission(handle: DirHandle): Promise<boolean> {
  const h = handle as unknown as {
    queryPermission(opts: { mode: 'readwrite' }): Promise<PermissionState>;
    requestPermission(opts: { mode: 'readwrite' }): Promise<PermissionState>;
  };
  if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
  return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
}

async function walk(dir: DirHandle, path: string): Promise<FileNode> {
  const children: FileNode[] = [];
  for await (const [name, handle] of (dir as unknown as AsyncIterable<[string, FileSystemHandle]>)) {
    if (shouldIgnore(name)) continue;
    const childPath = `${path}/${name}`;
    if (handle.kind === 'directory') {
      children.push(await walk(handle as DirHandle, childPath));
    } else {
      children.push({
        name,
        path: childPath,
        kind: 'file',
        language: languageFor(name)
      });
    }
  }
  children.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return {
    name: dir.name,
    path: path || '/',
    kind: 'folder',
    children
  };
}

async function resolveHandle(
  root: DirHandle,
  path: string
): Promise<FileSystemHandle | null> {
  const parts = path.split('/').filter(Boolean);
  let current: FileSystemHandle = root;
  for (const part of parts) {
    if (current.kind !== 'directory') return null;
    try {
      current = await (current as DirHandle).getFileHandle(part);
    } catch {
      try {
        current = await (current as DirHandle).getDirectoryHandle(part);
      } catch {
        return null;
      }
    }
  }
  return current;
}

async function resolveParent(
  root: DirHandle,
  path: string
): Promise<{ parent: DirHandle; name: string } | null> {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  const name = parts[parts.length - 1];
  let current: DirHandle = root;
  for (let i = 0; i < parts.length - 1; i++) {
    current = await current.getDirectoryHandle(parts[i], { create: false });
  }
  return { parent: current, name };
}

export async function pickDirectory(): Promise<FsProvider | null> {
  let handle: DirHandle;
  try {
    handle = await window.showDirectoryPicker({ mode: 'readwrite' });
  } catch {
    return null;
  }
  const ok = await ensurePermission(handle);
  if (!ok) return null;
  return createFsAccessProvider(handle);
}

export function createFsAccessProvider(root: DirHandle): FsProvider {
  return {
    kind: 'fs-access',
    rootName: root.name,

    async listTree() {
      return walk(root, '');
    },

    async readFile(path) {
      const h = await resolveHandle(root, path);
      if (!h || h.kind !== 'file') throw new Error(`Not a file: ${path}`);
      if (!isTextFile((h as FileHandle).name)) {
        throw new Error(`Binary files not yet supported: ${path}`);
      }
      const file = await (h as FileHandle).getFile();
      return file.text();
    },

    async writeFile(path, contents) {
      const h = await resolveHandle(root, path);
      if (!h || h.kind !== 'file') throw new Error(`Not a file: ${path}`);
      const writable = await (h as unknown as {
        createWritable(): Promise<FileSystemWritableFileStream>;
      }).createWritable();
      await writable.write(contents);
      await writable.close();
    },

    async createFile(path) {
      const resolved = await resolveParent(root, path);
      if (!resolved) throw new Error(`Invalid path: ${path}`);
      await resolved.parent.getFileHandle(resolved.name, { create: true });
    },

    async createFolder(path) {
      const resolved = await resolveParent(root, path);
      if (!resolved) throw new Error(`Invalid path: ${path}`);
      await resolved.parent.getDirectoryHandle(resolved.name, { create: true });
    },

    async remove(path, isFolder) {
      const resolved = await resolveParent(root, path);
      if (!resolved) throw new Error(`Invalid path: ${path}`);
      await (resolved.parent as unknown as {
        removeEntry(name: string, opts?: { recursive?: boolean }): Promise<void>;
      }).removeEntry(resolved.name, { recursive: isFolder });
    },

    async rename(oldPath, newName) {
      const resolved = await resolveParent(root, oldPath);
      if (!resolved) throw new Error(`Invalid path: ${oldPath}`);
      const newPath = oldPath.slice(0, oldPath.length - resolved.name.length) + newName;
      const handle = await resolveHandle(root, oldPath);
      if (!handle) throw new Error(`Not found: ${oldPath}`);
      if (handle.kind === 'file') {
        const file = await (handle as FileHandle).getFile();
        const text = await file.text();
        await resolved.parent.getFileHandle(newName, { create: true });
        const writable = await (
          await resolved.parent.getFileHandle(newName)
        ).createWritable();
        await writable.write(text);
        await writable.close();
        await (resolved.parent as unknown as {
          removeEntry(name: string): Promise<void>;
        }).removeEntry(resolved.name);
      } else {
        throw new Error('Folder rename not supported yet');
      }
      return newPath;
    }
  };
}
