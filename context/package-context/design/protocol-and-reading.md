---
schema: plugydown.context.document/v1
id: package-context.protocol-and-reading
description: "排查 CLI 退出码、探测回退、读取不完整、锚点歧义、游标过期及原文与规范化正文的偏移差异。"
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.wire-contract
    - package-context.capabilities
    - package-context.budgets-and-cursors
    - package-context.determinism
    - package-context.capability-invocation
code:
  paths:
    - packages/context/src/runtime/cli.ts
    - packages/context/src/runtime/handler.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/runtime/stable-json.ts
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/src/skills/context/references/reading.md
    - packages/context/tests/runtime/queries.test.ts
    - packages/context/tests/runtime/protocol.test.ts
    - packages/context/tests/runtime/sections.test.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/runtime/templates.ts
---

<a id="ctx-protocol"></a>
# 怎样判断一次 Runtime 读取是否可信

先看进程能否交付协议响应，再看请求状态、仓库状态、快照和覆盖范围。只想发起请求时可直接用[只读请求示例](../manual/runtime-requests.md#ctx-contract)。

<a id="ctx-mechanism"></a>
<a id="ctx-transport"></a>
## 退出码为零，为什么仍然失败

[cli.ts](../../../packages/context/src/runtime/cli.ts)在业务仓库根启动，每次从 stdin 读取一个不超过 1 MiB 的严格 UTF-8 JSON 值，向 stdout 输出一个稳定 JSON。`root` 不能放进请求。`handler.ts` 负责解析和分派。

| 观察结果 | 含义与动作 |
|---|---|
| 非零退出、响应缺失或不能解析 | 传输故障。超限可见 `REQUEST_SIZE_EXCEEDED`，其他异常可见 `TRANSPORT_INVALID`。保护可能存在的事务现场 |
| 零退出，`status=failed` | Runtime 已处理的产品错误。读 diagnostics，不能用失败推断没有 Context |
| `success` | 这次调用完成。先看顶层 `diagnostics`，再核对 `data.context.state`、`data.activeRun`、来源和覆盖数 |
| `incomplete` | 读操作有 cursor 就续页。事务按 outcome 与 nextAction 处理，不能无条件重发 |
| `dry_run` 或 `no_change` | 验证已终结，没有可继续提交的候选 |

已知的 RuntimeFault 变成协议失败，其他异常由 CLI 处理。诊断按 code、path、message 排序、清理敏感路径和控制字符，超过 100 条时最后一条提示省略。消息最多 512 字符，路径最多 1024 字符。

<a id="ctx-negotiate"></a>
## 为什么旧客户端只能看到两种能力

1. 先以空 input 执行 `repository.inspect`。每次检查和探测先读顶层诊断。遇到 `WRITE_LOCK_INVALID` 或 `ACTIVE_RUN_INVALID`，即使没有 activeRun 也要停止并保留现场。就绪仓库或已授权的空仓 Init 再单独探测 `{"capabilityVersion":2}`，复查事务状态和树指纹。
2. 扩展响应给出 sections、upgradePreview、knowledgeInspect、templates 各自的能力版本，另有 recommendedSpec、authoring 和 pluginVersion。当前写作要求前述知识能力版本为 1、推荐规范为 2、authoring 包含 2。
3. 仅当该探测被一条 `REQUEST_FIELD_UNKNOWN` 拒绝时，才可换成独立的 `{"capabilities":true}`。旧响应只含 sections 和 upgradePreview。再遇相同的单项拒绝才降为 frontier 读取。其他错误原样报告，缺写作能力时停在该步骤。
4. 文档仍是 `document/v1`，传输和确认仍为 `format: 1`。template、check 和 authoring 可省略 `spec`，显式版本不匹配就拒绝。事务保存实际采用的版本，恢复时不能补默认值或删掉策略重试。

<a id="ctx-reading"></a>
## 已经选了域，为什么没有正文

`frontier.query` 深度 1 列域，深度 2/3 需要选择器。深度 3 只为 `selectors.documentIds` 明确点名的文档返回正文。`requiresClosure: true` 只展开强前置，关联链接、同域兄弟和 related 不会自动获得正文。

只查一条规则时，向 `section.read` 提交已知锚点和 `mode: "direct"`，核对省略的子节。需要完整流程或域内任务索引时用默认子树。不知道位置先读 `document.outline`，需要解析引用再用 `section.references`。一次读短文可能更省。多次请求使用同一快照，出现漂移就重新定位。

- 默认 `subtree` 包含子节，`direct` 在下一个标题前停止，检查 `omittedChildren`。重叠区间按文档顺序去重。
- 临时 `sectionIds` 要带目录返回的 `snapshotFingerprint`，否则报 `SNAPSHOT_REQUIRED`。重名显式地址报 `ANCHOR_AMBIGUOUS`。块锚点报 `ANCHOR_NOT_HEADING` 时，从 `blockAnchors` 找所属节。
- 同时受项目数、字节数和估算 tokens 限制。默认 100 项、256 KiB、32000 估算 tokens，最大 1000 项、1 MiB、128000。字节按含游标和末尾 LF 的完整格式化响应计，tokens 按紧凑 JSON 字节除三向上取整。
- `BUDGET_TOO_SMALL` 时按提示调大预算并重启查询。`RESULT_ITEM_TOO_LARGE` 时改读直属正文或子节，超大叶子可用深度 3 的正文分块。分块沿 UTF-8 码点推进。

<a id="ctx-invariants"></a>
<a id="ctx-determinism"></a>
## 为什么同一段中文有两套偏移

章节接口对 YAML 之后的原始正文使用 UTF-8 半开区间，保留正文 BOM、CRLF 和尾随空格。`startByte` 包含标题前的独立锚点，`headingByte` 定位标题，`directEndByte` 与 `endByte` 分别结束直属内容和整棵子树。frontier 正文会去掉一个 BOM、把 CRLF/CR 统一为 LF、去行尾空白并补一个末尾 LF。不要跨接口拼接偏移。

`stableJson` 按 UTF-16 码元递归排序对象键，保留数组顺序，两空格缩进并以 LF 结束。规范化内容指纹适合确认，`contextFingerprint` 对规范路径和文件原始字节求摘要，不含权限。权限需另查。

`cursor` 绑定格式、能力、输入、树、状态和位置。`projectPage` 还绑定视图版本、预算、元数据和解析事实，旧 frontier 游标不能假定有相同的预算绑定。续页保持原输入与预算。损坏报 `CURSOR_INVALID`，漂移报 `CURSOR_STALE`。完整性校验不提供授权。

带 runId 时，`upgrade.preview` 的 contextFingerprint 指正式树，`knowledge.inspect` 的指候选树。用 candidateFingerprint 核对同一版候选。两者的请求字段不同，见[候选比较参数表](transactions-and-recovery.md#ctx-upgrade-review)。

<a id="ctx-evidence"></a>
## 复现与定位

按[协议解析](../../../packages/context/src/runtime/protocol.ts)、[查询](../../../packages/context/src/runtime/queries.ts)、[分页](../../../packages/context/src/runtime/sections.ts)追踪。用[协议测试](../../../packages/context/tests/runtime/protocol.test.ts)、[章节测试](../../../packages/context/tests/runtime/sections.test.ts)和[探测测试](../../../packages/context/tests/runtime/queries.test.ts)验证混合换行、极小预算、过期游标和损坏锁告警。
