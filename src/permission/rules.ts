import type { PermissionRule } from './types.js';

/**
 * 默认规则集：默认拒绝 + 显式允许。
 * 工具名对齐本仓库实际实现的 14 个工具（课程里的 split_qa_pairs/transcribe_audio 等未落地）。
 */
export const DEFAULT_RULES: PermissionRule[] = [
  // === 低风险：自动放行 ===
  { id: 'allow-search', name: '知识库检索', match: { type: 'tool_name', pattern: 'search_knowledge' }, level: 'low', action: 'allow', reason: '只读本地数据库' },
  { id: 'allow-dimensions', name: '列出维度', match: { type: 'tool_name', pattern: 'list_dimensions' }, level: 'low', action: 'allow', reason: '只读常量' },
  { id: 'allow-diagnose', name: '内容诊断', match: { type: 'tool_name', pattern: 'diagnose_answer' }, level: 'low', action: 'allow', reason: 'LLM 分析，不写入外部系统' },
  { id: 'allow-followup', name: '生成追问', match: { type: 'tool_name', pattern: 'generate_followup' }, level: 'low', action: 'allow', reason: '文本生成，无副作用' },
  { id: 'allow-score', name: '评分', match: { type: 'tool_name', pattern: 'score_rubric' }, level: 'low', action: 'allow', reason: '本地计算' },
  { id: 'allow-compare', name: '答案对标', match: { type: 'tool_name', pattern: 'compare_answers' }, level: 'low', action: 'allow', reason: '文本对比' },
  { id: 'allow-report', name: '会话报告', match: { type: 'tool_name', pattern: 'session_report' }, level: 'low', action: 'allow', reason: '汇总已有数据' },
  { id: 'allow-study', name: '学习路径', match: { type: 'tool_name', pattern: 'suggest_study_path' }, level: 'low', action: 'allow', reason: '只读映射' },
  { id: 'allow-jd', name: 'JD 解析', match: { type: 'tool_name', pattern: 'analyze_jd' }, level: 'low', action: 'allow', reason: '文本解析' },
  { id: 'allow-match', name: '简历匹配', match: { type: 'tool_name', pattern: 'match_resume_jd' }, level: 'low', action: 'allow', reason: '本地打分' },
  { id: 'allow-optimize', name: '简历优化', match: { type: 'tool_name', pattern: 'optimize_resume' }, level: 'low', action: 'allow', reason: '模板改写' },
  { id: 'allow-mock', name: '模拟题生成', match: { type: 'tool_name', pattern: 'mock_interview' }, level: 'low', action: 'allow', reason: '题库出题' },

  // === 中风险：首次确认，后续记住 ===
  { id: 'confirm-realtime', name: '实时面试确认', match: { type: 'tool_name', pattern: 'realtime_interview' }, level: 'medium', action: 'confirm', reason: '维护会话状态并触发语音播报', rememberApproval: true },
  { id: 'confirm-dispatch', name: '子 Agent 派遣确认', match: { type: 'tool_name', pattern: 'dispatch_sub_agent' }, level: 'medium', action: 'confirm', reason: '派遣子 Agent 会额外调用模型', rememberApproval: true },

  // === 关键：始终拒绝（示例） ===
  { id: 'deny-network-unknown', name: '拒绝未知网络请求', match: { type: 'operation', category: 'network_unknown' }, level: 'critical', action: 'deny', reason: '未识别的外部网络调用' },
];
