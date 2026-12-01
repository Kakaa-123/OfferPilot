# OfferPilot · Fork

本仓库是 [OfferPilot](https://github.com/ranxi2001/OfferPilot) 的 fork，按 zero2Agent 课程 `final-project` 12 篇源码，**忠实还原 TypeScript 版的十层 Harness 架构**。

## 十层忠实还原

| 层 | 提交 | 还原内容 |
|---|---|---|
| Query Engine（03） | `9724847` | SQLite `QueryCache` + `TokenBucketLimiter` + 成本感知 `TokenCounter` + 按 task 路由的 `ModelRouter`，`query()` 走「预算→路由→缓存→限流→重试→记录」 |
| Tools（04） | `c2b6bbd` | 沿用 14 个业务工具（STT/说话人分离/语音分析/文件读取需外部服务，未落地） |
| Skills（04） | `c2b6bbd` | `src/skills/` 注册表 + 4 个 Skill |
| Knowledge（05） | `a8d8399` | 解析器补 `source/gapAnalysis/keywords/dimensionLabel`，content 与 tags 富化 |
| Context（06） | `14b7628` | `ContextManager`：`setSystemPrompt/setProfile/setTaskContext/addMessage/build/autoCompact`（三级压缩）+ `Compressor` + `TokenBudget` |
| Memory（06） | `14b7628` | `MemoryStore`（type/key/value/confidence/expires_at）+ `MemoryRetriever` + `MemoryTriggers` |
| Permission（07） | `0011770` | 默认拒绝 + `DEFAULT_RULES` + `RiskClassifier` + `PermissionConfirm`（30s 超时）+ `AuditLogger` + approvalCache |
| Session（07） | `bfa70bd` | `created/processing/paused/completed/failed` 状态机 + `checkpoints` 表 + `CheckpointManager` + `SessionRestorer` |
| Command（08） | `e182aa8` | `Command{args/examples}` + `ParsedArgs{positional/flags}` + 9 个命令 + `createCommandParser` |
| Hook（08） | `cdf64fd` | 5 种 outcome + 7 个内置 hook + `Dispatcher` |
| Sub-agent（09） | `3168e9d` | `content/expression/speech/report` 四角色 + `contextBoundary` 隔离 + `Orchestrator`（并行） |

## 边界（无法在无外部服务下落地）

- **STT 多引擎（Whisper/FunASR）、说话人分离、语音特征（语速/停顿）**：需要外部 ASR 模型或音频库
- **`transcribe` / `read_file` 等流水线工具**：依赖上述语音/文件处理链路
- **部署（11）/ Web UI（12）**：与仓库现状（Go 镜像 / Next 16）不同，属产品与部署层面

## 测试

- `tsc --noEmit` ✅
- `vitest run tests/unit` + `tests/e2e`：**110/110** ✅
- 知识库：36 篇 → **494 条**，FTS5 检索可用

## 快速运行

```bash
npm install
npm run build-kb -- --dir knowledge --db data/agent.db

# 启动 TS 后端
DB_PATH=data/agent.db PORT=3002 npm run serve:legacy
```

## 原项目

[ranxi2001/OfferPilot](https://github.com/ranxi2001/OfferPilot)
