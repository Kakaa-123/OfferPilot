import { CommandParser } from './parser.js';
import { createHelpCommand } from './handlers/help.js';
import { statusCommand } from './handlers/status.js';
import { resetCommand } from './handlers/reset.js';
import { createHistoryCommand } from './handlers/history.js';
import { skipCommand } from './handlers/skip.js';
import { createBudgetCommand } from './handlers/budget.js';
import { configCommand } from './handlers/config.js';
import { createHooksCommand } from './handlers/hooks.js';
import { quitCommand } from './handlers/quit.js';
import type { SessionManager } from '../session/manager.js';
import type { TokenBudget } from '../query-engine/token-counter.js';
import type { HookPipeline } from '../hooks/pipeline.js';

export interface CommandDeps {
  sessionManager: SessionManager;
  tokenBudget: TokenBudget;
  hookPipeline: HookPipeline;
}

export function createCommandParser(deps: CommandDeps): CommandParser {
  const parser = new CommandParser();

  parser.register(createHelpCommand(() => parser.listCommands()));
  parser.register(statusCommand);
  parser.register(resetCommand);
  parser.register(createHistoryCommand(deps.sessionManager));
  parser.register(skipCommand);
  parser.register(createBudgetCommand(deps.tokenBudget));
  parser.register(configCommand);
  parser.register(createHooksCommand(deps.hookPipeline));
  parser.register(quitCommand);

  return parser;
}
