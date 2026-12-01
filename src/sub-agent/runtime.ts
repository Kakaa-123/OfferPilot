import type { QueryEngine } from '../query-engine/engine.js';
import type { ToolRegistry } from '../tools/registry.js';
import type { ParsedResponse } from '../query-engine/types.js';
import { ContextManager } from '../context/manager.js';
import type { SubAgentConfig, SubAgentResult, SubAgentTask } from './types.js';

export class SubAgentRuntime {
  private agents = new Map<string, SubAgentConfig>();

  constructor(
    private readonly queryEngine: QueryEngine,
    private readonly toolRegistry: ToolRegistry,
  ) {}

  register(config: SubAgentConfig): void {
    this.agents.set(config.id, config);
  }

  async run(task: SubAgentTask): Promise<SubAgentResult> {
    const { agentConfig, input, context } = task;
    const startTime = Date.now();
    let turns = 0;
    let totalInput = 0;
    let totalOutput = 0;

    // 独立的 Context（8k 窗口，只含子 agent 需要的信息）
    const ctx = new ContextManager({ maxTotalTokens: 8000 });
    ctx.setSystemPrompt(agentConfig.systemPrompt);

    if (context) {
      const contextStr = agentConfig.contextBoundary
        .map((key) => (context[key] !== undefined ? `${key}: ${JSON.stringify(context[key])}` : ''))
        .filter(Boolean)
        .join('\n\n');
      if (contextStr) ctx.setTaskContext(contextStr);
    }

    ctx.addMessage({ role: 'user', content: input });

    // 子 agent 可用的 tools（子集）
    const toolSchemas = this.toolRegistry.getSchemasFor(agentConfig.tools);

    while (turns < agentConfig.maxTurns) {
      turns++;
      const window = ctx.build();

      const response: ParsedResponse = await this.queryEngine.query({
        model: agentConfig.model,
        messages: window.messages,
        systemPrompt: window.systemPrompt,
        tools: toolSchemas,
        maxTokens: 2000,
      });

      totalInput += response.usage.inputTokens;
      totalOutput += response.usage.outputTokens;

      if (response.type === 'text') {
        const output = this.parseOutput(response.content ?? '');
        return this.buildResult(agentConfig, true, output, totalInput, totalOutput, turns, Date.now() - startTime);
      }

      if (response.type === 'tool_use' && response.toolCalls) {
        ctx.addMessage({ role: 'assistant', content: response.content, toolCalls: response.toolCalls });
        for (const toolCall of response.toolCalls) {
          const tool = this.toolRegistry.resolve(toolCall.name);
          let output = '';
          if (tool) {
            const result = await tool.execute(toolCall.input, {
              sessionId: '',
              abortSignal: AbortSignal.timeout(agentConfig.timeout),
            });
            output = result.output;
          } else {
            output = `Tool "${toolCall.name}" not found`;
          }
          ctx.addToolResult(toolCall.id, output);
        }
      }
    }

    return this.buildResult(agentConfig, false, null, totalInput, totalOutput, turns, Date.now() - startTime, `Exceeded max turns (${agentConfig.maxTurns})`);
  }

  // 兼容旧的 dispatch 入口（dispatch-sub-agent / diagnose-answer 使用）
  async dispatch(task: { agentId: string; input: string; parentSessionId?: string; context?: string }): Promise<SubAgentResult> {
    const config = this.agents.get(task.agentId);
    if (!config) {
      return {
        agentId: task.agentId,
        agentName: task.agentId,
        role: task.agentId,
        success: false,
        output: '',
        usage: { inputTokens: 0, outputTokens: 0 },
        tokenUsage: { input: 0, output: 0 },
        turns: 0,
        duration: 0,
        durationMs: 0,
        error: `Agent "${task.agentId}" not registered`,
      };
    }
    return this.run({
      agentConfig: config,
      input: task.input,
      context: task.context ? { parentSessionId: task.parentSessionId, context: task.context } : undefined,
    });
  }

  private buildResult(
    config: SubAgentConfig,
    success: boolean,
    output: unknown,
    inputTokens: number,
    outputTokens: number,
    turns: number,
    durationMs: number,
    error?: string,
  ): SubAgentResult {
    return {
      agentId: config.id,
      agentName: config.name,
      role: config.name,
      success,
      output,
      usage: { inputTokens, outputTokens },
      tokenUsage: { input: inputTokens, output: outputTokens },
      turns,
      duration: durationMs,
      durationMs,
      error,
    };
  }

  private parseOutput(content: string): unknown {
    const jsonMatch = content.match(/```json\n?([\s\S]+?)\n?```/) || content.match(/\{[\s\S]+\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1] ?? jsonMatch[0]);
      } catch {
        return content;
      }
    }
    return content;
  }
}
