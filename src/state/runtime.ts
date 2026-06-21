import { useCallback, useRef, useState } from 'react';
import type { OutputEvent } from '../runtime/types';
import { pickRunnerFor } from '../runtime/manager';

export type RuntimeState = {
  output: OutputEvent[];
  isRunning: boolean;
  engine: string | null;
  lastExitCode: number | null;
  lastDurationMs: number | null;
};

const MAX_OUTPUT = 2000;

export function useRuntime() {
  const [state, setState] = useState<RuntimeState>({
    output: [],
    isRunning: false,
    engine: null,
    lastExitCode: null,
    lastDurationMs: null
  });
  const abortRef = useRef<AbortController | null>(null);

  const pushEvent = useCallback((e: OutputEvent) => {
    setState((s) => {
      let output = s.output;
      let isRunning = s.isRunning;
      let engine = s.engine;
      let lastExitCode = s.lastExitCode;
      let lastDurationMs = s.lastDurationMs;

      if (e.kind === 'cleared') {
        return { ...s, output: [] };
      }
      if (e.kind === 'started') {
        engine = e.engine;
        isRunning = true;
        lastExitCode = null;
        lastDurationMs = null;
        output = [...output, e];
      } else if (e.kind === 'done') {
        isRunning = false;
        lastExitCode = e.exitCode;
        lastDurationMs = e.durationMs;
        output = [...output, e];
      } else {
        output = [...output, e];
      }
      if (output.length > MAX_OUTPUT) output = output.slice(output.length - MAX_OUTPUT);
      return { output, isRunning, engine, lastExitCode, lastDurationMs };
    });
  }, []);

  const runFile = useCallback(
    async (path: string, language: string, contents: string) => {
      const runner = pickRunnerFor(language);
      if (!runner) {
        pushEvent({
          kind: 'output',
          level: 'error',
          text: `No runner for "${language}". Supported: JS, TS, HTML, Markdown, Python.`,
          ts: Date.now()
        });
        return;
      }
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      pushEvent({
        kind: 'output',
        level: 'system',
        text: `▶ run ${path}`,
        ts: Date.now()
      });

      try {
        await runner.run({
          path,
          language,
          contents,
          onEvent: pushEvent,
          signal: ctrl.signal
        });
      } catch (err) {
        pushEvent({
          kind: 'output',
          level: 'error',
          text: err instanceof Error ? err.stack ?? err.message : String(err),
          ts: Date.now()
        });
        pushEvent({ kind: 'done', exitCode: 1, durationMs: 0, ts: Date.now() });
      }
    },
    [pushEvent]
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    setState((s) => ({ ...s, output: [] }));
  }, []);

  return { ...state, runFile, stop, clear };
}
