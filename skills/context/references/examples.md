# Examples for Context users

These examples illustrate intent. They never authorize tool use on their own. Use real IDs and verified inputs
from the target checkout. Follow the selected route even when adapting a request from this guide.

## Read, initialize, update, audit and prune

| 场景 | 示例 |
|---|---|
| 了解项目 | 使用 Context 找出当前任务涉及的约束、例外和实现依据，注明未核实项。 |
| 初始化 | 根据仓库的真实实现和工程约定，初始化最小完整的 Context。保留外部规则和原文件。 |
| 日常维护 | 根据本次工程变更更新受影响的 Context 文档，保留已有决定并验证来源。 |
| 知识审查 | 只读检查 Context 中过时、冲突、重复和缺少证据的内容，说明影响和修正建议。 |
| 收敛预览 | 预览可以合并的内容，列出独有知识和来源覆盖的保留位置，先不执行 Prune。 |

## Upgrade preview and application

> 检查当前 Context 状态。分别报告插件版本、知识规范、确认和未复核范围。

> 只做结构升级预览。已有文档中正常工作的链接如果在任务入口之外，请标出来，先不改文件。

> 预览知识升级。调查现有决定的依据和反例，把新建文档、调整声明等需要额外授权的操作单列。

> 预览按 Context 推荐架构升级本仓库的现有文档。列出可安全调整的内容、需要判断的冲突、影响范围和预期效果，先不写入。

> 按刚才的计划升级我选定的域。保留原有文档身份、链接、决定和例外。完成校验并报告实际改动与剩余问题。

最后一项是执行示例，需要能从已审阅的计划中确定范围，例如“仅升级 view 域”。若不能确定，先补充范围。
“只做预览”始终停在计划。只有明确授权临时事务才可做 dry run。

## Wire examples

After ordinary inspection, the separate capability probe in [Runtime](runtime.md) can receive this strict
older reply. Use the legacy probe after this diagnostic on capabilityVersion 2. Fall back to frontier only after both probes reject their field.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","status":"failed","diagnostics":[{"code":"REQUEST_FIELD_UNKNOWN","severity":"error","message":"repository.inspect input contains an unknown field."}]}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"frontier.query","input":{"depth":3,"selectors":{"documentIds":["lib"]}}}
```

### 发现和读取

以下请求与完整响应来自随附英文样例的 0.11.0 运行记录。实际请求使用本次返回的 ID 和指纹，逐条送入标准输入。插件版本改变后刷新章节和升级快照。
需跨文档比较时核对 contextFingerprint。不同文档各用自己的 snapshotFingerprint。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","input":{"documentId":"lib"}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","status":"success","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"anchors":[],"directEndByte":67,"endByte":67,"estimatedTokens":23,"headingByte":0,"level":1,"sectionId":"h1-1","startByte":0,"title":"Library"}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","total":1}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"lib","snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","sectionIds":["h1-1"]}}
```

```json
{"capability":"section.read","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"endByte":67,"fragmentLinks":[],"includesChildren":false,"matchedBy":"sectionId","omittedChildren":[],"sectionId":"h1-1","startByte":0,"text":"# Library\nReject absent values. See [test](../../tests/reject.py).\n","titlePath":["Library"]}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","total":1},"format":1,"protocol":"plugydown.context.runtime","status":"success"}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.references","input":{"documentId":"lib","snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","sectionIds":["h1-1"]}}
```

```json
{"capability":"section.references","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"href":"../../tests/reject.py","kind":"file","path":"tests/reject.py","sectionId":"h1-1","startByte":36}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","total":1},"format":1,"protocol":"plugydown.context.runtime","status":"success"}
```

已知稳定名称时一次直接读取，名称按原字符传入，不加 #，路径中的片段先按 URI 解码一次。
可选 snapshotFingerprint，依赖先前结果时必须传入。以下使用中文多域样例，预算是示例输入。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"view.accept","anchors":["gate"]},"budget":{"items":1,"estimatedTokens":1500}}
```

## 演练结果与失败处理

交付单元中的 `node integrations/sections-demo.mjs` 使用省略 authoring 的兼容请求，仅演练旧版章节和事务行为。
规范 2 的写作检查和授权策略见 [Quality](knowledge-quality.md)。脚本在临时目录运行两个仓库，使用固定 Git 证据和角色模拟。
中文样例原先路由仅列文档，接纳条件和主题说明混在一节。升级后入口保留旧链接并直达 gate，
主题说明移入 panel-0，超时例外仍在 late。示例初次选域盘点为 2 篇、0 项机械错误、1 项路由建议。
实际输出包含全部旧节映射。三条需解释的变动如下，其余按字节相同保留。以下数组只作为 decisions 字段的值。

```json
[
  {"documentId":"view","from":"h1-1","action":"keep","to":["h1-1"],"reason":"保留原入口，增加问题路由"},
  {"documentId":"view.accept","from":"h2-2","action":"move","to":["#gate","#panel-0"],"reason":"保留接纳条件，移动主题参数"},
  {"documentId":"view.accept","from":"h2-4","action":"merge","to":["#panel-0"],"reason":"合并同一显示参数的说明"}
]
```

英文短文只补反例链接，未添加公开锚点。另一个域保持字节不变。脚本仅证明机械路径和固定样例，
不会调用模型或决定真实内容归属。只读检查在消费仓库 cwd 调用交付单元里的 `integrations/sections.mjs`，
可追加明确的外部 Markdown 路径。CI 可采用其退出码，建议单列，不改变原确认门禁。

例如中断后 inspect 报 staged，只读请求仅报告现场。获准继续后先核对 runId、原始授权范围和候选，再按恢复指南 resume 同一运行，
确认放弃安全暂存时显式选择 abandon。已进入切换则按恢复结局处置，不删锁、不覆盖并发修改。
backup_restored 表示写入失败且可信原件已恢复。manual_recovery 或 no_trusted_copy 保留所有副本，
等人工判断。成功提交后的撤销需用已保存的原文差异或版本历史，对照当前树反向编辑授权文档，
保留并发变化和所有历史确认，走新的完整审查事务。
