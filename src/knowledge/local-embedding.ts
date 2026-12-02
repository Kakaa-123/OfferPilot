import { pipeline, env } from '@huggingface/transformers';
import type { EmbeddingProvider } from './search.js';

// 国内无法直连 huggingface.co，走镜像下载模型权重
env.remoteHost = 'https://hf-mirror.com';

// 中文语义检索用中文模型 bge-small-zh-v1.5（512 维）。若追求速度可换回
// 'Xenova/all-MiniLM-L6-v2'（384 维，英文为主，中文语义差）。
export const LOCAL_EMBEDDING_MODEL = 'Xenova/bge-small-zh-v1.5';

type Extractor = (
  text: string,
  opts?: { pooling?: string; normalize?: boolean },
) => Promise<{ data: Float32Array | ArrayLike<number> }>;

let instance: LocalEmbeddingProvider | undefined;

/** 进程内单例：模型只加载一次，知识库与 memory 共用。 */
export function getLocalEmbeddingProvider(): LocalEmbeddingProvider {
  if (!instance) instance = new LocalEmbeddingProvider();
  return instance;
}

export class LocalEmbeddingProvider implements EmbeddingProvider {
  dimensions = 512;
  model = LOCAL_EMBEDDING_MODEL;
  private extractorPromise: Promise<Extractor> | null = null;

  private getExtractor(): Promise<Extractor> {
    if (!this.extractorPromise) {
      this.extractorPromise = pipeline('feature-extraction', this.model) as Promise<Extractor>;
    }
    return this.extractorPromise;
  }

  async embed(text: string): Promise<number[]> {
    const extractor = await this.getExtractor();
    const out = await extractor(text, { pooling: 'mean', normalize: true });
    return Array.from(out.data as ArrayLike<number>);
  }

  async embedQuery(text: string): Promise<number[]> {
    // bge-*-v1.5 检索任务要求 query 侧加指令前缀，passage 侧不加，可明显提升召回。
    return this.embed(`为这个句子生成表示以用于检索相关文章：${text}`);
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const results: number[][] = [];
    for (const text of texts) results.push(await this.embed(text));
    return results;
  }
}
