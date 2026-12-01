import type { Command } from '../types.js';
import type { TokenBudget } from '../../query-engine/token-counter.js';

export function createBudgetCommand(tokenBudget: TokenBudget): Command {
  return {
    name: 'budget',
    aliases: [],
    description: '查看 token 预算',
    args: [],
    examples: ['/budget'],

    async execute() {
      return { output: `Token 预算: 已用 ${tokenBudget.usedTokens} / 上限 ${tokenBudget.maxTokens}（剩余 ${tokenBudget.remainingTokens}）` };
    },
  };
}
