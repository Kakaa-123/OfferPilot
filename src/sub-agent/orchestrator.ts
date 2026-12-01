import { SubAgentRuntime } from './runtime.js';
import { ConcurrencyPool } from './pool.js';
import { CONTENT_AGENT, EXPRESSION_AGENT, SPEECH_AGENT, REPORT_AGENT } from './roles.js';
import type { OrchestratorConfig, QuestionDiagnosis, SubAgentResult, SubAgentTask } from './types.js';

export class Orchestrator {
  private runtime: SubAgentRuntime;
  private pool: ConcurrencyPool;
  private config: OrchestratorConfig;

  constructor(runtime: SubAgentRuntime, config: Partial<OrchestratorConfig> = {}) {
    this.runtime = runtime;
    this.config = {
      maxConcurrency: config.maxConcurrency ?? 3,
      timeout: config.timeout ?? 60000,
      failureStrategy: config.failureStrategy ?? 'continue',
    };
    this.pool = new ConcurrencyPool(this.config.maxConcurrency);
  }

  /** 单题多维度并行诊断 */
  async diagnoseQuestion(params: {
    question: string;
    userAnswer: string;
    transcript?: string;
    timestamps?: Array<{ start: number; end: number; text: string }>;
  }): Promise<QuestionDiagnosis> {
    const tasks: SubAgentTask[] = [
      {
        agentConfig: CONTENT_AGENT,
        input: `请诊断以下面试回答的内容质量。\n\n问题: ${params.question}\n\n回答: ${params.userAnswer}`,
        context: { question: params.question, userAnswer: params.userAnswer },
      },
      {
        agentConfig: EXPRESSION_AGENT,
        input: `请分析以下面试回答的表达质量（不评估内容正确性）。\n\n问题: ${params.question}\n\n回答: ${params.userAnswer}`,
        context: { question: params.question, userAnswer: params.userAnswer },
      },
    ];

    if (params.timestamps) {
      tasks.push({
        agentConfig: SPEECH_AGENT,
        input: '请分析以下面试回答的语音特征。',
        context: { transcript: params.transcript, timestamps: params.timestamps },
      });
    }

    const results = await this.parallel(tasks);
    return this.aggregateQuestionResults(results);
  }

  /** 批量诊断（多题并行，受并发池控制） */
  async diagnoseBatch(
    questions: Array<{ index: number; question: string; userAnswer: string; transcript?: string; timestamps?: Array<{ start: number; end: number; text: string }> }>,
    onProgress?: (done: number, total: number) => void,
  ): Promise<QuestionDiagnosis[]> {
    let done = 0;
    const tasks = questions.map((q) => async () => {
      const diagnosis = await this.diagnoseQuestion(q);
      done++;
      onProgress?.(done, questions.length);
      return diagnosis;
    });
    return this.pool.runAll(tasks);
  }

  /** 生成最终报告（聚合所有题目的诊断） */
  async generateFinalReport(diagnoses: QuestionDiagnosis[]): Promise<SubAgentResult> {
    const task: SubAgentTask = {
      agentConfig: REPORT_AGENT,
      input: '请汇总以下所有题目的诊断结果，生成最终诊断报告。',
      context: { allDiagnoses: diagnoses },
    };
    return this.runtime.run(task);
  }

  /** 并行执行多个子 Agent 任务 */
  async parallel(tasks: SubAgentTask[]): Promise<SubAgentResult[]> {
    const wrappedTasks = tasks.map((task) => () => this.runWithTimeout(task, task.agentConfig.timeout));
    const results = await this.pool.runAll(wrappedTasks);

    if (this.config.failureStrategy === 'fail_fast') {
      const failed = results.find((r) => !r.success);
      if (failed) throw new Error(`Sub-agent "${failed.agentName}" failed: ${failed.error}`);
    }
    return results;
  }

  private async runWithTimeout(task: SubAgentTask, timeout: number): Promise<SubAgentResult> {
    const timer = new Promise<SubAgentResult>((_, reject) => setTimeout(() => reject(new Error('timeout')), timeout));
    try {
      return await Promise.race([this.runtime.run(task), timer]);
    } catch (err) {
      return {
        agentId: task.agentConfig.id,
        agentName: task.agentConfig.name,
        role: task.agentConfig.name,
        success: false,
        output: null,
        usage: { inputTokens: 0, outputTokens: 0 },
        tokenUsage: { input: 0, output: 0 },
        turns: 0,
        duration: timeout,
        durationMs: timeout,
        error: err instanceof Error ? err.message : 'Unknown error',
      };
    }
  }

  private aggregateQuestionResults(results: SubAgentResult[]): QuestionDiagnosis {
    const content = results.find((r) => r.agentId === 'content-agent');
    const expression = results.find((r) => r.agentId === 'expression-agent');
    const speech = results.find((r) => r.agentId === 'speech-agent');

    return {
      content: content?.success ? (content.output as QuestionDiagnosis['content']) : null,
      expression: expression?.success ? (expression.output as QuestionDiagnosis['expression']) : null,
      speech: speech?.success ? (speech.output as QuestionDiagnosis['speech']) : null,
      overallScore: this.calculateOverall(content, expression, speech),
      agentStats: results.map((r) => ({
        name: r.agentName,
        success: r.success,
        turns: r.turns,
        durationMs: r.durationMs,
        tokens: r.usage.inputTokens + r.usage.outputTokens,
      })),
    };
  }

  private calculateOverall(
    content: SubAgentResult | undefined,
    expression: SubAgentResult | undefined,
    speech: SubAgentResult | undefined,
  ): number {
    let score = 0;
    let weight = 0;

    if (content?.success) {
      score += ((content.output as { overallScore?: number })?.overallScore ?? 0) * 0.6;
      weight += 0.6;
    }
    if (expression?.success) {
      score += ((expression.output as { overallScore?: number })?.overallScore ?? 0) * 0.25;
      weight += 0.25;
    }
    if (speech?.success) {
      score += ((speech.output as { overallScore?: number })?.overallScore ?? 0) * 0.15;
      weight += 0.15;
    }

    return weight > 0 ? Math.round(score / weight) : 0;
  }
}
