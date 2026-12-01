import type { PermissionRule } from './types.js';

/** 默认权限规则：默认拒绝 + 显式允许（按课程 Permission 篇还原，工具名对齐实际实现）。 */
export const DEFAULT_RULES: PermissionRule[] = [
  { toolName: 'search_knowledge', riskLevel: 'low', requiresConfirmation: false, rateLimitPerMinute: 30 },
  { toolName: 'list_dimensions', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'diagnose_answer', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'generate_followup', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'score_rubric', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'compare_answers', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'session_report', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'suggest_study_path', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'analyze_jd', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'match_resume_jd', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'optimize_resume', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'mock_interview', riskLevel: 'low', requiresConfirmation: false },
  { toolName: 'realtime_interview', riskLevel: 'medium', requiresConfirmation: true },
  { toolName: 'dispatch_sub_agent', riskLevel: 'medium', requiresConfirmation: true },
];
