import { describe, it, expect } from 'vitest';
import { ContextManager } from '../../src/context/manager.js';

describe('ContextManager', () => {
  it('builds system block with system/profile/task layers', () => {
    const mgr = new ContextManager();
    mgr.setSystemPrompt('你是面试诊断助手');
    mgr.setProfile('目标岗位: AI 工程师');
    mgr.setTaskContext('请诊断这道题');

    const window = mgr.build();
    expect(window.systemPrompt).toContain('你是面试诊断助手');
    expect(window.systemPrompt).toContain('目标岗位: AI 工程师');

    // 任务上下文作为第一条 user 消息注入
    expect(window.messages[0].role).toBe('user');
    expect(window.messages[0].content).toBe('请诊断这道题');
  });

  it('does not need compaction when under limit', () => {
    const mgr = new ContextManager({ maxTotalTokens: 16000 });
    mgr.addMessage({ role: 'user', content: '简短问题' });
    expect(mgr.needsCompaction()).toBe(false);
  });

  it('needs compaction when over threshold', () => {
    const mgr = new ContextManager({ maxTotalTokens: 2000, recentBudget: 3000, outputReserve: 500 });
    for (let i = 0; i < 200; i++) {
      mgr.addMessage({
        role: i % 2 === 0 ? 'user' : 'assistant',
        content: 'x'.repeat(200),
      });
    }
    expect(mgr.needsCompaction()).toBe(true);
  });

  it('getStats returns token summary', () => {
    const mgr = new ContextManager();
    mgr.setSystemPrompt('system');
    expect(mgr.getStats()).toContain('Context:');
  });
});
