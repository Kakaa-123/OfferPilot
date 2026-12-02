import type { Hook, HookContext, HookOutcome } from '../types.js';
import type { MemoryTriggers } from '../../memory/triggers.js';

export function createMemoryTriggerHook(triggers: MemoryTriggers): Hook {
  return {
    name: 'memory-trigger',
    timing: 'post-tool',
    priority: 30,
    enabled: true,

    async execute(ctx: HookContext): Promise<HookOutcome> {
      // 只在特定 tool 完成后触发记忆写入
      if (ctx.toolCall.name === 'diagnose_answer' && ctx.result?.success) {
        const question = String(ctx.toolCall.input.question ?? '');
        const dimension = String(ctx.metadata.get('currentDimension') ?? '');
        const overallScore = ctx.metadata.get('diagnosisScore');
        const keyMissing = ctx.metadata.get('diagnosisKeyMissing');

        if (typeof overallScore === 'number') {
          await triggers.afterSingleQuestion(
            question,
            { overallScore, keyMissing: Array.isArray(keyMissing) ? keyMissing.map(String) : [] },
            dimension,
          );
        }
      }
      return { action: 'continue' };
    },
  };
}
