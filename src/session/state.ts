import type { SessionStatus } from './types.js';

const TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  created: ['processing'],
  processing: ['paused', 'completed', 'failed'],
  paused: ['processing'],
  completed: [],
  failed: ['created'],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export const SESSION_STATUSES: SessionStatus[] = ['created', 'processing', 'paused', 'completed', 'failed'];
