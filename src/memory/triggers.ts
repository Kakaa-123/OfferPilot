import type { UserProfile } from './types.js';
import type { MemoryStore } from './store.js';
import type { EmbeddingProvider } from '../knowledge/search.js';

// 诊断报告 / 单题诊断的最小结构（用于触发记忆写入）。
export interface DiagnosisReport {
  summary: {
    overallScore: number;
    totalQuestions: number;
    contentAvg: number;
    speechAvg: number;
    topWeaknesses: string[];
  };
}

export interface ContentDiagnosis {
  overallScore: number;
  keyMissing: string[];
}

/** 记忆写入触发器：写入不靠 Agent 自由决定，按明确规则触发；写入时同步生成向量。 */
export class MemoryTriggers {
  constructor(
    private readonly store: MemoryStore,
    private readonly embeddingProvider?: EmbeddingProvider,
  ) {}

  async afterDiagnosis(report: DiagnosisReport): Promise<void> {
    const profile = this.store.getProfile();
    this.store.updateProfile({
      lastDiagnosisScore: report.summary.overallScore,
      totalDiagnoses: (profile.totalDiagnoses ?? 0) + 1,
      scoreHistory: [
        ...(profile.scoreHistory ?? []),
        { date: new Date().toISOString().slice(0, 10), score: report.summary.overallScore },
      ].slice(-20),
    });

    if (report.summary.topWeaknesses.length > 0) {
      this.updateWeakDimensions(report.summary.topWeaknesses);
    }

    const id = this.store.create('diagnosis_summary', `diag-${Date.now()}`, {
      date: new Date().toISOString().slice(0, 10),
      totalQuestions: report.summary.totalQuestions,
      overallScore: report.summary.overallScore,
      contentAvg: report.summary.contentAvg,
      speechAvg: report.summary.speechAvg,
      topWeaknesses: report.summary.topWeaknesses.slice(0, 3),
    });
    await this.indexEntry(id, `${report.summary.topWeaknesses.join(' ')} 综合得分 ${report.summary.overallScore}`);
  }

  async afterSingleQuestion(question: string, diagnosis: ContentDiagnosis, dimension: string): Promise<void> {
    if (diagnosis.overallScore < 50) {
      const existing = this.store.retrieve({ type: 'weak_point', key: dimension });
      const keyMissing = diagnosis.keyMissing[0] ?? '回答深度不足';
      const alreadyKnown = existing.some((e) =>
        (e.value as { description?: string }).description?.includes(keyMissing)
      );

      if (!alreadyKnown) {
        const id = this.store.create('weak_point', dimension, {
          question: question.slice(0, 80),
          score: diagnosis.overallScore,
          description: keyMissing,
          dimension,
        });
        await this.indexEntry(id, `${question} ${keyMissing}`);
      } else {
        const match = existing.find((e) =>
          (e.value as { description?: string }).description?.includes(keyMissing)
        );
        if (match) this.store.update(match.id, match.value, true);
      }
    }
  }

  onUserInfo(info: Partial<UserProfile>): void {
    this.store.updateProfile(info);
  }

  private async indexEntry(id: string, text: string): Promise<void> {
    if (!this.embeddingProvider) return;
    try {
      const vector = await this.embeddingProvider.embed(text);
      this.store.setEmbedding(id, vector);
    } catch {
      // embedding 失败不阻断记忆写入
    }
  }

  private updateWeakDimensions(weaknesses: string[]): void {
    const profile = this.store.getProfile();
    const current = new Set(profile.weakDimensions ?? []);
    for (const w of weaknesses) current.add(w);
    this.store.updateProfile({ weakDimensions: [...current].slice(-5) });
  }
}
