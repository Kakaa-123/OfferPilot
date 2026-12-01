export interface SubAgentConfig {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  tools: string[]; // 该子 agent 可用的 tool 名称
  maxTurns: number; // 最大对话轮次
  timeout: number; // 超时 ms
  contextBoundary: string[]; // 从主 agent 传入的上下文字段（白名单）
  model?: string;
}

export interface SubAgentTask {
  agentConfig: SubAgentConfig;
  input: string;
  context?: Record<string, unknown>;
}

export interface SubAgentResult {
  agentId: string;
  agentName: string;
  role: string; // 兼容旧字段
  success: boolean;
  output: unknown;
  usage: { inputTokens: number; outputTokens: number };
  tokenUsage: { input: number; output: number }; // 兼容旧字段
  turns: number;
  duration: number; // ms，兼容旧字段
  durationMs: number;
  error?: string;
}

export interface OrchestratorConfig {
  maxConcurrency: number;
  timeout: number;
  failureStrategy: 'fail_fast' | 'continue' | 'retry';
}

export interface ContentDiagnosis {
  overallScore?: number;
  [key: string]: unknown;
}

export interface ExpressionDiagnosis {
  overallScore?: number;
  [key: string]: unknown;
}

export interface SpeechDiagnosis {
  overallScore?: number;
  [key: string]: unknown;
}

export interface QuestionDiagnosis {
  content: ContentDiagnosis | null;
  expression: ExpressionDiagnosis | null;
  speech: SpeechDiagnosis | null;
  overallScore: number;
  agentStats: Array<{ name: string; success: boolean; turns: number; durationMs: number; tokens: number }>;
}
