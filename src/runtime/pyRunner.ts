import type { OutputEvent, Runner } from './types';

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

type PyodideAPI = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (s: string) => void }) => void;
  setStderr: (opts: { batched: (s: string) => void }) => void;
};

let pyodidePromise: Promise<PyodideAPI> | null = null;

async function loadPyodideOnce(onEvent: (e: OutputEvent) => void): Promise<PyodideAPI> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = (async () => {
    onEvent({
      kind: 'output',
      level: 'system',
      text: `loading pyodide v${PYODIDE_VERSION} (first run only)…`,
      ts: Date.now()
    });
    const mod = await import(/* @vite-ignore */ `${PYODIDE_CDN}pyodide.mjs`);
    const py = await mod.loadPyodide({ indexURL: PYODIDE_CDN });
    return py as PyodideAPI;
  })();
  try {
    return await pyodidePromise;
  } catch (err) {
    pyodidePromise = null;
    throw err;
  }
}

export const pyRunner: Runner = {
  engine: 'Pyodide',
  canRun: (lang) => lang === 'python',
  async run({ contents, onEvent, signal }) {
    onEvent({ kind: 'started', engine: 'Pyodide', ts: Date.now() });
    const start = performance.now();

    if (signal.aborted) {
      onEvent({ kind: 'output', level: 'system', text: 'aborted', ts: Date.now() });
      onEvent({ kind: 'done', exitCode: 130, durationMs: 0, ts: Date.now() });
      return;
    }

    let py: PyodideAPI;
    try {
      py = await loadPyodideOnce(onEvent);
    } catch (err) {
      onEvent({
        kind: 'output',
        level: 'error',
        text: 'Failed to load Pyodide: ' + (err instanceof Error ? err.message : String(err)),
        ts: Date.now()
      });
      onEvent({
        kind: 'done',
        exitCode: 1,
        durationMs: performance.now() - start,
        ts: Date.now()
      });
      return;
    }

    if (signal.aborted) {
      onEvent({ kind: 'output', level: 'system', text: 'aborted', ts: Date.now() });
      onEvent({
        kind: 'done',
        exitCode: 130,
        durationMs: performance.now() - start,
        ts: Date.now()
      });
      return;
    }

    py.setStdout({
      batched: (text: string) => {
        onEvent({ kind: 'output', level: 'log', text, ts: Date.now() });
      }
    });
    py.setStderr({
      batched: (text: string) => {
        onEvent({ kind: 'output', level: 'error', text, ts: Date.now() });
      }
    });

    let exitCode = 0;
    try {
      await py.runPythonAsync(contents);
    } catch (err) {
      onEvent({
        kind: 'output',
        level: 'error',
        text: err instanceof Error ? err.message : String(err),
        ts: Date.now()
      });
      exitCode = 1;
    }

    onEvent({
      kind: 'done',
      exitCode,
      durationMs: performance.now() - start,
      ts: Date.now()
    });
  }
};
