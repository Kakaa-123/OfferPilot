import Database from 'better-sqlite3';
import type { MemoryEntry, MemoryType, UserProfile } from './types.js';

export class MemoryStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        confidence REAL NOT NULL DEFAULT 0.5,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        expires_at TEXT,
        access_count INTEGER NOT NULL DEFAULT 0,
        embedding BLOB
      );

      CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type);
      CREATE INDEX IF NOT EXISTS idx_memories_key ON memories(key);
      CREATE INDEX IF NOT EXISTS idx_memories_type_key ON memories(type, key);
    `);

    // 兼容旧库：补 embedding 列
    const cols = this.db.pragma('table_info(memories)') as Array<{ name: string }>;
    if (!cols.some((c) => c.name === 'embedding')) {
      this.db.exec('ALTER TABLE memories ADD COLUMN embedding BLOB');
    }
  }

  create(type: MemoryType, key: string, value: unknown): string {
    const id = `${type}:${key}:${Date.now()}`;
    this.db.prepare(`
      INSERT INTO memories (id, type, key, value, confidence)
      VALUES (?, ?, ?, ?, 0.5)
    `).run(id, type, key, JSON.stringify(value));
    return id;
  }

  retrieve(opts: {
    type?: MemoryType;
    key?: string;
    limit?: number;
    minConfidence?: number;
  } = {}): MemoryEntry[] {
    let sql = 'SELECT * FROM memories WHERE 1=1';
    const params: unknown[] = [];

    if (opts.type) {
      sql += ' AND type = ?';
      params.push(opts.type);
    }
    if (opts.key) {
      sql += ' AND key LIKE ?';
      params.push(`%${opts.key}%`);
    }
    if (opts.minConfidence) {
      sql += ' AND confidence >= ?';
      params.push(opts.minConfidence);
    }
    sql += " AND (expires_at IS NULL OR expires_at > datetime('now'))";
    sql += ' ORDER BY confidence DESC, updated_at DESC';

    if (opts.limit) {
      sql += ' LIMIT ?';
      params.push(opts.limit);
    }

    const rows = this.db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

    for (const row of rows) {
      this.db.prepare('UPDATE memories SET access_count = access_count + 1 WHERE id = ?')
        .run(row.id as string);
    }

    return rows.map((r) => this.rowToEntry(r));
  }

  update(id: string, value: unknown, boostConfidence?: boolean): void {
    const updates: string[] = ['value = ?', 'updated_at = datetime("now")'];
    const params: unknown[] = [JSON.stringify(value)];

    if (boostConfidence) {
      updates.push('confidence = MIN(1.0, confidence + 0.1)');
    }

    this.db.prepare(`UPDATE memories SET ${updates.join(', ')} WHERE id = ?`)
      .run(...params, id);
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM memories WHERE id = ?').run(id);
  }

  deleteAll(type?: MemoryType): void {
    if (type) {
      this.db.prepare('DELETE FROM memories WHERE type = ?').run(type);
    } else {
      this.db.prepare('DELETE FROM memories').run();
    }
  }

  getProfile(): UserProfile {
    const entries = this.retrieve({ type: 'user_profile' });
    const profile: UserProfile = {};
    for (const entry of entries) {
      Object.assign(profile, entry.value);
    }
    return profile;
  }

  updateProfile(patch: Partial<UserProfile>): void {
    const existing = this.retrieve({ type: 'user_profile', key: 'main' });
    if (existing.length > 0) {
      const merged = { ...(existing[0].value as UserProfile), ...patch };
      this.update(existing[0].id, merged, true);
    } else {
      this.create('user_profile', 'main', patch);
    }
  }

  evictExpired(): number {
    const result = this.db.prepare(
      "DELETE FROM memories WHERE expires_at IS NOT NULL AND expires_at <= datetime('now')"
    ).run();
    return result.changes;
  }

  setEmbedding(id: string, vector: number[]): void {
    const buf = Buffer.alloc(vector.length * 4);
    for (let i = 0; i < vector.length; i++) buf.writeFloatLE(vector[i], i * 4);
    this.db.prepare('UPDATE memories SET embedding = ? WHERE id = ?').run(buf, id);
  }

  getEmbedded(type?: MemoryType): Array<{ entry: MemoryEntry; vector: number[] }> {
    let sql = 'SELECT * FROM memories WHERE embedding IS NOT NULL';
    const params: unknown[] = [];
    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }
    const rows = this.db.prepare(sql).all(...params) as Array<Record<string, unknown> & { embedding: Buffer }>;
    return rows.map((row) => ({
      entry: this.rowToEntry(row),
      vector: this.deserializeVector(row.embedding),
    }));
  }

  private deserializeVector(buf: Buffer): number[] {
    const v: number[] = [];
    for (let i = 0; i < buf.length; i += 4) v.push(buf.readFloatLE(i));
    return v;
  }

  getStats(): { total: number; byType: Record<string, number> } {
    const total = (this.db.prepare('SELECT COUNT(*) as c FROM memories').get() as { c: number }).c;
    const rows = this.db.prepare('SELECT type, COUNT(*) as c FROM memories GROUP BY type')
      .all() as Array<{ type: string; c: number }>;
    const byType: Record<string, number> = {};
    for (const r of rows) byType[r.type] = r.c;
    return { total, byType };
  }

  private rowToEntry(row: Record<string, unknown>): MemoryEntry {
    return {
      id: row.id as string,
      type: row.type as MemoryType,
      key: row.key as string,
      value: JSON.parse(row.value as string),
      confidence: row.confidence as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      expiresAt: row.expires_at as string | undefined,
      accessCount: row.access_count as number,
    };
  }
}
