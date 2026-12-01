import { ContextManager } from '../context/manager.js';
import type { Session } from './types.js';
import type { SessionManager } from './manager.js';
import type { CheckpointManager } from './checkpoint.js';

/** 会话恢复：从最近检查点恢复进度与上下文。 */
export class SessionRestorer {
  constructor(
    private readonly sessionManager: SessionManager,
    private readonly checkpoints: CheckpointManager,
  ) {}

  resume(sessionId: string): Session {
    const session = this.sessionManager.get(sessionId);
    if (!session) throw new Error(`Session ${sessionId} not found`);
    if (session.status === 'completed') throw new Error('Session already completed');

    const checkpoint = this.checkpoints.getLatest(sessionId);
    if (checkpoint) {
      session.progress = checkpoint.progress;
      session.state = checkpoint.state;
      session.contextManager = new ContextManager();
      for (const msg of checkpoint.messages) {
        session.contextManager.addMessage(msg);
      }
      console.log(`Resumed from checkpoint: ${checkpoint.progress.done}/${checkpoint.progress.total} done`);
    } else {
      console.log('No checkpoint found, resuming from session state');
    }

    session.status = 'processing';
    this.sessionManager.save(session);
    return session;
  }

  rewindTo(sessionId: string, checkpointId: string): Session {
    const checkpoint = this.checkpoints.rewind(sessionId, checkpointId);
    if (!checkpoint) throw new Error('Checkpoint not found');

    const session = this.sessionManager.get(sessionId)!;
    session.progress = checkpoint.progress;
    session.state = checkpoint.state;
    session.status = 'processing';
    session.contextManager = new ContextManager();
    for (const msg of checkpoint.messages) {
      session.contextManager.addMessage(msg);
    }

    this.sessionManager.save(session);
    return session;
  }
}
