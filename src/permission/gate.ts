import type { PermissionDecision, PermissionRule } from './types.js';
import { DEFAULT_RULES } from './rules.js';
import { PermissionConfirm } from './confirm.js';
import { AuditLogger } from './audit.js';

export class PermissionGate {
  private rules: PermissionRule[];
  private approvalCache = new Map<string, boolean>(); // 记住用户的确认结果
  private confirm: PermissionConfirm;
  private audit: AuditLogger;

  constructor(rules?: PermissionRule[], confirm?: PermissionConfirm, audit?: AuditLogger) {
    this.rules = rules ?? DEFAULT_RULES;
    this.confirm = confirm ?? new PermissionConfirm();
    this.audit = audit ?? new AuditLogger();
  }

  async checkTool(toolCall: { name: string; input: Record<string, unknown> }, sessionId: string): Promise<PermissionDecision> {
    const rule = this.findMatchingRule(toolCall);

    if (!rule) {
      const decision: PermissionDecision = {
        allowed: false,
        rule: { id: 'default-deny', name: '默认拒绝', match: { type: 'tool_name', pattern: '*' }, level: 'critical', action: 'deny', reason: '无匹配规则' },
        timestamp: new Date().toISOString(),
      };
      this.audit.log(sessionId, toolCall, decision);
      return decision;
    }

    let decision: PermissionDecision;
    switch (rule.action) {
      case 'allow':
        decision = { allowed: true, rule, confirmedBy: 'rule', timestamp: new Date().toISOString() };
        break;
      case 'deny':
        decision = { allowed: false, rule, timestamp: new Date().toISOString() };
        break;
      case 'confirm':
        decision = await this.handleConfirm(rule, toolCall);
        break;
      default:
        decision = { allowed: false, rule, timestamp: new Date().toISOString() };
    }

    this.audit.log(sessionId, toolCall, decision);
    return decision;
  }

  addRule(rule: PermissionRule): void {
    this.rules.unshift(rule); // 新规则优先级最高
  }

  clearApprovalCache(): void {
    this.approvalCache.clear();
  }

  getAuditLog(sessionId?: string): unknown[] {
    return this.audit.getSessionLog(sessionId ?? '');
  }

  getStats(): { total: number; allowed: number; denied: number; confirmed: number } {
    return this.audit.getStats();
  }

  private async handleConfirm(rule: PermissionRule, toolCall: { name: string; input: Record<string, unknown> }): Promise<PermissionDecision> {
    const cacheKey = `${rule.id}:${toolCall.name}`;
    if (rule.rememberApproval && this.approvalCache.has(cacheKey)) {
      return {
        allowed: this.approvalCache.get(cacheKey)!,
        rule,
        confirmedBy: 'remembered',
        timestamp: new Date().toISOString(),
      };
    }

    const result = await this.confirm.ask({
      toolName: toolCall.name,
      reason: rule.reason,
      level: rule.level,
      details: this.formatToolDetails(toolCall),
    });

    const allowed = result === 'approved';
    if (rule.rememberApproval) {
      this.approvalCache.set(cacheKey, allowed);
    }
    return { allowed, rule, confirmedBy: 'user', timestamp: new Date().toISOString() };
  }

  private findMatchingRule(toolCall: { name: string; input: Record<string, unknown> }): PermissionRule | null {
    for (const rule of this.rules) {
      if (this.matchesRule(rule, toolCall)) return rule;
    }
    return null;
  }

  private matchesRule(rule: PermissionRule, toolCall: { name: string; input: Record<string, unknown> }): boolean {
    const { match } = rule;
    switch (match.type) {
      case 'tool_name':
        return typeof match.pattern === 'string'
          ? toolCall.name === match.pattern
          : match.pattern.test(toolCall.name);
      case 'tool_arg':
        return toolCall.name === match.tool &&
          (typeof match.pattern === 'string'
            ? String(toolCall.input[match.arg]) === match.pattern
            : (match.pattern as RegExp).test(String(toolCall.input[match.arg])));
      case 'operation':
        return false; // operation 类型由调用方显式标记
      default:
        return false;
    }
  }

  private formatToolDetails(toolCall: { name: string; input: Record<string, unknown> }): string {
    const args = Object.entries(toolCall.input)
      .map(([k, v]) => `  ${k}: ${String(v).slice(0, 100)}`)
      .join('\n');
    return `工具: ${toolCall.name}\n参数:\n${args}`;
  }
}
