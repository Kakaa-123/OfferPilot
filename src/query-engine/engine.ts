import type { LLMProvider, ParsedResponse, QueryParams, StreamEvent } from './types.js';
import { ProviderRouter, ModelRouter, type ProviderConfig } from './router.js';
import { StreamCollector } from './stream.js';
import { withRetry, type RetryOptions } from './retry.js';
import { QueryEngineError } from './errors.js';
import { QueryCache } from './cache.js';
import { TokenBucketLimiter } from './rate-limiter.js';
import { TokenCounter, type TokenBudgetInput } from './token-counter.js';

export interface QueryEngineOptions {
  providers: ProviderConfig[];
  retry?: RetryOptions;
  cachePath?: string;
  cacheTtlSeconds?: number;
  rateLimit?: number;
  refillRate?: number;
  budget?: Partial<TokenBudgetInput>;
}

export class QueryEngine {
  private router = new ProviderRouter();
  private taskRouter = new ModelRouter();
  private retryOpts: RetryOptions;
  private cache?: QueryCache;
  private cacheTtl: number;
  private rateLimiter: TokenBucketLimiter;
  private tokenCounter: TokenCounter;

  constructor(opts: QueryEngineOptions) {
    for (const config of opts.providers) {
      this.router.register(config);
    }
    this.retryOpts = opts.retry ?? {};
    this.cache = opts.cachePath ? new QueryCache(opts.cachePath) : undefined;
    this.cacheTtl = opts.cacheTtlSeconds ?? 3600;
    this.rateLimiter = new TokenBucketLimiter(opts.rateLimit ?? 10, opts.refillRate ?? 2);
    this.tokenCounter = new TokenCounter(opts.budget);
  }

  async query(params: QueryParams): Promise<ParsedResponse> {
    // 1. 预算检查
    const budgetCheck = this.tokenCounter.checkBudget();
    if (!budgetCheck.ok) {
      throw new QueryEngineError(budgetCheck.reason ?? 'budget exceeded', 'rate_limit', false);
    }

    // 2. 路由选择
    let resolved: { provider: LLMProvider; model: string };
    if (params.task) {
      const route = this.taskRouter.resolve(params.task);
      const byName = this.router.resolve(route.provider);
      resolved = { provider: byName.provider, model: route.model };
    } else {
      resolved = this.router.resolve(params.model);
    }
    const { provider, model } = resolved;

    // 3. 缓存检查
    const streamParams = {
      model,
      messages: params.messages,
      tools: params.tools,
      maxTokens: params.maxTokens,
      temperature: params.temperature,
      systemPrompt: params.systemPrompt,
    };
    let cacheKey: string | undefined;
    if (this.cache && params.useCache !== false) {
      cacheKey = this.cache.generateKey(streamParams);
      const hit = this.cache.get(cacheKey);
      if (hit) return hit;
    }

    // 4. 限流等待
    await this.rateLimiter.acquire();

    // 5. 带重试的模型调用
    const result = await withRetry(async () => {
      const collector = new StreamCollector();
      const stream = provider.stream({
        model,
        messages: params.messages,
        tools: params.tools,
        maxTokens: params.maxTokens,
        temperature: params.temperature,
        systemPrompt: params.systemPrompt,
        abortSignal: params.abortSignal,
      });

      for await (const event of stream) {
        collector.feed(event);
        if (event.type === 'text_delta' && params.onTextDelta) {
          params.onTextDelta(event.content);
        } else if (event.type === 'thinking_delta' && params.onThinkingDelta) {
          params.onThinkingDelta(event.content);
        }
      }

      return collector.result();
    }, this.retryOpts);

    // 6. 记录 token 消耗
    this.tokenCounter.record(result.usage, provider.name);

    // 7. 写入缓存
    if (cacheKey && this.cache && result.type === 'text') {
      this.cache.set(cacheKey, result, params.cacheTtl ?? this.cacheTtl);
    }

    return result;
  }

  async *streamRaw(params: QueryParams): AsyncIterable<StreamEvent> {
    const { provider, model } = this.router.resolve(params.model);
    const stream = provider.stream({
      model,
      messages: params.messages,
      tools: params.tools,
      maxTokens: params.maxTokens,
      temperature: params.temperature,
      systemPrompt: params.systemPrompt,
      abortSignal: params.abortSignal,
    });
    for await (const event of stream) {
      yield event;
    }
  }

  async countTokens(params: Pick<QueryParams, 'model' | 'messages' | 'tools'>): Promise<number> {
    const { provider, model } = this.router.resolve(params.model);
    return provider.countTokens(params.messages, params.tools, model);
  }

  listProviders(): string[] {
    return this.router.listProviders();
  }

  getUsageSummary(): string {
    return this.tokenCounter.getSummary();
  }
}
