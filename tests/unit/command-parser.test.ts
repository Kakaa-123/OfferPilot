import { describe, it, expect } from 'vitest';
import { CommandParser } from '../../src/command/parser.js';
import type { Command } from '../../src/command/types.js';
import type { Session } from '../../src/session/types.js';

function makeSession(): Session {
  return {
    id: 'session-1',
    status: 'created',
    inputType: 'transcript',
    inputContent: '',
    config: { model: 'mock', temperature: 0, maxBudget: 1, preferSkills: true },
    progress: { total: 0, done: 0, current: 0, phase: '' },
    state: {},
    createdAt: '',
    updatedAt: '',
    abortController: new AbortController(),
    contextManager: {} as Session['contextManager'],
  };
}

describe('CommandParser', () => {
  it('detects commands and parses positional + flags', () => {
    const parser = new CommandParser();
    const cmd: Command = {
      name: 'test',
      aliases: ['t'],
      description: '',
      args: [],
      examples: [],
      async execute(args) {
        return { output: `pos=${args.positional.join(',')} flag=${args.flags.f ?? ''}` };
      },
    };
    parser.register(cmd);

    expect(parser.isCommand('/test')).toBe(true);
    expect(parser.isCommand('hello')).toBe(false);

    const parsed = parser.parse('/test hello --f world')!;
    expect(parsed.command.name).toBe('test');
    expect(parsed.args.positional).toEqual(['hello']);
    expect(parsed.args.flags.f).toBe('world');
  });

  it('resolves aliases', () => {
    const parser = new CommandParser();
    parser.register({
      name: 'status', aliases: ['s'], description: '', args: [], examples: [],
      async execute() { return { output: 'ok' }; },
    });
    expect(parser.parse('/s')!.command.name).toBe('status');
  });

  it('returns unknown command message', async () => {
    const parser = new CommandParser();
    const r = await parser.execute('/nope', makeSession());
    expect(r.output).toContain('未知命令');
  });

  it('executes command with session', async () => {
    const parser = new CommandParser();
    parser.register({
      name: 'status', aliases: [], description: '', args: [], examples: [],
      async execute(_args, session) { return { output: `Session ${session.id.slice(0, 8)}` }; },
    });
    const r = await parser.execute('/status', makeSession());
    expect(r.output).toContain('Session session');
  });
});
