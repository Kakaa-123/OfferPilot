import type { Command } from '../types.js';

export const resetCommand: Command = {
  name: 'reset',
  aliases: ['restart'],
  description: '清空当前会话',
  args: [],
  examples: ['/reset'],

  async execute() {
    return { output: '会话已重置', action: 'new_session' };
  },
};
