import type { Hook, HookContext, HookOutcome } from '../types.js';

export const progressUpdateHook: Hook = {
  name: 'progress-update',
  timing: 'post-tool',
  priority: 40,
  enabled: true,

  async execute(ctx: HookContext): Promise<HookOutcome> {
    // 完成一道题的诊断后更新进度
    if (ctx.toolCall.name === 'diagnose_answer' && ctx.result?.success) {
      const { done, total } = ctx.session.progress;
      ctx.session.progress = {
        ...ctx.session.progress,
        done: done + 1,
        current: done + 2,
        phase: `诊断中 (${done + 1}/${total})`,
      };
    }
    return { action: 'continue' };
  },
};
