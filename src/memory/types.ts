export type MemoryType = 'user_profile' | 'diagnosis_summary' | 'weak_point' | 'preference';

export interface MemoryEntry {
  id: string;
  type: MemoryType;
  key: string;        // 语义标识符
  value: unknown;     // 结构化数据
  confidence: number; // 0-1，多次验证后提升
  createdAt: string;
  updatedAt: string;
  expiresAt?: string; // 短期记忆有过期
  accessCount: number;
}

export interface UserProfile {
  targetRole?: string;
  techStack?: string[];
  experience?: string;
  weakDimensions?: string[];
  strongDimensions?: string[];
  lastDiagnosisScore?: number;
  totalDiagnoses?: number;
  scoreHistory?: Array<{ date: string; score: number }>;
}
