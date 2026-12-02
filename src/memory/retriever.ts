import type { MemoryEntry, UserProfile } from './types.js';
import type { MemoryStore } from './store.js';
import type { EmbeddingProvider } from '../knowledge/search.js';

export interface RetrievedMemories {
  profile: UserProfile;
  weakPoints: MemoryEntry[];
  history: MemoryEntry[];
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom === 0 ? 0 : dot / denom;
}

/** 记忆召回：优先用向量相似度做语义召回，退化时用维度/最近召回兜底。 */
export class MemoryRetriever {
  constructor(
    private readonly store: MemoryStore,
    private readonly embeddingProvider?: EmbeddingProvider,
  ) {}

  retrieveForDiagnosis(question: string, dimension?: string): RetrievedMemories {
    const profile = this.store.getProfile();

    const weakPoints = this.store.retrieve({
      type: 'weak_point',
      key: dimension,
      limit: 3,
      minConfidence: 0.6,
    });

    const history = this.store.retrieve({
      type: 'diagnosis_summary',
      limit: 2,
    });

    void question;
    return { profile, weakPoints, history };
  }

  async retrieveForDiagnosisAsync(question: string, dimension?: string): Promise<RetrievedMemories> {
    if (!this.embeddingProvider) {
      return this.retrieveForDiagnosis(question, dimension);
    }

    const profile = this.store.getProfile();

    try {
      const queryVector = await this.embeddingProvider.embed(question);
      const candidates = this.store.getEmbedded();

      const scored = candidates
        .map(({ entry, vector }) => ({ entry, similarity: cosineSimilarity(queryVector, vector) }))
        .sort((a, b) => b.similarity - a.similarity);

      const weakPoints = scored
        .filter((s) => s.entry.type === 'weak_point' && s.similarity >= 0.2)
        .slice(0, 3)
        .map((s) => s.entry);

      const history = scored
        .filter((s) => s.entry.type === 'diagnosis_summary' && s.similarity >= 0.1)
        .slice(0, 2)
        .map((s) => s.entry);

      return { profile, weakPoints, history };
    } catch {
      return this.retrieveForDiagnosis(question, dimension);
    }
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
      parts.push(`近期相关弱点:\n${memories.weakPoints.map((w) => `- ${(w.value as { description?: string }).description}`).join('\n')}`);
    }

    return parts.join('\n');
  }
}
