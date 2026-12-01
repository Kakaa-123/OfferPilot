/**
 * 令牌桶限流：以恒定速率补充令牌，调用前消费。
 * acquire 会等待到有足够令牌；tryAcquire 立即返回，不等待。
 */
export class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private readonly capacity: number,
    private readonly refillPerSecond: number,
    tokens?: number,
  ) {
    this.tokens = tokens ?? capacity;
    this.lastRefill = Date.now();
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillPerSecond);
    this.lastRefill = now;
  }

  async acquire(count = 1): Promise<void> {
    // 等待直到有足够令牌，不抛错；超时由外部 context 负责取消。
    for (;;) {
      this.refill();
      if (this.tokens >= count) {
        this.tokens -= count;
        return;
      }
      const waitMs = Math.max(1, Math.ceil(((count - this.tokens) / this.refillPerSecond) * 1000));
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  tryAcquire(count = 1): boolean {
    this.refill();
    if (this.tokens < count) return false;
    this.tokens -= count;
    return true;
  }
}
