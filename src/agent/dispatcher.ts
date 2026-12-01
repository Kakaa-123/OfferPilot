import type { ToolResult } from '../tools/types.js';
import type { ToolRegistry } from '../tools/registry.js';
import type { HookPipeline } from '../hooks/pipeline.js';
import type { HookContext } from '../hooks/types.js';
import type { ToolCall } from '../query-engine/types.js';
import type { Session } from '../session/types.js';

/** Dispatcher：执行 tool + 调用 hooks，治理逻辑全部外置到 Hook 里。 */
export class Dispatcher {
  constructor(
    private readonly registry: ToolRegistry,
    private readonly hooks: HookPipeline,
  ) {}

  async execute(toolCall: ToolCall, session: Session): Promise<ToolResult> {
    const ctx: HookContext = {
      toolCall: { name: toolCall.name, id: toolCall.id, input: toolCall.input },
      session,
      metadata: new Map([['toolStartTime', Date.now()]]),
    };

    // Pre-tool hooks
    const preOutcome = await this.hooks.runPre(ctx);
    if (preOutcome.action === 'block') {
      return { success: false, output: preOutcome.reason, isError: true };
    }

    // 执行 Tool（用可能被 hook 修改过的 input）
    const tool = this.registry.get(ctx.toolCall.name);
    if (!tool) {
      return { success: false, output: `Tool "${ctx.toolCall.name}" not found`, isError: true };
    }

    let result = await tool.execute(ctx.toolCall.input, {
      sessionId: session.id,
      abortSignal: session.abortController.signal,
    });

    // Post-tool hooks
    ctx.result = result;
    const postOutcome = await this.hooks.runPost(ctx);
    if (postOutcome.action === 'modify_result') {
      return postOutcome.result;
    }

    return ctx.result!;
  }
}
