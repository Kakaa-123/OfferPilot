import type { Command } from '../types.js';

export const skipCommand: Command = {
  name: 'skip',
  aliases: [],
  description: '跳过当前题目（或指定编号的题目）',
  args: [{ name: 'n', description: '题目编号（可选）', required: false, type: 'number' }],
  examples: ['/skip', '/skip 5'],

  async execute(args, session) {
    const qaPairs = session.state.qaPairs as Array<{ question: string }> | undefined;
    if (!qaPairs) {
      return { output: '当前没有正在诊断的题目列表。' };
    }

    const targetIndex = args.positional[0]
      ? parseInt(args.positional[0]) - 1
      : session.progress.current - 1;

    if (targetIndex < 0 || targetIndex >= qaPairs.length) {
      return { output: `无效的题号。范围: 1-${qaPairs.length}` };
    }

    if (!Array.isArray(session.state.skipped)) session.state.skipped = [];
    (session.state.skipped as number[]).push(targetIndex);

    const q = qaPairs[targetIndex].question.slice(0, 50);
    return { output: `已跳过第 ${targetIndex + 1} 题: "${q}..."` };
  },
};
