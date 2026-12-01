import type { ContextConfig } from './types.js';

/** Token 预算追踪：按 ContextConfig 的总窗口上限做累进扣减。 */
export class TokenBudget {
  private used = 0;

  constructor(private readonly config: ContextConfig) {}

  get maxTokens(): number {
    return this.config.maxTotalTokens;
  }

  get usedTokens(): number {
    return this.used;
  }

  get remainingTokens(): number {
    return Math.max(0, this.config.maxTotalTokens - this.used);
  }

  check(tokens: number): { ok: boolean; remaining: number } {
    return { ok: this.used + tokens <= this.config.maxTotalTokens, remaining: this.remainingTokens };
  }

  consume(tokens: number): void {
    this.used += tokens;
  }

  reset(): void {
    this.used = 0;
  }
}
