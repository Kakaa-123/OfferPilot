import { pipeline, env } from '@huggingface/transformers';
import type { EmbeddingProvider } from './search.js';

// 国内无法直连 huggingface.co，走镜像下载模型权重
env.remoteHost = 'https://hf-mirror.com';

// 最快/最小的本地 embedding 模型（384 维）。若要更好中文效果，可换成
// 'Xenova/bge-small-zh-v1.5'（512 维，稍大）或
// 'Xenova/paraphrase-multilingual-MiniLM-L12-v2'（384 维，多语言）。
export const LOCAL_EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2';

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
  dimensions = 384;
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

  async embedBatch(texts: string[]): Promise<number[][]> {
    const results: number[][] = [];
    for (const text of texts) results.push(await this.embed(text));
    return results;
  }
}
