import { createHash } from 'node:crypto';

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * 精确匹配缓存：以「模型 + 消息 + 工具 + 参数」的哈希作为键，
 * 相同请求直接复用上一次结果，避免重复调用模型。
 */
export class ResponseCache<T = unknown> {
  private store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly ttlMs = 5 * 60 * 1000,
    private readonly maxEntries = 1000,
  ) {}

  key(input: unknown): string {
    return createHash('sha256').update(JSON.stringify(input)).digest('hex');
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.size >= this.maxEntries) {
      const first = this.store.keys().next().value;
      if (first !== undefined) this.store.delete(first);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  invalidate(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}
