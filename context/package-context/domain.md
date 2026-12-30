---
schema: plugydown.context.document/v1
id: package-context
description: "Context 产品开发。按任务查 Runtime 请求、新增能力、Markdown 模板与路径、事务确认与恢复、角色分工、启动 Hook 和六宿主交付。"
kind: domain
domain: package-context
relations:
  related:
    - engineering
    - development-standards
  supersedes:
    - authority-workflow
    - knowledge-model
    - read-plane
    - repository-access
    - runtime-protocol
    - write-plane
code:
  paths:
    - packages/context/aaplugin.config.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/README.md
---

<a id="ctx-context"></a>
# 开发 Plugydown Context

Context 在业务仓库中维护可追溯的 Markdown 知识。定位一次故障时，先区分宿主选择了什么工作流、Runtime 实际接受了什么输入，以及最终哪一份文件被交付。

<a id="ctx-scope"></a>
<a id="ctx-product"></a>
## 本包控制什么

`packages/context` 提供 Skill、命令、角色、启动 Hook 和本地 Runtime。按[调用协议](design/protocol-and-reading.md#ctx-transport)选择业务根目录。正式知识只经[写入事务](design/transactions-and-recovery.md#ctx-lifecycle)切换。Git 暂存、提交和发布另需授权。

构建器所有权看[共享工程](../engineering/domain.md#ctx-ownership)。开始跨模块改动前读[开发指南](../development-standards/domain.md#ctx-repo-guide)。

<a id="ctx-reading"></a>
### 如何少读而不漏掉例外

阅读本域完整路由时用 `ctx-tasks` 默认子树。已知问题时可对命中锚点用 `direct`，再跟进相关例外。目标不明确时先查元数据和强前置，再取目录。核对答案旁的失败分支和对应源码。需要确认准确性时读完整篇及其当前来源。引用、关联文档和启动提示都不能扩大写入范围。

<a id="ctx-tasks"></a>
## 从一个实际问题开始

| 我想做什么 | 直接入口 | 下一步 |
|---|---|---|
| 在仓库里跑一次只读查询 | [先核对锁和能力](manual/runtime-requests.md#ctx-contract) | [退出码与产品状态](design/protocol-and-reading.md#ctx-transport) |
| 加一个 Runtime 能力或输入字段 | [按改动顺序定位](manual/changing-a-capability.md#ctx-procedure) | [兼容验收](manual/changing-a-capability.md#ctx-acceptance) |
| 不清楚哪种请求会写文件 | [能力速查](manual/runtime-requests.md#ctx-capabilities) | [授权与执行边界](design/roles-and-enforcement.md#ctx-enforced-vs-host) |
| 旧插件不认识新字段 | [唯一允许的协商回退](design/protocol-and-reading.md#ctx-negotiate) | [版本和格式的差别](design/delivery-and-verification.md#ctx-packaging) |
| 少了一段正文、游标过期或中文偏移错误 | [选区与预算](design/protocol-and-reading.md#ctx-reading) | [原始与规范化字节](design/protocol-and-reading.md#ctx-determinism) |

<a id="ctx-maintenance"></a>
### 新建或维护知识

| 现象 | 首查 | 例外 |
|---|---|---|
| Init 不接受新文档 | [路径、ID 与关系](design/knowledge-and-safety.md#ctx-placement) | [取哪类模板](design/knowledge-and-safety.md#ctx-spec2) |
| 标题存在却判定没有答案 | [正文与路由的检查单位](design/knowledge-and-safety.md#ctx-spec2) | [只改子文档的权限](design/transactions-and-recovery.md#ctx-authoring-and-scope) |
| 怎么选 code.paths | [哪些改动会推翻本文结论](design/knowledge-and-safety.md#ctx-source-basis) | [来源变化后的复核](design/transactions-and-recovery.md#ctx-confirmations-and-git) |
| 来源存在却不可读取 | [通配规则与符号链接](design/knowledge-and-safety.md#ctx-safety) | [匹配状态](design/transactions-and-recovery.md#ctx-confirmations-and-git) |

<a id="ctx-operations"></a>
### 写入、复核与恢复

| 决定 | 先读 | 留意 |
|---|---|---|
| 更新一篇文档能否用 Light | [按改动类型和影响选择](design/roles-and-enforcement.md#ctx-roles-and-routing) | [角色职责](design/roles-and-enforcement.md#ctx-handoff) |
| 两个候选检查为何一个缺字段、一个多字段 | [请求参数表](design/transactions-and-recovery.md#ctx-upgrade-review) | [快照身份](design/protocol-and-reading.md#ctx-determinism) |
| Update、Upgrade、Prune 如何选 | [生命周期和基线](design/transactions-and-recovery.md#ctx-lifecycle) | [地址保留与退役](design/transactions-and-recovery.md#ctx-authoring-and-scope) |
| 升级时哪些旧节需要手工说明 | [核对旧节去向](design/transactions-and-recovery.md#ctx-mapping) | [候选检查参数](design/transactions-and-recovery.md#ctx-upgrade-review) |
| 变基后正文没变，确认失配 | [四字段确认](design/transactions-and-recovery.md#ctx-confirmations-and-git) | [只确认不改写](../development-standards/reflections/describe-mechanisms-not-rewritten-values.md#ctx-drift) |
| 删除历史确认的 PR 卡在合并队列 | [重新验证合并结果](design/transactions-and-recovery.md#ctx-retention-ci) | [退役 ID 为什么留一份](design/transactions-and-recovery.md#ctx-retention) |
| 写入中断，能不能清理锁 | [按现场决定恢复](design/transactions-and-recovery.md#ctx-recovery) | [允许清理的范围](design/transactions-and-recovery.md#ctx-scratch) |

<a id="ctx-delivery"></a>
### 角色、提示词与交付

| 问题 | 首查 | 反例或验证 |
|---|---|---|
| 预览是否允许写文件 | [预览和 dry run 的区别](design/roles-and-enforcement.md#ctx-preview) | [宿主与 Runtime 的分工](design/roles-and-enforcement.md#ctx-enforced-vs-host) |
| 某个宿主没有命令或角色 | [交付根目录](design/delivery-and-verification.md#ctx-packaging) | [验证实际安装单元](design/delivery-and-verification.md#ctx-verification) |
| 已有知识却没有启动提醒 | [Hook 的降级条件](design/delivery-and-verification.md#ctx-startup) | [主动检查请求](manual/runtime-requests.md#ctx-status) |
