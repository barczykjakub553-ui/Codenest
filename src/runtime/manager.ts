import type { OutputEvent, Runner } from './types';
import { jsRunner } from './jsRunner';
import { htmlRunner } from './htmlRunner';
import { markdownRunner } from './markdownRunner';
import { pyRunner } from './pyRunner';

export const ALL_RUNNERS: Runner[] = [jsRunner, htmlRunner, markdownRunner, pyRunner];

export function pickRunnerFor(language: string): Runner | null {
  return ALL_RUNNERS.find((r) => r.canRun(language)) ?? null;
}

export type { OutputEvent };
