import type { Command } from '../types.js';

export const quitCommand: Command = {
  name: 'quit',
  aliases: ['exit', 'q'],
  description: '退出会话',
  args: [],
  examples: ['/quit'],

  async execute() {
    return { output: '会话结束', action: 'exit' };
  },
};
