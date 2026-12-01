import type { Hook, HookContext, HookOutcome } from '../types.js';
import type { TokenBudget } from '../../query-engine/token-counter.js';

export function createBudgetCheckHook(tokenBudget: TokenBudget): Hook {
  return {
    name: 'budget-check',
    timing: 'pre-tool',
    priority: 30,
    enabled: true,

    async execute(ctx: HookContext): Promise<HookOutcome> {
      if (tokenBudget.remainingTokens <= 0) {
        return { action: 'block', reason: 'Budget exceeded. Use /config to increase limit.' };
      }
      return { action: 'continue' };
    },
  };
}
