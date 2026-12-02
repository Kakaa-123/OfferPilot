# OfferPilot · Fork

本仓库是 [OfferPilot](https://github.com/ranxi2001/OfferPilot) 的 fork。按 zero2Agent 课程 `final-project` 源码，忠实还原 TypeScript 版十层 Harness 架构。

## 改动记录（按 commit，最新在上）

### `59a388a` feat(ts): local MiniLM embedding + knowledge hybrid search + memory vector recall

- `knowledge/local-embedding.ts`：新增 `LocalEmbeddingProvider`（`@huggingface/transformers` 本地跑 `Xenova/all-MiniLM-L6-v2`，384 维，走 `hf-mirror.com` 镜像，进程内单例）。
- `knowledge/index.ts` + `index.ts`：`embed` 命令加 `--local`，无需 API key 本地生成向量。
- `tools/builtin/search-knowledge.ts`：检索切到 `searchAsync` 混合检索（FTS + 语义向量），模型不可用时退回纯 FTS。
- `memory/store.ts`：`memories` 加 `embedding` 列 + `setEmbedding` / `getEmbedded`（含旧库 `ALTER TABLE` 迁移）。
- `memory/retriever.ts`：`retrieveForDiagnosisAsync` 用余弦相似度做向量召回，取代 LIKE。
- `memory/triggers.ts`：写入记忆时同步生成向量。
- `agent/loop.ts` / `app.ts` / `hooks/post-tool/memory-trigger.ts`：接入本地 provider。
- 依赖：新增 `@huggingface/transformers@^4.3.2`。

用法：

```bash
npm run build-kb -- --dir knowledge --db data/agent.db   # 解析 494 条
npm run embed -- --local --db data/agent.db              # 生成 494 条向量（本地 MiniLM）
```

注意：`all-MiniLM-L6-v2` 是英文模型，中文语义一般；要更好中文效果把 `LOCAL_EMBEDDING_MODEL` 换成 `Xenova/bge-small-zh-v1.5`。

### `17acaf2` fix(ts): handle object output from sub-agent in diagnose_answer

- 修复 `diagnose-answer.ts`：子 Agent 的 `parseOutput` 返回已解析对象后，工具仍按字符串 `.match()` 提取 JSON 导致回退规则，现同时兼容字符串与对象两种输出。

### `6690598` docs: final README with 10-layer faithful restoration status

- 重写 README，列出十层忠实还原对照表、边界与测试。

### `a8d8399` feat(ts): enrich knowledge parser with source/gap/keywords/dimensionLabel

- `knowledge/parser.ts`：解析器补 `source`（来源）、`gapAnalysis`（差距在哪）、`keywords`（技术词）、`dimensionLabel`（维度中文名），`content` 富化、`tags` 写入关键词。
- `knowledge/types.ts`：`KnowledgeEntry` 增加对应可选字段。

### `9724847` refactor(ts): faithfully restore Query Engine

- `cache.ts`：`ResponseCache` → SQLite `QueryCache`（sha256 键 + TTL + `evictExpired`）。
- `rate-limiter.ts`：`TokenBucket` → `TokenBucketLimiter`（令牌桶 + 排队）。
- `token-counter.ts`：新增成本感知 `TokenCounter`（按 provider 计价 + `checkBudget`），保留 `TokenBudget`。
- `router.ts`：新增按 task 路由的 `ModelRouter` + `DEFAULT_ROUTES`。
- `engine.ts`：`query()` 走「预算检查 → task 路由 → 缓存 → 限流 → 重试 → 记录 token → 写缓存」。

### `3168e9d` refactor(ts): faithfully restore Sub-agent layer

- `types.ts`：`SubAgentConfig{name,tools[],maxTurns,timeout,contextBoundary[]}`。
- `roles.ts`：`content / expression / speech / report` 四角色 + `diagnostician`。
- `runtime.ts`：每个子 Agent 独立 `ContextManager(8k)` + `contextBoundary` 白名单注入 + JSON 解析 + 超时。
- `orchestrator.ts`：`diagnoseQuestion` / `diagnoseBatch` / `generateFinalReport` / `parallel` + 加权总分。
- `pool.ts` 补 `runAll` / `getStats`；`ToolRegistry` 补 `getSchemasFor` / `resolve`。

### `e182aa8` refactor(ts): faithfully restore Command layer

- `types.ts`：`Command{args,examples}` + `ParsedArgs{positional,flags}` + `CommandResult{output,action}`。
- `parser.ts`：`parse` / `parseArgs`（`--flag value`）/ `execute(input, session)` / 别名解析。
- 9 个命令：`help / status / reset / history / skip / budget / config / hooks / quit`。
- `registry.ts`：`createCommandParser(deps)` 工厂注入依赖。

### `cdf64fd` refactor(ts): faithfully restore Hook layer + Dispatcher

- `types.ts`：`HookTiming` + `HookContext{toolCall,result,session,metadata}` + `HookOutcome` 5 种。
- `pipeline.ts`：`runPre` / `runPost` / `register` / `unregister` / `enable` / `disable`，Hook 报错不阻断。
- 7 个内置 hook：`pre-tool/{permission-check,input-sanitize,budget-check}` + `post-tool/{audit-log,result-compress,memory-trigger,progress-update,metric-emit}`。
- 新增 `agent/dispatcher.ts`：执行 tool + 调用 hooks，治理逻辑外置。

### `bfa70bd` refactor(ts): faithfully restore Session layer

- `types.ts`：`SessionStatus = created/processing/paused/completed/failed`，Session 带 `config/progress/state/contextManager`。
- `state.ts`：状态机 + `canTransition`。
- `checkpoint.ts`：`CheckpointManager`（每 N 题检查点，SQLite `checkpoints` 表）。
- `rewind.ts`：`SessionRestorer`（resume / rewindTo）。
- `manager.ts`：`SessionManager`（独立 sessions.db + `create/get/list/updateStatus/updateProgress/updateState/save/delete`）。

### `0011770` refactor(ts): faithfully restore Permission layer

- `types.ts`：`PermissionRule{match,level,action,rememberApproval}` + `PermissionDecision`。
- `rules.ts`：`DEFAULT_RULES`（默认拒绝 + 显式允许，工具名对齐实际实现）。
- `classifier.ts` / `confirm.ts` / `audit.ts`：风险分类、readline 确认（30s 超时）、SQLite 审计。
- `gate.ts`：默认拒绝 + `checkTool` 异步 + approvalCache。

### `14b7628` refactor(ts): faithfully restore Context & Memory

- Context：`config.ts`（分层预算）+ `budget.ts` + `compressor.ts` + `manager.ts`（`setSystemPrompt/setProfile/setTaskContext/addMessage/build/autoCompact` 三级压缩）。
- Memory：`store.ts`（type/key/value/confidence/expires_at）+ `retriever.ts` + `triggers.ts`。

### `646475e` docs: changelog in reverse chronological order by commit

- README 改动记录改为按 commit 时间倒序。

### `c2753ee` docs: rewrite README as step-by-step changelog

- README 改为按提交顺序的改动记录。

### `7c9471f` feat(ts): restore 10-layer harness

- 早期一次性补齐七层（后被 `14b7628` 起逐层忠实重写取代）。

### `ea057a6` docs: rewrite README to focus on fork improvements

- 去掉原作者 banner/截图/功能表，只保留本 fork 改动。

### `a4a9067` docs: add fork improvements section to README

- 原 README 顶部插入「本 Fork 的改进」一节。

### `c2b6bbd` feat(ts): add query-engine cache/rate-limiter/token-counter and skills layer; fix KB CRLF parsing

- 新增 `cache/rate-limiter/token-counter`（后被 `9724847` 重写）。
- 新增 `src/skills/`（4 个 Skill）。
- 修复 `parser.ts` CRLF 解析：知识库 36 条 → 494 条。

## 测试

- `tsc --noEmit` ✅
- `vitest run tests/unit` + `tests/e2e`：**110/110** ✅
- 线上端到端（真实 DeepSeek）：会话、SSE、FTS 检索、子 Agent LLM 诊断 ✅

## 快速运行

```bash
npm install
npm run build-kb -- --dir knowledge --db data/agent.db
DB_PATH=data/agent.db PORT=3002 npm run serve:legacy
```

## 后续改动规范（给未来的维护者）

改了代码/文档后，请按下面格式同步更新本文件：

1. **先提交**：commit message 用 Conventional Commit（`feat:` / `fix:` / `refactor:` / `docs:` / `chore:`）。
2. **在本文件「改动记录」最顶部（最新在上）加一条**：
   - 标题 = `<commit hash> <commit message>`
   - 下面用 `-` 逐条写**改了什么**（改哪个文件、行为怎么变、加/删了什么）。
3. **改 agents 也一样**：新增/修改子 Agent 角色、Orchestrator、角色接线、agent 用到的工具，都按上面格式记一条，不要只改代码不改 README。
4. **提交前先验证**：`tsc --noEmit` 和 `vitest run tests/unit tests/e2e` 都要通过再 push。

示例：

```markdown
### `abc1234` feat(ts): 新增 resume-matcher 子 Agent

- `sub-agent/roles.ts`：新增 `RESUME_MATCHER` 角色，tools 白名单 `analyze_jd` + `match_resume_jd`。
- `app.ts`：注册该角色并接进 `Orchestrator.diagnoseQuestion`。
```

## 原项目

[ranxi2001/OfferPilot](https://github.com/ranxi2001/OfferPilot)
