import type { ToolResult } from '../tools/types.js';
import type { Session } from '../session/types.js';

export type HookTiming = 'pre-tool' | 'post-tool';

export interface HookContext {
  toolCall: { name: string; id: string; input: Record<string, unknown> };
  result?: ToolResult; // post-tool 才有
  session: Session;
  metadata: Map<string, unknown>; // hook 间传递数据
}

export type HookOutcome =
  | { action: 'continue' }
  | { action: 'modify_input'; input: Record<string, unknown> }
  | { action: 'modify_result'; result: ToolResult }
  | { action: 'block'; reason: string }
  | { action: 'skip' };

export interface Hook {
  name: string;
  timing: HookTiming;
  priority: number; // 越小越先执行（0-100）
  enabled: boolean;
  execute(ctx: HookContext): Promise<HookOutcome>;
}
