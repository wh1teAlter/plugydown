---
schema: plugydown.context.document/v1
id: package-context
description: "开发 @plugydown/context。按现象定位宿主加载、提示词、Runtime 调用、知识维护、写入中断和历史确认。"
kind: domain
domain: package-context
relations:
  related:
    - engineering
code:
  paths:
    - packages/context/src/skills/context/SKILL.md
---

# 开发 Plugydown Context

先确认宿主加载的版本，再核对工作流授权和 Runtime 的实际结果。

<a id="ctx-scope"></a>
## 产品控制的范围

这里维护 [Context](../../packages/context/src/skills/context/SKILL.md) 的交付、知识和事务。共用约束及发布见[全仓开发指南](../engineering/domain.md#ctx-repo-guide)。

<a id="ctx-tasks"></a>
## 按观察到的问题定位

- 宿主找不到命令或角色，查[交付单元](design/host-delivery.md#ctx-mechanism)和[版本混装](design/host-delivery.md#ctx-invariants)。没有提醒时查[启动降级](design/host-delivery.md#ctx-startup)。
- 调用 Runtime，查[协商](manual/runtime-requests.md#ctx-contract)、[直读与反查](manual/runtime-requests.md#ctx-lookup)、[分页和偏移](manual/runtime-requests.md#ctx-budget)。
- 修改协议，查[兼容边界](manual/capability-change.md#ctx-applicability)和[游标快照](manual/capability-change.md#ctx-pagination)。

<a id="ctx-prompts"></a>
### 提示词与知识质量

- 修改[命令和模板](manual/prompt-changes.md#ctx-applicability)、[角色交接](manual/prompt-changes.md#ctx-handoff)或评估[读取成本](manual/prompt-changes.md#ctx-acceptance)。
- 选择[文档类型](design/knowledge-model.md#ctx-mechanism)和[来源](design/knowledge-model.md#ctx-sources)，排查[入口错误](design/knowledge-model.md#ctx-invariants)或[重复提醒](design/knowledge-model.md#ctx-advice)。

<a id="ctx-operations"></a>
### 维护、批准和中断

- [选择维护命令](manual/maintenance.md#ctx-applicability) · [重建](manual/maintenance.md#ctx-reinit) · [升级比对](manual/maintenance.md#ctx-upgrade) · [Prune 来源退场](manual/maintenance.md#ctx-prune) · [经验晋升](manual/maintenance.md#ctx-feedback)
- [Git 证据](design/transactions.md#ctx-git) · [批准失效](design/transactions.md#ctx-invariants) · [锁与恢复](design/transactions.md#ctx-recovery) · [切换中断](design/transactions.md#ctx-switch)
- [确认失配](design/confirmation-history.md#ctx-decision) · [旧账本](design/confirmation-history.md#ctx-reinit-history) · [历史淘汰](design/confirmation-history.md#ctx-compact) · [合并队列](design/confirmation-history.md#ctx-ci)
