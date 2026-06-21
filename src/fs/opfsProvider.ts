import type { FileNode } from '../types';
import { type FsProvider, languageFor, shouldIgnore } from './types';

type DirHandle = FileSystemDirectoryHandle;
type FileHandle = FileSystemFileHandle;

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
    name: dir.name || 'opfs',
    path: path || '/',
    kind: 'folder',
    children
  };
}

async function getFile(root: DirHandle, path: string, create = false): Promise<FileHandle> {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) throw new Error('Empty path');
  let dir = root;
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i], { create });
  }
  return dir.getFileHandle(parts[parts.length - 1], { create });
}

export async function createOpfsProvider(): Promise<FsProvider> {
  const root = await navigator.storage.getDirectory();
  const rootName = 'browser-storage';

  return {
    kind: 'opfs',
    rootName,

    async listTree() {
      const tree = await walk(root, '');
      return { ...tree, name: rootName };
    },

    async readFile(path) {
      const h = await getFile(root, path);
      const file = await h.getFile();
      return file.text();
    },

    async writeFile(path, contents) {
      const h = await getFile(root, path, true);
      const writable = await (h as unknown as {
        createWritable(): Promise<FileSystemWritableFileStream>;
      }).createWritable();
      await writable.write(contents);
      await writable.close();
    },

    async createFile(path) {
      await getFile(root, path, true);
    },

    async createFolder(path) {
      const parts = path.split('/').filter(Boolean);
      let dir = root;
      for (const part of parts) {
        dir = await dir.getDirectoryHandle(part, { create: true });
      }
    },

    async remove(path, isFolder) {
      const parts = path.split('/').filter(Boolean);
      if (parts.length === 0) throw new Error('Empty path');
      let dir = root;
      for (let i = 0; i < parts.length - 1; i++) {
        dir = await dir.getDirectoryHandle(parts[i]);
      }
      await (dir as unknown as {
        removeEntry(name: string, opts?: { recursive?: boolean }): Promise<void>;
      }).removeEntry(parts[parts.length - 1], { recursive: isFolder });
    },

    async rename(oldPath, newName) {
      const parts = oldPath.split('/').filter(Boolean);
      if (parts.length === 0) throw new Error('Empty path');
      let dir = root;
      for (let i = 0; i < parts.length - 1; i++) {
        dir = await dir.getDirectoryHandle(parts[i]);
      }
      const oldName = parts[parts.length - 1];
      const newPath = oldPath.slice(0, oldPath.length - oldName.length) + newName;
      const fileHandle = await dir.getFileHandle(oldName);
      const file = await fileHandle.getFile();
      const text = await file.text();
      const newHandle = await dir.getFileHandle(newName, { create: true });
      const writable = await (newHandle as unknown as {
        createWritable(): Promise<FileSystemWritableFileStream>;
      }).createWritable();
      await writable.write(text);
      await writable.close();
      await (dir as unknown as { removeEntry(name: string): Promise<void> }).removeEntry(oldName);
      return newPath;
    }
  };
}
