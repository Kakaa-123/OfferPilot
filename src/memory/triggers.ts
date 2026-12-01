import type { MemoryEntry } from './types.js';

/** 从文本里识别用户偏好句子（含“我想/我要/我希望”）。 */
export function extractPreference(text: string): string | null {
  const sentence = text.split(/[。\n]/).find((s) => /我想|我要|我希望/.test(s));
  return sentence ? sentence.trim().slice(0, 200) : null;
}

/** 判断一条文本是否表达用户偏好。 */
export function isPreference(text: string): boolean {
  return /我想|我要|我希望/.test(text);
}

/** 从记忆条目聚合用户画像（弱点/优势/偏好）。 */
export function buildProfile(entries: MemoryEntry[]): {
  weaknesses: string[];
  strengths: string[];
  preferences: string[];
} {
  return {
    weaknesses: entries.filter((e) => e.type === 'weakness').map((e) => e.content),
    strengths: entries.filter((e) => e.type === 'strength').map((e) => e.content),
    preferences: entries.filter((e) => e.type === 'preference').map((e) => e.content),
  };
}
