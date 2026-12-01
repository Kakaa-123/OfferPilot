import type { Hook, HookContext, HookOutcome } from '../types.js';
import type { PermissionGate } from '../../permission/gate.js';

export function createPermissionCheckHook(gate: PermissionGate): Hook {
  return {
    name: 'permission-check',
    timing: 'pre-tool',
    priority: 10,
    enabled: true,

    async execute(ctx: HookContext): Promise<HookOutcome> {
      const decision = await gate.checkTool(
        { name: ctx.toolCall.name, input: ctx.toolCall.input },
        ctx.session.id,
      );

      if (!decision.allowed) {
        return { action: 'block', reason: `Permission denied: ${decision.rule.reason}` };
      }

      ctx.metadata.set('permissionDecision', decision);
      return { action: 'continue' };
    },
  };
}
