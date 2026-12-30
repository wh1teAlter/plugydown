---
schema: plugydown.context.document/v1
id: package-context.changing-a-capability
description: "实现或评审一项 Runtime 接口变更时，从真实客户端请求追到封闭 Schema、请求分派、分页、操作指南和六平台验证。"
kind: guide
domain: package-context
relations:
  requires:
    - package-context
code:
  paths:
    - packages/context/src/runtime/protocol.ts
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/src/runtime/handler.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/tests/runtime/fixture.ts
    - packages/context/tests/runtime/knowledge-spec.test.ts
    - packages/context/tests/runtime/protocol.test.ts
    - packages/context/tests/delivery/prompts.test.ts
    - packages/context/scripts/verify-delivery.ts
---

<a id="ctx-capability-change"></a>
# 给 Runtime 增加能力，要改哪些地方

以[空仓库取模板](runtime-requests.md#ctx-template)为例。先写出调用者能观察到的结果，包括旧客户端应该继续看到什么，再沿一次请求逐层接入。

<a id="ctx-applicability"></a>
## 先判断是否真的需要改协议

如果模型只需要更清楚的操作次序，先改对应的 Skill 引用或命令。需要确定性解析、跨客户端一致的结果，或必须在切换前检查的条件，才由 Runtime 提供。新增写入必须继续走[事务边界](../design/transactions-and-recovery.md#ctx-lifecycle)。

模板是从固定规则派生的只读数据，空仓库也能提供。若先执行“正式树必须 ready”的检查，Init 就拿不到自己的模板。

<a id="ctx-procedure"></a>
## 从一次请求追到六份交付物

1. **写请求和反例。** 从[模板请求](runtime-requests.md#ctx-template)开始，测试合法类型、未知类型、携带禁止参数和空仓库无副作用。保留旧探测的精确响应断言。
2. **同步封闭协议。** 在 [protocol.ts](../../../packages/context/src/runtime/protocol.ts)核对能力白名单、输入类型、解析和跨字段约束。同步 [runtime.schema.json](../../../packages/context/public/schemas/runtime.schema.json) 的请求、成功与失败分支。类型检查无法发现所有 JSON 形状偏差。
3. **接通分派。** 从 [handler.ts](../../../packages/context/src/runtime/handler.ts)追到具体实现。从[知识检查实现](../../../packages/context/src/runtime/knowledge.ts)确认模板分支先于知识图加载。需要文件的分支使用仓库访问层，不能接受 JSON 指定工作目录。
4. **确定发现和分页方式。** 通过 [queries.ts](../../../packages/context/src/runtime/queries.ts) 的独立探测宣布能力。已有严格客户端拒绝未知响应字段，不能直接扩展旧探测。列表投影需要稳定排序、快照和预算，单个模板则明确拒绝分页。
5. **同步使用者。** 更新实际调用它的命令或引用指南。变更启动数据时按[启动检查](../design/delivery-and-verification.md#ctx-startup)核对超时、截断与降级。不要把低频参数表复制到常驻 Skill。
6. **验收公开入口。** 让离线测试经过协议和 Schema，构建后从六个交付单元各自调用真实入口。变更影响知识结论时，核对来源并用已授权的 Context 更新流程同步。

<a id="ctx-acceptance"></a>
## 哪些结果才说明接通了

| 验证 | 预期 |
|---|---|
| 旧客户端发普通 inspect 和旧探测 | 旧字段集合保持不变，旧 Schema 仍接受 |
| 新客户端在 absent 状态取模板 | 返回正确分类与问题，不创建锁、候选或确认记录 |
| 模板请求携带 cursor，或客户端指定不支持的 spec | 明确失败，禁止静默改成其他操作 |
| 检查模式分页期间输入或链接事实变化 | 旧游标拒绝继续，调用方不能拼接不同快照 |
| 仅有指南示例和模拟 callback 通过 | 仍欠真实分发物验证，不能宣称真实会话已通过 |

若修改的是写入策略，先对照[两种候选请求](../design/transactions-and-recovery.md#ctx-upgrade-review)，再追加 validate 后篡改、恢复再验和候选失效用例。读接口通过不能覆盖这些风险。

<a id="ctx-evidence"></a>
## 先跑哪组测试

```sh
pnpm --filter @plugydown/context test tests/runtime/protocol.test.ts tests/runtime/knowledge-spec.test.ts tests/delivery/prompts.test.ts
```

[测试入口](../../../packages/context/tests/runtime/fixture.ts)验证响应和已接受的请求。另查[交付检查](../../../packages/context/scripts/verify-delivery.ts)是否实际发出了新增请求。上述命令用于定位，交付前按[完整检查](../../development-standards/manual/testing-and-validation.md#ctx-procedure)执行。
