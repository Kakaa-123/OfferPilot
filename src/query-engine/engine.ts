import type { LLMProvider, ParsedResponse, QueryParams, StreamEvent } from './types.js';
import { ProviderRouter, type ProviderConfig } from './router.js';
import { StreamCollector } from './stream.js';
import { withRetry, type RetryOptions } from './retry.js';
import { ResponseCache } from './cache.js';
import { TokenBucket } from './rate-limiter.js';

export interface QueryEngineOptions {
  providers: ProviderConfig[];
  defaultProvider?: string;
  retry?: RetryOptions;
  cache?: ResponseCache<ParsedResponse>;
  rateLimiter?: TokenBucket;
}

export class QueryEngine {
  private router = new ProviderRouter();
  private retryOpts: RetryOptions;
  private cache?: ResponseCache<ParsedResponse>;
  private rateLimiter?: TokenBucket;

  constructor(opts: QueryEngineOptions) {
    for (const config of opts.providers) {
      this.router.register(config);
    }
    this.retryOpts = opts.retry ?? {};
    this.cache = opts.cache;
    this.rateLimiter = opts.rateLimiter;
  }

  async query(params: QueryParams): Promise<ParsedResponse> {
    const { provider, model } = this.router.resolve(params.model);

    const cache = this.cache;
    const cacheKey =
      cache && params.useCache
        ? cache.key({
            model,
            messages: params.messages,
            tools: params.tools,
            systemPrompt: params.systemPrompt,
            temperature: params.temperature,
            maxTokens: params.maxTokens,
          })
        : undefined;

    if (cacheKey) {
      const hit = cache!.get(cacheKey);
      if (hit) return hit;
    }

    if (this.rateLimiter) {
      await this.rateLimiter.acquire();
    }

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

    if (cacheKey) {
      cache!.set(cacheKey, result);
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
}
