---
schema: plugydown.context.document/v1
id: package-context.runtime-requests
description: "在本仓库直接调用已构建的 Runtime。可复制的只读请求，含能力探测、按锚点读取、状态检查和失败判读。"
kind: reference
domain: package-context
relations:
  requires:
    - package-context
code:
  paths:
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/cli.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/runtime/templates.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/delivery.json
    - packages/context/tests/runtime/sections.test.ts
    - packages/context/src/runtime/handler.ts
    - packages/context/tests/runtime/queries.test.ts
---

<a id="ctx-requests"></a>
# Runtime 只读请求速查

排查“插件有响应，但读不到答案”时，先确认进程读取的仓库和插件版本，再看返回的状态、范围与游标。下列示例只读，不创建事务。

<a id="ctx-scope"></a>
## 在什么位置执行

从 Plugydown 仓库根运行，要求 Node.js 24+ 和已完成的 `pnpm build`。以下路径来自 Codex marketplace 的完整安装单元。其他平台按[交付表](../design/delivery-and-verification.md#ctx-packaging)选择对应入口，工作目录始终是要读取知识的业务仓库根。

每段 JSON 是一次独立请求。先[检查仓库和协商能力](#ctx-contract)，再执行所选查询。

<a id="ctx-contract"></a>
## 仓库就绪时怎样安全地探测能力

在已构建的仓库根目录逐条执行。每次 inspect 都先看顶层 `diagnostics`。即使返回 `success` 和 `ready` 且没有 `data.activeRun`，也可能有 `WRITE_LOCK_INVALID` 或 `ACTIVE_RUN_INVALID`。遇到任一警告就停下，保留锁和副本，按[恢复规则](../design/transactions-and-recovery.md#ctx-recovery)处理。

```sh
runtime=packages/context/dist/codex/marketplace/plugins/context/runtime/context/main.mjs
printf '%s\n' '{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{}}' | node "$runtime"
```

确认没有上述警告、`data.context.state` 为 `ready` 且没有活动事务后，再在同一终端执行第二条。已有运行时只报告现场，不自动恢复。

```sh
printf '%s\n' '{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilityVersion":2}}' | node "$runtime"
```

复查诊断和运行状态。两次 `data.context.fingerprint` 不同就重新检查。核实 `data.capabilities` 后再发请求。只有符合[兼容条件](../design/protocol-and-reading.md#ctx-negotiate)才能回退。下一步可[按锚点读取](#ctx-lookup)、[检查状态](#ctx-status)或[取模板](#ctx-template)。将目标 JSON 替换到命令的单引号内。

<a id="ctx-capabilities"></a>
## 从意图选 capability

| 需要的事实 | capability | 限制 |
|---|---|---|
| 仓库、活动运行、扩展能力 | `repository.inspect` | 普通检查和扩展探测分开 |
| 域、依赖或全文 | `frontier.query` | 全文需点名文档 ID |
| 章节、原文、引用 | `document.outline`、`section.read`、`section.references` | 快照内的临时编号不能写成永久链接 |
| 布局、模板、写作检查 | `graph.validate`、`knowledge.inspect` | 图有效不等于采用了新规范 |
| 结构调整影响 | `upgrade.preview` | 预览不建立事务 |
| 当前确认、历史保留预览 | `confirmation.check`、`confirmation.retention` | 后者不淘汰记录 |
| Git 影响、增长线索、相似经验 | `delta.compute`、`growth.measure`、`feedback.match` | Delta 需已有证据。建议不能授权写入 |
| 已授权写入或恢复 | `transaction` | action 放在顶层。begin、validate、commit、resume 都会触及事务状态 |

<a id="ctx-lookup"></a>
## 直接读一条规则或找未知章节

已知地址时用 `direct` 直达本仓库的全局约定。检查 `omittedChildren`，涉及例外时按需继续读取。要遍历某域的全部任务路由时，用默认的 `subtree`。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"development-standards","anchors":["ctx-repo-guide"],"mode":"direct"}}
```

不确定事务说明在哪一节时，先查依赖，再取目录。读取所列强前置后再读答案。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"frontier.query","input":{"depth":2,"selectors":{"documentIds":["package-context.transactions-and-recovery"]},"requiresClosure":true}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","input":{"documentId":"package-context.transactions-and-recovery"},"budget":{"items":3}}
```

这里特意限制为三项。若有下一页，原请求顶层加入返回的 `cursor`，原样保留 budget。按临时 sectionId 读取时带上同一文档的 `snapshotFingerprint`。跨重建应重新按稳定锚点定位。

<a id="ctx-status"></a>
## 结构合格、来源匹配和文档可信如何区分

依次检查图、写作结构和记录。每个请求单独完成所有分页。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"graph.validate","input":{}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"check","scope":{"kind":"repository"}}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"confirmation.check","input":{"scope":{"kind":"repository"},"explain":true}}
```

图检查返回成功后仍要读诊断。写作结果看 `summary.repositoryStatus` 和 errors。确认结果看 checked、matched、unmatched、unavailable 和 unchecked。即使全匹配，误写的结论仍可能原样留在文档中。

<a id="ctx-template"></a>
## 为新文档取一个模板

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"template","kind":"guide"}}
```

核对 `pathPattern`、`frontMatter`、`body` 和 `questions`。domain 另有 `repositoryGuide`。template 和 startup 都不能传 budget 或 cursor。模板里的路径仅描述正式位置，实际写入必须使用获准候选。

<a id="ctx-evidence"></a>
## 出现意外响应时核对哪里

[Schema](../../../packages/context/public/schemas/runtime.schema.json)描述封闭形状，[解析器](../../../packages/context/src/runtime/protocol.ts)拒绝非法组合，[入口](../../../packages/context/src/runtime/cli.ts)处理传输异常。对照[分页测试](../../../packages/context/tests/runtime/sections.test.ts)检查首项放不下时是否明确失败。不要删掉写作策略来迁就旧插件。
