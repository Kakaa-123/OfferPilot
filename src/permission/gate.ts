import type { RiskLevel } from '../tools/types.js';
import type { AuditEntry, PermissionDecision, PermissionRule } from './types.js';
import { DEFAULT_RULES } from './rules.js';

export class PermissionGate {
  private rules = new Map<string, PermissionRule>();
  private auditLog: AuditEntry[] = [];
  private callCounts = new Map<string, { count: number; windowStart: number }>();

  constructor(rules: PermissionRule[] = DEFAULT_RULES) {
    for (const rule of rules) {
      this.registerRule(rule);
    }
  }

  registerRule(rule: PermissionRule): void {
    this.rules.set(rule.toolName, rule);
  }

  check(toolName: string, _riskLevel: RiskLevel, sessionId: string): PermissionDecision {
    const rule = this.rules.get(toolName);

    // 默认拒绝：没有规则匹配一律拦截
    if (!rule) {
      return { allowed: false, reason: `默认拒绝：工具 "${toolName}" 无权限规则` };
    }

    // 限流
    if (rule.rateLimitPerMinute) {
      const key = `${sessionId}:${toolName}`;
      const now = Date.now();
      const tracker = this.callCounts.get(key);
      if (tracker && now - tracker.windowStart < 60000) {
        if (tracker.count >= rule.rateLimitPerMinute) {
          return { allowed: false, reason: 'Rate limit exceeded' };
        }
        tracker.count++;
      } else {
        this.callCounts.set(key, { count: 1, windowStart: now });
      }
    }

    // 风险分级：critical 拒绝；high/需确认 → 用户确认；其余放行
    if (rule.riskLevel === 'critical') {
      return { allowed: false, reason: 'critical 操作一律拒绝' };
    }
    if (rule.riskLevel === 'high' || rule.requiresConfirmation) {
      return { allowed: true, requiresUserConfirm: true };
    }
    return { allowed: true };
  }

  recordAudit(entry: AuditEntry): void {
    this.auditLog.push(entry);
  }

  getAuditLog(sessionId?: string): AuditEntry[] {
    if (!sessionId) return this.auditLog;
    return this.auditLog.filter((e) => e.sessionId === sessionId);
  }
}
