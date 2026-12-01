export interface KnowledgeEntry {
  id: string;
  title: string;
  dimension: string;
  dimensionLabel?: string;
  content: string;
  sourceFile?: string;
  question?: string;
  expertAnswer?: string;
  noviceAnswer?: string;
  source?: string;
  gapAnalysis?: string;
  tags?: string[];
  keywords?: string[];
}

export interface SearchResult {
  entry: KnowledgeEntry;
  score: number;
  matchType: 'fts' | 'embedding' | 'hybrid';
}

export interface SearchOptions {
  query: string;
  dimension?: string;
  limit?: number;
  minScore?: number;
  method?: 'fts' | 'embedding' | 'hybrid';
}
