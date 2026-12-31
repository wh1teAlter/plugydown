---
schema: plugydown.context.document/v1
id: engineering.version-drift
description: "从包版本导致的反复改文判断，哪些值值得写在正文，何时保留来源、只重做确认。"
kind: reflection
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.release
    - package-context.confirmation-history
code:
  paths:
    - .github/workflows/release.yml
    - packages/context/aaplugin.config.ts
    - packages/context/package.json
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/skills/context/references/writing.md
---

# 版本号变化会改变读者的动作吗

把版本换成下一个合法值。读者仍做同一个判断时，正文解释取值机制即可。

<a id="ctx-trigger"></a>
## 只有发布值改变，说明就需要重写

确认失配时先区分发布流程与某次发布的事实，核对清单和消费端是否一起变化。

<a id="ctx-pattern"></a>
## 在仓库历史中复现

提交 `68ace94` 和 `d0a4a14` 都只改包版本。`git show bb91892 -- context/delivery/design/packaging.md` 展示了旧文档怎样从抄录版本转为解释字段传递。

<a id="ctx-cause"></a>
## 为什么同一处总是失真

[构建配置](../../../packages/context/aaplugin.config.ts)和[发布标签](../../../.github/workflows/release.yml)都读[包清单](../../../packages/context/package.json)。写进正文的版本不会随它们更新。

<a id="ctx-correction"></a>
## 重做一次替换测试

比较取值来源、覆盖顺序和发布条件。任一改变就修正判断。若只有值变化，保留真实来源，按[确认失配处理](../../package-context/design/confirmation-history.md#ctx-decision)复核后再决定是否仅确认。

<a id="ctx-boundary"></a>
## 哪些数字不能省略

会改变验收结果的字面量必须精确，例如[协议](../../../packages/context/src/runtime/protocol.ts)中的 `format: 1`。特定回归也要保留有证据的受影响版本范围，未知部分按[写作规则](../../../packages/context/src/skills/context/references/writing.md)标明。
