/**
 * 知识库检索质量评测脚本。
 *
 * 评测集：12 条手写中文「语义改写」query → 原始题库问题（ground truth）。
 * 命中的判定标准：检索返回条目的 `question` 字段与期望问题完全一致。
 * 覆盖 fts（词法）/ embedding（语义）/ hybrid（RRF 融合）三条通道。
 *
 * 运行前需先构建知识库并生成 embedding：
 *   npm run build-kb -- --dir knowledge --db data/agent.db
 *   npm run embed -- --local --db data/agent.db
 *
 * 运行：npx tsx scripts/eval-kb.ts
 */
import { openDatabase } from '../src/db/database.js';
import { KnowledgeSearch, getLocalEmbeddingProvider } from '../src/knowledge/index.js';
import type { SearchResult } from '../src/knowledge/types.js';

interface EvalItem {
  query: string;
  expected: string;
}

const EVAL: EvalItem[] = [
  { query: '面试被问任务规划时用 ReAct 还是 Plan-and-Execute 怎么选，我该怎么答？', expected: '你用 ReAct 还是 Plan-and-Execute？为什么？' },
  { query: 'MCP 和 A2A 各管哪一层，为什么不能只用一个协议搞定？', expected: 'MCP 和 A2A 分别解决什么层面的问题？为什么需要两个协议？' },
  { query: 'Agent 要执行 shell 命令，怎么给它加安全防护，避免危险操作？', expected: 'Agent 执行 shell 命令怎么保证安全？还有哪些安全问题？' },
  { query: '线上 Agent 烧 token 太快了，有哪些控制调用成本的办法？', expected: 'Agent 的成本怎么控制？线上烧钱太快怎么办？' },
  { query: '流式输出用 SSE 还是 WebSocket，和普通一次性请求差在哪，Agent 里怎么选？', expected: 'SSE 和 WebSocket、单次调用的区别是什么？Agent 场景该怎么选？' },
  { query: '怎么评估一个 RAG 系统的效果，要看哪些指标，评测集怎么搭？', expected: 'RAG 系统如何评测？有哪些评测维度和指标？评测数据集怎么构建？' },
  { query: '除了准确率，还能用哪些指标来评价线上 Agent 的表现？', expected: '如何量化评估一个上线的 Agent 好坏？除了准确率。' },
  { query: 'BERT 和 GPT 两种模型结构上有什么本质不同？', expected: 'BERT 和 GPT 架构的区别是什么？' },
  { query: '强化学习对齐里 DPO、PPO、GRPO 这几个方法各有什么优劣？', expected: 'DPO、PPO、GRPO 的区别和优缺点？' },
  { query: '大模型分布式训练有 DP、DDP、TP、PP 几种并行，怎么选、区别在哪？', expected: 'DP、DDP、TP、PP——分布式训练并行策略的区别与选型？' },
  { query: '怎么防止用户输入里夹带恶意指令去攻击 Agent？', expected: 'Prompt 注入攻击如何防御？' },
  { query: 'ReAct 模式到底指什么，落地实现时要留意哪些坑？', expected: '什么是 ReAct 模式？在工程实现中需要注意什么？' },
];

type Method = 'fts' | 'embedding' | 'hybrid';

function rankOf(results: SearchResult[], expected: string): number {
  const idx = results.findIndex((r) => r.entry.question === expected);
  return idx === -1 ? Number.POSITIVE_INFINITY : idx + 1;
}

async function evaluate(method: Method): Promise<void> {
  const n = EVAL.length;
  let r1 = 0;
  let r3 = 0;
  let r5 = 0;
  let rrSum = 0;
  const detail: string[] = [];

  for (const item of EVAL) {
    const results =
      method === 'fts'
        ? search.search({ query: item.query, limit: 5, method })
        : await search.searchAsync({ query: item.query, limit: 5, method });

    const rank = rankOf(results, item.expected);
    if (rank <= 1) r1++;
    if (rank <= 3) r3++;
    if (rank <= 5) r5++;
    if (Number.isFinite(rank)) rrSum += 1 / rank;

    detail.push(`  ${Number.isFinite(rank) ? rank : '-'}  ${item.query.slice(0, 24)}`);
  }

  const pct = (x: number) => `${((100 * x) / n).toFixed(0).padStart(2)}%`;
  console.log(`\n=== ${method} ===`);
  console.log(`  recall@1 ${r1}/${n} = ${pct(r1)}`);
  console.log(`  recall@3 ${r3}/${n} = ${pct(r3)}`);
  console.log(`  recall@5 ${r5}/${n} = ${pct(r5)}`);
  console.log(`  MRR      ${(rrSum / n).toFixed(3)}`);
  console.log(detail.join('\n'));
}

const db = openDatabase('data/agent.db');
const search = new KnowledgeSearch(db, getLocalEmbeddingProvider());

await evaluate('fts');
await evaluate('embedding');
await evaluate('hybrid');

db.close();
