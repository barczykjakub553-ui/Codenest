import type { FileNode } from '../types';
import { isTextFile, type FsProvider } from './types';
import { flattenTree } from '../fuzzy';

export type LineHit = {
  line: number;
  text: string;
  matchStart: number;
  matchEnd: number;
};

export type FileHits = {
  path: string;
  name: string;
  hits: LineHit[];
};

export type SearchProgress = {
  scanned: number;
  total: number;
  done: boolean;
};

const MAX_HITS_PER_FILE = 50;
const MAX_TOTAL_HITS = 500;

export async function searchInFiles(
  provider: FsProvider,
  tree: FileNode,
  query: string,
  opts: {
    caseSensitive?: boolean;
    onProgress?: (p: SearchProgress) => void;
    signal?: AbortSignal;
  } = {}
): Promise<FileHits[]> {
  if (!query) return [];
  const entries = flattenTree(tree).filter((e) => isTextFile(e.name));
  const total = entries.length;
  const results: FileHits[] = [];
  let totalHits = 0;
  const needle = opts.caseSensitive ? query : query.toLowerCase();

  for (let i = 0; i < entries.length; i++) {
    if (opts.signal?.aborted) break;
    const entry = entries[i];
    try {
      const contents = await provider.readFile(entry.path);
      const haystack = opts.caseSensitive ? contents : contents.toLowerCase();
      const hits: LineHit[] = [];
      let pos = 0;
      while (pos < haystack.length && hits.length < MAX_HITS_PER_FILE) {
        const idx = haystack.indexOf(needle, pos);
        if (idx === -1) break;
        const lineStart = contents.lastIndexOf('\n', idx - 1) + 1;
        const lineEnd = contents.indexOf('\n', idx);
        const text = contents.slice(lineStart, lineEnd === -1 ? contents.length : lineEnd);
        const line = contents.slice(0, idx).split('\n').length;
        hits.push({
          line,
          text: text.length > 240 ? text.slice(0, 240) + '…' : text,
          matchStart: idx - lineStart,
          matchEnd: idx - lineStart + query.length
        });
        pos = idx + needle.length;
        totalHits++;
        if (totalHits >= MAX_TOTAL_HITS) break;
      }
      if (hits.length > 0) {
        results.push({ path: entry.path, name: entry.name, hits });
      }
    } catch {
      // skip unreadable/binary files
    }
    opts.onProgress?.({ scanned: i + 1, total, done: i + 1 === total });
    if (totalHits >= MAX_TOTAL_HITS) break;
  }
  opts.onProgress?.({ scanned: total, total, done: true });
  return results;
}
