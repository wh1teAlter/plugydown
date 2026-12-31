---
schema: plugydown.context.document/v1
id: package-context.runtime-requests
description: "在本仓库复现 Runtime 读取，区分探测失败、空结果和未读完，查入链、快照、预算及字节偏移。"
kind: reference
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.capability-change
code:
  paths:
    - package.json
    - packages/context/aaplugin.config.ts
    - packages/context/delivery.json
    - packages/context/package.json
    - packages/context/public/integrations/sections-demo.mjs
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/src/runtime/cli.ts
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/handler.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/reinit.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/runtime/upgrade.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/reading.md
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/tests/runtime/reinit.test.ts
    - packages/context/tests/runtime/sections.test.ts
---

# 在本仓库复现一次 Runtime 查询

从业务仓库发起探测，再沿任务入口直读目标。先区分传输故障、请求被拒和结果未读完。

<a id="ctx-scope"></a>
## 在哪里运行

使用 [Node.js 24+](../../../packages/context/package.json)。在本仓先运行[根脚本](../../../package.json) `pnpm build`，再按[交付映射](../../../packages/context/delivery.json)定位同一安装中的普通、非符号链接入口。进程 cwd 始终是业务仓库根。下例在本仓验证 Codex 单元。

<a id="ctx-contract"></a>
## 第一次调用和协商

每次启动一个进程，标准输入只送一个 JSON。

```sh
runtime=packages/context/dist/codex/marketplace/plugins/context/runtime/context/main.mjs
printf '%s\n' '{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{}}' | node "$runtime"
```

[传输](../../../packages/context/src/runtime/cli.ts)失败或响应畸形时保护现场。零退出也可能返回[业务失败](../../../packages/context/src/runtime/handler.ts)。核对协议、格式、能力、状态和诊断。即使没有 activeRun，锁或清单损坏也须停写。

按[状态与授权](../../../packages/context/src/skills/context/SKILL.md)，只读遇到活动运行就报告并停止。`ready`、Init 的 `absent` 或 Reinit 的 `legacy` 再单独用 `{"capabilityVersion":2}` 协商。每次核对状态、运行和树指纹，变化就重新检查。

探测成功时检查 `sections` 和 `upgradePreview` 均为 1。使用规范 2 还要确认 `knowledgeInspect` 和 `templates` 均为 1、`recommendedSpec` 为 2、`authoring` 包含 2。

仅在单条 `REQUEST_FIELD_UNKNOWN` 时改用 `{"capabilities":true}`，再次仅报同一错误才可退到 frontier 读取。缺能力时停止对应操作，禁止删字段重试。见[调用指南](../../../packages/context/src/skills/context/references/runtime.md)及[代码退场探测](maintenance.md#ctx-prune)。

<a id="ctx-reinit-preview"></a>
## 只读盘点待重建的原树

用 `repository.inspect` 单独传 `{"reinit":true}`。取齐 `data.reinit.items` 并核对总数和同一 `planFingerprint`。清单不含正文，也不能证明外部调用方已全部检查。

[原树指纹](../../../packages/context/src/runtime/reinit.ts)还绑定权限和规范。过期时重做[盘点与审查](maintenance.md#ctx-reinit)，不可只替换指纹或用它批准候选。

<a id="ctx-lookup"></a>
## 查批准条件和引用它的文档

从 `package-context#ctx-tasks` 选中事务文档。每个请求单独发送。先带 `selectors` 查询强前置并读完它们，再直读批准条件。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"frontier.query","input":{"depth":2,"selectors":{"documentIds":["package-context.transactions"]},"requiresClosure":true}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"package-context.transactions","anchors":["ctx-invariants"],"mode":"direct"}}
```

`direct` 读到下一个标题为止。若 `omittedChildren` 提示还有子节，另查例外。未知地址先查目录，临时 sectionId 只在同文档快照内使用。出链用 `section.references`，反查入链和关系用 [upgrade.preview](../../../packages/context/src/runtime/upgrade.ts) 选中目标文档。入链看 `type: "link"` 且 `direction: "incoming"` 的条目，关系另看 `type: "caller"`。选区内链接按出链报告，外部只检查点名文件。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"upgrade.preview","input":{"scope":{"kind":"documents","ids":["package-context.transactions"]}}}
```

<a id="ctx-budget"></a>
## 有响应却读不完整

- 分页 `incomplete` 时保持输入和预算不变，在顶层追加 cursor，核对偏移及总数。快照失效就重新定位。跨文档用树指纹核对版本。事务的同名状态另查[中断处理条件](../design/transactions.md#ctx-recovery)。
- 首项放不下就增大预算或缩小选区。单项超过硬上限时改读直属内容、子节或深度 3 的正文分块，核对连续偏移和完成标志。

[章节区间](../../../packages/context/src/runtime/sections.ts)按 YAML 后的原始 UTF-8 字节左闭右开，含附属锚点。[规范化正文](../../../packages/context/src/runtime/document.ts)可能已处理 BOM、换行和尾空格。两套偏移不可混用，详见[读取规则](../../../packages/context/src/skills/context/references/reading.md)。

<a id="ctx-status"></a>
## 仓库 ready 后还要核对什么

`ready` 可能未查来源。先查图、记录和声明来源，再分别取齐[写作检查](../../../packages/context/src/runtime/knowledge.ts)和确认结果。后两项须读完全部页，`success` 仍需检查错误数和失配原因。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"graph.validate","input":{}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"check","scope":{"kind":"repository"}}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"confirmation.check","input":{"scope":{"kind":"repository"},"explain":true}}
```

三项通过仍须复核语义。若来源不可用先排查文件和声明。仅来源变化也须复核全文和当前依据，不能直接刷新确认。

<a id="ctx-evidence"></a>
## 用什么核实响应

按[协议](../../../packages/context/src/runtime/protocol.ts)和[探测实现](../../../packages/context/src/runtime/queries.ts)区分拒绝与空结果。用[章节回放](../../../packages/context/public/integrations/sections-demo.mjs)、[混合换行](../../../packages/context/tests/runtime/sections.test.ts)和[重建快照变化](../../../packages/context/tests/runtime/reinit.test.ts)验证边界。
