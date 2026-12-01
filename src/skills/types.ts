export interface SkillContext {
  sessionId?: string;
  [key: string]: unknown;
}

export interface SkillResult {
  success: boolean;
  output: string;
}

export interface Skill<I = unknown> {
  name: string;
  description: string;
  execute(input: I, ctx?: SkillContext): Promise<SkillResult>;
}
