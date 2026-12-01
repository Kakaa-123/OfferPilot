import type { Command } from '../types.js';
import type { SessionManager } from '../../session/manager.js';

export function createHistoryCommand(sessionManager: SessionManager): Command {
  return {
    name: 'history',
    aliases: ['h', 'sessions'],
    description: '查看历史诊断会话',
    args: [{ name: 'limit', description: '显示条数', required: false, type: 'number' }],
    examples: ['/history', '/history 5'],

    async execute(args) {
      const limit = args.positional[0] ? parseInt(args.positional[0]) : 10;
      const sessions = sessionManager.list({ limit });

      if (sessions.length === 0) {
        return { output: '暂无历史会话。' };
      }

      const statusIcon = { created: '○', processing: '●', paused: '◐', completed: '✓', failed: '✗' } as const;
      const lines = sessions.map((s) => {
        const icon = statusIcon[s.status] ?? '?';
        return `${icon} ${s.id.slice(0, 8)}  ${s.progress.done}/${s.progress.total}题  ${s.inputType}  ${s.updatedAt.slice(0, 10)}`;
      });

      return { output: ['ID        进度    类型        日期', ...lines].join('\n') };
    },
  };
}
