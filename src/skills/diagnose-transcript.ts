import type { Skill, SkillContext, SkillResult } from './types.js';
import { diagnoseAnswer } from '../tools/builtin/diagnose-answer.js';

export interface TranscriptInput {
  transcript: string;
  dimension?: string;
}

function splitPairs(transcript: string): { question: string; answer: string }[] {
  const lines = transcript.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pairs: { question: string; answer: string }[] = [];
  let question = '';
  for (const line of lines) {
    const q = line.match(/^(?:面试官|Q|Interviewer)[：:]\s*(.*)$/i);
    if (q) {
      question = q[1].trim();
      continue;
    }
    const a = line.match(/^(?:候选人|A|Candidate)[：:]\s*(.*)$/i);
    if (a && question) {
      pairs.push({ question, answer: a[1].trim() });
      question = '';
      continue;
    }
    if (question) {
      pairs.push({ question, answer: line });
      question = '';
    }
  }
  return pairs;
}

export const diagnoseTranscript: Skill<TranscriptInput> = {
  name: 'diagnose_transcript',
  description: '从面试文字稿中拆出问答对，并逐题做结构化诊断',
  async execute(input: TranscriptInput, ctx?: SkillContext): Promise<SkillResult> {
    const pairs = splitPairs(input.transcript);
    if (pairs.length === 0) {
      return { success: false, output: '文字稿过短或缺少问答标记，无法拆分' };
    }
    const results: string[] = [];
    for (let i = 0; i < pairs.length; i++) {
      const result = await diagnoseAnswer.execute(
        { question: pairs[i].question, answer: pairs[i].answer, dimension: input.dimension },
        { sessionId: ctx?.sessionId ?? '' },
      );
      results.push(`第${i + 1}题: ${pairs[i].question}\n${result.output}`);
    }
    return { success: true, output: results.join('\n\n') };
  },
};
