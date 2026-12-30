---
schema: plugydown.context.document/v1
id: package-context.knowledge-and-safety
description: "文档放在哪个目录、六类模板要求什么、为什么有标题仍然报空、怎样定位来源路径和通配符错误。"
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.document-grammar
    - package-context.path-and-glob-safety
    - package-context.knowledge-spec
code:
  paths:
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/graph.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/runtime/authoring.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/public/schemas/document.schema.json
    - packages/context/src/skills/context/references/writing.md
    - packages/context/src/skills/context/references/knowledge-quality.md
    - packages/context/src/runtime/templates.ts
    - packages/context/tests/runtime/knowledge-spec.test.ts
    - packages/context/tests/runtime/repository.test.ts
---

<a id="ctx-knowledge"></a>
# 一篇 Markdown 怎样成为可检索的正式知识

依次检查文档能否进入知识图、域入口能否直达答案、来源能否安全读取。结构合格、来源匹配、内容正确是三个需要分别回答的问题。

<a id="ctx-mechanism"></a>
<a id="ctx-placement"></a>
## 放置文档和建立关系

| 仓库相对路径 | kind | 身份 |
|---|---|---|
| `context/<domain>/domain.md` | domain | id 和 domain 都等于目录名 |
| `context/<domain>/design/<name>.md` | architecture、decision | id 以 `<domain>.` 开头 |
| `context/<domain>/manual/<name>.md` | guide、reference | 同上 |
| `context/<domain>/reflections/<name>.md` | reflection | 同上 |

域和文件短名用小写 kebab-case。子目录平铺，仅在有文档时建立。多套一层目录、空分类、没有域入口分别检查 `DOCUMENT_PLACEMENT_INVALID`、`DOCUMENT_CATEGORY_EMPTY`、`DOMAIN_DOCUMENT_MISSING`。整个仓库至少一个域。

YAML 必填 `schema: plugydown.context.document/v1`、id、description、kind、domain。可选 relations 和 code.paths。未知字段会被拒绝。Markdown 最多 1 MiB，头部最多 64 KiB。正文不能为空或带有未解决的合并冲突标记。

`requires` 用于理解答案所必需的前置，禁止环。`related` 用于按需阅读。二者必须指向存在的文档。`supersedes` 能记录退役身份，无法重定向旧链接。ID 全仓唯一，关系不允许自指、重复或显式空列表。

<a id="ctx-invariants"></a>
<a id="ctx-spec2"></a>
## 拿到模板后怎样判断写对了

在空仓库也可请求 `knowledge.inspect` 的 template 模式。[模板表](../../../packages/context/src/runtime/templates.ts)同时控制分类、顺序和写作问题。用 pathPattern 和 frontMatter 填写新文档，用 questions 理解每节应回答什么，正文写到 body。升级已有文档时保留原始头部和路径。

| 检查点 | 会被拒绝的例子 | 修复 |
|---|---|---|
| 标题与引言 | 保留默认 Title、模板 description，或 H1 下直接开始 H2 | 用真实标题和检索摘要，先给一段独立结论 |
| 必需章节 | 两个必需锚点共用标题，或把必需标题降为 H3 | 保持模板要求的独立、有序 H2。可翻译标题，保留旧地址作别名 |
| 直属正文 | 只有 TODO 列表、表格占位行、围栏代码、注释或子节 | 在标题与首个子节之间写出可用答案 |
| 全仓入口 | 多个域声称自己是总指南 | 恰好一个域独占 `ctx-repo-guide` 二级标题，简介说明职责 |
| 任务链接 | 只链文件、隐式标题、普通块，或指回任务节本身 | 从 `ctx-tasks` 子树直达每篇子文档有正文的唯一显式标题 |

