import type { Hook, HookContext, HookOutcome } from '../types.js';
import type { AuditLogger } from '../../permission/audit.js';

export function createAuditLogHook(logger: AuditLogger): Hook {
  return {
    name: 'audit-log',
    timing: 'post-tool',
    priority: 10,
    enabled: true,

    async execute(ctx: HookContext): Promise<HookOutcome> {
      logger.logToolExecution({
        sessionId: ctx.session.id,
        toolName: ctx.toolCall.name,
        inputSummary: JSON.stringify(ctx.toolCall.input).slice(0, 200),
        outputSummary: ctx.result ? JSON.stringify(ctx.result.output).slice(0, 200) : 'no result',
        success: ctx.result?.success ?? false,
        timestamp: new Date().toISOString(),
      });
      return { action: 'continue' };
    },
  };
}
