type WorkerInbound = { code: string; path: string };
type OutLevel = 'log' | 'info' | 'warn' | 'error' | 'system' | 'result';
type WorkerOutbound =
  | { type: 'output'; level: OutLevel; text: string }
  | { type: 'done'; exitCode: number; durationMs: number };

function stringify(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v instanceof Error) return v.stack ?? v.message;
  if (typeof v === 'function') return v.toString();
  if (typeof v === 'symbol' || typeof v === 'bigint') return v.toString();
  try {
    return JSON.stringify(v, (_, val) => (typeof val === 'bigint' ? val.toString() + 'n' : val), 2);
  } catch {
    return String(v);
  }
}

function joinArgs(args: unknown[]): string {
  return args.map(stringify).join(' ');
}

const post = (msg: WorkerOutbound) => self.postMessage(msg);

self.onmessage = async (event: MessageEvent<WorkerInbound>) => {
  const { code } = event.data;

  console.log = (...a: unknown[]) => post({ type: 'output', level: 'log', text: joinArgs(a) });
  console.info = (...a: unknown[]) => post({ type: 'output', level: 'info', text: joinArgs(a) });
  console.warn = (...a: unknown[]) => post({ type: 'output', level: 'warn', text: joinArgs(a) });
  console.error = (...a: unknown[]) => post({ type: 'output', level: 'error', text: joinArgs(a) });
  console.debug = (...a: unknown[]) => post({ type: 'output', level: 'log', text: joinArgs(a) });

  self.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
    post({ type: 'output', level: 'error', text: 'Unhandled rejection: ' + stringify(e.reason) });
  });

  const start = performance.now();
  let url: string | null = null;
  try {
    const blob = new Blob([code], { type: 'text/javascript' });
    url = URL.createObjectURL(blob);
    await import(/* @vite-ignore */ url);
    post({ type: 'done', exitCode: 0, durationMs: performance.now() - start });
  } catch (err) {
    post({ type: 'output', level: 'error', text: stringify(err) });
    post({ type: 'done', exitCode: 1, durationMs: performance.now() - start });
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
};

export {};
