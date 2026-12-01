import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { Message } from '../query-engine/types.js';
import type { Session, SessionCheckpoint } from './types.js';

/** 检查点管理：每 N 题保存一个可回滚快照。 */
export class CheckpointManager {
  private readonly checkpointInterval: number;

  constructor(private readonly db: Database.Database, interval = 5) {
    this.checkpointInterval = interval;
  }

  shouldCheckpoint(session: Session): boolean {
    return session.progress.done > 0 && session.progress.done % this.checkpointInterval === 0;
  }

  create(session: Session, messages: Message[]): string {
    const id = randomUUID();
    this.db.prepare(`
      INSERT INTO checkpoints (id, session_id, progress, state, messages, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(
      id,
      session.id,
      JSON.stringify(session.progress),
      JSON.stringify(session.state),
      JSON.stringify(messages),
    );
    return id;
  }

  list(sessionId: string): SessionCheckpoint[] {
    return (this.db.prepare(
      'SELECT * FROM checkpoints WHERE session_id = ? ORDER BY created_at',
    ).all(sessionId) as Array<Record<string, unknown>>).map((row) => this.rowToCheckpoint(row));
  }

  getLatest(sessionId: string): SessionCheckpoint | null {
    const row = this.db.prepare(
      'SELECT * FROM checkpoints WHERE session_id = ? ORDER BY created_at DESC LIMIT 1',
    ).get(sessionId) as Record<string, unknown> | undefined;
    return row ? this.rowToCheckpoint(row) : null;
  }

  rewind(sessionId: string, checkpointId: string): SessionCheckpoint | null {
    const checkpoint = this.db.prepare(
      'SELECT * FROM checkpoints WHERE id = ? AND session_id = ?',
    ).get(checkpointId, sessionId) as Record<string, unknown> | undefined;
    if (!checkpoint) return null;

    this.db.prepare(
      'DELETE FROM checkpoints WHERE session_id = ? AND created_at > ?',
    ).run(sessionId, checkpoint.created_at as string);

    return this.rowToCheckpoint(checkpoint);
  }

  private rowToCheckpoint(row: Record<string, unknown>): SessionCheckpoint {
    return {
      id: row.id as string,
      sessionId: row.session_id as string,
      progress: JSON.parse(row.progress as string),
      state: JSON.parse(row.state as string),
      messages: JSON.parse(row.messages as string),
      createdAt: row.created_at as string,
    };
  }
}
