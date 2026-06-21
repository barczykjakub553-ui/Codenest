import { transform } from 'sucrase';
import type { OutputEvent, Runner } from './types';

export const jsRunner: Runner = {
  engine: 'WebWorker',
  canRun: (lang) => lang === 'javascript' || lang === 'typescript',
  async run({ language, contents, onEvent, signal }) {
    let code = contents;
    if (language === 'typescript') {
      try {
        code = transform(contents, {
          transforms: ['typescript', 'jsx'],
          jsxRuntime: 'automatic'
        }).code;
      } catch (err) {
        onEvent({
          kind: 'output',
          level: 'error',
          text: 'TypeScript compile error: ' + (err instanceof Error ? err.message : String(err)),
          ts: Date.now()
        });
        onEvent({ kind: 'done', exitCode: 1, durationMs: 0, ts: Date.now() });
        return;
      }
    }

    onEvent({ kind: 'started', engine: 'WebWorker', ts: Date.now() });
    const start = performance.now();
    const worker = new Worker(new URL('./jsWorker.ts', import.meta.url), { type: 'module' });

    await new Promise<void>((resolve) => {
      let resolved = false;
      const finalize = () => {
        if (resolved) return;
        resolved = true;
        worker.terminate();
        resolve();
      };

      const onAbort = () => {
        onEvent({ kind: 'output', level: 'system', text: 'aborted', ts: Date.now() });
        onEvent({
          kind: 'done',
          exitCode: 130,
          durationMs: performance.now() - start,
          ts: Date.now()
        });
        finalize();
      };

      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });

      worker.onmessage = (e: MessageEvent) => {
        const msg = e.data;
        if (msg?.type === 'output') {
          const event: OutputEvent = {
            kind: 'output',
            level: msg.level,
            text: msg.text,
            ts: Date.now()
          };
          onEvent(event);
        } else if (msg?.type === 'done') {
          onEvent({
            kind: 'done',
            exitCode: msg.exitCode,
            durationMs: msg.durationMs,
            ts: Date.now()
          });
          finalize();
        }
      };

      worker.onerror = (err) => {
        onEvent({ kind: 'output', level: 'error', text: err.message || 'Worker error', ts: Date.now() });
        onEvent({
          kind: 'done',
          exitCode: 1,
          durationMs: performance.now() - start,
          ts: Date.now()
        });
        finalize();
      };

      worker.postMessage({ code, path: '' });
    });
  }
};
