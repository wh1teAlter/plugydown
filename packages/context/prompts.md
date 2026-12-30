# 结构化提示词与验收

## 从请求到最小工作流

主入口为 `src/skills/context/SKILL.md`。先按 `references/runtime.md` 找到同一安装单元的 Runtime，
运行普通 inspect，再处理活动事务、损坏、旧布局、缺失与就绪状态。针对就绪仓库单独协商扩展。
用户决定写入范围。只读预览不采集临时 Git 证据、不推进已有事务、不写反馈，也不会创建 dry run 候选。

| 维护位置 | 负责的决定 |
|---|---|
| 主 Skill 的 Routes 表 | 按意图、授权和状态选择命令和必读材料。相同操作的预览和应用分开 |
| runtime.md、reading.md | 安装定位、传输、协商、旧版回退、逐级读取和预算 |
| audit.md、writing.md | 来源和确认判断、CI 边界、知识写法和反例 |
| knowledge-planning.md、experience-extraction.md | 九项调查、内联规划、失败与成功经验的适用边界 |
| knowledge-quality.md | 规范覆盖与批准前检查，依托统一能力协商 |
| upgrade.md、Upgrade 命令 | 盘点与计划、授权后的候选比对、重新审查 |
| transaction.md、recovery.md | 证据、完整候选、批准与失败处理 |
| roles.md、三个角色定义 | 七项输入 Brief、工具和写入范围、分角色交接 |
| examples.md | 用户请求、调用响应、映射样例与中断演练，仅按需查阅 |

每个命令给出目标、前提、决策表、过程、输出和完成条件。直接从宿主调用命令时，先回到主 Skill 选择路由。
由主 Skill 发起时，按 Runtime 参考中的平台路径读取相同命令正文，避免递归调用。平台生成的命令名和
目录仍由 AAPlugin 决定。Codex 和 Antigravity 共用三条入口提示，其余意图可直接用自然语言表达。

低风险单次内联交接可合并字段，仍须保留七项 Brief 和明确的 Allowed writes。角色分别返回六项结果。Investigator 标记事实、证据、冲突和
审阅缺口，Recorder 交付候选差异、去向及所需验证，Reflector 说明适用边界与建议。
缺少必需证据时，接收者停止依赖该结论的操作。交接仅在会话中使用。存储的 Feedback 仍遵守五节格式。
宿主执行授权判断和语义复核，Runtime 执行确定性验证与双指纹检查。沿用 format 1，无需迁移。
插件版本变化时刷新章节地址、游标和升级计划。

## 复现

在工程根执行以下命令。

```sh
pnpm --filter @plugydown/context test tests/delivery
pnpm build
pnpm --silent --filter @plugydown/context run bench:prompts
pnpm verify:delivery
```

`bench:prompts` 从 delivery.json 和实际交付目录读取 UTF-8 字节。core 含宿主生成的 Skill 头部。
start 加上 Runtime 启动参考。preflight 按路由计入命令与检查材料。required 再计入写操作采证前的 Transaction。
deep 按正文编辑计入 Writing、角色说明、索引和相应角色。Migrate 仅用复核角色。每个文件在同一路径中计一次。
同一文件的重复注入、角色调用次数、模型生成的 Brief、用户消息、Runtime 响应和按条件额外查阅的内容
均不在此计量内。估算 tokens 为总字节除三后向上取整。该命令不调用模型，也不修改安装单元。

### 0.12 按需写作成本

新增 Status 只读路由，Upgrade 预览与应用共用升级命令。仅确认更新省去 Writing 与 Recorder。
`writing.md` 说明如何按类型读取含路径、YAML、正文和写作问题的模板。只有证据足以提炼经验时才加载
Reflector 和提炼指南，分别以 `experienceInit` 与 `knowledgeUpgrade` 统计。模板响应不计入文件成本。

预览默认报告变化、风险和待决项，逐节映射保留在审阅中，按需输出。
普通读取只加载 Skill、Runtime 和 Reading。结构升级使用 `deep["Upgrade apply"]`，
知识升级另计只读 Reflector 和经验提炼指南。当前字节数以本次构建后的 `bench:prompts` 为准，
本地对照记录放在仓库根的 `.scratch/acceptance/`。提示词文件大小不能证明任务提效或模型遵循率。

### 0.10 与 0.11 的 Codex 分发物对照

| 同一任务 | 0.10.0 字节 | 0.11.0 字节 | 新版估算 tokens | 字节降幅 |
|---|---:|---:|---:|---:|
| 核心 Skill | 12,099 | 6,444 | 2,148 | 46.7% |
| 启动与第一次调用 | 35,946 | 10,309 | 3,437 | 71.3% |
| 普通章节阅读 | 35,946 | 14,778 | 4,926 | 58.9% |
| 只读升级预览 | 45,662 | 18,355 | 6,119 | 59.8% |
| Deep Init | 54,369 | 29,751 | 9,917 | 45.3% |
| 普通 Deep Update | 45,895 | 40,408 | 13,470 | 12.0% |
| Deep 原位升级 | 55,611 | 43,985 | 14,662 | 20.9% |

旧基线按原安装单元的必读文件计算。普通阅读为主 Skill 和完整 runtime.md，预览再加 upgrade.md，
保守地未计旧 Update 命令。Deep 操作计命令、角色索引、Investigator 和 Recorder，旧 Init 与原位升级
另含原 upgrade.md。这是文件规模对比。不同宿主的注入策略、缓存、推理质量和延时需要另行测量。

## 验收边界

离线用例将典型意图人工标注到路由，校验权限、指南选择、故障分支、角色模板和实际交付路径。
`scripts/prompts.ts` 仅读取 Markdown 验收结构，不在消费仓库执行意图分类或生成指令。
篡改路由、无效 JSON、缺少指南或权限不符必须可检出。
各平台仍需在隔离仓库按 `host-validation.md` 进行实际行为验收。
按上下文所选分支、实际写入、已验证证据和遗漏分别记录结果，避免将静态检查解释成模型遵循率。
