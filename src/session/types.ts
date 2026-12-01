import type { Message } from '../query-engine/types.js';
import type { ContextManager } from '../context/manager.js';

export type SessionStatus = 'created' | 'processing' | 'paused' | 'completed' | 'failed';

export interface QaPair {
  question: string;
  answer: string;
}

export interface ContentDiagnosis {
  overallScore: number;
  keyMissing: string[];
  [key: string]: unknown;
}

export interface SpeechDiagnosis {
  [key: string]: unknown;
}

export interface SessionConfig {
  model: string;
  temperature: number;
  maxBudget: number; // 美元
  preferSkills: boolean;
}

export interface SessionProgress {
  total: number;  // 总题数
  done: number;   // 已完成
  current: number; // 当前正在处理
  phase: string;  // 当前阶段描述
}

export interface SessionState {
  mode?: string; // 'diagnose' | 'mock-interview' | ...
  qaPairs?: QaPair[];
  contentDiagnoses?: ContentDiagnosis[];
  speechDiagnoses?: SpeechDiagnosis[];
  [key: string]: unknown; // Skill 自定义状态
}

export interface Session {
  id: string;
  status: SessionStatus;
  inputType: 'transcript' | 'audio';
  inputContent: string; // 原始输入文本（或音频路径）
  config: SessionConfig;
  progress: SessionProgress;
  state: SessionState; // 自定义状态（Skill 写入）
  createdAt: string;
  updatedAt: string;
  abortController: AbortController;
  contextManager: ContextManager;
}

export interface SessionCheckpoint {
  id: string;
  sessionId: string;
  progress: SessionProgress;
  state: SessionState;
  messages: Message[];
  createdAt: string;
}
