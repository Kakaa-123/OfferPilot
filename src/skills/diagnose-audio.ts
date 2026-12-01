import type { Skill, SkillContext, SkillResult } from './types.js';
import { diagnoseTranscript } from './diagnose-transcript.js';

export interface AudioInput {
  transcript: string;
  dimension?: string;
}

/** 录音诊断：语音已在前置链路转写成文字，这里复用文字稿诊断流程。 */
export const diagnoseAudio: Skill<AudioInput> = {
  name: 'diagnose_audio',
  description: '对录音转写结果做问答拆分与逐题诊断',
  async execute(input: AudioInput, ctx?: SkillContext): Promise<SkillResult> {
    return diagnoseTranscript.execute({ transcript: input.transcript, dimension: input.dimension }, ctx);
  },
};
