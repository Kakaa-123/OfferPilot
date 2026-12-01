import type { RiskLevel } from '../tools/types.js';
import type { PermissionRule } from './types.js';

/** 风险分类器：按规则匹配结果给工具分类（默认未知工具归为 critical）。 */
export class RiskClassifier {
  constructor(private readonly rules: PermissionRule[]) {}

  classify(toolName: string): RiskLevel {
    for (const rule of this.rules) {
      if (rule.match.type === 'tool_name') {
        const { pattern } = rule.match;
        const hit = typeof pattern === 'string' ? toolName === pattern : pattern.test(toolName);
        if (hit) return rule.level;
      }
    }
    return 'critical';
  }
}
