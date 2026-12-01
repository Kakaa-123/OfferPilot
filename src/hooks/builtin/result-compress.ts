import type { Hook } from '../types.js';
import { Compressor } from '../../context/compressor.js';

const compressor = new Compressor();

/** post-tool：把超长工具输出压缩到可读长度，避免污染上下文。 */
export const resultCompressHook: Hook = {
  name: 'result-compress',
  stage: 'post-tool',
  priority: 30,
  enabled: true,
  async execute(ctx) {
    const result = ctx.result;
    if (!result || !result.output || result.output.length <= 2000) {
      return { action: 'continue' };
    }
    return {
      action: 'modify',
      modifiedResult: { ...result, output: compressor.truncate(result.output, 800) },
    };
  },
};
