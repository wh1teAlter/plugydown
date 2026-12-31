---
schema: plugydown.context.document/v1
id: package-context.prompt-changes
description: "调整命令、角色、示例或模板时选择规则归属，验证独立加载、只读限制与各宿主提示词预算。"
kind: guide
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.host-delivery
    - package-context.knowledge-model
code:
  paths:
    - packages/context/aaplugin.config.ts
    - packages/context/package.json
    - packages/context/scripts/prompts.ts
    - packages/context/scripts/verify-delivery.ts
    - packages/context/src/commands/update.md
    - packages/context/src/internal-roles/investigator.md
    - packages/context/src/internal-roles/recorder.md
    - packages/context/src/internal-roles/reflector.md
    - packages/context/src/runtime/templates.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/audit.md
    - packages/context/src/skills/context/references/examples.md
    - packages/context/src/skills/context/references/experience-extraction.md
    - packages/context/src/skills/context/references/knowledge-planning.md
    - packages/context/src/skills/context/references/knowledge-quality.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/tests/delivery/platforms.test.ts
    - packages/context/tests/delivery/prompts.test.ts
    - packages/context/tests/runtime/knowledge-spec.test.ts
---

# 改一句提示前，先确定谁会读到它

从用户请求追到实际加载的文件。把判断写在决定动作的位置，独立角色仍须能识别自己的权限与停止条件。

<a id="ctx-applicability"></a>
## 怎样选择改动点

- 选路和授权改[主 Skill](../../../packages/context/src/skills/context/SKILL.md)，操作步骤改对应命令。[入口建议](../../../packages/context/aaplugin.config.ts)保持简短，长场景放[按需示例](../../../packages/context/src/skills/context/references/examples.md)。说明正文用英文，可保留中文请求和夹具。
- 改[模板](../../../packages/context/src/runtime/templates.ts)时保留原有必需地址和顺序。内容取舍由[质量准则](../../../packages/context/src/skills/context/references/knowledge-quality.md)定义，别把文风或篇幅做成结构门禁。
- 报错指明触发条件及修复动作。若接受条件、错误码或副作用改变，转到[协议变更](capability-change.md#ctx-applicability)。

<a id="ctx-procedure"></a>
## 按收到请求的顺序验证改稿

1. 对照预览与执行两条相近请求，核对授权、命令和必读指南。Prune 预览不加载执行命令，故[审计](../../../packages/context/src/skills/context/references/audit.md)必须能独立给出声明清单。仅确认的 Update 不需要作者。
2. 按[调查计划](../../../packages/context/src/skills/context/references/knowledge-planning.md)选一条成功路径和一个反例。单独读角色收到的材料，检查它能否指出停止条件、首跳答案和失效来源。
3. 从真实入口取模板，对照独立预期的锚点验收。模板和检查器共用同一错误定义也可能一起通过。

<a id="ctx-handoff"></a>
## 谁能写，谁能批准

按[角色交接](../../../packages/context/src/skills/context/references/roles.md)交代范围、证据、预算和可写位置。委派、跨域或高风险任务保留七项有序标题。Hook、链接及源码都不能扩大授权。

[Investigator](../../../packages/context/src/internal-roles/investigator.md)核对来源与反例，只有明确授权才保存指定调查。[Recorder](../../../packages/context/src/internal-roles/recorder.md)只改指定候选 Markdown，不自审。[Reflector](../../../packages/context/src/internal-roles/reflector.md)按[提炼规则](../../../packages/context/src/skills/context/references/experience-extraction.md)区分只读经验与获准写入的临时反馈。

内联执行也要显式切换职责。何时必须由 Investigator 复核、谁作最终批准，见[复核与批准](../design/transactions.md#ctx-invariants)。

<a id="ctx-acceptance"></a>
## 怎样判断读取成本真的降低

构建后运行[包脚本](../../../packages/context/package.json) `pnpm --filter @plugydown/context bench:prompts`。[验收入口](../../../packages/context/scripts/verify-delivery.ts)按实际交付单元计量。逐宿主先对比 `inputs`，排除命令、指南或角色漏载，再比较常驻、只读和深度编辑路径。动态交接、按需示例和模板响应另计。输入变小不能证明首次回答更准确。

<a id="ctx-evidence"></a>
## 改稿后最容易漏跑的测试

[计量脚本](../../../packages/context/scripts/prompts.ts)解析实际路由表、链接和 JSON 围栏。改表头或定位语法要同步核对解析端，复验[提示契约](../../../packages/context/tests/delivery/prompts.test.ts)、[常驻预算](../../../packages/context/tests/delivery/platforms.test.ts)及[模板兼容性](../../../packages/context/tests/runtime/knowledge-spec.test.ts)。
