import type { SubAgentResult, SubAgentTask } from './types.js';
import type { SubAgentRuntime } from './runtime.js';

export interface OrchestratorConfig {
  failureStrategy?: 'fail_fast' | 'continue';
}

/**
 * Sub-agent 编排器：把多个子 Agent 任务并行派发并汇聚成一份摘要。
 * 对应课程 Sub-agent 篇的 Orchestrator。
 */
export class SubAgentOrchestrator {
  constructor(
    private readonly runtime: SubAgentRuntime,
    private readonly config: OrchestratorConfig = {},
  ) {}

  async run(tasks: SubAgentTask[]): Promise<{ results: SubAgentResult[]; summary: string }> {
    const results = await this.runtime.dispatchAll(tasks);
    const ok = results.filter((r) => r.success);
    const failed = results.filter((r) => !r.success);

    const summary = [
      `并行子 Agent：成功 ${ok.length}/${results.length}`,
      ...ok.map((r) => `- [${r.agentId}] ${r.output.slice(0, 120)}`),
      ...failed.map((r) => `- [${r.agentId}] 失败: ${r.error ?? 'unknown'}`),
    ].join('\n');

    return { results, summary };
  }
}
