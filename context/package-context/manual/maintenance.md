---
schema: plugydown.context.document/v1
id: package-context.maintenance
description: "按用户意图选择 Init、Reinit、Update、Upgrade 或 Prune，核对授权、候选检查、旧地址去向和源码覆盖。"
kind: guide
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.knowledge-model
    - package-context.transactions
    - package-context.confirmation-history
code:
  paths:
    - packages/context/src/commands/init.md
    - packages/context/src/commands/prune.md
    - packages/context/src/commands/reinit.md
    - packages/context/src/commands/update.md
    - packages/context/src/commands/upgrade.md
    - packages/context/src/runtime/authoring.ts
    - packages/context/src/runtime/in-place.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/runtime/upgrade.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/audit.md
    - packages/context/src/skills/context/references/knowledge-planning.md
    - packages/context/src/skills/context/references/knowledge-quality.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/skills/context/references/upgrade.md
    - packages/context/tests/runtime/transaction.test.ts
    - packages/context/tests/runtime/upgrade.test.ts
---

# 先按用户允许的结果选择知识维护流程

先核对[现场状态](runtime-requests.md#ctx-contract)和[请求授权](../../../packages/context/src/skills/context/SKILL.md)。发现更大的改进机会时先列建议，不扩大原选区。

<a id="ctx-applicability"></a>
## 从仓库状态和请求确定停止点

- 状态、审计、计划和预览只读。不得暂存、采集新 Git 证据、写 Feedback、恢复或演练。明确获准的演练也不能提交。遇到活动锁先查[恢复条件](../design/transactions.md#ctx-recovery)。
- 有真实 HEAD 且没有知识树时才启动 [Init](../../../packages/context/src/commands/init.md)。已有树要整体替换，先做[重建预览](#ctx-reinit)，再取得明确授权。
- [Update](../../../packages/context/src/commands/update.md)保留结构与公开地址，可同步事实、修正失效绑定或原位删除已核实的复述。重排旧节须另审 Upgrade。只有小型、非结构、映射完整且无跨域疑问时可用 Light，其余用 Deep。见[复核分工](../design/transactions.md#ctx-invariants)。
- 合并文档、退役公开地址或释放仍有效的独占来源，须明确范围、来源完整并走 [Deep Prune](#ctx-prune)。
- [Upgrade](../../../packages/context/src/commands/upgrade.md)执行已审计划，走 Deep Update。需要移动、合并或退役时另定范围。清理确认历史另走 [Compact](../design/confirmation-history.md#ctx-compact)。

<a id="ctx-procedure"></a>
## 从证据到可复核的候选

依据[调查问题](../../../packages/context/src/skills/context/references/knowledge-planning.md)核实事实，再按[质量准则](../../../packages/context/src/skills/context/references/knowledge-quality.md)逐条判断。Init 只能从现有证据提炼，关键理由或边界缺证时报告缺口，不猜测。为每项任务保留唯一答案，回放正常路径和停止条件。

普通 Update 先区分准确、需改和未验证。仅将完整复核过、仍准确且获准的现有 ID 放入 `confirmedDocumentIds`。没有就省略。仅确认不改正文，不安排作者。

按[事务协议](../../../packages/context/src/skills/context/references/transaction.md)在验证前检查完整差异和任务。`dry_run` 或 `no_change` 到此结束。仅在 `ready_for_review` 时，按[复核分工与双指纹批准](../design/transactions.md#ctx-invariants)复验。不能用新确认代替缺失证据。

<a id="ctx-reinit"></a>
## 全仓重建怎样避免照抄和漏掉旧经验

[Reinit](../../../packages/context/src/commands/reinit.md)先[盘点原树](runtime-requests.md#ctx-reinit-preview)，另按现有工程证据独立规划。核查未提交内容、权限、公开地址、调用方和[历史保留范围](../design/confirmation-history.md#ctx-reinit-history)。原件不可恢复、Git 操作未结束或有未合并路径时停止，不能先删正式树伪造空仓。

从空候选起草后，分别回放新任务和旧入口。仅旧文档记载的审批人、失败处理和安全例外若未被替代，必须保留。与现有证据冲突、独有知识或外部调用没有去向时不批准。外部文件只作证据，事务备份也不是长期存档。

<a id="ctx-upgrade"></a>
## 旧节移动后如何证明还找得到

原位升级保留文档集合、身份、路径、头部原始字节、权限和公开地址。按同一选区取齐正式写作检查与升级预览。只核对 Context 和点名的外部 Markdown，外部依据须冻结。查已退役路径的缺失入链用全仓范围，缩小选区须重做预览。

按[比对协议](../../../packages/context/src/skills/context/references/upgrade.md)分别检查两份候选结果。两者共用 `runId` 和冻结的 `scope`，不用 paths 选区或 `confirmedDocumentIds`。`upgrade.preview` 传正式预览的 `snapshotFingerprint`、相同的 `externalPaths`，按需给 `decisions`，返回原树的 `contextFingerprint`。`knowledge.inspect` 传 `mode: "check"`，不带上述预览字段，返回候选的树指纹。

[自动匹配](../../../packages/context/src/runtime/upgrade.ts)只覆盖已证明等价的直属内容。单独交代前言、子节、拆分和合并。目标不明、歧义或延后处理都阻止批准。验证前两项查询都须无错误。`validate` 返回 `status=dry_run` 或 `status=no_change` 时停止，候选已清理。只有 `data.outcome=ready_for_review` 才重查，两份结果均须无错误且 `candidateFingerprint` 都与验证结果一致。

<a id="ctx-prune"></a>
## 删掉一篇重复文档，为什么仍然丢失覆盖

[Prune](../../../packages/context/src/commands/prune.md)须有明确的范围授权和完整的正式来源。来源选错或原文件消失时，先获准用 Update 修正声明和链接。若文件仍在而正文已由代码接管，可在一次 Deep Prune 中退场。

- 逐条审查原声明。仍有独有理由或例外，就连同真实依据交给存活文档。不要向无关文档分摊路径。
- 对退出全树覆盖的文件，单独探测 `capabilityVersion: 3`，确认 `codeRetirements: 1`。按[请求契约](../../../packages/context/src/runtime/protocol.ts)在 `begin` 的 `codeRetirements` 中为每个原 `documentId` 列出精确的 `releasedPaths` 和 `replacementPaths`。`basis` 为 `enforced` 时必须给 `verificationPaths`，直接复述用 `restatement`，不传该字段。缺少去向报 `PRUNE_COVERAGE_LOST`，仍受覆盖或只改头部会报 `PRUNE_RETIREMENT_UNUSED`。仅填 `evidencePaths` 无效。
- [事务](../../../packages/context/src/runtime/transaction.ts)冻结文件与计划，不证明测试执行过。先核实有效输入、违规反例及实际修复提示。运行期、安全、数据保护、并发与恢复约束，只有真实防护和针对性验证均已覆盖才能删。退出覆盖后，该路径不再触发文档失配。

<a id="ctx-feedback"></a>
## 一次纠正何时可以变成长期知识

[匹配](../../../packages/context/src/runtime/queries.ts)只提供线索。共享词会误报，译文也可能漏报。由 Reflector 核对反复纠正、严重事件或可复用成功的证据及反例。

按[角色规则](../../../packages/context/src/skills/context/references/roles.md)默认内联。临时写入须单独获准，初始化、重建和原位升级不顺带导入。仅可通过授权的 Update 晋升点名的反馈，失败或未晋升项保留。

<a id="ctx-acceptance"></a>
## 切换后怎样验证任务还能完成

重查正式树指纹、图、写作、确认和受影响的链接。从域入口直读一个成功条件和一个必须停止的例外。列出跳过和未验范围。升级后 `changed=0` 仅表示正式树与自身相同。

<a id="ctx-evidence"></a>
## 门禁负责哪些判断

[写作门禁](../../../packages/context/src/runtime/authoring.ts)和[原位保护](../../../packages/context/src/runtime/in-place.ts)不能验证语义。按[审计](../../../packages/context/src/skills/context/references/audit.md)核对判断，结合[旧节映射](../../../packages/context/tests/runtime/upgrade.test.ts)和[退场反例](../../../packages/context/tests/runtime/transaction.test.ts)检查遗漏。
