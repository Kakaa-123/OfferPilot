import type { Hook, HookContext, HookOutcome } from '../types.js';
import type { Compressor } from '../../context/compressor.js';

export function createResultCompressHook(compressor: Compressor, maxTokens = 1000): Hook {
  return {
    name: 'result-compress',
    timing: 'post-tool',
    priority: 20,
    enabled: true,

    async execute(ctx: HookContext): Promise<HookOutcome> {
      if (!ctx.result?.output) return { action: 'continue' };

      const estimated = Math.ceil(ctx.result.output.length / 4); // 粗估 tokens
      if (estimated <= maxTokens) return { action: 'continue' };

      const compressed = compressor.compressToolOutput(ctx.result.output, maxTokens);
      return { action: 'modify_result', result: { ...ctx.result, output: compressed } };
    },
  };
}
