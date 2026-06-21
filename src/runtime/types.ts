export type OutputLevel = 'log' | 'info' | 'warn' | 'error' | 'system' | 'result';

export type OutputEvent =
  | { kind: 'output'; level: OutputLevel; text: string; ts: number }
  | { kind: 'started'; engine: string; ts: number }
  | { kind: 'done'; exitCode: number; durationMs: number; ts: number }
  | { kind: 'cleared'; ts: number };

export type RunnableLanguage =
  | 'javascript'
  | 'typescript'
  | 'html'
  | 'markdown'
  | 'python';

export type Runner = {
  engine: string;
  canRun(language: string): boolean;
  run(opts: {
    path: string;
    language: string;
    contents: string;
    onEvent: (e: OutputEvent) => void;
    signal: AbortSignal;
  }): Promise<void>;
};

export function pickRunner(language: string, runners: Runner[]): Runner | null {
  return runners.find((r) => r.canRun(language)) ?? null;
}

export function isRunnable(language: string): boolean {
  return ['javascript', 'typescript', 'html', 'markdown', 'python'].includes(language);
}
