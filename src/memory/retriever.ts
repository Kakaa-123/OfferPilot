import type { MemoryEntry, UserProfile } from './types.js';
import type { MemoryStore } from './store.js';

export interface RetrievedMemories {
  profile: UserProfile;
  weakPoints: MemoryEntry[];
  history: MemoryEntry[];
}

/** 记忆召回策略：不是每次都把所有记忆塞进上下文，按当前任务语义召回。 */
export class MemoryRetriever {
  constructor(private readonly store: MemoryStore) {}

  retrieveForDiagnosis(question: string, dimension?: string): RetrievedMemories {
    // 1. 始终召回用户画像
    const profile = this.store.getProfile();

    // 2. 按维度召回历史弱点
    const weakPoints = this.store.retrieve({
      type: 'weak_point',
      key: dimension,
      limit: 3,
      minConfidence: 0.6,
    });

    // 3. 召回相关的历史诊断摘要
    const history = this.store.retrieve({
      type: 'diagnosis_summary',
      limit: 2,
    });

    void question;
    return { profile, weakPoints, history };
  }

  formatForContext(memories: RetrievedMemories): string {
    const parts: string[] = [];

    if (memories.profile.targetRole) {
      parts.push(`目标岗位: ${memories.profile.targetRole}`);
    }
    if (memories.profile.techStack?.length) {
      parts.push(`技术栈: ${memories.profile.techStack.join(', ')}`);
    }
    if (memories.profile.weakDimensions?.length) {
      parts.push(`历史弱项: ${memories.profile.weakDimensions.join(', ')}`);
    }
    if (memories.weakPoints.length) {
      parts.push(`近期同维度弱点:\n${memories.weakPoints.map((w) => `- ${(w.value as { description?: string }).description}`).join('\n')}`);
    }

    return parts.join('\n');
  }
}
