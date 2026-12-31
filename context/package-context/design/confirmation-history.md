---
schema: plugydown.context.document/v1
id: package-context.confirmation-history
description: "合并后查确认失配与 Git 影响，判断重建保留哪些记录、何时淘汰历史或拒绝合并队列结果。"
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.transactions
    - package-context.maintenance
code:
  paths:
    - packages/context/public/integrations/retention-guard.yml
    - packages/context/public/integrations/retention-proposal.yml
    - packages/context/public/integrations/retention.md
    - packages/context/public/integrations/retention.mjs
    - packages/context/public/schemas/confirmation.schema.json
    - packages/context/public/schemas/meta.schema.json
    - packages/context/src/commands/compact.md
    - packages/context/src/commands/reinit.md
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/delta.ts
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/reinit.ts
    - packages/context/src/runtime/retention.ts
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/skills/context/references/audit.md
    - packages/context/tests/runtime/confirmation.test.ts
    - packages/context/tests/runtime/delta.test.ts
    - packages/context/tests/runtime/reinit.test.ts
    - packages/context/tests/runtime/retention-integration.test.ts
    - packages/context/tests/runtime/retention.test.ts
---

# 合并后两条确认都在，为什么还提示失配

一个分支改正文，另一个改源码，合并后可能得到从未审过的组合。保留两边的真实记录，不能拼出第三份批准。

<a id="ctx-decision"></a>
## 按当前组合判断是否需要复核

先排除坏结构和非法记录，再按[全仓检查示例](../manual/runtime-requests.md#ctx-status)取齐选区的 `confirmation.check` 结果。

- `matched` 仅表示当前组合曾获确认，仍需核实任务涉及的语义。
- `SOURCE_BASIS_CHANGED` 表示内容已知、来源变化。完整复核后仍准确才可在[普通更新](../manual/maintenance.md#ctx-procedure)中仅确认。
- 没有记录或内容未知，重新核实正文和依据。来源不可用先修复，不能用空集合代替。未检查的范围不下结论。

<a id="ctx-rationale"></a>
## 为什么保留多份记录

[记录键](../../../packages/context/src/runtime/confirmation.ts)绑定[格式](../../../packages/context/public/schemas/meta.schema.json)和[完整确认](../../../packages/context/public/schemas/confirmation.schema.json)，与分支、提交、版本和规模基线无关。保留多份可在变基或回退后重新命中，不按时间选最新。

[规范化](../../../packages/context/src/runtime/document.ts)使改注释或行尾可能只影响树指纹。来源仍取决于声明、实际命中和原始字节。不得靠改写无关正文刷新确认。[写入事务](../../../packages/context/src/runtime/transaction.ts)可复用已有键，普通维护不淘汰历史。

<a id="ctx-boundary"></a>
## Git 改动与确认范围为什么对不上

[增量分析](../../../packages/context/src/runtime/delta.ts)按 Git 新旧路径定位受影响文档。确认失配可能早于本次修改。没有两端比较时，`historyCoverage: "not_provided"` 不能解释为历史无变化。

`requiredContext` 只扩大阅读范围。单列 `outOfScopeAffected`，不扩大写权限。证据变化后重取快照。

<a id="ctx-reinit-history"></a>
<a id="ctx-migrate"></a>
## 重建后哪些历史还在

按[原树布局](../../../packages/context/src/runtime/reinit.ts)判断。当前格式保留仓库基线和所有历史确认，包括退役 ID。可识别的旧 `context/meta.json` 不导入旧摘要或基线。混合、未知或损坏的布局一律保留原件并停止。

[重建](../../../packages/context/src/commands/reinit.md)重新建立 Init 规模基线并逐篇复核，即使 ID 和正文相同。若需原样保留 Markdown 并转换旧账本，使用兼容历史版本，旧请求不授权重建。

<a id="ctx-compact"></a>
## 什么时候能删除历史确认

只有获准的唯一主线协调方可以执行 [Compact](../../../packages/context/src/commands/compact.md)。触发阈值只是调度建议。要求干净仓库、完整来源、无 Git 操作或未合并路径，候选只由 Runtime 管理。

[保留策略](../../../packages/context/src/runtime/retention.ts)优先保护当前匹配或已知内容。退役 ID 也保留一条真实记录，避免 Git 推断目录迁移。历史命中可能减少。`retention_review` 必须对照同一计划，确认只有预期删除，存活字节、权限、来源、基线和当前匹配事实不变。过期按[恢复规则](transactions.md#ctx-recovery)处理。

<a id="ctx-ci"></a>
## 合并队列为什么还要复验

维护 PR 审过后，其他贡献可能让待删记录重新命中。按[集中保留接入说明](../../../packages/context/public/integrations/retention.md)先启用[只读保护](../../../packages/context/public/integrations/retention-guard.yml)，再配置[唯一提案方](../../../packages/context/public/integrations/retention-proposal.yml)。固定可信版本，禁止执行待合并分支的维护程序。

[适配器](../../../packages/context/public/integrations/retention.mjs)对普通贡献按共同祖先检查仅新增，对维护请求按最新目标重算删除集。账号和分支前缀只能分流。

合并队列还要在**隔离副本**中用基线的原始字节恢复被删确认，绝不回写业务树。比对恢复前后的当前键、匹配、内容已知和来源可读状态。任一改变都拒绝合并，按新输入重算提案。

按[既定 CI 策略](../../../packages/context/src/skills/context/references/audit.md)取齐同一快照的全仓结果，要求 `unchecked=0`，有不可用来源就拒绝。只有明确采用 `content_guard` 才可接受并披露已知内容的来源漂移，不能自动放宽 `exact_basis`。本地回归不证明远端保护已启用。
