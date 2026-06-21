import type { FileNode } from './types';

export type FlatEntry = {
  name: string;
  path: string;
  language?: string;
};

export function flattenTree(tree: FileNode | null): FlatEntry[] {
  if (!tree) return [];
  const out: FlatEntry[] = [];
  const walk = (n: FileNode) => {
    if (n.kind === 'file') {
      out.push({ name: n.name, path: n.path, language: n.language });
    } else if (n.children) {
      n.children.forEach(walk);
    }
  };
  walk(tree);
  return out;
}

export type Match = {
  entry: FlatEntry;
  score: number;
  matchedIdx: number[];
};

export function fuzzyMatch(query: string, target: string): { score: number; matched: number[] } | null {
  if (!query) return { score: 0, matched: [] };
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  const matched: number[] = [];
  let qi = 0;
  let lastMatched = -1;
  let score = 0;
  let consecutive = 0;

  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) {
      matched.push(i);
      let bonus = 1;
      if (i === lastMatched + 1) {
        consecutive++;
        bonus += consecutive * 2;
      } else {
        consecutive = 0;
      }
      if (i === 0 || /[\/._-]/.test(t[i - 1])) bonus += 3;
      score += bonus;
      lastMatched = i;
      qi++;
    }
  }

  if (qi < q.length) return null;
  score -= t.length * 0.05;
  return { score, matched };
}

export function searchEntries(query: string, entries: FlatEntry[], limit = 40): Match[] {
  if (!query) {
    return entries.slice(0, limit).map((entry) => ({ entry, score: 0, matchedIdx: [] }));
  }
  const results: Match[] = [];
  for (const entry of entries) {
    const target = entry.path;
    const res = fuzzyMatch(query, target);
    if (res) {
      results.push({ entry, score: res.score, matchedIdx: res.matched });
    }
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}

export function renderHighlighted(text: string, matchedIdx: number[]): Array<{ char: string; hit: boolean }> {
  const set = new Set(matchedIdx);
  return Array.from(text).map((char, i) => ({ char, hit: set.has(i) }));
}
