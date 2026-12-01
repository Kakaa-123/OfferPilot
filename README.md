# OfferPilot · Fork

本仓库是 [OfferPilot](https://github.com/ranxi2001/OfferPilot) 的 fork，记录我对 **TypeScript 版（`src/`）** 做的改进。

## 改进了什么

### 1. 补齐 Query Engine 三件套

- `src/query-engine/cache.ts`：精确匹配缓存（哈希键 + TTL + 容量上限），相同请求不再重复调用模型。
- `src/query-engine/rate-limiter.ts`：令牌桶限流。
- `src/query-engine/token-counter.ts`：token 粗估 + 累进预算。
- `engine.ts` 中**可选接入**缓存与限流（默认关闭，不改变原有行为）。

### 2. 补齐 Skills 层（原代码缺失）

- `src/skills/`：注册表 + 4 个任务级 Skill（文字稿诊断、录音诊断、模拟面试、单题对标），复用现有工具。

### 3. 修复知识库解析 bug

- `src/knowledge/parser.ts` 处理 CRLF 行尾：修复前 36 篇 Markdown 只能解析出 36 条文件级条目，修复后正确解析出 **494 条**知识条目，`search_knowledge` 不再回退到 mock。

### 4. 部署并验证 TS 版服务

- 构建知识库：`npm run build-kb -- --dir knowledge --db data/agent.db`（494 条）。
- 启动 TS 后端：`npm run serve:legacy`（`DB_PATH=data/agent.db`，端口 `PORT=3002`）。
- 验证：`/health` 正常、FTS 检索（`RAG` 命中 72 条）、真实模型 SSE 流式输出正常。

## 快速运行

```bash
npm install
npm run build-kb -- --dir knowledge --db data/agent.db

# 启动 TS 后端
DB_PATH=data/agent.db PORT=3002 npm run serve:legacy
```

## 原项目

[ranxi2001/OfferPilot](https://github.com/ranxi2001/OfferPilot)
