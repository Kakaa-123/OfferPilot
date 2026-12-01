import { describe, it, expect } from 'vitest';
import { HookPipeline } from '../../src/hooks/pipeline.js';
import { inputSanitizeHook } from '../../src/hooks/pre-tool/input-sanitize.js';
import { createResultCompressHook } from '../../src/hooks/post-tool/result-compress.js';
import { Compressor } from '../../src/context/compressor.js';
import type { HookContext } from '../../src/hooks/types.js';
import type { Session } from '../../src/session/types.js';

function makeSession(): Session {
  return {
    id: 'session-1',
    status: 'processing',
    inputType: 'transcript',
    inputContent: '',
    config: { model: 'mock', temperature: 0, maxBudget: 1, preferSkills: true },
    progress: { total: 0, done: 0, current: 0, phase: '' },
    state: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    abortController: new AbortController(),
    contextManager: {} as Session['contextManager'],
  };
}

function makeCtx(input: Record<string, unknown>): HookContext {
  return {
    toolCall: { name: 'diagnose_answer', id: 'call-1', input },
    session: makeSession(),
    metadata: new Map(),
  };
}

describe('HookPipeline', () => {
  it('sanitizes phone/email in pre-tool hook', async () => {
    const pipeline = new HookPipeline();
    pipeline.register(inputSanitizeHook);

    const ctx = makeCtx({ answer: '电话 13812345678 邮箱 a@b.com' });
    await pipeline.runPre(ctx);

    // modify_input 通过修改 ctx.toolCall.input 生效
    expect(String(ctx.toolCall.input.answer)).toContain('***PHONE***');
    expect(String(ctx.toolCall.input.answer)).toContain('***EMAIL***');
  });

  it('blocks execution when a hook returns block', async () => {
    const pipeline = new HookPipeline();
    pipeline.register({
      name: 'blocker',
      timing: 'pre-tool',
      priority: 1,
      enabled: true,
      async execute() {
        return { action: 'block', reason: 'blocked for testing' };
      },
    });

    const outcome = await pipeline.runPre(makeCtx({}));
    expect(outcome.action).toBe('block');
  });

  it('compresses long result in post-tool hook', async () => {
    const pipeline = new HookPipeline();
    pipeline.register(createResultCompressHook(new Compressor(), 10));

    const ctx = makeCtx({});
    ctx.result = { success: true, output: 'x'.repeat(500) };
    await pipeline.runPost(ctx);

    // modify_result 通过修改 ctx.result 生效
    expect(ctx.result!.output.length).toBeLessThan(500);
  });
});
