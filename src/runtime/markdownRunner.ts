import type { Runner } from './types';
import { htmlPreviewStore } from './htmlRunner';

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderMarkdown(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuf: string[] = [];

  const flushCode = () => {
    out.push(
      `<pre style="background:#322B22;border:1px solid #4A4135;border-radius:6px;padding:10px;overflow:auto;color:#F0E8DA;font-family:'JetBrains Mono',monospace;font-size:13px"><code data-lang="${escapeHtml(codeLang)}">${escapeHtml(codeBuf.join('\n'))}</code></pre>`
    );
    codeBuf = [];
    codeLang = '';
  };

  for (const line of lines) {
    if (inCode) {
      if (line.startsWith('```')) {
        flushCode();
        inCode = false;
      } else {
        codeBuf.push(line);
      }
      continue;
    }
    if (line.startsWith('```')) {
      inCode = true;
      codeLang = line.slice(3).trim();
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (line.trim() === '') {
      out.push('');
      continue;
    }
    out.push(`<p>${inline(line)}</p>`);
  }
  if (inCode) flushCode();
  return out.join('\n');
}

function inline(s: string): string {
  let r = escapeHtml(s);
  r = r.replace(/`([^`]+)`/g, '<code style="background:#322B22;padding:1px 5px;border-radius:3px;font-family:\'JetBrains Mono\',monospace;font-size:0.9em">$1</code>');
  r = r.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  r = r.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  r = r.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:#8FA8B5">$1</a>');
  return r;
}

export const markdownRunner: Runner = {
  engine: 'markdown preview',
  canRun: (lang) => lang === 'markdown',
  async run({ contents, onEvent }) {
    onEvent({ kind: 'started', engine: 'markdown', ts: Date.now() });
    const start = performance.now();
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      body{font-family:'IBM Plex Sans',system-ui,sans-serif;background:#1A1612;color:#F0E8DA;padding:24px;line-height:1.6;max-width:780px;margin:0 auto}
      h1,h2,h3,h4,h5,h6{color:#F0E8DA;margin-top:1.5em}
      a{color:#8FA8B5}
      li{margin:4px 0}
      p{margin:8px 0}
    </style></head><body>${renderMarkdown(contents)}</body></html>`;
    htmlPreviewStore.setHtml(html);
    onEvent({ kind: 'output', level: 'system', text: 'rendered to preview', ts: Date.now() });
    onEvent({ kind: 'done', exitCode: 0, durationMs: performance.now() - start, ts: Date.now() });
  }
};
