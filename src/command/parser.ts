import type { Command, CommandResult, ParsedArgs } from './types.js';
import type { Session } from '../session/types.js';

export class CommandParser {
  private commands = new Map<string, Command>();
  private aliasMap = new Map<string, string>(); // alias → command name

  register(cmd: Command): void {
    this.commands.set(cmd.name, cmd);
    for (const alias of cmd.aliases) {
      this.aliasMap.set(alias, cmd.name);
    }
  }

  isCommand(input: string): boolean {
    return input.trimStart().startsWith('/');
  }

  parse(input: string): { command: Command; args: ParsedArgs } | null {
    if (!this.isCommand(input)) return null;

    const trimmed = input.trimStart().slice(1); // 去掉 /
    const parts = trimmed.split(/\s+/);
    const name = (parts[0] ?? '').toLowerCase();

    const resolvedName = this.aliasMap.get(name) ?? name;
    const command = this.commands.get(resolvedName);
    if (!command) return null;

    const args = this.parseArgs(parts.slice(1));
    return { command, args };
  }

  async execute(input: string, session: Session): Promise<CommandResult> {
    const parsed = this.parse(input);
    if (!parsed) {
      return { output: '未知命令。输入 /help 查看可用命令。' };
    }

    try {
      return await parsed.command.execute(parsed.args, session);
    } catch (err) {
      return { output: `命令执行失败: ${err instanceof Error ? err.message : String(err)}` };
    }
  }

  listCommands(): Array<{ name: string; aliases: string[]; description: string; args: Command['args']; examples: string[] }> {
    return Array.from(this.commands.values()).map((c) => ({
      name: c.name,
      aliases: c.aliases,
      description: c.description,
      args: c.args,
      examples: c.examples,
    }));
  }

  private parseArgs(parts: string[]): ParsedArgs {
    const positional: string[] = [];
    const flags: Record<string, string | boolean> = {};

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.startsWith('--')) {
        const key = part.slice(2);
        const next = parts[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      } else {
        positional.push(part);
      }
    }

    return { positional, flags };
  }
}
