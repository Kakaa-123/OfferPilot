import type { Hook, HookContext, HookOutcome } from '../types.js';

export const inputSanitizeHook: Hook = {
  name: 'input-sanitize',
  timing: 'pre-tool',
  priority: 20,
  enabled: true,

  async execute(ctx: HookContext): Promise<HookOutcome> {
    const sanitized = { ...ctx.toolCall.input };
    let modified = false;

    for (const [key, value] of Object.entries(sanitized)) {
      if (typeof value === 'string') {
        const phoneRedacted = value.replace(/1[3-9]\d{9}/g, '***PHONE***');
        const emailRedacted = phoneRedacted.replace(/[\w.-]+@[\w.-]+\.\w+/g, '***EMAIL***');

        if (emailRedacted !== value) {
          sanitized[key] = emailRedacted;
          modified = true;
        }
      }
    }

    if (modified) {
      return { action: 'modify_input', input: sanitized };
    }
    return { action: 'continue' };
  },
};
