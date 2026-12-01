/** 上下文分层预算配置（按课程 Context & Memory 篇还原）。 */
export interface ContextConfig {
  maxTotalTokens: number;
  systemPromptBudget: number;
  profileBudget: number;
  taskBudget: number;
  historyBudget: number;
  recentBudget: number;
  outputReserve: number;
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
