import type { Command } from '../types.js';

export const configCommand: Command = {
  name: 'config',
  aliases: [],
  description: '查看当前会话配置',
  args: [],
  examples: ['/config'],

  async execute(_args, session) {
    const { config } = session;
    const lines = [
      `模型: ${config.model}`,
      `temperature: ${config.temperature}`,
      `预算上限: $${config.maxBudget}`,
      `preferSkills: ${config.preferSkills}`,
    ];
    return { output: lines.join('\n') };
  },
};
