import type { TokenUsage } from './types.js';

export interface TokenBudgetInput {
  maxInputTokens: number;
  maxOutputTokens: number;
  maxTotalCost: number; // 美元
}

export interface TokenBudgetState {
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  requests: number;
}

/** 成本感知的 token 预算追踪（按 provider 计价）。 */
export class TokenCounter {
  private maxInputTokens: number;
  private maxOutputTokens: number;
  private maxTotalCost: number;
  private spent: TokenBudgetState = { inputTokens: 0, outputTokens: 0, totalCost: 0, requests: 0 };

  constructor(budget: Partial<TokenBudgetInput> = {}) {
    this.maxInputTokens = budget.maxInputTokens ?? 500_000;
    this.maxOutputTokens = budget.maxOutputTokens ?? 100_000;
    this.maxTotalCost = budget.maxTotalCost ?? 1.0;
  }

  record(usage: TokenUsage, provider: string): void {
    this.spent.inputTokens += usage.inputTokens;
    this.spent.outputTokens += usage.outputTokens;
    this.spent.totalCost += this.calculateCost(usage, provider);
    this.spent.requests += 1;
  }

  checkBudget(): { ok: boolean; reason?: string } {
    if (this.spent.totalCost >= this.maxTotalCost) {
      return { ok: false, reason: `Cost limit reached: $${this.spent.totalCost.toFixed(4)}` };
    }
    if (this.spent.inputTokens >= this.maxInputTokens) {
      return { ok: false, reason: 'Input token limit reached' };
    }
    if (this.spent.outputTokens >= this.maxOutputTokens) {
      return { ok: false, reason: 'Output token limit reached' };
    }
    return { ok: true };
  }

  getSummary(): string {
    const { spent } = this;
    return `Requests: ${spent.requests} | Tokens: ${spent.inputTokens}in + ${spent.outputTokens}out | Cost: $${spent.totalCost.toFixed(4)}`;
  }

  getSpent(): TokenBudgetState {
    return { ...this.spent };
  }

  private calculateCost(usage: TokenUsage, provider: string): number {
    const pricing: Record<string, { input: number; output: number }> = {
      claude: { input: 3.0 / 1_000_000, output: 15.0 / 1_000_000 },
      openai: { input: 2.5 / 1_000_000, output: 10.0 / 1_000_000 },
      deepseek: { input: 0.27 / 1_000_000, output: 1.1 / 1_000_000 },
    };
    const p = pricing[provider] ?? pricing.claude;
    return usage.inputTokens * p.input + usage.outputTokens * p.output;
  }
}

// === 兼容保留：简单的 token 预算（hooks / command 使用） ===
export interface TokenBudgetResult {
  allowed: boolean;
  estimatedTokens: number;
  remainingTokens: number;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}

export function estimateMessagesTokens(messages: { content?: string }[]): number {
  return messages.reduce((sum, message) => sum + estimateTokens(message.content ?? ''), 0);
}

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

  reset(): void {
    this.used = 0;
  }
}
