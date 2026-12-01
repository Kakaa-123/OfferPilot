# OfferPilot · Fork

本仓库是 [OfferPilot](https://github.com/ranxi2001/OfferPilot) 的 fork，记录我对 **TypeScript 版（`src/`）** 的一步步改动。

## 改动记录

### ① 补齐 Query Engine 三件套 + Skills 层（`c2b6bbd`）

- 新增 `src/query-engine/cache.ts`（精确匹配缓存：哈希键 + TTL + 容量上限）
- 新增 `src/query-engine/rate-limiter.ts`（令牌桶限流）
- 新增 `src/query-engine/token-counter.ts`（token 粗估 + 累进预算）
- 在 `engine.query` 中**可选接入**缓存与限流（默认关闭）
- 新增 `src/skills/`：注册表 + 4 个 Skill（文字稿诊断 / 录音诊断 / 模拟面试 / 单题对标）
- 修复 `src/knowledge/parser.ts` 的 CRLF 解析 bug：知识库从 36 条 → **494 条**

### ② 构建知识库 + 部署运行 TS 版（`c2b6bbd`）

- `npm run build-kb -- --db data/agent.db`（494 条，FTS `RAG` 命中 72）
- `serve:legacy` 起 TS 后端，验证 `/health` + 真实模型 SSE

### ③ 还原十层架构剩余七层（`7c9471f`）

- **Context**：新增 config + compressor；`getStats` / `needsCompaction`；接线 immediate / session 层；loop 改用 `compressAsync`
- **Memory**：新增写入路径（话题 / 偏好）+ `triggers.ts`
- **Permission**：默认拒绝 + `DEFAULT_RULES`（14 个工具）+ 风险分级
- **Session**：checkpoint 持久化到 SQLite + rewind 落库（新增 `session_checkpoints` 表）
- **Command**：新增 `/clear` `/model` `/score` `/report`（共 9 个）
- **Hook**：`block` 语义 + 错误隔离 + enable/disable + `result-compress`
- **Sub-agent**：新增 `orchestrator.ts`（并行派发 + 汇总）
- 更新 `permission-gate` 单测以匹配「默认拒绝」语义

### ④ README 迭代（`a4a9067` / `ea057a6`）

- 从「在原 README 里加一节」重写为「只保留本 fork 改动的精简 README」

## 十层还原情况

| 层 | 状态 |
|---|---|
| Tools | 沿用原有 14 个（STT / 说话人分离 / 语音分析未落地） |
| Skills | ✅ 新增 4 个 Skill |
| Query Engine | ✅ 补齐 cache / rate-limiter / token-counter |
| Context | ✅ 分层预算 + 压缩 + 分层接线 |
| Memory | ✅ 写入路径 + 偏好识别 |
| Permission | ✅ 默认拒绝 + 规则 + 风险分级 |
| Session | ✅ checkpoint 持久化 + 回滚 |
| Command | ✅ 9 个（原 5 + 新 4） |
| Hook | ✅ block + 错误隔离 + 启停 |
| Sub-agent | ✅ Orchestrator 并行派发 |

## 测试

- `tsc --noEmit` ✅
- `vitest run tests/unit`：102 / 102 ✅
- `vitest run tests/e2e`：9 / 9 ✅
- 运行时冒烟：`/health` + `/api/chat` SSE + 记忆落库 ✅

## 快速运行

```bash
npm install
npm run build-kb -- --dir knowledge --db data/agent.db

# 启动 TS 后端
DB_PATH=data/agent.db PORT=3002 npm run serve:legacy
```

## 原项目

[ranxi2001/OfferPilot](https://github.com/ranxi2001/OfferPilot)
