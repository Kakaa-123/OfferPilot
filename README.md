# OfferPilot · Fork

本仓库是 [OfferPilot](https://github.com/ranxi2001/OfferPilot) 的 fork，按 zero2Agent 课程「十层 Harness」还原并补齐 TypeScript 版（`src/`）的各层能力。

## 十层还原情况

| 层 | 补齐内容 |
|---|---|
| Tools | 沿用原作者 14 个工具（STT / 说话人分离 / 语音分析未落地，需外部服务） |
| Skills | 新增 `src/skills/`：注册表 + 4 个 Skill（文字稿 / 录音 / 模拟面试 / 单题对标） |
| Query Engine | 新增 cache、rate-limiter、token-counter，并接入 `engine.query` |
| Context | 新增 config + compressor；接线 immediate / session 层，启用 `compressAsync` |
| Memory | 新增写入路径（话题 / 偏好）+ triggers，跨轮可召回 |
| Permission | 默认拒绝 + `DEFAULT_RULES`（14 个工具）+ 风险分级 |
| Session | checkpoint 持久化到 SQLite + rewind 回滚 |
| Command | 新增 `/clear` `/model` `/score` `/report`（共 9 个） |
| Hook | block 语义 + 错误隔离 + enable/disable + result-compress |
| Sub-agent | 新增 Orchestrator（并行派发 + 汇总） |

## 快速运行

```bash
npm install
npm run build-kb -- --dir knowledge --db data/agent.db

# 启动 TS 后端
DB_PATH=data/agent.db PORT=3002 npm run serve:legacy
```

## 原项目

[ranxi2001/OfferPilot](https://github.com/ranxi2001/OfferPilot)
