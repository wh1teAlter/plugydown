---
schema: plugydown.context.document/v1
id: package-context.knowledge-model
description: "排查建图失败、来源拒绝、标题有内容却不可达、模板占位与重叠提醒，判断正文有没有额外价值。"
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
    - packages/context/public/schemas/document.schema.json
    - packages/context/src/runtime/authoring.ts
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/graph.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/runtime/templates.ts
    - packages/context/src/skills/context/references/knowledge-quality.md
    - packages/context/src/skills/context/references/writing.md
    - packages/context/tests/runtime/knowledge-spec.test.ts
    - packages/context/tests/runtime/knowledge.test.ts
    - packages/context/tests/runtime/repository.test.ts
---

# 从一篇 Markdown 到一个能直达的答案

先查文档能否入图，再从域入口直读目标。链接存在仍可能找不到答案或漏掉例外。

<a id="ctx-mechanism"></a>
## 文件、身份和关系怎样配合

解释协作机制用 architecture，解释选择和取舍用 decision。按步骤操作用 guide，按输入或结果检索用 reference。reflection 需要可核实的经历与反例。目录和身份查[模板](../../../packages/context/src/runtime/templates.ts)及[声明格式](../../../packages/context/public/schemas/document.schema.json)，改文件名时保留稳定 ID。

只把缺了就读不懂的前置放进 `requires`。延伸阅读用 `related`。`supersedes` 记录退役身份，不会重定向旧地址。[单篇解析](../../../packages/context/src/runtime/document.ts)通过后仍需[建图](../../../packages/context/src/runtime/graph.ts)核对跨篇身份、关系和环。

<a id="ctx-invariants"></a>
## 有标题、有链接，为什么仍报错

用 `direct` 单读标题到下一个标题前的内容。只有代码、占位符或子节时，读者拿不到直属答案。填好的表格或列表可以独立作答。

从域的 `ctx-tasks` 子树直达每篇子文档的唯一显式标题。文件链接、普通块、隐式标题或任务区外的链接不能替代。另一条好路由也抵消不了坏链接。单查子文档时，错误可能指向域及 `targetDocumentId`，读到域不扩大写权限。

<a id="ctx-sources"></a>
## 一个文件为什么属于这篇的来源

从两个方向核对。每条绑定要能指出受影响的结论，每条保留的结论也要能追到足以推翻它的来源。比如正文仍写包脚本名，改名就会使操作失效，应绑定定义命令的清单。单纯转介无需继承目标的来源。

精确路径失效先查改名、删除和业务根。通配为空先查固定前缀及真实命中。按[仓库访问层](../../../packages/context/src/runtime/repository.ts)排除越界、链接和特殊文件。超限或部分读取不得宣称覆盖完整。退出覆盖另走 [Prune](../manual/maintenance.md#ctx-prune)。

<a id="ctx-writing"></a>
## 怎样复核内容有没有增量

按[质量准则](../../../packages/context/src/skills/context/references/knowledge-quality.md)拆开事实、规则和判断。省略配置值后，从域入口直读第一节，分别尝试正常输入和会改变下一步的反例。`section.read` 只查正式树，复核候选时要从候选自身的域入口读到目标节的下一个标题。若读者仍需猜测谁执行、何时停止或哪个参数必填，就补回[最小可用答案](../../../packages/context/src/skills/context/references/writing.md)。链接文字承诺的内容必须在目标节找到，不能两节互指却都没有答案。

<a id="ctx-advice"></a>
## 零错误时怎样处理重叠提醒

[结构检查](../../../packages/context/src/runtime/authoring.ts)的提醒不阻断写入。范围过宽时逐项核对实际依赖。发现重复先判断两处是否在维护同一结论，独立任务可能确实共用一个契约样例。

[片段比对](../../../packages/context/src/runtime/markdown.ts)和[增长分析](../../../packages/context/src/runtime/queries.ts)只能发现部分相似内容，不能识别所有语义重复或源码复述。零提醒也要逐条审。

<a id="ctx-evidence"></a>
## 如何区分故障层

按[检查顺序](../manual/runtime-requests.md#ctx-status)区分图、[写作](../../../packages/context/src/runtime/knowledge.ts)和确认。用[身份与关系](../../../packages/context/tests/runtime/knowledge.test.ts)、[路径拒绝](../../../packages/context/tests/runtime/repository.test.ts)、[直属答案与路由](../../../packages/context/tests/runtime/knowledge-spec.test.ts)定位反例，再人工核对失败条件有没有被写反。
