import type { Hook, HookContext, HookOutcome, HookTiming } from './types.js';

export class HookPipeline {
  private hooks: Hook[] = [];

  register(hook: Hook): void {
    this.hooks.push(hook);
    this.hooks.sort((a, b) => a.priority - b.priority);
  }

  unregister(name: string): void {
    this.hooks = this.hooks.filter((h) => h.name !== name);
  }

  enable(name: string): void {
    const hook = this.hooks.find((h) => h.name === name);
    if (hook) hook.enabled = true;
  }

  disable(name: string): void {
    const hook = this.hooks.find((h) => h.name === name);
    if (hook) hook.enabled = false;
  }

  async runPre(ctx: HookContext): Promise<HookOutcome> {
    return this.run('pre-tool', ctx);
  }

  async runPost(ctx: HookContext): Promise<HookOutcome> {
    return this.run('post-tool', ctx);
  }

  private async run(timing: HookTiming, ctx: HookContext): Promise<HookOutcome> {
    const applicable = this.hooks.filter((h) => h.timing === timing && h.enabled);

    for (const hook of applicable) {
      try {
        const outcome = await hook.execute(ctx);

        switch (outcome.action) {
          case 'continue':
            break;
          case 'modify_input':
            ctx.toolCall.input = outcome.input;
            break;
          case 'modify_result':
            ctx.result = outcome.result;
            break;
          case 'block':
            return outcome; // 立即终止管线
          case 'skip':
            return { action: 'continue' }; // 跳过剩余 hooks
        }
      } catch (err) {
        // Hook 自身报错不阻断主流程
        console.error(`Hook "${hook.name}" error: ${err}`);
      }
    }

    return { action: 'continue' };
  }

  list(): Array<{ name: string; timing: HookTiming; priority: number; enabled: boolean }> {
    return this.hooks.map((h) => ({
      name: h.name,
      timing: h.timing,
      priority: h.priority,
      enabled: h.enabled,
    }));
  }
}
