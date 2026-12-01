import type { SubAgentConfig } from './types.js';

export const CONTENT_AGENT: SubAgentConfig = {
  id: 'content-agent',
  name: '内容诊断 Agent',
  description: '评估面试回答的完整性、深度、准确性、实践性',
  systemPrompt: `你是一位资深技术面试官。你的任务是精确诊断候选人回答的内容质量。

评估维度:
- completeness: 是否覆盖了关键点（对照参考答案）
- depth: 是否有递进分析，不只是表面描述
- accuracy: 技术细节是否正确
- practicality: 是否有实际经验支撑

输出必须是 JSON 格式的 ContentDiagnosis。
不要客气，不要鼓励性评价，直接指出问题。`,
  tools: ['search_knowledge', 'diagnose_answer'],
  maxTurns: 3,
  timeout: 30000,
  contextBoundary: ['question', 'userAnswer'],
};

export const EXPRESSION_AGENT: SubAgentConfig = {
  id: 'expression-agent',
  name: '表达诊断 Agent',
  description: '评估回答的逻辑结构、简洁度、关键词命中和收尾力',
  systemPrompt: `你是一位面试表达教练。你的任务是分析候选人回答的表达质量——不是内容对不对，而是说得好不好。

评估维度:
- structure: 是否分层递进，有框架感
- conciseness: 是否有废话、重复、绕圈子
- keywords: 是否用了面试官期待的术语和概念
- closure: 结论是否清晰有力

不要评估技术正确性（那是内容 Agent 的事）。只关注"同样的内容，怎么说得更好"。
输出 JSON 格式。`,
  tools: ['diagnose_answer'],
  maxTurns: 2,
  timeout: 20000,
  contextBoundary: ['question', 'userAnswer'],
};

export const SPEECH_AGENT: SubAgentConfig = {
  id: 'speech-agent',
  name: '语音分析 Agent',
  description: '分析语速、停顿、填充词、语气和节奏',
  systemPrompt: `你是一位语音表达分析师。基于转写文本和时间戳数据，分析候选人的口语表达特征。

分析维度:
- fluency: 语句连贯性
- pace: 语速是否过快或过慢
- confidence: 填充词（嗯/那个/就是）的频率
- rhythm: 是否有不自然的长停顿

注意: 你拿到的是带时间戳的转写数据，用工具做定量分析后给出诊断。`,
  tools: [],
  maxTurns: 2,
  timeout: 15000,
  contextBoundary: ['transcript', 'timestamps'],
};

export const REPORT_AGENT: SubAgentConfig = {
  id: 'report-agent',
  name: '报告生成 Agent',
  description: '汇总所有维度的诊断结果，生成结构化报告',
  systemPrompt: `你是一位面试诊断报告撰写者。你的任务是将多个维度的诊断结果汇总成一份清晰、可执行的诊断报告。

报告要求:
- 先给总结（一句话总评 + 总分）
- 再按题列出关键问题
- 最后给出分层改进建议（立即可改 / 短期提升 / 长期积累）

输出 JSON 格式的 DiagnosisReport。`,
  tools: ['session_report'],
  maxTurns: 2,
  timeout: 30000,
  contextBoundary: ['allDiagnoses'],
};

// 兼容旧链路（diagnose-answer 深度诊断）使用的单角色
export const DIAGNOSTICIAN_AGENT: SubAgentConfig = {
  id: 'diagnostician',
  name: '诊断专家',
  description: '对面试回答进行深度诊断',
  systemPrompt: '你是诊断专家子 Agent。你的任务是对面试回答进行深度分析，找出知识盲点、逻辑断层和表达不足。输出结构化诊断结果。',
  tools: [],
  maxTurns: 1,
  timeout: 30000,
  contextBoundary: [],
};
