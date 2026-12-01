/** CJK 感知的 token 粗估：中文约 1.5 token/字，英文约 0.25 token/字符。 */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const ascii = text.length - cjk;
  return Math.ceil(cjk * 1.5 + ascii * 0.25);
}

/**
 * 压缩策略：截断、工具输出压缩（保留 JSON 结构 + 截断值）。
 * 对应课程 Context & Memory 篇的 Compressor。
 */
export class Compressor {
  truncate(text: string, maxTokens: number): string {
    if (estimateTokens(text) <= maxTokens) return text;
    const ratio = maxTokens / estimateTokens(text);
    const maxChars = Math.floor(text.length * ratio * 0.9);
    return text.slice(0, maxChars) + '\n\n[... 已截断]';
  }

  compressToolOutput(output: string, maxTokens: number): string {
    if (estimateTokens(output) <= maxTokens) return output;
    try {
      return JSON.stringify(this.compressObject(JSON.parse(output), maxTokens));
    } catch {
      return this.truncate(output, maxTokens);
    }
  }

  private compressObject(value: unknown, maxTokens: number): unknown {
    if (typeof value === 'string') return this.truncate(value, maxTokens);
    if (Array.isArray(value)) return value.slice(0, 3).map((v) => this.compressObject(v, maxTokens));
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value as Record<string, unknown>).slice(0, 10)) {
        out[key] = this.compressObject(val, maxTokens);
      }
      return out;
    }
    return value;
  }
}
