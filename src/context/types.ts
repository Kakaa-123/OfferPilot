import type { Message } from '../query-engine/types.js';

export interface ContextConfig {
  maxTotalTokens: number;      // 总窗口上限
  systemPromptBudget: number;  // system prompt 预算
  profileBudget: number;       // 用户画像预算
  taskBudget: number;          // 当前任务预算
  historyBudget: number;       // 历史摘要预算
  recentBudget: number;        // 最近消息预算
  outputReserve: number;       // 输出保留空间
}

export const DEFAULT_CONTEXT_CONFIG: ContextConfig = {
  maxTotalTokens: 16000,
  systemPromptBudget: 2000,
  profileBudget: 500,
  taskBudget: 4000,
  historyBudget: 2000,
  recentBudget: 3000,
  outputReserve: 4000,
};

export interface ContextWindow {
  systemPrompt: string;
  messages: Message[];
  tokenCount: number;
  layers: {
    system: number;
    profile: number;
    task: number;
    history: number;
    recent: number;
  };
}
