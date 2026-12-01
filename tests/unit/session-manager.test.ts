import { describe, it, expect } from 'vitest';
import { SessionManager } from '../../src/session/manager.js';
import { CheckpointManager } from '../../src/session/checkpoint.js';
import { SessionRestorer } from '../../src/session/rewind.js';
import { canTransition } from '../../src/session/state.js';

describe('SessionManager', () => {
  it('creates a session in created status', () => {
    const mgr = new SessionManager(':memory:');
    const session = mgr.create();
    expect(session.id).toBeTruthy();
    expect(session.status).toBe('created');
    expect(session.contextManager).toBeTruthy();
  });

  it('updates status and persists', () => {
    const mgr = new SessionManager(':memory:');
    const s = mgr.create();
    mgr.updateStatus(s.id, 'processing');
    mgr.updateStatus(s.id, 'completed');
    expect(mgr.get(s.id)!.status).toBe('completed');
  });

  it('updates progress and state', () => {
    const mgr = new SessionManager(':memory:');
    const s = mgr.create();
    mgr.updateProgress(s.id, 3, 10, '诊断中');
    mgr.updateState(s.id, { mode: 'diagnose' });
    const loaded = mgr.get(s.id)!;
    expect(loaded.progress.done).toBe(3);
    expect(loaded.state.mode).toBe('diagnose');
  });

  it('enforces state machine transitions', () => {
    expect(canTransition('created', 'processing')).toBe(true);
    expect(canTransition('created', 'completed')).toBe(false);
    expect(canTransition('processing', 'paused')).toBe(true);
    expect(canTransition('completed', 'processing')).toBe(false);
  });

  it('checkpoints and restores via restorer', () => {
    const mgr = new SessionManager(':memory:');
    const cpMgr = new CheckpointManager(mgr.database, 5);
    const s = mgr.create();
    mgr.updateStatus(s.id, 'processing');
    mgr.updateProgress(s.id, 5, 10, '诊断中');

    cpMgr.create(s, [{ role: 'user', content: 'hello' }]);
    const latest = cpMgr.getLatest(s.id);
    expect(latest).toBeTruthy();
    expect(latest!.progress.done).toBe(5);

    const restorer = new SessionRestorer(mgr, cpMgr);
    const restored = restorer.rewindTo(s.id, latest!.id);
    expect(restored.progress.done).toBe(5);
    expect(restored.status).toBe('processing');
  });
});
