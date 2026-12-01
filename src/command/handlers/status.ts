import type { Command } from '../types.js';

export const statusCommand: Command = {
  name: 'status',
  aliases: ['s', 'info'],
  description: '查看当前诊断进度和资源使用',
  args: [],
  examples: ['/status'],

  async execute(_args, session) {
    const { progress } = session;
    const lines = [
      `Session: ${session.id.slice(0, 8)}  Status: ${session.status}`,
      `Progress: ${progress.done}/${progress.total}  Phase: ${progress.phase}`,
      session.contextManager.getStats(),
    ];

    if (session.state.mode === 'mock-interview') {
      lines.push(`Mode: 模拟面试  当前第 ${(Number(session.state.currentIndex ?? 0)) + 1} 题`);
    }

    return { output: lines.join('\n') };
  },
};
