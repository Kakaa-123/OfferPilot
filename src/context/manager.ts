import type { ContextConfig, ContextWindow } from './types.js';
import { DEFAULT_CONTEXT_CONFIG } from './types.js';
import { Compressor } from './compressor.js';
import { TokenBudget } from './budget.js';
import type { Message } from '../query-engine/types.js';
import type { QueryEngine } from '../query-engine/engine.js';

export class ContextManager {
  private config: ContextConfig;
  private compressor: Compressor;
  private budget: TokenBudget;

  private systemPrompt = '';
  private profileBlock = '';
  private taskBlock = '';
  private historySummary = '';
  private recentMessages: Message[] = [];
  private allMessages: Message[] = [];

  constructor(config: Partial<ContextConfig> = {}) {
    this.config = { ...DEFAULT_CONTEXT_CONFIG, ...config };
    this.compressor = new Compressor();
    this.budget = new TokenBudget(this.config);
  }

  setSystemPrompt(prompt: string): void {
    this.systemPrompt = this.compressor.truncate(prompt, this.config.systemPromptBudget);
  }

  setProfile(profile: string): void {
    this.profileBlock = this.compressor.truncate(profile, this.config.profileBudget);
  }

  setTaskContext(context: string): void {
    this.taskBlock = this.compressor.truncate(context, this.config.taskBudget);
  }

  addMessage(message: Message): void {
    this.allMessages.push(message);
    this.recentMessages.push(message);

    // 滑动窗口：只保留最近 N 条，被踢出的进入历史摘要队列
    while (this.countTokens(this.recentMessages) > this.config.recentBudget) {
      const evicted = this.recentMessages.shift()!;
      this.appendToHistory(evicted);
    }
  }

  addToolResult(toolCallId: string, result: string): void {
    // 工具输出可能很长，先压缩再加入
    const compressed = this.compressor.compressToolOutput(result, 1000);
    this.addMessage({ role: 'tool', toolCallId, content: compressed });
  }

  build(): ContextWindow {
    const fullSystem = this.buildSystemBlock();
    const messages = this.buildMessages();
    const tokenCount = this.countTokens(messages) + this.estimateTokens(fullSystem);

    return {
      systemPrompt: fullSystem,
      messages,
      tokenCount,
      layers: {
        system: this.estimateTokens(this.systemPrompt),
        profile: this.estimateTokens(this.profileBlock),
        task: this.estimateTokens(this.taskBlock),
        history: this.estimateTokens(this.historySummary),
        recent: this.countTokens(this.recentMessages),
      },
    };
  }

  needsCompaction(): boolean {
    const current = this.build().tokenCount;
    const threshold = this.config.maxTotalTokens - this.config.outputReserve;
    return current > threshold * 0.9; // 90% 时预警
  }

  async autoCompact(queryEngine: QueryEngine): Promise<void> {
    if (!this.needsCompaction()) return;

    // Level 1: 压缩工具输出
    this.compressRecentToolOutputs();

    if (this.needsCompaction()) {
      // Level 2: 压缩历史为摘要
      this.historySummary = await this.compressor.summarizeHistory(
        this.historySummary,
        this.recentMessages.slice(0, -3), // 保留最近 3 条不压缩
        queryEngine,
      );
      this.recentMessages = this.recentMessages.slice(-3);
    }

    if (this.needsCompaction()) {
      // Level 3: 激进压缩——任务上下文也压缩
      this.taskBlock = await this.compressor.summarize(this.taskBlock, queryEngine, 1000);
    }
  }

  getStats(): string {
    const window = this.build();
    const used = window.tokenCount;
    const max = this.config.maxTotalTokens;
    return `Context: ${used}/${max} tokens (${Math.round((used / max) * 100)}%) | ` +
      `system:${window.layers.system} profile:${window.layers.profile} ` +
      `task:${window.layers.task} history:${window.layers.history} recent:${window.layers.recent}`;
  }

  /** 返回最近消息快照（供 checkpoint 等场景读取）。 */
  getRecentMessages(): Message[] {
    return [...this.recentMessages];
  }

  /** 清空会话级状态（system prompt 与 config 保留），用于切换会话时重建上下文。 */
  reset(): void {
    this.profileBlock = '';
    this.taskBlock = '';
    this.historySummary = '';
    this.recentMessages = [];
    this.allMessages = [];
    this.budget.reset();
  }

  private buildSystemBlock(): string {
    const parts: string[] = [this.systemPrompt];
    if (this.profileBlock) parts.push(`\n## 用户背景\n${this.profileBlock}`);
    if (this.historySummary) parts.push(`\n## 已完成诊断摘要\n${this.historySummary}`);
    return parts.join('\n');
  }

  private buildMessages(): Message[] {
    const messages: Message[] = [];

    // 任务上下文作为第一条 user 消息注入
    if (this.taskBlock) {
      messages.push({ role: 'user', content: this.taskBlock });
      messages.push({ role: 'assistant', content: '好的，我已了解当前任务上下文。请继续。' });
    }

    messages.push(...this.recentMessages);
    return messages;
  }

  private appendToHistory(message: Message): void {
    if (message.role === 'assistant' && message.content) {
      this.historySummary += `\n- ${message.content.slice(0, 100)}`;
    }
  }

  private compressRecentToolOutputs(): void {
    this.recentMessages = this.recentMessages.map((msg) => {
      if (msg.role === 'tool' && msg.content && msg.content.length > 500) {
        return { ...msg, content: this.compressor.compressToolOutput(msg.content, 500) };
      }
      return msg;
    });
  }

  private countTokens(messages: Message[]): number {
    return messages.reduce((sum, m) => sum + this.estimateTokens(m.content ?? ''), 0);
  }

  private estimateTokens(text: string): number {
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const ascii = text.length - cjk;
    return Math.ceil(cjk * 1.5 + ascii * 0.25);
  }
}
