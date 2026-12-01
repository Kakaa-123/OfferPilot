import type { Skill, SkillContext, SkillResult } from './types.js';
import { mockInterview } from '../tools/builtin/mock-interview.js';

export interface MockInterviewInput {
  jdText?: string;
  resumeText?: string;
  dimension?: string;
  difficulty?: string;
  count?: number;
}

/** 模拟面试：生成一套按维度/难度过滤的题单。 */
export const mockInterviewSkill: Skill<MockInterviewInput> = {
  name: 'mock_interview',
  description: '按 JD/简历生成模拟面试题序列',
  async execute(input: MockInterviewInput, ctx?: SkillContext): Promise<SkillResult> {
    const result = await mockInterview.execute(input as unknown as Record<string, unknown>, { sessionId: ctx?.sessionId ?? '' });
    return { success: result.success, output: result.output };
  },
};
