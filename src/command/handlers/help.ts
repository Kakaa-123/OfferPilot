import type { Command } from '../types.js';

export function createHelpCommand(getCommands: () => Array<{ name: string; aliases: string[]; description: string; args: Command['args']; examples: string[] }>): Command {
  return {
    name: 'help',
    aliases: ['?', 'commands'],
    description: '显示所有可用命令',
    args: [{ name: 'command', description: '查看某个命令的详细帮助', required: false, type: 'string' }],
    examples: ['/help', '/help mock'],

    async execute(args) {
      const commands = getCommands();

      if (args.positional[0]) {
        const cmd = commands.find((c) => c.name === args.positional[0]);
        if (!cmd) return { output: `未知命令: ${args.positional[0]}` };

        const lines = [
          `/${cmd.name}${cmd.aliases.length ? ` (${cmd.aliases.map((a) => '/' + a).join(', ')})` : ''}`,
          cmd.description,
          '',
          '参数:',
          ...cmd.args.map((a) => `  ${a.name}${a.required ? '' : '?'}  ${a.description}`),
          '',
          '示例:',
          ...cmd.examples.map((e) => `  ${e}`),
        ];
        return { output: lines.join('\n') };
      }

      const lines = [
        '可用命令:',
        '',
        ...commands.map((c) => `  /${c.name.padEnd(12)} ${c.description}`),
        '',
        '输入 /help <command> 查看详细帮助',
      ];
      return { output: lines.join('\n') };
    },
  };
}
