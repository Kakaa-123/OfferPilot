import { describe, it, expect } from 'vitest';
import { MemoryStore } from '../../src/memory/store.js';
import { MemoryRetriever } from '../../src/memory/retriever.js';
import type { EmbeddingProvider } from '../../src/knowledge/search.js';

// 确定性假 provider，不依赖真实模型，验证向量召回排序与阈值逻辑。
const vec = { query: [1, 0], rag: [1, 0.1], arch: [0, 1] };
const provider: EmbeddingProvider = {
  dimensions: 2,
  model: 'fake',
  async embed(text: string) {
    if (text.includes('检索增强')) return vec.query;
    if (text.includes('架构')) return vec.arch;
    return vec.rag;
  },
  async embedBatch(texts: string[]) {
    return Promise.all(texts.map((t) => this.embed(t)));
  },
};

describe('MemoryRetriever 向量召回', () => {
  it('按语义相似召回而非 LIKE 关键字匹配', async () => {
    const store = new MemoryStore(':memory:');

    const idRag = store.create('weak_point', 'rag', { description: '只背概念', question: '什么是 RAG' });
    store.setEmbedding(idRag, vec.rag);

    const idArch = store.create('weak_point', 'architecture', { description: '架构不熟', question: '什么是架构' });
    store.setEmbedding(idArch, vec.arch);

    const retriever = new MemoryRetriever(store, provider);
    const mem = await retriever.retrieveForDiagnosisAsync('检索增强生成');

    const descs = mem.weakPoints.map((w) => (w.value as { description: string }).description);
    expect(descs).toContain('只背概念');
    expect(descs).not.toContain('架构不熟');
  });
});
