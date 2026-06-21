import type { Runner } from './types';

export const htmlRunner: Runner = {
  engine: 'iframe',
  canRun: (lang) => lang === 'html',
  async run({ contents, onEvent, signal }) {
    onEvent({ kind: 'started', engine: 'iframe', ts: Date.now() });
    const start = performance.now();

    if (signal.aborted) {
      onEvent({ kind: 'done', exitCode: 130, durationMs: 0, ts: Date.now() });
      return;
    }

    htmlPreviewStore.setHtml(contents);

    onEvent({
      kind: 'output',
      level: 'system',
      text: `rendered in preview · ${contents.length} bytes`,
      ts: Date.now()
    });
    onEvent({
      kind: 'done',
      exitCode: 0,
      durationMs: performance.now() - start,
      ts: Date.now()
    });
  }
};

type Listener = (html: string | null) => void;

class HtmlPreviewStore {
  private html: string | null = null;
  private listeners = new Set<Listener>();
  setHtml(html: string | null) {
    this.html = html;
    this.listeners.forEach((l) => l(html));
  }
  getHtml() {
    return this.html;
  }
  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

export const htmlPreviewStore = new HtmlPreviewStore();
