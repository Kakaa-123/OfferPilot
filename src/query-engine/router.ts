import type { LLMProvider } from './types.js';

export interface ProviderConfig {
  provider: LLMProvider;
  models: string[];
  defaultModel: string;
}

export class ProviderRouter {
  private configs: ProviderConfig[] = [];
  private modelMap = new Map<string, LLMProvider>();

  register(config: ProviderConfig): void {
    this.configs.push(config);
    for (const model of config.models) {
      this.modelMap.set(model, config.provider);
    }
  }

  resolve(modelOrProvider?: string): { provider: LLMProvider; model: string } {
    if (modelOrProvider) {
      const byModel = this.modelMap.get(modelOrProvider);
      if (byModel) {
        return { provider: byModel, model: modelOrProvider };
      }

      const byName = this.configs.find((c) => c.provider.name === modelOrProvider);
      if (byName) {
        return { provider: byName.provider, model: byName.defaultModel };
      }
    }

    if (this.configs.length === 0) {
      throw new Error('No providers registered. Configure at least one LLM provider.');
    }

    const first = this.configs[0];
    return { provider: first.provider, model: first.defaultModel };
  }

  listProviders(): string[] {
    return this.configs.map((c) => c.provider.name);
  }
}

// === 按任务路由（作者 03 篇的 ModelRouter） ===

export interface RouteRule {
  task: string;
  provider: string;
  model: string;
  reason: string;
}

export const DEFAULT_ROUTES: RouteRule[] = [
  { task: 'diagnose_content', provider: 'claude', model: 'claude-sonnet-4-20250514', reason: '需要深度分析能力' },
  { task: 'diagnose_expression', provider: 'claude', model: 'claude-sonnet-4-20250514', reason: '需要语言理解能力' },
  { task: 'generate_report', provider: 'claude', model: 'claude-sonnet-4-20250514', reason: '长文本生成' },
  { task: 'knowledge_summary', provider: 'deepseek', model: 'deepseek-chat', reason: '轻量摘要，成本低' },
  { task: 'split_qa', provider: 'deepseek', model: 'deepseek-chat', reason: '结构化拆分，简单任务' },
  { task: 'cross_validate', provider: 'openai', model: 'gpt-4o', reason: '多模型交叉验证' },
  { task: 'embedding', provider: 'openai', model: 'text-embedding-3-small', reason: '向量化' },
];

export class ModelRouter {
  private rules: RouteRule[];

  constructor(rules?: RouteRule[]) {
    this.rules = rules ?? DEFAULT_ROUTES;
  }

  resolve(task: string): { provider: string; model: string } {
    const rule = this.rules.find((r) => r.task === task);
    if (!rule) return { provider: 'claude', model: 'claude-sonnet-4-20250514' };
    return { provider: rule.provider, model: rule.model };
  }
}
