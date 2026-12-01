import type { Hook, HookContext, HookOutcome } from '../types.js';

interface MetricPoint {
  tool: string;
  durationMs: number;
  success: boolean;
  timestamp: string;
}

export class MetricCollector {
  private points: MetricPoint[] = [];

  createHook(): Hook {
    const self = this;
    return {
      name: 'metric-emit',
      timing: 'post-tool',
      priority: 50,
      enabled: true,

      async execute(ctx: HookContext): Promise<HookOutcome> {
        const startTime = ctx.metadata.get('toolStartTime') as number;
        const durationMs = startTime ? Date.now() - startTime : 0;
        self.points.push({
          tool: ctx.toolCall.name,
          durationMs,
          success: ctx.result?.success ?? false,
          timestamp: new Date().toISOString(),
        });
        return { action: 'continue' };
      },
    };
  }

  getSummary(): { totalCalls: number; avgDurationMs: number; successRate: number; byTool: Record<string, { calls: number; avgMs: number }> } {
    const total = this.points.length;
    if (total === 0) return { totalCalls: 0, avgDurationMs: 0, successRate: 0, byTool: {} };

    const avgMs = this.points.reduce((s, p) => s + p.durationMs, 0) / total;
    const successRate = this.points.filter((p) => p.success).length / total;

    const byTool: Record<string, { calls: number; avgMs: number }> = {};
    for (const p of this.points) {
      if (!byTool[p.tool]) byTool[p.tool] = { calls: 0, avgMs: 0 };
      byTool[p.tool].calls++;
      byTool[p.tool].avgMs += p.durationMs;
    }
    for (const t of Object.values(byTool)) {
      t.avgMs = Math.round(t.avgMs / t.calls);
    }

    return { totalCalls: total, avgDurationMs: Math.round(avgMs), successRate, byTool };
  }
}
