import type { Command } from '../types.js';
import type { HookPipeline } from '../../hooks/pipeline.js';

export function createHooksCommand(hookPipeline: HookPipeline): Command {
  return {
    name: 'hooks',
    aliases: [],
    description: '查看 hook 状态',
    args: [],
    examples: ['/hooks'],

    async execute() {
      const hooks = hookPipeline.list();
      if (hooks.length === 0) return { output: '未注册任何 hook。' };

      const lines = hooks.map((h) => `  ${h.enabled ? '✓' : '✗'} ${h.timing.padEnd(10)} [${String(h.priority).padStart(2)}] ${h.name}`);
      return { output: ['Hook 状态:', ...lines].join('\n') };
    },
  };
}
