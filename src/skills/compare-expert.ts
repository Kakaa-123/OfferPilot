import type { Skill, SkillContext, SkillResult } from './types.js';
import { compareAnswers } from '../tools/builtin/compare-answers.js';

export interface CompareExpertInput {
  question: string;
  userAnswer: string;
  expertAnswer: string;
}

/** 单题对标：找出用户答案与高手答案的差距。 */
export const compareExpert: Skill<CompareExpertInput> = {
  name: 'compare_expert',
  description: '对比用户回答与高手答案，高亮差距点',
  async execute(input: CompareExpertInput, ctx?: SkillContext): Promise<SkillResult> {
    const result = await compareAnswers.execute(input as unknown as Record<string, unknown>, { sessionId: ctx?.sessionId ?? '' });
    return { success: result.success, output: result.output };
  },
};
