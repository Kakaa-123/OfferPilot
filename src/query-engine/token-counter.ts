export interface TokenBudgetResult {
  allowed: boolean;
  estimatedTokens: number;
  remainingTokens: number;
}

/** 粗估 token：约 3.5 字符 ≈ 1 token（中文与代码会偏差，仅作预算护栏）。 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}

export function estimateMessagesTokens(messages: { content?: string }[]): number {
  return messages.reduce((sum, message) => sum + estimateTokens(message.content ?? ''), 0);
}

/** 累进式 token 预算：每次调用前 check、确认后 consume。 */
export class TokenBudget {
  private used = 0;

  constructor(private readonly limit: number) {}

  get usedTokens(): number {
    return this.used;
  }

  get maxTokens(): number {
    return this.limit;
  }

  get remainingTokens(): number {
    return Math.max(0, this.limit - this.used);
  }

  check(tokens: number): TokenBudgetResult {
    return {
      allowed: this.used + tokens <= this.limit,
      estimatedTokens: tokens,
      remainingTokens: Math.max(0, this.limit - this.used - tokens),
    };
  }

  consume(tokens: number): void {
    this.used += tokens;
  }
}
