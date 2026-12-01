import type { Message } from '../query-engine/types.js';
import type { QueryEngine } from '../query-engine/engine.js';

export class Compressor {
  truncate(text: string, maxTokens: number): string {
    const estimated = this.estimateTokens(text);
    if (estimated <= maxTokens) return text;

    // 按比例截断，留 10% 余量
    const ratio = maxTokens / estimated;
    const maxChars = Math.floor(text.length * ratio * 0.9);
    return text.slice(0, maxChars) + '\n\n[... 已截断]';
  }

  compressToolOutput(output: string, maxTokens: number): string {
    const estimated = this.estimateTokens(output);
    if (estimated <= maxTokens) return output;

    // 策略：保留 JSON 的 key 结构 + 值的前 N 字符
    try {
      const parsed = JSON.parse(output);
      return JSON.stringify(this.compressObject(parsed, maxTokens));
    } catch {
      return this.truncate(output, maxTokens);
    }
  }

  async summarizeHistory(
    existingSummary: string,
    messages: Message[],
    queryEngine: QueryEngine,
  ): Promise<string> {
    const content = messages
      .filter((m) => m.role === 'assistant' && m.content)
      .map((m) => m.content!.slice(0, 200))
      .join('\n');

    if (!content) return existingSummary;

    const response = await queryEngine.query({
      task: 'knowledge_summary',
      messages: [{
        role: 'user',
        content: `请将以下对话历史压缩为简洁摘要（保留关键结论和数据，删除过程细节）：\n\n已有摘要：\n${existingSummary}\n\n新增内容：\n${content}`,
      }],
      systemPrompt: '你是一个对话压缩器。输出尽量简洁，用 bullet points，保留数字和关键结论。',
      maxTokens: 500,
    });

    return response.content ?? existingSummary;
  }

  async summarize(text: string, queryEngine: QueryEngine, maxTokens: number): Promise<string> {
    const response = await queryEngine.query({
      task: 'knowledge_summary',
      messages: [{ role: 'user', content: `请将以下内容压缩到 ${maxTokens} tokens 以内，保留关键信息：\n\n${text}` }],
      maxTokens: Math.min(maxTokens, 1000),
    });
    return response.content ?? this.truncate(text, maxTokens);
  }

  private compressObject(obj: unknown, maxTokens: number): unknown {
    if (typeof obj === 'string') {
      return obj.length > 100 ? obj.slice(0, 100) + '...' : obj;
    }
    if (Array.isArray(obj)) {
      return obj.slice(0, 3).map((item) => this.compressObject(item, maxTokens));
    }
    if (typeof obj === 'object' && obj !== null) {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
        result[key] = this.compressObject(value, maxTokens);
      }
      return result;
    }
    return obj;
  }

  private estimateTokens(text: string): number {
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const ascii = text.length - cjk;
    return Math.ceil(cjk * 1.5 + ascii * 0.25);
  }
}
