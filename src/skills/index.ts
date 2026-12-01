export { SkillRegistry } from './registry.js';
export type { Skill, SkillContext, SkillResult } from './types.js';
export { diagnoseTranscript } from './diagnose-transcript.js';
export { diagnoseAudio } from './diagnose-audio.js';
export { mockInterviewSkill } from './mock-interview.js';
export { compareExpert } from './compare-expert.js';

import { SkillRegistry } from './registry.js';
import { diagnoseTranscript } from './diagnose-transcript.js';
import { diagnoseAudio } from './diagnose-audio.js';
import { mockInterviewSkill } from './mock-interview.js';
import { compareExpert } from './compare-expert.js';

/** 注册课程定义的 4 个任务级 Skill。 */
export function createSkillRegistry(): SkillRegistry {
  const registry = new SkillRegistry();
  registry.register(diagnoseTranscript);
  registry.register(diagnoseAudio);
  registry.register(mockInterviewSkill);
  registry.register(compareExpert);
  return registry;
}
