export { CommandParser } from './parser.js';
export type { CommandHandler, CommandResult, CommandContext } from './types.js';
export {
  helpCommand,
  statusCommand,
  dimensionsCommand,
  quitCommand,
  resetCommand,
  clearCommand,
  modelCommand,
  scoreCommand,
  reportCommand,
} from './handlers/builtin.js';
