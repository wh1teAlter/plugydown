---
schema: plugydown.context.document/v1
id: package-context.capability-change
description: "沿一条客户端请求修改封闭协议、分派和诊断，判断什么时候需要新增探测及分页快照。"
kind: guide
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.runtime-requests
    - package-context.prompt-changes
code:
  paths:
    - packages/context/aaplugin.config.ts
    - packages/context/public/integrations/sections.mjs
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/scripts/verify-delivery.ts
    - packages/context/src/runtime/handler.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/runtime/stable-json.ts
    - packages/context/tests/runtime/fixture.ts
    - packages/context/tests/runtime/knowledge-spec.test.ts
    - packages/context/tests/runtime/protocol.test.ts
    - packages/context/tests/runtime/queries.test.ts
    - packages/context/tests/runtime/sections.test.ts
    - packages/context/vitest.config.ts
---

# 让一个新请求从客户端走到交付入口

先列出必须原样工作的旧请求，再确定新客户端如何发现能力。把交付后的真实调用纳入回归。

<a id="ctx-applicability"></a>
## 哪些变更需要改协议

字段、组合限制或响应分支变化，需要同步[协议解析](../../../packages/context/src/runtime/protocol.ts)和[公开 Schema](../../../packages/context/public/schemas/runtime.schema.json)。旧客户端可能拒绝可选新字段。保留旧探测的精确响应，另开显式协商。只改文案见[提示词维护](prompt-changes.md#ctx-applicability)。

<a id="ctx-procedure"></a>
## 追踪一次模板请求

1. 用[测试入口](../../../packages/context/tests/runtime/fixture.ts)同时验证请求和响应。以空仓取模板为例，正例见[规范用例](../../../packages/context/tests/runtime/knowledge-spec.test.ts)，反例要排除未知类型、错误规范和不支持的分页参数。
2. 从[分派](../../../packages/context/src/runtime/handler.ts)追到[模板查询](../../../packages/context/src/runtime/knowledge.ts)。Init 也依赖它，因此先要求正式树 ready 会阻断新仓。不得从请求接收业务根。
3. 核对[能力发现](../../../packages/context/src/runtime/queries.ts)和真实消费者。[章节检查器](../../../packages/context/public/integrations/sections.mjs)仍依赖旧探测。涉及写入时，在[提交前](../design/transactions.md#ctx-invariants)和[中断后继续切换前](../design/transactions.md#ctx-switch)都要重验新增条件。

<a id="ctx-pagination"></a>
## 列表能力怎样防止跨页混读

先确定稳定顺序和所有会改变结果的输入。按[章节分页](../../../packages/context/src/runtime/sections.ts)绑定视图版本、预算、请求和快照。链接目标也可能影响结果，不能假定旧 frontier 具有相同保证。

核对[构建](../../../packages/context/aaplugin.config.ts)与[测试](../../../packages/context/vitest.config.ts)的版本注入。用[实际序列化](../../../packages/context/src/runtime/stable-json.ts)计量完整响应，包含缩进、游标和末尾换行。

<a id="ctx-acceptance"></a>
## 改动是否真的接通

测试恰好容纳一项和首项也超限两种情况，检查游标前进、无遗漏、无重复。修改依赖后拒绝旧游标。检查[六端验收](../../../packages/context/scripts/verify-delivery.ts)是否在业务 cwd 真的调用了新分支。

<a id="ctx-evidence"></a>
## 定位测试

按失败位置分别查[协议](../../../packages/context/tests/runtime/protocol.test.ts)、[查询](../../../packages/context/tests/runtime/queries.test.ts)和[分页](../../../packages/context/tests/runtime/sections.test.ts)反例。再跑[双构建与交付验证](../../engineering/manual/verification.md#ctx-procedure)。实际宿主选路仍需另验。
