import type { ToolResult } from '../tools/types.js';
import type { Hook, HookContext, HookStage } from './types.js';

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

  list(): Array<{ name: string; stage: HookStage; priority: number; enabled: boolean }> {
    return this.hooks.map((h) => ({ name: h.name, stage: h.stage, priority: h.priority, enabled: h.enabled !== false }));
  }

  async runPreTool(
    ctx: Omit<HookContext, 'result'>,
  ): Promise<{ proceed: boolean; input: Record<string, unknown>; reason?: string }> {
    const preHooks = this.hooks.filter((h) => h.stage === 'pre-tool' && h.enabled !== false);
    let currentInput = { ...ctx.input };

    for (const hook of preHooks) {
      let result;
      try {
        result = await hook.execute({ ...ctx, input: currentInput });
      } catch (err) {
        // Hook 自身报错不应阻断主流程
        console.error(`Hook "${hook.name}" error: ${(err as Error).message}`);
        continue;
      }

      if (result.action === 'skip' || result.action === 'block') {
        return { proceed: false, input: currentInput, reason: result.reason ?? `blocked by ${hook.name}` };
      }
      if (result.action === 'modify' && result.modifiedInput) {
        currentInput = result.modifiedInput;
      }
    }

    return { proceed: true, input: currentInput };
  }

  async runPostTool(ctx: HookContext): Promise<ToolResult> {
    const postHooks = this.hooks.filter((h) => h.stage === 'post-tool' && h.enabled !== false);
    let currentResult = ctx.result!;

    for (const hook of postHooks) {
      let hookResult;
      try {
        hookResult = await hook.execute({ ...ctx, result: currentResult });
      } catch (err) {
        console.error(`Hook "${hook.name}" error: ${(err as Error).message}`);
        continue;
      }

      if (hookResult.action === 'block' || hookResult.action === 'skip') {
        break;
      }
      if (hookResult.action === 'modify' && hookResult.modifiedResult) {
        currentResult = hookResult.modifiedResult;
      }
    }

    return currentResult;
  }

  getHooks(stage?: HookStage): Hook[] {
    if (!stage) return this.hooks;
    return this.hooks.filter((h) => h.stage === stage);
  }
}
