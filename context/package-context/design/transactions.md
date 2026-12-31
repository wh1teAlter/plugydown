---
schema: plugydown.context.document/v1
id: package-context.transactions
description: "从 Git 证据、写锁和候选到双指纹批准，定位越界、批准过期和切换中断时可安全恢复的状态。"
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.maintenance
    - package-context.confirmation-history
code:
  paths:
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/reinit.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/runtime/retention.ts
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/skills/context/references/recovery.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/tests/runtime/reinit.test.ts
    - packages/context/tests/runtime/retention.test.ts
    - packages/context/tests/runtime/transaction.test.ts
---

# 一次知识写入什么时候才算生效

只有 Runtime 切换并复验正式树，写入才生效。候选、验证成功和批准都只是中间状态。

<a id="ctx-mechanism"></a>
## 谁在什么阶段可以改文件

先查[命令授权](../manual/maintenance.md#ctx-applicability)。同一业务根只允许一个运行，锁不按时间或 PID 过期。`nextAction` 不授权写入，Git 暂存、提交、推送和发布另需授权。

- `begin` 后核对 runId、候选路径和范围。只让一位 Recorder 编辑获准的候选 Markdown。正式树、派生记录、锁和 Compact 候选均由 Runtime 管理。
- 在 `validate` 前查看完整差异。演练和无变化验证结束即清理，不能再提交。验证会派生确认，审查以验证后的候选为准。
- `commit` 切换旧树与候选之间可能暂时没有正式目录。遇到活动锁绝不能另起 Init。

<a id="ctx-git"></a>
## 为什么准备证据也需要写入许可

Runtime 不执行 Git。获准写入或演练后，宿主按[证据协议](../../../packages/context/src/skills/context/references/transaction.md)创建独占叶子，保留原始字节和 NUL 分隔。缺真实 HEAD 就停在计划。使用前复查 HEAD、进行中的操作和未合并路径。

可选两端比较须固定提交且与记录的 HEAD 一致。没有比较时仅反映暂存区和工作树，见[影响范围](confirmation-history.md#ctx-boundary)。

<a id="ctx-invariants"></a>
## 怎样判定一对批准仍然有效

按[审查分工](../../../packages/context/src/skills/context/references/transaction.md)，Init、Reinit、Deep Update（含 Upgrade）、反馈晋升和 Prune 由 Investigator 核对改文、仅确认项、来源和反例。Reinit 逐篇复核新树并回查旧知识。只有影响确定的 Light Update 可由主助手直接复核。Recorder 不自审。

主助手最终批准。派生确认可能改变候选指纹，须对原 runId 最新验证返回的 `candidateFingerprint` 和 `sourceEvidenceFingerprint` 一起提交 `approved: true` 和非空 `summary`。重验后重新审查。

| 变化 | 处置 |
|---|---|
| 正式树、Git 证据、显式来源或 Prune 退场证据改变 | `snapshot_stale`，重查状态并重新开始 |
| 仅候选或未在开始时冻结的候选来源改变 | `candidate_stale`，在原运行中重验。若同时属于起始证据，优先按上一行处理 |
| 批准与已验证指纹对不符 | `approval_mismatch`，核对最新结果并重新审查，不复用旧批准 |
| 只有权限变化 | 公开内容指纹不足以判定安全。另查授权外文件和 [Reinit 原件及候选权限](../../../packages/context/src/runtime/reinit.ts) |

冻结的策略不得移除或降级。Compact 另走[保留计划复核](confirmation-history.md#ctx-compact)。

<a id="ctx-recovery"></a>
## 运行中断后，先读哪项状态

先用[普通探测](../manual/runtime-requests.md#ctx-contract)核对诊断、runId 和阶段。只读时报告即停。传输结果不明、锁或清单损坏时保留全部现场。仅在原授权、命令和 Runtime 兼容时恢复，`resume` 可能直接切换或回退。

按[恢复表](../../../packages/context/src/skills/context/references/recovery.md)区分修候选、重验、重审和重开。机械失败先查现场是否还在。Compact 计划过期可能仍持锁，不能手改候选或另启事务。

只有明确获准、尚处于 staged 或 validated、正式快照仍新鲜且无备份时才能放弃。不得手删锁、运行、证据根或无关反馈。

<a id="ctx-switch"></a>
## 切换中断时哪份副本可信

[切换逻辑](../../../packages/context/src/runtime/transaction.ts)同时比对正式、候选和备份。已记录的 `restore_backup` 优先，回退途中不能改为提交。

- 正式位置已是可信候选，完成收尾并核对 `candidate_completed`。原树和候选完整且无备份时，重验来源与批准后才可继续。
- 若正式位置缺失或 Runtime 判定目录为 `invalid`，须先确认备份可信，再持久化回退意图并恢复。`backup_restored` 表示写入失败，须按原布局复验。
- 可读的正式树若指纹与原树和候选都不符，即使备份可信也不能自动覆盖。遇到 `manual_recovery`、`no_trusted_copy` 或 `manualRecoveryRequired` 时停止自动写入，保留所有副本、证据和锁。重建清理前还须核验备份和新树权限。

<a id="ctx-evidence"></a>
## 怎样验证重试没有越界

对照[结果协议](../../../packages/context/src/runtime/protocol.ts)与[文件访问](../../../packages/context/src/runtime/repository.ts)，用[换源、锁易主和改名中断](../../../packages/context/tests/runtime/transaction.test.ts)、[重建权限](../../../packages/context/tests/runtime/reinit.test.ts)和[保留计划变化](../../../packages/context/tests/runtime/retention.test.ts)验证。安全终态只清理本次拥有的资源。
