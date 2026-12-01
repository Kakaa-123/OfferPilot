import type { Session } from '../session/types.js';

export interface CommandArg {
  name: string;
  description: string;
  required: boolean;
  type: 'string' | 'number' | 'boolean';
  choices?: string[];
}

export interface ParsedArgs {
  positional: string[];
  flags: Record<string, string | boolean>;
}

export interface CommandResult {
  output: string;
  action?: 'continue' | 'exit' | 'new_session';
  data?: unknown;
}

export interface Command {
  name: string;
  aliases: string[];
  description: string;
  args: CommandArg[];
  examples: string[];
  execute(args: ParsedArgs, session: Session): Promise<CommandResult>;
}