例如子文档有两条入口，一条能打开、一条只有占位内容。单篇检查仍会返回 `AUTHORING_ROUTE_EMPTY`，定位在域文件，并给出 targetDocumentId。缺失目标看 `AUTHORING_ROUTE_UNRESOLVED`。有效链接只在任务区外时看 `AUTHORING_ROUTE_OUTSIDE_TASKS`，没有有效入口看 `AUTHORING_DOCUMENT_UNREACHABLE`。修域入口需另有对应授权。

显式锚点独占一行，紧邻顶层 ATX 或 Setext 标题，可隔一空行。多个名称可指向同一节，重名不能猜选。超过四个强前置或使用以 `/**` 结尾的来源声明会触发复核建议。

`check` 支持 repository、domains、documents。局部结果的 repositoryStatus 仍为 unchecked。活动写入时不能检查正式树，检查候选要带匹配的 runId 和冻结选区。paths 写入按 validate 诊断处理。只有 check 支持分页。启动信号另见 [Hook 的检查范围](delivery-and-verification.md#ctx-startup)。

<a id="ctx-source-basis"></a>
## 哪些文件该放进 code.paths

逐条问“这个文件发生什么变化，会让本文哪句话失效？”能指出被推翻的结论，就保留对应来源。只提供导航、例子或背景时，链接到承担那条结论的文档即可。不能为减少失配次数移除真正的依据。

例如模板章节名由 `templates.ts` 定义，说明模板约束的文档需要绑定它。域入口只指向模板说明，无需重复绑定。若一篇指南还断言具体的返回字段，就应保留决定这些字段的来源。来源改变后按[确认流程](transactions-and-recovery.md#ctx-confirmations-and-git)复核。

同时检查[写作指南](../../../packages/context/src/skills/context/references/writing.md)。从域入口单独读第一节，应当看得见答案和停止条件。独立问题用同级标题，必要的例外靠近规则。

<a id="ctx-safety"></a>
## 明明存在的源码为什么会被拒绝

先查 `code.paths` 相对仓库根的声明，再查每一段实际目录。路径上限 1024 字符，使用正斜杠。拒绝绝对路径、盘符、反斜杠、控制字符、变量展开、波浪号、空段、点段和父目录。即使链接最终指向仓库内部，路径上的符号链接也会被拒绝。正式树不接受特殊文件。

- 根文件可以精确写 `AGENTS.md`。带星号时首段必须是确定目录。`*` 只跨单个路径段内的字符，`**` 必须独占一段，至多出现一次。不支持问号、方括号、花括号或取反。
- 首段禁止 `.git`、`.scratch` 和 `context`，任何层级禁止 `node_modules`。`packages/context/src/runtime/*.ts` 合法。避免把被忽略的输出当作权威来源。
- 精确路径不存在报 `SOURCE_EXACT_MISSING`，通配零命中报 `SOURCE_GLOB_ZERO_MATCH`。直接检查非法通配可见 `GLOB_SYNTAX_INVALID`，通过文档头声明则可能先返回 `DOCUMENT_CODE_PATH_UNSAFE`。
- 正式扫描和去重来源展开各自受 10000 文件与 512 MiB 限制，越限中止整个操作。JSON 文本与反馈上限 4 MiB，单份确认 4 KiB，Git 证据上限 16 MiB。
- 旧 `context/meta.json` 与 `.meta/` 并存时先解决 `METADATA_LAYOUT_CONFLICT`。缺少 manifest、混入未知条目或确认目录被链接替代时保留现场，不要自行重建元数据。

<a id="ctx-evidence"></a>
## 验证拒绝发生在哪一层

按[头部解析](../../../packages/context/src/runtime/document.ts)、[知识图](../../../packages/context/src/runtime/graph.ts)、[正文检查](../../../packages/context/src/runtime/authoring.ts)、[仓库访问](../../../packages/context/src/runtime/repository.ts)依次定位。对照[空仓六类模板测试](../../../packages/context/tests/runtime/knowledge-spec.test.ts)和[路径测试](../../../packages/context/tests/runtime/repository.test.ts)。结构测试不会验证一条业务结论是否真实。
